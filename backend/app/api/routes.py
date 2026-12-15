from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.models.entities import AIHintLog, CodeSnapshot, ExecutionLog, Participant, Room
from app.schemas.dto import (
    AIHintRequest,
    AIHintResponse,
    AssignmentCreateRequest,
    AssignmentOut,
    ExecutionRequest,
    ExecutionResult,
    JoinRoomRequest,
    JoinRoomResponse,
    RoomCreateRequest,
    RoomCreateResponse,
    RoomOverviewResponse,
    RoomSettingsUpdateRequest,
    SnapshotOut,
)
from app.services.ai_service import ai_hint_service
from app.services.compiler_service import compiler_service
from app.services.room_service import room_service
from app.ws.hub import room_hub

router = APIRouter(prefix="/api/v1", tags=["HuyRoom API"])


@router.get("/health")
def health_check() -> dict:
    settings = get_settings()
    return {
        "status": "ok",
        "app": settings.app_name,
        "database": "sqlite" if settings.is_sqlite else "postgresql",
        "active_rooms_in_memory": room_hub.active_room_count,
    }


@router.post("/rooms", response_model=RoomCreateResponse, status_code=201)
def create_room(payload: RoomCreateRequest, db: Session = Depends(get_db)) -> RoomCreateResponse:
    room = room_service.create_room(db, payload)
    return RoomCreateResponse(
        id=room.id,
        room_code=room.room_code,
        title=room.title,
        teacher_name=room.teacher_name,
        teacher_token=room.teacher_token,
        default_language=room.default_language,
        ai_enabled=room.ai_enabled,
        is_active=room.is_active,
        created_at=room.created_at,
    )


@router.get("/rooms/{room_code}", response_model=RoomOverviewResponse)
def get_room_overview(
    room_code: str,
    x_teacher_token: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> RoomOverviewResponse:
    room = room_service.get_room_by_code(db, room_code)
    is_teacher = bool(x_teacher_token and x_teacher_token == room.teacher_token)
    return room_service.get_room_overview(db, room, include_participants=is_teacher)


@router.patch("/rooms/{room_code}/settings", response_model=RoomOverviewResponse)
async def update_room_settings(
    room_code: str,
    payload: RoomSettingsUpdateRequest,
    x_teacher_token: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> RoomOverviewResponse:
    room = room_service.get_room_by_code(db, room_code)
    room_service.verify_teacher(room, x_teacher_token)
    updated = room_service.update_room_settings(db, room, payload)
    await room_hub.broadcast_room(
        updated.room_code,
        {
            "type": "room_settings_updated",
            "ai_enabled": updated.ai_enabled,
            "default_language": updated.default_language,
            "is_active": updated.is_active,
        },
    )
    return room_service.get_room_overview(db, updated, include_participants=True)


@router.post("/rooms/{room_code}/assignments", response_model=AssignmentOut, status_code=201)
async def publish_assignment(
    room_code: str,
    payload: AssignmentCreateRequest,
    x_teacher_token: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> AssignmentOut:
    room = room_service.get_room_by_code(db, room_code)
    room_service.verify_teacher(room, x_teacher_token)
    assignment = room_service.create_assignment(db, room, payload)
    out = AssignmentOut(
        id=assignment.id,
        title=assignment.title,
        prompt_markdown=assignment.prompt_markdown,
        starter_code=assignment.starter_code,
        language=assignment.language,
        is_current=assignment.is_current,
        created_at=assignment.created_at,
    )
    await room_hub.broadcast_room(
        room.room_code,
        {
            "type": "assignment_published",
            "assignment": out.model_dump(mode="json"),
            "push_starter_to_students": payload.push_starter_to_students,
        },
    )
    return out


@router.post("/rooms/{room_code}/join", response_model=JoinRoomResponse, status_code=201)
async def join_room(
    room_code: str,
    payload: JoinRoomRequest,
    db: Session = Depends(get_db),
) -> JoinRoomResponse:
    room = room_service.get_room_by_code(db, room_code)
    participant, snapshot = room_service.join_room(db, room, payload)
    current = room_service.get_current_assignment(db, room.id)
    room_hub.cache_code(
        room.room_code,
        participant.id,
        {
            "content": snapshot.content,
            "revision": snapshot.revision,
            "language": snapshot.language,
            "last_editor_role": snapshot.last_editor_role,
        },
    )
    await room_hub.send_to_teachers(
        room.room_code,
        {
            "type": "participant_joined",
            "participant": {
                "id": participant.id,
                "display_name": participant.display_name,
                "is_online": True,
                "last_run_status": participant.last_run_status,
            },
        },
    )
    return JoinRoomResponse(
        participant_id=participant.id,
        session_token=participant.session_token,
        room_code=room.room_code,
        display_name=participant.display_name,
        room={
            "title": room.title,
            "teacher_name": room.teacher_name,
            "default_language": room.default_language,
            "ai_enabled": room.ai_enabled,
        },
        current_assignment=(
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
        ),
        snapshot=SnapshotOut(
            content=snapshot.content,
            revision=snapshot.revision,
            language=snapshot.language,
            last_editor_role=snapshot.last_editor_role,
        ),
    )


@router.get("/rooms/{room_code}/me", response_model=JoinRoomResponse)
def get_student_session_state(
    room_code: str,
    x_session_token: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> JoinRoomResponse:
    room = room_service.get_room_by_code(db, room_code)
    if not x_session_token:
        raise HTTPException(status_code=403, detail="Thiếu mã phiên học sinh.")
    participant = db.scalar(
        select(Participant).where(
            Participant.room_id == room.id,
            Participant.session_token == x_session_token,
        )
    )
    if not participant:
        raise HTTPException(status_code=404, detail="Phiên học sinh không tồn tại.")

    current = room_service.get_current_assignment(db, room.id)
    snap = db.scalar(select(CodeSnapshot).where(CodeSnapshot.participant_id == participant.id))
    cached = room_hub.get_cached_code(room.room_code, participant.id)
    db_revision = snap.revision if snap else 0

    if cached and int(cached.get("revision", 0)) >= db_revision:
        content = str(cached.get("content", ""))
        revision = int(cached.get("revision", db_revision))
        language = str(cached.get("language", snap.language if snap else room.default_language))
        last_editor_role = str(cached.get("last_editor_role", snap.last_editor_role if snap else "student"))
    else:
        content = snap.content if snap else ""
        revision = db_revision
        language = snap.language if snap else room.default_language
        last_editor_role = snap.last_editor_role if snap else "student"

    return JoinRoomResponse(
        participant_id=participant.id,
        session_token=participant.session_token,
        room_code=room.room_code,
        display_name=participant.display_name,
        room={
            "title": room.title,
            "teacher_name": room.teacher_name,
            "default_language": room.default_language,
            "ai_enabled": room.ai_enabled,
        },
        current_assignment=(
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
        ),
        snapshot=SnapshotOut(
            content=content,
            revision=revision,
            language=language,
            last_editor_role=last_editor_role,
        ),
    )


@router.get("/rooms/{room_code}/participants/{participant_id}/snapshot")
def get_participant_snapshot(
    room_code: str,
    participant_id: str,
    x_teacher_token: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict:
    room = room_service.get_room_by_code(db, room_code)
    room_service.verify_teacher(room, x_teacher_token)
    participant = db.scalar(
        select(Participant).where(Participant.id == participant_id, Participant.room_id == room.id)
    )
    if not participant:
        raise HTTPException(status_code=404, detail="Không tìm thấy học sinh này.")

    snap = db.scalar(select(CodeSnapshot).where(CodeSnapshot.participant_id == participant.id))
    cached = room_hub.get_cached_code(room.room_code, participant.id)
    db_revision = snap.revision if snap else 0
    if cached and int(cached.get("revision", 0)) >= db_revision:
        content = str(cached.get("content", ""))
        revision = int(cached.get("revision", db_revision))
        language = str(cached.get("language", snap.language if snap else room.default_language))
        last_editor_role = str(cached.get("last_editor_role", snap.last_editor_role if snap else "student"))
    else:
        content = snap.content if snap else ""
        revision = db_revision
        language = snap.language if snap else room.default_language
        last_editor_role = snap.last_editor_role if snap else "student"

    logs = db.scalars(
        select(ExecutionLog)
        .where(ExecutionLog.participant_id == participant.id)
        .order_by(ExecutionLog.created_at.desc())
        .limit(5)
    ).all()
    hint_logs = db.scalars(
        select(AIHintLog)
        .where(AIHintLog.participant_id == participant.id)
        .order_by(AIHintLog.created_at.desc())
        .limit(5)
    ).all()

    return {
        "participant_id": participant.id,
        "display_name": participant.display_name,
        "is_online": participant.is_online,
        "language": language,
        "content": content,
        "revision": revision,
        "last_editor_role": last_editor_role,
        "recent_executions": [
            {
                "engine": item.engine,
                "stdout": item.stdout_output,
                "stderr": item.stderr_output,
                "exit_code": item.exit_code,
                "runtime_ms": item.runtime_ms,
                "created_at": item.created_at.isoformat(),
            }
            for item in logs
        ],
        "recent_ai_hints": [
            {
                "hint_response": item.hint_response,
                "model_used": item.model_used,
                "created_at": item.created_at.isoformat(),
            }
            for item in hint_logs
        ],
    }


@router.post("/execute", response_model=ExecutionResult)
async def execute_code(
    payload: ExecutionRequest,
    db: Session = Depends(get_db),
) -> ExecutionResult:
    result = await compiler_service.execute(payload)

    if payload.room_code and payload.participant_id:
        room = db.scalar(select(Room).where(Room.room_code == payload.room_code.upper()))
        if room:
            room_service.record_execution(
                db,
                room_id=room.id,
                participant_id=payload.participant_id,
                result=result,
                stdin=payload.stdin,
            )
            status = "timeout" if result.timed_out else ("success" if result.exit_code == 0 else "error")
            await room_hub.send_to_teachers(
                room.room_code,
                {
                    "type": "student_execution_result",
                    "participant_id": payload.participant_id,
                    "status": status,
                    "stdout": result.stdout,
                    "stderr": result.stderr,
                    "exit_code": result.exit_code,
                    "runtime_ms": result.runtime_ms,
                },
            )
    return result


@router.post("/ai/hint", response_model=AIHintResponse)
async def request_ai_hint(
    payload: AIHintRequest,
    db: Session = Depends(get_db),
) -> AIHintResponse:
    settings = get_settings()
    room = room_service.get_room_by_code(db, payload.room_code)
    if not room.ai_enabled:
        raise HTTPException(status_code=403, detail="Giáo viên đã tắt trợ lý AI cho phòng học này.")

    participant = db.scalar(
        select(Participant).where(
            Participant.id == payload.participant_id, Participant.room_id == room.id
        )
    )
    if not participant:
        raise HTTPException(status_code=404, detail="Phiên học sinh không hợp lệ.")

    current = room_service.get_current_assignment(db, room.id)
    hint_text, model_used = await ai_hint_service.generate_hint(
        participant_id=participant.id,
        language=payload.language,
        assignment_prompt=current.prompt_markdown if current else "",
        code=payload.code,
        stderr=payload.stderr,
        question=payload.question,
    )

    log = AIHintLog(
        room_id=room.id,
        participant_id=participant.id,
        code_excerpt=payload.code[:8000],
        error_message=payload.stderr[:2000],
        hint_response=hint_text,
        model_used=model_used,
    )
    db.add(log)
    db.commit()

    await room_hub.send_to_teachers(
        room.room_code,
        {
            "type": "student_used_ai_hint",
            "participant_id": participant.id,
            "display_name": participant.display_name,
        },
    )

    return AIHintResponse(
        hint=hint_text,
        model_used=model_used,
        remaining_cooldown_seconds=settings.ai_hint_rate_limit_seconds,
    )
