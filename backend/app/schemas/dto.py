from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

SupportedLanguage = Literal["python", "cpp", "javascript", "java", "inkscape"]


class RoomCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=160)
    teacher_name: str = Field(..., min_length=1, max_length=80)
    default_language: SupportedLanguage = "python"
    ai_enabled: bool = True


class RoomCreateResponse(BaseModel):
    id: str
    room_code: str
    title: str
    teacher_name: str
    teacher_token: str
    default_language: str
    ai_enabled: bool
    is_active: bool
    created_at: datetime


class RoomSettingsUpdateRequest(BaseModel):
    ai_enabled: bool | None = None
    default_language: SupportedLanguage | None = None
    is_active: bool | None = None


class AssignmentCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    prompt_markdown: str = Field(..., min_length=1, max_length=10000)
    starter_code: str = Field(default="", max_length=32768)
    language: SupportedLanguage = "python"
    push_starter_to_students: bool = True


class AssignmentOut(BaseModel):
    id: str
    title: str
    prompt_markdown: str
    starter_code: str
    language: str
    is_current: bool
    created_at: datetime


class ParticipantSummaryOut(BaseModel):
    id: str
    display_name: str
    is_online: bool
    last_run_status: str
    last_active_at: datetime


class RoomOverviewResponse(BaseModel):
    room_code: str
    title: str
    teacher_name: str
    default_language: str
    ai_enabled: bool
    is_active: bool
    current_assignment: AssignmentOut | None = None
    participants: list[ParticipantSummaryOut] = []


class JoinRoomRequest(BaseModel):
    display_name: str = Field(..., min_length=1, max_length=80)


class SnapshotOut(BaseModel):
    content: str
    revision: int
    language: str
    last_editor_role: str = "student"


class JoinRoomResponse(BaseModel):
    participant_id: str
    session_token: str
    room_code: str
    display_name: str
    room: dict
    current_assignment: AssignmentOut | None = None
    snapshot: SnapshotOut


class ExecutionRequest(BaseModel):
    room_code: str | None = None
    participant_id: str | None = None
    language: SupportedLanguage = "python"
    code: str = Field(..., max_length=32768)
    stdin: str = Field(default="", max_length=8192)


class ExecutionResult(BaseModel):
    engine: str
    language: str
    stdout: str
    stderr: str
    exit_code: int
    runtime_ms: int
    timed_out: bool = False


class AIHintRequest(BaseModel):
    room_code: str
    participant_id: str
    language: SupportedLanguage = "python"
    code: str = Field(..., max_length=16384)
    stderr: str = Field(default="", max_length=4096)
    question: str = Field(default="", max_length=1000)


class AIHintResponse(BaseModel):
    hint: str
    model_used: str
    remaining_cooldown_seconds: int
