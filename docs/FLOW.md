# FLOW.md — Đặc tả Luồng Hoạt động HuyRoom

## 1. Tổng quan Vai trò (Roles)
1. **Giáo viên (Teacher):**
   - Tạo phòng học mới, nhận **Mã phòng (`room_code`)** 6 ký tự và **Mã quản trị (`teacher_token`)**.
   - Cấu hình ngôn ngữ lập trình mặc định (`python`, `cpp`, `javascript`, `java`) và bật/tắt công tắc **AI hỗ trợ (`ai_enabled`)**.
   - Giao đề bài / code mẫu xuống toàn bộ lớp học cùng lúc.
   - Theo dõi **Dashboard lớp học** hiển thị danh sách tất cả học sinh đang kết nối, trạng thái online, thời điểm gõ gần nhất và trạng thái chạy code gần nhất (Pass/Error).
   - Bấm vào bất kỳ học sinh nào để mở cửa sổ **Live View / Live Edit**: thấy từng ký tự học sinh đang gõ và có thể **gõ sửa trực tiếp** vào bài học sinh (hoặc highlight dòng cần chú ý).
   - *(Trường hợp dạy kèm 1-1: Phòng chỉ có 1 học sinh, giáo viên mở thẳng khung Live Edit với học sinh đó.)*

2. **Học sinh (Student):**
   - Nhập **Mã phòng + Họ tên** (hoặc bấm thẳng link mời) để vào lớp ngay, không cần đăng ký mật khẩu.
   - Nhận đề bài + code khung sườn từ giáo viên.
   - Viết code trên **Monaco Editor**, bấm **Chạy (Run)** để xem Output/Error.
   - Nếu phòng đang bật AI, bấm **Gợi ý sửa lỗi (AI Hint)** để nhận hướng dẫn Socratic (giải thích nguyên nhân lỗi & câu hỏi gợi mở, không tiết lộ đáp án đầy đủ).

---

## 2. Biểu đồ Tuần tự (Mermaid Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor GV as Giáo viên (Dashboard)
    participant API as FastAPI REST & WS Hub
    participant DB as SQLite / PostgreSQL
    actor HS as Học sinh (Workspace)
    participant COMP as Pyodide Worker / Piston
    participant AI as AI Socratic Service

    %% Bước 1: Tạo phòng & Vào phòng
    GV->>API: POST /api/v1/rooms (title, language, ai_enabled)
    API->>DB: Lưu Room (room_code, teacher_token)
    API-->>GV: Trả về room_code, teacher_token, invite_url
    GV->>API: Connect WS /ws/rooms/{code}?role=teacher&token=...

    HS->>API: POST /api/v1/rooms/{code}/join (display_name)
    API->>DB: Lưu Participant + CodeSnapshot rỗng
    API-->>HS: Trả về participant_id, session_token, current_assignment
    HS->>API: Connect WS /ws/rooms/{code}?role=student&participant_id=...
    API-->>GV: Event `participant_joined` (cập nhật danh sách lớp)

    %% Bước 2: Giao đề thực hành
    GV->>API: POST /api/v1/rooms/{code}/assignments (title, prompt, starter_code)
    API->>DB: Lưu Assignment mới
    API-->>HS: Broadcast WS `assignment_published` (hiển thị đề + code mẫu)

    %% Bước 3: Học sinh gõ code & Realtime Sync
    HS->>API: WS `code_change` (debounced 150ms, version, content, cursor)
    API-->>GV: Forward WS `student_code_update` (chỉ gửi cho giáo viên đang xem HS đó + cập nhật metadata Dashboard)
    API->>DB: Lưu định kỳ CodeSnapshot (debounce 2s hoặc khi Run)

    %% Bước 3b: Giáo viên sửa trực tiếp
    GV->>API: WS `teacher_edit` (target_participant_id, content, cursor, highlight_line)
    API-->>HS: Forward WS `code_sync_from_teacher` (HS áp dụng với cờ chống echo loop)

    %% Bước 4: Biên dịch & Chạy code
    alt Ngôn ngữ là Python (Ưu tiên Client-side)
        HS->>COMP: Gửi code + stdin vào Pyodide Web Worker (timeout 5s)
        COMP-->>HS: Trả về stdout, stderr, exit_code, runtime_ms
        HS->>API: WS `execution_result` (đồng bộ kết quả lên GV & lưu log)
    else Ngôn ngữ khác (C++, Java, JS hoặc Fallback)
        HS->>API: POST /api/v1/execute (language, code, stdin, participant_id)
        API->>COMP: Gọi Piston Sandbox API (Semaphore giới hạn concurrency)
        COMP-->>API: Trả về stdout, stderr, exit_code, runtime_ms
        API->>DB: Lưu ExecutionLog
        API-->>HS: Trả kết quả chạy
        API-->>GV: Forward WS `student_execution_result`
    end

    %% Bước 5: Trợ lý AI gợi ý sửa lỗi (Socratic)
    opt ai_enabled == true
        HS->>API: POST /api/v1/ai/hint (room_code, participant_id, code, stderr)
        API->>AI: Gửi System Prompt Socratic + Đề bài + Code + Lỗi
        AI-->>API: Trả về gợi ý 3 phần (Lỗi ở đâu / Vì sao / Câu hỏi gợi mở)
        API->>DB: Lưu AIHintLog
        API-->>HS: Hiển thị thẻ gợi ý AI
        API-->>GV: WS `student_used_ai_hint` (giáo viên nắm được bạn nào đang cần hỗ trợ)
    end
```

---

## 3. Các tình huống biên (Edge Cases) cần xử lý
1. **Mất mạng / F5 tải lại trang:**
   - Học sinh lưu `participant_id` và `session_token` vào `sessionStorage`. Khi tải lại trang, `ws-client.js` tự kết nối lại và nạp lại `code_snapshot` mới nhất từ server để không mất bài đang làm.
2. **Xung đột gõ đồng thời (Echo Loop Prevention):**
   - Mỗi bản tin đồng bộ mang trường `author_role` (`student` | `teacher`) và `revision` (số nguyên tăng dần).
   - Khi trình duyệt áp dụng code từ server vào Monaco Editor, bắt buộc bật cờ `isApplyingRemoteChange = true` để sự kiện `onDidChangeModelContent` không bắn ngược lại server.
3. **Vòng lặp vô hạn (`while True: pass`):**
   - Với **Pyodide:** Chạy trong **Web Worker** độc lập. Sau `5000ms`, luồng chính tự động gọi `worker.terminate()` và khởi tạo lại worker mới, đảm bảo tab trình duyệt không bao giờ bị treo.
   - Với **Piston:** Truyền `run_timeout: 3000` và cắt ngắn output vượt quá `8000` ký tự.
4. **Học sinh spam nút AI hoặc Run:**
   - Backend áp dụng rate-limit theo `participant_id` (AI Hint: tối thiểu 15 giây/lần; Piston API: giới hạn bằng `asyncio.Semaphore`).
5. **Giáo viên tắt AI giữa buổi học:**
   - Giáo viên gọi `PATCH /api/v1/rooms/{code}/settings` (`ai_enabled: false`) $\rightarrow$ Server broadcast event `room_settings_updated` $\rightarrow$ Frontend học sinh ẩn/khóa nút AI ngay lập tức và Backend từ chối mọi request `/api/v1/ai/hint` với HTTP `403`.
