# ERD.md — Thiết kế Cơ sở Dữ liệu HuyRoom

Thiết kế tương thích 100% giữa **SQLite** (môi trường local) và **PostgreSQL** (môi trường production trên Render) thông qua SQLAlchemy 2.0 ORM.

---

## 1. Sơ đồ Thực thể Kết hợp (Mermaid ERD)

```mermaid
erDiagram
    ROOMS ||--o{ PARTICIPANTS : "has"
    ROOMS ||--o{ ASSIGNMENTS : "contains"
    PARTICIPANTS ||--o{ CODE_SNAPSHOTS : "writes"
    ASSIGNMENTS ||--o{ CODE_SNAPSHOTS : "targets"
    PARTICIPANTS ||--o{ EXECUTION_LOGS : "runs"
    PARTICIPANTS ||--o{ AI_HINT_LOGS : "requests"

    ROOMS {
        string id PK "UUID v4"
        string room_code UK "6 ký tự in hoa, VD: HUY402"
        string title "Tên lớp / buổi học"
        string teacher_name "Tên giáo viên"
        string teacher_token "Token bí mật quản trị phòng"
        string default_language "python | cpp | javascript | java"
        boolean ai_enabled "Bật/tắt trợ lý AI"
        boolean is_active "Trạng thái phòng mở/đóng"
        datetime created_at "Thời điểm tạo"
        datetime updated_at "Thời điểm cập nhật"
    }

    ASSIGNMENTS {
        string id PK "UUID v4"
        string room_id FK "Tham chiếu rooms.id"
        string title "Tiêu đề bài tập"
        text prompt_markdown "Đề bài chi tiết (Markdown)"
        text starter_code "Code khung sườn gửi xuống lớp"
        string language "Ngôn ngữ của bài tập"
        boolean is_current "Bài tập đang hiển thị hiện tại"
        datetime created_at "Thời điểm giao đề"
    }

    PARTICIPANTS {
        string id PK "UUID v4"
        string room_id FK "Tham chiếu rooms.id"
        string display_name "Tên hiển thị của học sinh"
        string session_token "Token kết nối lại khi F5"
        boolean is_online "Trạng thái kết nối WS hiện tại"
        string last_run_status "idle | success | error | timeout"
        datetime joined_at "Thời điểm vào phòng"
        datetime last_active_at "Lần tương tác cuối"
    }

    CODE_SNAPSHOTS {
        string id PK "UUID v4"
        string room_id FK "Tham chiếu rooms.id"
        string participant_id FK "Tham chiếu participants.id"
        string assignment_id FK "Tham chiếu assignments.id (nullable)"
        string language "Ngôn ngữ hiện tại"
        text content "Nội dung mã nguồn đầy đủ"
        integer revision "Số phiên bản tăng dần chống xung đột"
        string last_editor_role "student | teacher"
        datetime updated_at "Thời điểm lưu cuối"
    }

    EXECUTION_LOGS {
        string id PK "UUID v4"
        string room_id FK "Tham chiếu rooms.id"
        string participant_id FK "Tham chiếu participants.id"
        string engine "pyodide | piston"
        string language "python | cpp | javascript | java"
        text stdin_input "Dữ liệu nhập chuẩn (nếu có)"
        text stdout_output "Kết quả xuất chuẩn (tối đa 8000 ký tự)"
        text stderr_output "Thông báo lỗi (tối đa 8000 ký tự)"
        integer exit_code "0 = thành công, khác 0 = lỗi"
        integer runtime_ms "Thời gian thực thi (ms)"
        datetime created_at "Thời điểm chạy"
    }

    AI_HINT_LOGS {
        string id PK "UUID v4"
        string room_id FK "Tham chiếu rooms.id"
        string participant_id FK "Tham chiếu participants.id"
        text code_excerpt "Đoạn code học sinh gửi lên"
        text error_message "Lỗi gặp phải (nếu có)"
        text hint_response "Nội dung gợi ý Socratic từ AI"
        string model_used "Tên model AI đã gọi"
        datetime created_at "Thời điểm yêu cầu"
    }
```

---

## 2. Đặc tả Chi tiết từng Bảng

### 2.1. Bảng `rooms`
Lưu thông tin mỗi phòng học trực tuyến do giáo viên khởi tạo.

| Trường | Kiểu dữ liệu | Ràng buộc / Index | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | **PK** | UUID v4 |
| `room_code` | `VARCHAR(12)` | **UNIQUE, NOT NULL, INDEX** | Mã phòng ngắn (6 ký tự chữ/số bỏ các ký tự dễ nhầm `0,O,1,I`) |
| `title` | `VARCHAR(160)` | NOT NULL | Tên buổi học (VD: "Python Cơ bản — Buổi 3") |
| `teacher_name` | `VARCHAR(80)` | NOT NULL | Tên giáo viên đứng lớp |
| `teacher_token` | `VARCHAR(64)` | NOT NULL | Token bí mật để xác thực quyền giáo viên qua header/query |
| `default_language` | `VARCHAR(24)` | NOT NULL, DEFAULT `'python'` | Ngôn ngữ mặc định của phòng |
| `ai_enabled` | `BOOLEAN` | NOT NULL, DEFAULT `true` | Công tắc bật/tắt trợ lý AI Socratic |
| `is_active` | `BOOLEAN` | NOT NULL, DEFAULT `true` | `false` khi giáo viên kết thúc buổi học |
| `created_at` | `DATETIME` | NOT NULL | UTC timestamp |
| `updated_at` | `DATETIME` | NOT NULL | UTC timestamp tự cập nhật |

### 2.2. Bảng `assignments`
Lưu danh sách đề bài / code khung sườn mà giáo viên gửi xuống lớp trong một phòng.

| Trường | Kiểu dữ liệu | Ràng buộc / Index | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | **PK** | UUID v4 |
| `room_id` | `VARCHAR(36)` | **FK $\rightarrow$ `rooms.id` (CASCADE), INDEX** | Phòng chứa bài tập |
| `title` | `VARCHAR(200)` | NOT NULL | Tiêu đề bài tập |
| `prompt_markdown` | `TEXT` | NOT NULL | Nội dung đề bài (hỗ trợ Markdown) |
| `starter_code` | `TEXT` | NOT NULL, DEFAULT `''` | Code mẫu khởi tạo cho học sinh |
| `language` | `VARCHAR(24)` | NOT NULL, DEFAULT `'python'` | Ngôn ngữ bài tập |
| `is_current` | `BOOLEAN` | NOT NULL, DEFAULT `true` | Đánh dấu bài tập đang giao hiện tại |
| `created_at` | `DATETIME` | NOT NULL | UTC timestamp |

### 2.3. Bảng `participants`
Lưu danh sách học sinh tham gia phòng học (hỗ trợ cả lớp đông lẫn 1-1).

| Trường | Kiểu dữ liệu | Ràng buộc / Index | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | **PK** | UUID v4 |
| `room_id` | `VARCHAR(36)` | **FK $\rightarrow$ `rooms.id` (CASCADE), INDEX** | Phòng học đang tham gia |
| `display_name` | `VARCHAR(80)` | NOT NULL | Tên học sinh hiển thị trên Dashboard giáo viên |
| `session_token` | `VARCHAR(64)` | NOT NULL | Token xác thực phiên học sinh khi reconnect |
| `is_online` | `BOOLEAN` | NOT NULL, DEFAULT `false` | Cập nhật realtime bởi `RoomHub` |
| `last_run_status` | `VARCHAR(16)` | NOT NULL, DEFAULT `'idle'` | `idle`, `success`, `error`, `timeout` |
| `joined_at` | `DATETIME` | NOT NULL | Thời điểm tham gia phòng |
| `last_active_at` | `DATETIME` | NOT NULL | Thời điểm gõ code / chạy bài cuối cùng |

### 2.4. Bảng `code_snapshots`
Lưu trạng thái code mới nhất của từng học sinh để phục hồi khi F5 hoặc giáo viên mở xem lại.

| Trường | Kiểu dữ liệu | Ràng buộc / Index | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | **PK** | UUID v4 |
| `room_id` | `VARCHAR(36)` | **FK $\rightarrow$ `rooms.id` (CASCADE), INDEX** | Phòng học |
| `participant_id` | `VARCHAR(36)` | **FK $\rightarrow$ `participants.id` (CASCADE), UNIQUE INDEX** | Mỗi học sinh có 1 snapshot hoạt động chính (upsert $O(1)$ theo index) |
| `assignment_id` | `VARCHAR(36)` | **FK $\rightarrow$ `assignments.id` (SET NULL), NULLABLE** | Bài tập gắn với snapshot |
| `language` | `VARCHAR(24)` | NOT NULL, DEFAULT `'python'` | Ngôn ngữ code |
| `content` | `TEXT` | NOT NULL, DEFAULT `''` | Toàn văn mã nguồn mới nhất |
| `revision` | `INTEGER` | NOT NULL, DEFAULT `0` | Phiên bản tăng dần |
| `last_editor_role` | `VARCHAR(16)` | NOT NULL, DEFAULT `'student'` | Ai sửa cuối (`student` hoặc `teacher`) |
| `updated_at` | `DATETIME` | NOT NULL | Thời điểm cập nhật cuối |

### 2.5. Bảng `execution_logs`
Lưu lịch sử chạy code (cả từ Pyodide client-side lẫn Piston backend) để giáo viên nắm tiến độ và lỗi thường gặp.

| Trường | Kiểu dữ liệu | Ràng buộc / Index | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | **PK** | UUID v4 |
| `room_id` | `VARCHAR(36)` | **FK $\rightarrow$ `rooms.id` (CASCADE), INDEX** | Phòng học |
| `participant_id` | `VARCHAR(36)` | **FK $\rightarrow$ `participants.id` (CASCADE), INDEX** | Học sinh chạy code |
| `engine` | `VARCHAR(16)` | NOT NULL | `pyodide` hoặc `piston` |
| `language` | `VARCHAR(24)` | NOT NULL | Ngôn ngữ biên dịch |
| `stdin_input` | `TEXT` | NOT NULL, DEFAULT `''` | Đầu vào chuẩn |
| `stdout_output` | `TEXT` | NOT NULL, DEFAULT `''` | Đầu ra chuẩn |
| `stderr_output` | `TEXT` | NOT NULL, DEFAULT `''` | Thông báo lỗi |
| `exit_code` | `INTEGER` | NOT NULL, DEFAULT `0` | Mã thoát |
| `runtime_ms` | `INTEGER` | NOT NULL, DEFAULT `0` | Thời gian chạy tính theo mili-giây |
| `created_at` | `DATETIME` | NOT NULL, INDEX | UTC timestamp |

### 2.6. Bảng `ai_hint_logs`
Lưu lại các lần học sinh xin gợi ý AI để giáo viên đánh giá mức độ tự làm bài và tối ưu prompt.

| Trường | Kiểu dữ liệu | Ràng buộc / Index | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | **PK** | UUID v4 |
| `room_id` | `VARCHAR(36)` | **FK $\rightarrow$ `rooms.id` (CASCADE), INDEX** | Phòng học |
| `participant_id` | `VARCHAR(36)` | **FK $\rightarrow$ `participants.id` (CASCADE), INDEX** | Học sinh yêu cầu gợi ý |
| `code_excerpt` | `TEXT` | NOT NULL | Mã nguồn tại thời điểm hỏi |
| `error_message` | `TEXT` | NOT NULL, DEFAULT `''` | Thông báo lỗi đính kèm |
| `hint_response` | `TEXT` | NOT NULL | Nội dung phản hồi từ AI |
| `model_used` | `VARCHAR(64)` | NOT NULL | Model AI thực hiện |
| `created_at` | `DATETIME` | NOT NULL, INDEX | UTC timestamp |

---

## 3. Chỉ mục khuyến nghị (Composite Indexes)
- `ix_participants_room_online` trên `(room_id, is_online)` — tăng tốc truy vấn danh sách học sinh online trên Dashboard giáo viên.
- `ix_execution_logs_participant_created` trên `(participant_id, created_at)` — lấy nhanh 5 lần chạy gần nhất của 1 học sinh.
- `ix_ai_hint_logs_participant_created` trên `(participant_id, created_at)` — kiểm tra rate-limit và thống kê số lần dùng AI.
