from collections import deque
from dataclasses import dataclass, field
from typing import Any
from fastapi import WebSocket


@dataclass
class RoomMemoryState:
    """In-memory O(1) connection & live-code index for one classroom."""

    students: dict[str, WebSocket] = field(default_factory=dict)
    teachers: set[WebSocket] = field(default_factory=set)
    teacher_focus: dict[WebSocket, str | None] = field(default_factory=dict)
    latest_code: dict[str, dict[str, Any]] = field(default_factory=dict)
    recent_events: deque[dict[str, Any]] = field(default_factory=lambda: deque(maxlen=20))
    broadcast_mode: str = "off"  # "off" | "sync" | "lock"
    broadcast_content: str | None = None
    broadcast_language: str | None = None
    broadcast_revision: int = 0
    broadcast_teacher_name: str = "Giáo viên"

    @property
    def is_empty(self) -> bool:
        return not self.students and not self.teachers


class RoomHub:
    """O(1) WebSocket hub routing live student code & teacher direct edits."""

    def __init__(self) -> None:
        self._rooms: dict[str, RoomMemoryState] = {}

    def _get_or_create_room(self, room_code: str) -> RoomMemoryState:
        code = room_code.upper()
        if code not in self._rooms:
            self._rooms[code] = RoomMemoryState()
        return self._rooms[code]

    def _cleanup_if_empty(self, room_code: str) -> None:
        code = room_code.upper()
        state = self._rooms.get(code)
        if state and state.is_empty:
            self._rooms.pop(code, None)

    @property
    def active_room_count(self) -> int:
        return len(self._rooms)

    async def connect_teacher(self, room_code: str, ws: WebSocket) -> None:
        await ws.accept()
        room = self._get_or_create_room(room_code)
        room.teachers.add(ws)
        room.teacher_focus[ws] = None

    def disconnect_teacher(self, room_code: str, ws: WebSocket) -> None:
        room = self._rooms.get(room_code.upper())
        if not room:
            return
        room.teachers.discard(ws)
        room.teacher_focus.pop(ws, None)
        self._cleanup_if_empty(room_code)

    async def connect_student(self, room_code: str, participant_id: str, ws: WebSocket) -> None:
        await ws.accept()
        room = self._get_or_create_room(room_code)
        room.students[participant_id] = ws

    def disconnect_student(self, room_code: str, participant_id: str) -> None:
        room = self._rooms.get(room_code.upper())
        if not room:
            return
        room.students.pop(participant_id, None)
        self._cleanup_if_empty(room_code)

    def set_teacher_focus(self, room_code: str, ws: WebSocket, participant_id: str | None) -> dict[str, Any] | None:
        room = self._rooms.get(room_code.upper())
        if not room:
            return None
        room.teacher_focus[ws] = participant_id
        if participant_id:
            return room.latest_code.get(participant_id)
        return None

    def cache_code(self, room_code: str, participant_id: str, snapshot: dict[str, Any]) -> None:
        room = self._get_or_create_room(room_code)
        room.latest_code[participant_id] = snapshot

    def get_cached_code(self, room_code: str, participant_id: str) -> dict[str, Any] | None:
        room = self._rooms.get(room_code.upper())
        if not room:
            return None
        return room.latest_code.get(participant_id)

    async def _safe_send(self, ws: WebSocket, payload: dict[str, Any]) -> bool:
        try:
            await ws.send_json(payload)
            return True
        except Exception:
            return False

    async def send_to_teachers(
        self,
        room_code: str,
        payload: dict[str, Any],
        *,
        only_focused_on: str | None = None,
    ) -> None:
        room = self._rooms.get(room_code.upper())
        if not room or not room.teachers:
            return
        stale: list[WebSocket] = []
        for teacher_ws in list(room.teachers):
            if only_focused_on is not None and room.teacher_focus.get(teacher_ws) != only_focused_on:
                continue
            ok = await self._safe_send(teacher_ws, payload)
            if not ok:
                stale.append(teacher_ws)
        for dead_ws in stale:
            self.disconnect_teacher(room_code, dead_ws)

    async def send_to_student(self, room_code: str, participant_id: str, payload: dict[str, Any]) -> bool:
        room = self._rooms.get(room_code.upper())
        if not room:
            return False
        student_ws = room.students.get(participant_id)
        if not student_ws:
            return False
        ok = await self._safe_send(student_ws, payload)
        if not ok:
            self.disconnect_student(room_code, participant_id)
        return ok

    async def kick_student(self, room_code: str, participant_id: str, reason: str = "Giáo viên đã mời bạn ra khỏi phòng học.") -> bool:
        room = self._rooms.get(room_code.upper())
        if not room:
            return False
        room.latest_code.pop(participant_id, None)
        for tws, focused in list(room.teacher_focus.items()):
            if focused == participant_id:
                room.teacher_focus[tws] = None
        student_ws = room.students.pop(participant_id, None)
        if student_ws:
            await self._safe_send(student_ws, {"type": "kicked", "reason": reason})
            try:
                await student_ws.close(code=4003)
            except Exception:
                pass
        self._cleanup_if_empty(room_code)
        return student_ws is not None

    def get_broadcast_state(self, room_code: str) -> dict[str, Any]:
        room = self._rooms.get(room_code.upper())
        if not room:
            return {
                "mode": "off",
                "content": None,
                "language": None,
                "revision": 0,
                "teacher_name": "Giáo viên",
            }
        return {
            "mode": room.broadcast_mode,
            "content": room.broadcast_content,
            "language": room.broadcast_language,
            "revision": room.broadcast_revision,
            "teacher_name": room.broadcast_teacher_name,
        }

    def set_broadcast_state(
        self,
        room_code: str,
        *,
        mode: str | None = None,
        content: str | None = None,
        language: str | None = None,
        revision: int | None = None,
        teacher_name: str | None = None,
    ) -> dict[str, Any]:
        room = self._get_or_create_room(room_code)
        if mode in ("off", "sync", "lock"):
            room.broadcast_mode = mode
        if content is not None:
            room.broadcast_content = content
        if language is not None:
            room.broadcast_language = language
        if revision is not None:
            room.broadcast_revision = revision
        if teacher_name:
            room.broadcast_teacher_name = teacher_name
        return self.get_broadcast_state(room_code)

    async def broadcast_to_students(self, room_code: str, payload: dict[str, Any]) -> None:
        room = self._rooms.get(room_code.upper())
        if not room:
            return
        for pid in list(room.students.keys()):
            await self.send_to_student(room_code, pid, payload)

    async def broadcast_room(self, room_code: str, payload: dict[str, Any]) -> None:
        room = self._rooms.get(room_code.upper())
        if not room:
            return
        await self.send_to_teachers(room_code, payload)
        for pid in list(room.students.keys()):
            await self.send_to_student(room_code, pid, payload)


room_hub = RoomHub()
