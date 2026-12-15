# API_SPEC.md — Đặc tả REST API & WebSocket Events

Base URL (REST): `/api/v1`  
Base URL (WebSocket): `/ws`  
Định dạng dữ liệu: `application/json; charset=utf-8`

---

## 1. REST API Endpoints

### 1.1. Health Check
- **`GET /api/v1/health`**
- Response `200 OK`:
```json
{
  "status": "ok",
  "app": "HuyRoom",
  "database": "sqlite",
  "active_rooms_in_memory": 2
}
```

### 1.2. Quản lý Phòng học (Rooms)

#### Tạo phòng học mới (Giáo viên)
- **`POST /api/v1/rooms`**
- Request Body:
```json
{
  "title": "Python Cơ bản — Vòng lặp For",
  "teacher_name": "Thầy Huy",
  "default_language": "python",
  "ai_enabled": true
}
```
- Response `201 Created`:
```json
{
  "id": "b1c2d3e4-...",
  "room_code": "HUY402",
  "title": "Python Cơ bản — Vòng lặp For",
  "teacher_name": "Thầy Huy",
  "teacher_token": "hr_t_8f9a2c...",
  "default_language": "python",
  "ai_enabled": true,
  "is_active": true,
  "created_at": "2026-12-15T15:30:00Z"
}
```

#### Lấy thông tin tổng quan phòng (Dashboard / Xác thực mã phòng)
- **`GET /api/v1/rooms/{room_code}`**
- Optional Header: `X-Teacher-Token: <teacher_token>` (nếu hợp lệ sẽ trả kèm danh sách đầy đủ học sinh + snapshot tóm tắt).
- Response `200 OK`:
```json
{
  "room_code": "HUY402",
  "title": "Python Cơ bản — Vòng lặp For",
  "teacher_name": "Thầy Huy",
  "default_language": "python",
  "ai_enabled": true,
  "is_active": true,
  "current_assignment": {
    "id": "a9f0...",
    "title": "Bài 1: Tính tổng số chẵn",
    "prompt_markdown": "Viết hàm tính tổng các số chẵn từ 1 đến n.",
    "starter_code": "def tong_chan(n):\n    # Viết code tại đây\n    pass\n\nprint(tong_chan(10))",
    "language": "python"
  },
  "participants": [
    {
      "id": "p123...",
      "display_name": "Minh Anh",
      "is_online": true,
      "last_run_status": "success",
      "last_active_at": "2026-12-15T15:35:10Z"
    }
  ]
}
```

#### Cập nhật cài đặt phòng (Bật/Tắt AI, đổi ngôn ngữ, đóng phòng)
- **`PATCH /api/v1/rooms/{room_code}/settings`**
- Header bắt buộc: `X-Teacher-Token: <teacher_token>`
- Request Body:
```json
{
  "ai_enabled": false,
  "default_language": "python",
  "is_active": true
}
```
- Response `200 OK`: Trả về object phòng đã cập nhật và tự động broadcast `room_settings_updated` tới toàn bộ học sinh trong phòng.

### 1.3. Học sinh Tham gia Phòng & Đề bài

#### Học sinh vào phòng
- **`POST /api/v1/rooms/{room_code}/join`**
- Request Body:
```json
{
  "display_name": "Minh Anh"
}
```
- Response `201 Created`:
```json
{
  "participant_id": "p123...",
  "session_token": "hr_s_44ac...",
  "room_code": "HUY402",
  "display_name": "Minh Anh",
  "room": {
    "title": "Python Cơ bản — Vòng lặp For",
    "default_language": "python",
    "ai_enabled": true
  },
  "current_assignment": null,
  "snapshot": {
    "content": "",
    "revision": 0,
    "language": "python"
  }
}
```

#### Khôi phục phiên học sinh khi tải lại trang (F5)
- **`GET /api/v1/rooms/{room_code}/me`**
- Header bắt buộc: `X-Session-Token: <session_token>`
- Response `200 OK`: Trả về cấu trúc giống `JoinRoomResponse` với đề bài mới nhất, cài đặt phòng mới nhất và `snapshot` code mới nhất (kết hợp RAM cache + DB).

#### Giáo viên giao đề bài mới xuống lớp
- **`POST /api/v1/rooms/{room_code}/assignments`**
- Header bắt buộc: `X-Teacher-Token: <teacher_token>`
- Request Body:
```json
{
  "title": "Bài 1: Tính tổng số chẵn",
  "prompt_markdown": "Viết chương trình tính tổng các số chẵn từ 1 đến `n`.",
  "starter_code": "n = int(input())\n# Viết lời giải bên dưới\n",
  "language": "python",
  "push_starter_to_students": true
}
```
- Response `201 Created`: Trả về object `Assignment` và broadcast sự kiện `assignment_published` qua WebSocket.

#### Giáo viên xem code hiện tại của 1 học sinh cụ thể
- **`GET /api/v1/rooms/{room_code}/participants/{participant_id}/snapshot`**
- Header bắt buộc: `X-Teacher-Token: <teacher_token>`
- Response `200 OK`:
```json
{
  "participant_id": "p123...",
  "display_name": "Minh Anh",
  "language": "python",
  "content": "for i in range(1, 11):\n    print(i)",
  "revision": 14,
  "last_editor_role": "student",
  "recent_executions": []
}
```

### 1.4. Biên dịch & Chạy Code (Piston Server-Side Adapter)
- **`POST /api/v1/execute`**
- Dùng cho đa ngôn ngữ (`cpp`, `java`, `javascript`) hoặc fallback khi trình duyệt không tải được Pyodide.
- Request Body:
```json
{
  "room_code": "HUY402",
  "participant_id": "p123...",
  "language": "cpp",
  "code": "#include <iostream>\nint main(){ std::cout << 42; }",
  "stdin": ""
}
```
- Response `200 OK`:
```json
{
  "engine": "piston",
  "language": "cpp",
  "stdout": "42",
  "stderr": "",
  "exit_code": 0,
  "runtime_ms": 184,
  "timed_out": false
}
```

### 1.5. Trợ lý AI Gợi ý Sửa lỗi (Socratic Hint)
- **`POST /api/v1/ai/hint`**
- Request Body:
```json
{
  "room_code": "HUY402",
  "participant_id": "p123...",
  "language": "python",
  "code": "for i in range(10)\n    print(i)",
  "stderr": "SyntaxError: expected ':'",
  "question": "Tại sao code em bị báo lỗi dòng 1 ạ?"
}
```
- Response `200 OK`:
```json
{
  "hint": "1. **Vị trí cần xem:** Dòng 1 ở cuối câu lệnh `for`.\n2. **Nguyên nhân:** Trong Python, sau điều kiện của `for`, `if`, `while` hoặc `def` luôn cần một dấu kết thúc khối lệnh.\n3. **Gợi mở:** Bạn thử kiểm tra xem sau `range(10)` đang thiếu ký tự nào nhé?",
  "model_used": "gpt-4o-mini",
  "remaining_cooldown_seconds": 15
}
```
- Lỗi đặc thù:
  - `403 Forbidden`: Khi `room.ai_enabled == false`.
  - `429 Too Many Requests`: Khi học sinh gọi liên tục trong thời gian cooldown (`15s`).

---

## 2. WebSocket Protocol (`/ws/rooms/{room_code}`)

### Kết nối (Handshake)
- **Giáo viên:** `wss://<host>/ws/rooms/{room_code}?role=teacher&token={teacher_token}`
- **Học sinh:** `wss://<host>/ws/rooms/{room_code}?role=student&participant_id={participant_id}&token={session_token}`

### 2.1. Client $\rightarrow$ Server Events

| `type` | Người gửi | Payload mẫu | Mô tả |
| :--- | :--- | :--- | :--- |
| `ping` | Cả hai | `{"type": "ping"}` | Giữ kết nối sống (heartbeat) |
| `code_change` | Học sinh | `{"type": "code_change", "content": "...", "revision": 15, "cursor": {"line": 3, "column": 8}, "language": "python"}` | Đồng bộ code học sinh lên server và giáo viên |
| `execution_result` | Học sinh | `{"type": "execution_result", "engine": "pyodide", "language": "python", "stdout": "30\n", "stderr": "", "exit_code": 0, "runtime_ms": 18}` | Báo cáo kết quả chạy từ Pyodide lên giáo viên & lưu DB |
| `teacher_focus_student` | Giáo viên | `{"type": "teacher_focus_student", "participant_id": "p123..."}` | Chọn học sinh đang theo dõi trực tiếp trên Dashboard |
| `teacher_edit` | Giáo viên | `{"type": "teacher_edit", "participant_id": "p123...", "content": "...", "revision": 16, "cursor": {"line": 2, "column": 5}, "highlight_line": 2}` | Giáo viên sửa trực tiếp code của học sinh được chọn |

### 2.2. Server $\rightarrow$ Client Events

| `type` | Người nhận | Payload mẫu | Mô tả |
| :--- | :--- | :--- | :--- |
| `pong` | Người gửi | `{"type": "pong"}` | Phản hồi heartbeat |
| `room_state` | Người mới nối | `{"type": "room_state", "ai_enabled": true, "participants": [...]}` | Đồng bộ trạng thái khởi tạo ngay khi kết nối |
| `participant_joined` | Giáo viên | `{"type": "participant_joined", "participant": {"id": "p123...", "display_name": "Minh Anh", "is_online": true}}` | Thêm/cập nhật thẻ học sinh trên Dashboard |
| `participant_left` | Giáo viên | `{"type": "participant_left", "participant_id": "p123..."}` | Đánh dấu học sinh offline |
| `student_code_update` | Giáo viên | `{"type": "student_code_update", "participant_id": "p123...", "content": "...", "revision": 15, "cursor": {"line": 3, "column": 8}}` | Cập nhật live editor khi giáo viên đang xem học sinh đó |
| `code_sync_from_teacher` | Học sinh | `{"type": "code_sync_from_teacher", "content": "...", "revision": 16, "cursor": {"line": 2, "column": 5}, "highlight_line": 2}` | Cập nhật trực tiếp Monaco Editor của học sinh + tô sáng dòng lỗi |
| `student_execution_result` | Giáo viên | `{"type": "student_execution_result", "participant_id": "p123...", "status": "success", "stdout": "30\n", "stderr": "", "runtime_ms": 18}` | Cập nhật badge Pass/Error và khung Output phía giáo viên |
| `assignment_published` | Tất cả | `{"type": "assignment_published", "assignment": {"id": "...", "title": "...", "prompt_markdown": "...", "starter_code": "..."}}` | Đẩy đề bài mới xuống lớp |
| `room_settings_updated` | Tất cả | `{"type": "room_settings_updated", "ai_enabled": false, "default_language": "python"}` | Ẩn/hiện nút AI hoặc đổi ngôn ngữ realtime |
| `student_used_ai_hint` | Giáo viên | `{"type": "student_used_ai_hint", "participant_id": "p123...", "display_name": "Minh Anh"}` | Thông báo nhẹ cho giáo viên biết học sinh vừa xin gợi ý |
| `student_raised_hand` | Giáo viên | `{"type": "student_raised_hand", "participant_id": "p123...", "raised": true}` | Cập nhật trạng thái giơ tay cần hỗ trợ trên thẻ học sinh |
| `error` | Người gửi | `{"type": "error", "code": "INVALID_REVISION", "message": "..."}` | Báo lỗi giao thức WebSocket |
