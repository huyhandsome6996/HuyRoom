# UI_INTEGRATION.md — Hướng dẫn Tích hợp Thiết kế Stitch AI vào HuyRoom

Tài liệu này hướng dẫn **AI Coding Agent** (Claude Code, Codex CLI, Cline, OpenCode, Cursor) chuyển đổi bản thiết kế xuất từ **Stitch AI** trong ngăn `design/stitch_export/` thành giao diện chạy thực tế tại `frontend/`, đồng thời **bảo toàn 100% logic WebSocket, Monaco Editor, Pyodide/Piston Compiler và REST API**.

---

## 1. Bản đồ Ngăn chứa Tài nguyên Thiết kế (Design Compartments)

| Đường dẫn | Vai trò | Ghi chú cho Agent |
| :--- | :--- | :--- |
| `design/stitch_export/stitch_huyroom_live_coding_classroom/huyroom_design_system.md` | Đặc tả Design System từ Stitch AI | Đọc trước để nắm token màu, font, spacing Fibonacci và motion |
| `design/stitch_export/.../huyroom_landing_join_create_room/code.clean.html` | Mẫu HTML màn hình Vào phòng / Tạo phòng | Đã tách bỏ base64 nặng, trỏ sẵn tới `/assets/mascot-hero.png` |
| `design/stitch_export/.../huyroom_student_live_coding_workspace/code.clean.html` | Mẫu HTML Không gian thực hành Học sinh | Chứa bố cục `38.2% : 61.8%` và thẻ `AI Hint Buddy` |
| `design/stitch_export/.../huyroom_teacher_classroom_dashboard/code.clean.html` | Mẫu HTML Dashboard Giáo viên | Chứa `Live Roster`, filter pills, `Live Co-Edit` và `AI Hint Log` |
| `frontend/assets/mascot-hero.png` | Ảnh minh họa linh vật mèo robot trang chủ | Phục vụ tĩnh tại `/assets/mascot-hero.png` |
| `frontend/assets/mascot-avatar.png` | Avatar tròn linh vật cho Topbar & AI Buddy | Phục vụ tĩnh tại `/assets/mascot-avatar.png` |
| `frontend/css/tokens.css` & `frontend/css/main.css` | Hệ thống CSS tokens & custom rules | Đồng bộ token màu/font với Stitch config |

---

## 2. Quy tắc Bắt buộc khi Ghép Giao diện Stitch vào Frontend

### 2.1. Giữ nguyên Ngăn Logic JavaScript & Hợp đồng DOM ID
Các file `frontend/index.html`, `frontend/workspace.html`, và `frontend/teacher.html` đang chạy module ES (`config.js`, `ws-client.js`, `editor.js`, `compiler/runner.js`). **Tuyệt đối không xóa hoặc đổi tên các `id` bắt buộc** trong bảng dưới đây:

#### A. Trang chủ (`frontend/index.html`) $\leftarrow$ `huyroom_landing_join_create_room/code.clean.html`
| `id` bắt buộc | Kiểu thẻ | Chức năng JS đang gắn |
| :--- | :--- | :--- |
| `tab-student` | `<button>` | Chuyển sang tab Học sinh vào phòng |
| `tab-teacher` | `<button>` | Chuyển sang tab Giáo viên tạo phòng |
| `form-student` | `<form>` | Submit `POST /api/v1/rooms/{code}/join` |
| `join-code` | `<input>` | Nhập mã phòng 6 ký tự (tự điền nếu URL có `?room=...`) |
| `join-name` | `<input>` | Nhập tên hiển thị học sinh |
| `form-teacher` | `<form>` | Submit `POST /api/v1/rooms` |
| `create-title` | `<input>` | Nhập tên lớp / buổi học |
| `create-teacher` | `<input>` | Nhập tên giáo viên (bổ sung input này vào form giáo viên của Stitch) |
| `create-lang` | `<select>` | Giá trị `value` bắt buộc là `python`, `cpp`, `javascript`, `java` |
| `create-ai` | `<input type="checkbox">` | Công tắc bật/tắt AI Hint khi tạo phòng |
| `status-msg` | `<p>` / `<div>` | Hiển thị thông báo lỗi API thân thiện |

#### B. Không gian Học sinh (`frontend/workspace.html`) $\leftarrow$ `huyroom_student_live_coding_workspace/code.clean.html`
| `id` bắt buộc | Kiểu thẻ | Chức năng JS đang gắn |
| :--- | :--- | :--- |
| `room-badge` | `<span>` | Hiển thị tên phòng & mã phòng (`Phòng: HUY402`) |
| `sync-badge` | `<span>` | Trạng thái kết nối WebSocket với giáo viên |
| `teacher-editing-pill` | `<span>` | Huy hiệu nổi khi nhận sự kiện `code_sync_from_teacher` |
| `student-name-badge` | `<span>` | Tên học sinh hiện tại |
| `assignment-title` | `<h1>` / `<h2>` | Tiêu đề đề bài nhận từ `assignment_published` |
| `lang-pill` | `<span>` | Nhãn ngôn ngữ đang dùng |
| `assignment-body` | `<div>` | Nội dung đề bài (`prompt_markdown`) |
| `btn-ai-hint` | `<button>` | Gọi `POST /api/v1/ai/hint` (tự `disabled` khi `ai_enabled == false`) |
| `ai-hint-box` | `<div>` | Hiển thị gợi ý 3 bước Socratic từ AI |
| `lang-select` | `<select>` | Chọn ngôn ngữ (`python`, `cpp`, `javascript`, `java`) |
| `btn-reset` | `<button>` | Nạp lại `starter_code` |
| `btn-run` | `<button>` | Chạy code qua `HybridCodeRunner` (Pyodide / Piston) |
| `editor-container` | `<div>` | **Điểm gắn Monaco Editor thật** (`SyncedMonacoEditor` — thay thế khung `<pre>` tĩnh của Stitch) |
| `run-meta` | `<span>` | Hiển thị trạng thái & tốc độ chạy (`18 ms • Pyodide`) |
| `stdin-input` | `<textarea>` | Dữ liệu đầu vào chuẩn cho `input()` |
| `output-box` | `<pre>` / `<div>` | Kết quả `stdout` / `stderr` (luôn cập nhật bằng `textContent`, cấm `innerHTML`) |

#### C. Dashboard Giáo viên (`frontend/teacher.html`) $\leftarrow$ `huyroom_teacher_classroom_dashboard/code.clean.html`
| `id` bắt buộc | Kiểu thẻ | Chức năng JS đang gắn |
| :--- | :--- | :--- |
| `room-code-badge` | `<span>` | Hiển thị mã phòng (`HUY402`) |
| `btn-copy-link` | `<button>` | Sao chép link mời học sinh vào clipboard |
| `toggle-ai` | `<input type="checkbox">` | Gọi `PATCH /api/v1/rooms/{code}/settings` bật/tắt AI realtime |
| `student-count` | `<span>` | Số học sinh đang online (`X online`) |
| `student-list` | `<div>` | Danh sách thẻ học sinh render động từ `studentsMap` |
| `assign-title` | `<input>` | Tiêu đề bài tập mới (đặt trong modal hoặc ngăn giao đề mở từ nút `+ Giao đề bài`) |
| `assign-prompt` | `<textarea>` | Nội dung đề bài |
| `assign-starter` | `<textarea>` | Code khung sườn gửi xuống lớp |
| `btn-push-assignment` | `<button>` | Gọi `POST /api/v1/rooms/{code}/assignments` |
| `watching-title` | `<span>` / `<h2>` | Tên học sinh đang xem trực tiếp |
| `live-status` | `<span>` | Huy hiệu `Live Co-Edit` |
| `teacher-editor` | `<div>` | **Điểm gắn Monaco Editor thật** để giáo viên xem & sửa trực tiếp bài học sinh |
| `student-run-badge` | `<span>` | Trạng thái & thời gian chạy gần nhất của học sinh |
| `student-output` | `<pre>` / `<div>` | Output/Stderr đồng bộ từ học sinh |

---

## 3. Xử lý Kỹ thuật Đặc thù từ Bản xuất Stitch AI
1. **Chuyển đổi chiều cao màn hình (`data-stitch-vh`):**
   - Trong `code.clean.html`, Stitch đặt `min-h-[1024px]` kèm thuộc tính `data-stitch-vh="min-h-[1024px]===min-h-screen"`. Khi tích hợp vào `frontend/`, hãy đổi thành `min-h-screen` (hoặc `h-screen` cho `workspace.html` và `teacher.html` để khung editor tự co giãn vừa khít màn hình laptop mà không sinh thanh cuộn thừa).
2. **Bảo vệ CSS của Monaco Editor khỏi Tailwind Preflight:**
   - Nếu giữ lại Tailwind Play CDN từ `code.clean.html` (hoặc port các utility sang `frontend/css/main.css`), lưu ý Tailwind Preflight reset `box-sizing`, `img`, `svg`, `input` trên toàn trang.
   - Đảm bảo khung `#editor-container` và `#teacher-editor` có chiều cao tối thiểu rõ ràng (`min-height: 260px; height: 100%; width: 100%;`) và tự gọi `editor.layout()` qua `ResizeObserver` (đã có sẵn trong `frontend/js/editor.js`).
3. **Ngôn ngữ hiển thị (Tiếng Việt thân thiện):**
   - Stitch xuất giao diện mẫu bằng tiếng Anh (`Join Classroom`, `Run Code`, `Get a Hint (No Spoilers!)`, `Push New Exercise`). Hãy Việt hóa toàn bộ nhãn nút, tiêu đề, placeholder sang tiếng Việt tự nhiên, ấm áp và khích lệ học sinh (ví dụ: `"Vào lớp thực hành"`, `"Chạy code"`, `"Gợi ý sửa lỗi (Không lộ đáp án!)"`, `"Giao đề bài mới"`).
4. **Độ tương phản nút chính:**
   - Stitch cấu hình `on-primary: '#111111'` trên nền `primary: '#5B6CFF'`. Đổi chữ trên nút nền `#5B6CFF` sang `#FFFFFF` để đạt chuẩn tương phản WCAG AA dễ đọc nhất, giữ chữ `#232946` trên các nút nền sáng như `#1FB88A` (`run-cta`) và `#FF9F43` (`hint-cta`).
5. **Không nhúng lại Base64 vào HTML:**
   - Luôn tham chiếu ảnh qua đường dẫn tĩnh `/assets/mascot-hero.png` và `/assets/mascot-avatar.png`. Không dán chuỗi `data:image/...;base64,...` hay link ảnh ngoài vào `frontend/`.

---

## 4. Checklist Kiểm thử sau khi Tích hợp Giao diện
- [ ] Khởi động `uvicorn app.main:app --app-dir backend --reload --port 8000` và mở 2 tab song song (`index.html` $\rightarrow$ Giáo viên tạo phòng, tab ẩn danh $\rightarrow$ Học sinh vào phòng).
- [ ] Kiểm tra ảnh `/assets/mascot-hero.png` và `/assets/mascot-avatar.png` tải thành công (`200 OK`), không còn link ảnh ngoài bị lỗi.
- [ ] Kiểm tra Monaco Editor hiển thị đầy đủ thanh số dòng, gõ code mượt và đồng bộ 2 chiều qua WebSocket.
- [ ] Kiểm tra bấm **Chạy code** chạy được Python bằng Pyodide và hiển thị kết quả sang cả màn hình Giáo viên.
- [ ] Kiểm tra bấm **Gợi ý sửa lỗi** trả về gợi ý Socratic 3 bước và công tắc **AI Gợi ý** phía giáo viên bật/tắt được nút của học sinh theo thời gian thực.
