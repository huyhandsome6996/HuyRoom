import os
import sys
import tempfile
from pathlib import Path

# Use an isolated temporary SQLite database before importing app modules
_tmp_dir = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = f"sqlite:///{Path(_tmp_dir.name) / 'test_huyroom.db'}"
os.environ["AI_API_KEY"] = ""  # Use deterministic offline Socratic fallback in E2E tests

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient

from app.core.database import engine
from app.main import app


def test_full_e2e_classroom_flow() -> None:
    with TestClient(app) as client:
        # 1. Health Check
        health = client.get("/api/v1/health")
        assert health.status_code == 200, health.text
        health_data = health.json()
        assert health_data["status"] == "ok"
        assert health_data["app"] == "HuyRoom"

        # 2. Teacher creates a room
        room_resp = client.post(
            "/api/v1/rooms",
            json={
                "title": "Python Cơ bản — E2E Test",
                "teacher_name": "Thầy Huy",
                "default_language": "python",
                "ai_enabled": True,
            },
        )
        assert room_resp.status_code == 201, room_resp.text
        room = room_resp.json()
        room_code = room["room_code"]
        teacher_token = room["teacher_token"]
        assert len(room_code) == 6
        assert teacher_token.startswith("hr_t_")

        # 3. Two students join the room
        s1_resp = client.post(
            f"/api/v1/rooms/{room_code}/join",
            json={"display_name": "Minh Anh"},
        )
        s2_resp = client.post(
            f"/api/v1/rooms/{room_code}/join",
            json={"display_name": "Quốc Bảo"},
        )
        assert s1_resp.status_code == 201, s1_resp.text
        assert s2_resp.status_code == 201, s2_resp.text
        s1 = s1_resp.json()
        s2 = s2_resp.json()

        overview_resp = client.get(
            f"/api/v1/rooms/{room_code}",
            headers={"X-Teacher-Token": teacher_token},
        )
        assert overview_resp.status_code == 200, overview_resp.text
        overview = overview_resp.json()
        names = {p["display_name"] for p in overview["participants"]}
        assert names == {"Minh Anh", "Quốc Bảo"}

        # 4 & 5. Parallel WebSocket Teacher + Student 1
        teacher_ws_url = f"/ws/rooms/{room_code}?role=teacher&token={teacher_token}"
        student_ws_url = (
            f"/ws/rooms/{room_code}?role=student"
            f"&participant_id={s1['participant_id']}&token={s1['session_token']}"
        )

        with client.websocket_connect(teacher_ws_url) as ws_teacher:
            room_state = ws_teacher.receive_json()
            assert room_state["type"] == "room_state"
            assert len(room_state["participants"]) == 2

            with client.websocket_connect(student_ws_url) as ws_student:
                joined_evt = ws_teacher.receive_json()
                assert joined_evt["type"] == "participant_joined"
                assert joined_evt["participant"]["id"] == s1["participant_id"]

                # Teacher publishes a new assignment
                assign_resp = client.post(
                    f"/api/v1/rooms/{room_code}/assignments",
                    headers={"X-Teacher-Token": teacher_token},
                    json={
                        "title": "Bài 1: Tính tổng số chẵn",
                        "prompt_markdown": "Viết hàm tính tổng các số chẵn từ 1 đến n.",
                        "starter_code": "def tong_chan(n):\n    return 0\n",
                        "language": "python",
                        "push_starter_to_students": True,
                    },
                )
                assert assign_resp.status_code == 201, assign_resp.text

                # Both teacher and student receive assignment_published
                teacher_assign_evt = ws_teacher.receive_json()
                student_assign_evt = ws_student.receive_json()
                assert teacher_assign_evt["type"] == "assignment_published"
                assert student_assign_evt["type"] == "assignment_published"
                assert student_assign_evt["assignment"]["title"] == "Bài 1: Tính tổng số chẵn"

                # Teacher focuses on Student 1
                ws_teacher.send_json(
                    {
                        "type": "teacher_focus_student",
                        "participant_id": s1["participant_id"],
                    }
                )
                initial_code_evt = ws_teacher.receive_json()
                assert initial_code_evt["type"] == "student_code_update"

                # Student 1 sends code_change -> Teacher receives student_code_update
                ws_student.send_json(
                    {
                        "type": "code_change",
                        "content": "for i in range(10)\n    print(i)",
                        "revision": 1,
                        "cursor": {"line": 1, "column": 18},
                        "language": "python",
                    }
                )
                code_update_evt = ws_teacher.receive_json()
                assert code_update_evt["type"] == "student_code_update"
                assert code_update_evt["participant_id"] == s1["participant_id"]
                assert "for i in range(10)" in code_update_evt["content"]

                # Teacher sends teacher_edit -> Student 1 receives code_sync_from_teacher
                ws_teacher.send_json(
                    {
                        "type": "teacher_edit",
                        "participant_id": s1["participant_id"],
                        "content": "for i in range(10):\n    print(i)",
                        "revision": 2,
                        "highlight_line": 1,
                        "language": "python",
                    }
                )
                teacher_sync_evt = ws_student.receive_json()
                assert teacher_sync_evt["type"] == "code_sync_from_teacher"
                assert teacher_sync_evt["content"] == "for i in range(10):\n    print(i)"
                assert teacher_sync_evt["highlight_line"] == 1

                # Student 1 sends execution_result -> Teacher receives student_execution_result
                ws_student.send_json(
                    {
                        "type": "execution_result",
                        "engine": "pyodide",
                        "language": "python",
                        "stdout": "0\n1\n2",
                        "stderr": "",
                        "exit_code": 0,
                        "runtime_ms": 14,
                    }
                )
                exec_evt = ws_teacher.receive_json()
                assert exec_evt["type"] == "student_execution_result"
                assert exec_evt["status"] == "success"
                assert exec_evt["runtime_ms"] == 14

                # Student 1 raises hand -> Teacher receives student_raised_hand
                ws_student.send_json({"type": "raise_hand", "raised": True})
                hand_evt = ws_teacher.receive_json()
                assert hand_evt["type"] == "student_raised_hand"
                assert hand_evt["raised"] is True

                # 6. Student 1 requests AI Socratic Hint when AI is enabled
                hint_resp = client.post(
                    "/api/v1/ai/hint",
                    json={
                        "room_code": room_code,
                        "participant_id": s1["participant_id"],
                        "language": "python",
                        "code": "for i in range(10)\n    print(i)",
                        "stderr": "SyntaxError: expected ':'",
                    },
                )
                assert hint_resp.status_code == 200, hint_resp.text
                hint_data = hint_resp.json()
                assert "1." in hint_data["hint"]
                assert "2." in hint_data["hint"]
                assert "3." in hint_data["hint"]

                # Teacher receives student_used_ai_hint event
                ai_evt = ws_teacher.receive_json()
                assert ai_evt["type"] == "student_used_ai_hint"
                assert ai_evt["participant_id"] == s1["participant_id"]

                # Snapshot endpoint returns latest code, executions, and AI hints
                snap_resp = client.get(
                    f"/api/v1/rooms/{room_code}/participants/{s1['participant_id']}/snapshot",
                    headers={"X-Teacher-Token": teacher_token},
                )
                assert snap_resp.status_code == 200, snap_resp.text
                snap_data = snap_resp.json()
                assert snap_data["content"] == "for i in range(10):\n    print(i)"
                assert len(snap_data["recent_executions"]) == 1
                assert len(snap_data["recent_ai_hints"]) == 1

                # Teacher disables AI -> room_settings_updated broadcast realtime
                settings_resp = client.patch(
                    f"/api/v1/rooms/{room_code}/settings",
                    headers={"X-Teacher-Token": teacher_token},
                    json={"ai_enabled": False},
                )
                assert settings_resp.status_code == 200, settings_resp.text
                assert settings_resp.json()["ai_enabled"] is False

                teacher_settings_evt = ws_teacher.receive_json()
                student_settings_evt = ws_student.receive_json()
                assert teacher_settings_evt["type"] == "room_settings_updated"
                assert student_settings_evt["type"] == "room_settings_updated"
                assert student_settings_evt["ai_enabled"] is False

                # Student 2 calls AI Hint after AI disabled -> 403 Forbidden
                blocked_hint = client.post(
                    "/api/v1/ai/hint",
                    json={
                        "room_code": room_code,
                        "participant_id": s2["participant_id"],
                        "language": "python",
                        "code": "print(1)",
                        "stderr": "",
                    },
                )
                assert blocked_hint.status_code == 403, blocked_hint.text

        # 7. Verify all static assets and HTML routes return 200 OK
        static_paths = [
            "/",
            "/workspace.html",
            "/teacher.html",
            "/assets/mascot-hero.png",
            "/assets/mascot-avatar.png",
            "/css/tokens.css",
            "/css/main.css",
            "/js/editor.js",
            "/js/fullscreen.js",
            "/js/compiler/runner.js",
        ]
        for path in static_paths:
            resp = client.get(path)
            assert resp.status_code == 200, f"Static route {path} returned {resp.status_code}"

        # 8. Verify mandatory DOM ID contract & security rules across 3 HTML screens
        dom_contracts = {
            "/": [
                "tab-student", "tab-teacher", "form-student", "join-code", "join-name",
                "form-teacher", "create-title", "create-teacher", "create-lang",
                "create-ai", "status-msg",
            ],
            "/workspace.html": [
                "room-badge", "sync-badge", "teacher-editing-pill", "student-name-badge",
                "assignment-title", "lang-pill", "assignment-body", "btn-ai-hint",
                "ai-hint-box", "lang-select", "btn-reset", "btn-run", "editor-container",
                "run-meta", "stdin-input", "output-box", "btn-fullscreen",
            ],
            "/teacher.html": [
                "room-code-badge", "btn-copy-link", "toggle-ai", "student-count",
                "student-list", "assign-title", "assign-prompt", "assign-starter",
                "btn-push-assignment", "watching-title", "live-status", "teacher-editor",
                "student-run-badge", "student-output", "btn-teacher-run", "btn-fullscreen",
            ],
        }
        for route, required_ids in dom_contracts.items():
            html = client.get(route).text
            assert "data:image/" not in html, f"Base64 image found in {route}"
            assert "lh3.googleusercontent.com" not in html, f"External Stitch image found in {route}"
            assert "innerHTML" not in html, f"Unsafe innerHTML found in {route}"
            for dom_id in required_ids:
                assert f'id="{dom_id}"' in html, f"Missing required DOM id='{dom_id}' in {route}"


if __name__ == "__main__":
    try:
        test_full_e2e_classroom_flow()
        print("ALL E2E FLOW & UI CONTRACT TESTS PASSED!")
    finally:
        engine.dispose()
        _tmp_dir.cleanup()
