from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy import delete, select, update

from app.core.database import SessionLocal
from app.models.entities import Participant, Room
from app.schemas.dto import ExecutionResult
from app.services.room_service import room_service
from app.ws.hub import room_hub

ws_router = APIRouter()


@ws_router.websocket("/ws/rooms/{room_code}")
async def classroom_websocket(
    websocket: WebSocket,
    room_code: str,
    role: str = "student",
    token: str = "",
    participant_id: str = "",
) -> None:
    code = room_code.strip().upper()
    db = SessionLocal()
    try:
        room = db.scalar(select(Room).where(Room.room_code == code))
        if not room:
            await websocket.close(code=4404)
            return

        if role == "teacher":
            if token != room.teacher_token:
                await websocket.close(code=4403)
                return
            await room_hub.connect_teacher(code, websocket)
            overview = room_service.get_room_overview(db, room, include_participants=True)
            bstate = room_hub.get_broadcast_state(code)
            await websocket.send_json(
                {
                    "type": "room_state",
                    "ai_enabled": room.ai_enabled,
                    "broadcast_mode": bstate["mode"],
                    "participants": [p.model_dump(mode="json") for p in overview.participants],
                }
            )
            await _handle_teacher_loop(websocket, code, room.id)

        elif role == "student":
            participant = db.scalar(
                select(Participant).where(
                    Participant.id == participant_id,
                    Participant.room_id == room.id,
                    Participant.session_token == token,
                )
            )
            if not participant:
                await websocket.close(code=4403)
                return

            await room_hub.connect_student(code, participant.id, websocket)
            db.execute(
                update(Participant)
                .where(Participant.id == participant.id)
                .values(is_online=True)
            )
            db.commit()

            bstate = room_hub.get_broadcast_state(code)
            if bstate["mode"] != "off":
                await websocket.send_json(
                    {
                        "type": "broadcast_mode_updated",
                        "mode": bstate["mode"],
                        "content": bstate["content"],
                        "language": bstate["language"],
                        "revision": bstate["revision"],
                        "teacher_name": bstate["teacher_name"],
                    }
                )

            await room_hub.send_to_teachers(
                code,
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
            await _handle_student_loop(websocket, code, room.id, participant.id)
        else:
            await websocket.close(code=4400)
    except WebSocketDisconnect:
        pass
    finally:
        if role == "teacher":
            room_hub.disconnect_teacher(code, websocket)
        elif role == "student" and participant_id:
            still_exists = db.scalar(
                select(Participant.id).where(Participant.id == participant_id)
            )
            if still_exists:
                cached = room_hub.get_cached_code(code, participant_id)
                if cached:
                    room_obj = db.scalar(select(Room).where(Room.room_code == code))
                    if room_obj:
                        room_service.upsert_code_snapshot(
                            db,
                            room_id=room_obj.id,
                            participant_id=participant_id,
                            content=str(cached.get("content", "")),
                            revision=int(cached.get("revision", 0)),
                            language=str(cached.get("language", "python")),
                            editor_role=str(cached.get("last_editor_role", "student")),
                        )
                room_hub.disconnect_student(code, participant_id)
                db.execute(
                    update(Participant)
                    .where(Participant.id == participant_id)
                    .values(is_online=False)
                )
                db.commit()
                await room_hub.send_to_teachers(
                    code,
                    {"type": "participant_left", "participant_id": participant_id},
                )
            else:
                room_hub.disconnect_student(code, participant_id)
        db.close()


async def _handle_teacher_loop(websocket: WebSocket, room_code: str, room_id: str) -> None:
    while True:
        msg = await websocket.receive_json()
        msg_type = msg.get("type")

        if msg_type == "ping":
            await websocket.send_json({"type": "pong"})

        elif msg_type == "teacher_focus_student":
            pid = msg.get("participant_id")
            cached = room_hub.set_teacher_focus(room_code, websocket, pid)
            if pid and cached:
                await websocket.send_json(
                    {
                        "type": "student_code_update",
                        "participant_id": pid,
                        "content": cached.get("content", ""),
                        "revision": cached.get("revision", 0),
                        "language": cached.get("language", "python"),
                    }
                )

        elif msg_type == "set_broadcast_mode":
            mode = str(msg.get("mode", "off"))
            if mode not in ("off", "sync", "lock"):
                continue
            content = msg.get("content")
            language = msg.get("language")
            teacher_name = str(msg.get("teacher_name") or "Giáo viên")
            prev = room_hub.get_broadcast_state(room_code)
            next_rev = prev["revision"] + (1 if content is not None else 0)
            bstate = room_hub.set_broadcast_state(
                room_code,
                mode=mode,
                content=str(content) if content is not None else None,
                language=str(language) if language is not None else None,
                revision=next_rev,
                teacher_name=teacher_name,
            )
            await room_hub.broadcast_room(
                room_code,
                {
                    "type": "broadcast_mode_updated",
                    "mode": bstate["mode"],
                    "content": bstate["content"] if mode != "off" else None,
                    "language": bstate["language"],
                    "revision": bstate["revision"],
                    "teacher_name": bstate["teacher_name"],
                },
            )

        elif msg_type == "teacher_broadcast_content":
            bstate = room_hub.get_broadcast_state(room_code)
            if bstate["mode"] == "off":
                continue
            content = str(msg.get("content", ""))
            language = str(msg.get("language") or bstate["language"] or "python")
            teacher_name = str(msg.get("teacher_name") or bstate["teacher_name"] or "Giáo viên")
            next_rev = bstate["revision"] + 1
            room_hub.set_broadcast_state(
                room_code,
                content=content,
                language=language,
                revision=next_rev,
                teacher_name=teacher_name,
            )
            await room_hub.broadcast_to_students(
                room_code,
                {
                    "type": "teacher_broadcast_sync",
                    "mode": bstate["mode"],
                    "content": content,
                    "language": language,
                    "revision": next_rev,
                    "cursor": msg.get("cursor"),
                    "highlight_line": msg.get("highlight_line"),
                    "teacher_name": teacher_name,
                },
            )

        elif msg_type == "teacher_broadcast_run":
            bstate = room_hub.get_broadcast_state(room_code)
            if bstate["mode"] == "off":
                continue
            content = str(msg.get("content", ""))
            stdin_text = str(msg.get("stdin", ""))
            language = str(msg.get("language") or bstate["language"] or "python")
            teacher_name = str(msg.get("teacher_name") or bstate["teacher_name"] or "Giáo viên")
            await room_hub.broadcast_to_students(
                room_code,
                {
                    "type": "teacher_broadcast_run",
                    "mode": bstate["mode"],
                    "content": content,
                    "stdin": stdin_text,
                    "language": language,
                    "teacher_name": teacher_name,
                },
            )

        elif msg_type == "teacher_edit":
            pid = msg.get("participant_id")
            content = str(msg.get("content", ""))
            revision = int(msg.get("revision", 0))
            language = str(msg.get("language", "python"))
            bstate = room_hub.get_broadcast_state(room_code)

            if pid:
                room_hub.cache_code(
                    room_code,
                    pid,
                    {
                        "content": content,
                        "revision": revision,
                        "language": language,
                        "last_editor_role": "teacher",
                    },
                )
                await room_hub.send_to_student(
                    room_code,
                    pid,
                    {
                        "type": "code_sync_from_teacher",
                        "content": content,
                        "revision": revision,
                        "cursor": msg.get("cursor"),
                        "highlight_line": msg.get("highlight_line"),
                    },
                )
                with SessionLocal() as db:
                    room_service.upsert_code_snapshot(
                        db,
                        room_id=room_id,
                        participant_id=pid,
                        content=content,
                        revision=revision,
                        language=language,
                        editor_role="teacher",
                    )

            if bstate["mode"] in ("sync", "lock"):
                next_rev = bstate["revision"] + 1
                room_hub.set_broadcast_state(
                    room_code,
                    content=content,
                    language=language,
                    revision=next_rev,
                )
                await room_hub.broadcast_to_students(
                    room_code,
                    {
                        "type": "teacher_broadcast_sync",
                        "mode": bstate["mode"],
                        "content": content,
                        "language": language,
                        "revision": next_rev,
                        "cursor": msg.get("cursor"),
                        "highlight_line": msg.get("highlight_line"),
                        "teacher_name": bstate["teacher_name"],
                    },
                )

        elif msg_type == "teacher_cursor":
            pid = msg.get("participant_id")
            bstate = room_hub.get_broadcast_state(room_code)
            is_broadcast = bool(msg.get("broadcast")) or bstate["mode"] in ("sync", "lock")
            payload = {
                "type": "teacher_cursor_sync",
                "mode": str(msg.get("mode", "canvas")),
                "x_mm": msg.get("x_mm"),
                "y_mm": msg.get("y_mm"),
                "ui_target": msg.get("ui_target"),
                "studio_x": msg.get("studio_x"),
                "studio_y": msg.get("studio_y"),
                "line": msg.get("line"),
                "column": msg.get("column"),
                "active": bool(msg.get("active", True)),
                "clicking": bool(msg.get("clicking", False)),
                "tool": str(msg.get("tool", "select")),
                "action": str(msg.get("action", "")),
                "teacher_name": str(msg.get("teacher_name", "Giáo viên")),
            }
            if is_broadcast:
                await room_hub.broadcast_to_students(room_code, payload)
            elif pid:
                await room_hub.send_to_student(room_code, pid, payload)

        elif msg_type == "kick_participant":
            pid = msg.get("participant_id")
            if not pid:
                continue
            reason = str(msg.get("reason") or "Giáo viên đã mời bạn ra khỏi phòng học.")
            with SessionLocal() as db:
                db.execute(
                    delete(Participant).where(
                        Participant.id == pid,
                        Participant.room_id == room_id,
                    )
                )
                db.commit()
            await room_hub.kick_student(room_code, pid, reason=reason)
            await room_hub.send_to_teachers(
                room_code,
                {"type": "participant_kicked", "participant_id": pid},
            )


async def _handle_student_loop(
    websocket: WebSocket, room_code: str, room_id: str, participant_id: str
) -> None:
    while True:
        msg = await websocket.receive_json()
        msg_type = msg.get("type")

        if msg_type == "ping":
            await websocket.send_json({"type": "pong"})

        elif msg_type == "code_change":
            if room_hub.get_broadcast_state(room_code)["mode"] == "lock":
                continue
            content = str(msg.get("content", ""))
            revision = int(msg.get("revision", 0))
            language = str(msg.get("language", "python"))

            room_hub.cache_code(
                room_code,
                participant_id,
                {
                    "content": content,
                    "revision": revision,
                    "language": language,
                    "last_editor_role": "student",
                },
            )
            await room_hub.send_to_teachers(
                room_code,
                {
                    "type": "student_code_update",
                    "participant_id": participant_id,
                    "content": content,
                    "revision": revision,
                    "cursor": msg.get("cursor"),
                    "language": language,
                },
                only_focused_on=participant_id,
            )
            if revision % 5 == 0:
                with SessionLocal() as db:
                    room_service.upsert_code_snapshot(
                        db,
                        room_id=room_id,
                        participant_id=participant_id,
                        content=content,
                        revision=revision,
                        language=language,
                        editor_role="student",
                    )

        elif msg_type == "raise_hand":
            await room_hub.send_to_teachers(
                room_code,
                {
                    "type": "student_raised_hand",
                    "participant_id": participant_id,
                    "raised": bool(msg.get("raised", False)),
                },
            )

        elif msg_type == "execution_result":
            result = ExecutionResult(
                engine=str(msg.get("engine", "pyodide")),
                language=str(msg.get("language", "python")),
                stdout=str(msg.get("stdout", "")),
                stderr=str(msg.get("stderr", "")),
                exit_code=int(msg.get("exit_code", 0)),
                runtime_ms=int(msg.get("runtime_ms", 0)),
                timed_out=bool(msg.get("timed_out", False)),
            )
            status = "timeout" if result.timed_out else ("success" if result.exit_code == 0 else "error")
            cached = room_hub.get_cached_code(room_code, participant_id)
            with SessionLocal() as db:
                if cached:
                    room_service.upsert_code_snapshot(
                        db,
                        room_id=room_id,
                        participant_id=participant_id,
                        content=str(cached.get("content", "")),
                        revision=int(cached.get("revision", 0)),
                        language=str(cached.get("language", result.language)),
                        editor_role=str(cached.get("last_editor_role", "student")),
                    )
                room_service.record_execution(
                    db,
                    room_id=room_id,
                    participant_id=participant_id,
                    result=result,
                )
            await room_hub.send_to_teachers(
                room_code,
                {
                    "type": "student_execution_result",
                    "participant_id": participant_id,
                    "status": status,
                    "stdout": result.stdout,
                    "stderr": result.stderr,
                    "exit_code": result.exit_code,
                    "runtime_ms": result.runtime_ms,
                },
            )
