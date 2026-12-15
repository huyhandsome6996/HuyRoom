from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.security import generate_room_code, generate_token
from app.models.entities import Assignment, CodeSnapshot, ExecutionLog, Participant, Room
from app.schemas.dto import (
    AssignmentCreateRequest,
    AssignmentOut,
    ExecutionResult,
    JoinRoomRequest,
    ParticipantSummaryOut,
    RoomCreateRequest,
    RoomOverviewResponse,
    RoomSettingsUpdateRequest,
)


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class RoomService:
    """Business logic for rooms, assignments, participants, and code snapshots."""

    def create_room(self, db: Session, payload: RoomCreateRequest) -> Room:
        code = generate_room_code()
        for _ in range(10):
            exists = db.scalar(select(Room.id).where(Room.room_code == code))
            if not exists:
                break
            code = generate_room_code()

        room = Room(
            room_code=code,
            title=payload.title.strip(),
            teacher_name=payload.teacher_name.strip(),
            teacher_token=generate_token("hr_t"),
            default_language=payload.default_language,
            ai_enabled=payload.ai_enabled,
            is_active=True,
        )
        db.add(room)
        db.commit()
        db.refresh(room)
        return room

    def get_room_by_code(self, db: Session, room_code: str) -> Room:
        room = db.scalar(select(Room).where(Room.room_code == room_code.strip().upper()))
        if not room:
            raise HTTPException(status_code=404, detail="Không tìm thấy phòng học này.")
        return room

    def verify_teacher(self, room: Room, teacher_token: str | None) -> None:
        if not teacher_token or teacher_token != room.teacher_token:
            raise HTTPException(status_code=403, detail="Mã xác thực giáo viên không hợp lệ.")

    def update_room_settings(
        self, db: Session, room: Room, payload: RoomSettingsUpdateRequest
    ) -> Room:
        if payload.ai_enabled is not None:
            room.ai_enabled = payload.ai_enabled
        if payload.default_language is not None:
            room.default_language = payload.default_language
        if payload.is_active is not None:
            room.is_active = payload.is_active
        room.updated_at = _utc_now()
        db.commit()
        db.refresh(room)
        return room

    def get_current_assignment(self, db: Session, room_id: str) -> Assignment | None:
        stmt = (
            select(Assignment)
            .where(Assignment.room_id == room_id, Assignment.is_current.is_(True))
            .order_by(Assignment.created_at.desc())
        )
        return db.scalar(stmt)

    def create_assignment(
        self, db: Session, room: Room, payload: AssignmentCreateRequest
    ) -> Assignment:
        db.execute(
            update(Assignment)
            .where(Assignment.room_id == room.id, Assignment.is_current.is_(True))
            .values(is_current=False)
        )
        assignment = Assignment(
            room_id=room.id,
            title=payload.title.strip(),
            prompt_markdown=payload.prompt_markdown,
            starter_code=payload.starter_code,
            language=payload.language,
            is_current=True,
        )
        db.add(assignment)
        db.commit()
        db.refresh(assignment)
        return assignment

    def join_room(
        self, db: Session, room: Room, payload: JoinRoomRequest
    ) -> tuple[Participant, CodeSnapshot]:
        if not room.is_active:
            raise HTTPException(status_code=400, detail="Phòng học này đã kết thúc.")

        current_assignment = self.get_current_assignment(db, room.id)
        starter = current_assignment.starter_code if current_assignment else ""
        lang = current_assignment.language if current_assignment else room.default_language

        participant = Participant(
            room_id=room.id,
            display_name=payload.display_name.strip(),
            session_token=generate_token("hr_s"),
            is_online=True,
            last_run_status="idle",
        )
        db.add(participant)
        db.flush()

        snapshot = CodeSnapshot(
            room_id=room.id,
            participant_id=participant.id,
            assignment_id=current_assignment.id if current_assignment else None,
            language=lang,
            content=starter,
            revision=0,
            last_editor_role="student",
        )
        db.add(snapshot)
        db.commit()
        db.refresh(participant)
        db.refresh(snapshot)
        return participant, snapshot

    def get_room_overview(
        self, db: Session, room: Room, include_participants: bool
    ) -> RoomOverviewResponse:
        current = self.get_current_assignment(db, room.id)
        current_out = (
            AssignmentOut(
                id=current.id,
                title=current.title,
                prompt_markdown=current.prompt_markdown,
                starter_code=current.starter_code,
                language=current.language,
                is_current=current.is_current,
                created_at=current.created_at,
            )
            if current
            else None
        )

        participants_out: list[ParticipantSummaryOut] = []
        if include_participants:
            rows = db.scalars(
                select(Participant)
                .where(Participant.room_id == room.id)
                .order_by(Participant.is_online.desc(), Participant.joined_at.asc())
            ).all()
            participants_out = [
                ParticipantSummaryOut(
                    id=p.id,
                    display_name=p.display_name,
                    is_online=p.is_online,
                    last_run_status=p.last_run_status,
                    last_active_at=p.last_active_at,
                )
                for p in rows
            ]

        return RoomOverviewResponse(
            room_code=room.room_code,
            title=room.title,
            teacher_name=room.teacher_name,
            default_language=room.default_language,
            ai_enabled=room.ai_enabled,
            is_active=room.is_active,
            current_assignment=current_out,
            participants=participants_out,
        )

    def upsert_code_snapshot(
        self,
        db: Session,
        *,
        room_id: str,
        participant_id: str,
        content: str,
        revision: int,
        language: str,
        editor_role: str,
    ) -> CodeSnapshot:
        snap = db.scalar(
            select(CodeSnapshot).where(CodeSnapshot.participant_id == participant_id)
        )
        if not snap:
            snap = CodeSnapshot(
                room_id=room_id,
                participant_id=participant_id,
                language=language,
                content=content,
                revision=revision,
                last_editor_role=editor_role,
            )
            db.add(snap)
        else:
            if revision >= snap.revision:
                snap.content = content
                snap.revision = revision
                snap.language = language
                snap.last_editor_role = editor_role
                snap.updated_at = _utc_now()

        db.execute(
            update(Participant)
            .where(Participant.id == participant_id)
            .values(last_active_at=_utc_now())
        )
        db.commit()
        db.refresh(snap)
        return snap

    def record_execution(
        self,
        db: Session,
        *,
        room_id: str,
        participant_id: str,
        result: ExecutionResult,
        stdin: str = "",
    ) -> ExecutionLog:
        status = "timeout" if result.timed_out else ("success" if result.exit_code == 0 else "error")
        log = ExecutionLog(
            room_id=room_id,
            participant_id=participant_id,
            engine=result.engine,
            language=result.language,
            stdin_input=stdin[:4096],
            stdout_output=result.stdout[:8000],
            stderr_output=result.stderr[:8000],
            exit_code=result.exit_code,
            runtime_ms=result.runtime_ms,
        )
        db.add(log)
        db.execute(
            update(Participant)
            .where(Participant.id == participant_id)
            .values(last_run_status=status, last_active_at=_utc_now())
        )
        db.commit()
        db.refresh(log)
        return log


room_service = RoomService()
