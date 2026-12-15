# PROMPT_UI_AGENT.md — Master Prompt giao việc cho AI Coding Agent làm Giao diện HuyRoom

Copy nguyên văn đoạn Prompt bên dưới và dán cho **Claude Code / Codex CLI / Cline / Cursor** đang mở tại thư mục `C:\Users\PC\HuyRoom`:

---

```text
Hãy đóng vai Senior Frontend & UI/UX Engineer thực hiện nâng cấp toàn bộ giao diện web cho dự án HuyRoom dựa trên bản thiết kế Stitch AI đã được chuẩn hóa sẵn trong kho mã nguồn.

### BƯỚC 1: Đọc tài liệu bắt buộc trước khi viết bất kỳ dòng code nào
1. `AGENTS.md` (quy tắc vận hành & kiến trúc dự án)
2. `docs/UI_INTEGRATION.md` (bản đồ ngăn tài nguyên Stitch AI, bảng hợp đồng DOM ID bắt buộc phải giữ nguyên, và các lưu ý kỹ thuật)
3. `skills/ui-golden-ratio.md` (chuẩn Tỉ lệ vàng 38.2% : 61.8%, khoảng cách Fibonacci và bảng màu pastel)
4. `design/stitch_export/stitch_huyroom_live_coding_classroom/huyroom_design_system.md`
5. Đọc 3 file mẫu giao diện đã làm sạch:
   - `design/stitch_export/stitch_huyroom_live_coding_classroom/huyroom_landing_join_create_room/code.clean.html`
   - `design/stitch_export/stitch_huyroom_live_coding_classroom/huyroom_student_live_coding_workspace/code.clean.html`
   - `design/stitch_export/stitch_huyroom_live_coding_classroom/huyroom_teacher_classroom_dashboard/code.clean.html`

### BƯỚC 2: Triển khai giao diện vào `frontend/`
1. **Đồng bộ Design Tokens (`frontend/css/tokens.css` & `frontend/css/main.css`):**
   - Áp dụng đúng hệ màu pastel, font chữ (`Plus Jakarta Sans`, `Nunito`, `JetBrains Mono`, `Material Symbols Outlined`), bo góc Fibonacci (`8px`, `13px`, `21px`, `999px`) và chia cột Tỉ lệ vàng `38.2fr 61.8fr`.
   - Đảm bảo nút chính nền `#5B6CFF` dùng chữ trắng `#FFFFFF` để đạt tương phản WCAG AA tối ưu.
2. **Nâng cấp 3 trang HTML (`frontend/index.html`, `frontend/workspace.html`, `frontend/teacher.html`):**
   - Chuyển tải trọn vẹn thẩm mỹ, bố cục, icon Material Symbols và linh vật (`/assets/mascot-hero.png`, `/assets/mascot-avatar.png`) từ 3 file `code.clean.html`.
   - **Việt hóa 100% nhãn giao diện** sang tiếng Việt tự nhiên, ấm áp, khích lệ học sinh (ví dụ: "Vào lớp thực hành", "Tạo phòng học", "Chạy code", "Nạp code mẫu", "Gợi ý sửa lỗi (Không lộ đáp án!)", "Giao đề bài mới").
   - **Thay thế khung code tĩnh của Stitch bằng Monaco Editor thật:**
     - Trên `workspace.html`: mount `SyncedMonacoEditor` vào `#editor-container` (chiều cao linh hoạt `flex-1 min-h-[260px]`).
     - Trên `teacher.html`: mount `SyncedMonacoEditor` vào `#teacher-editor` và tạo ngăn/modal gọn đẹp khi bấm `+ Giao đề bài mới` chứa đầy đủ `#assign-title`, `#assign-prompt`, `#assign-starter`, `#btn-push-assignment`.
   - **Bảo toàn 100% logic JS hiện có:** Giữ nguyên toàn bộ `id` bắt buộc trong bảng của `docs/UI_INTEGRATION.md`, giữ nguyên kết nối `HuyRoomSocketClient`, `HybridCodeRunner` (Pyodide/Piston), và `fetch` API.
   - Đổi `min-h-[1024px]` của Stitch thành `min-h-screen` (landing) và `h-screen` trên desktop (`workspace.html`, `teacher.html`).

### BƯỚC 3: Kiểm thử & Báo cáo
1. Không nhúng bất kỳ chuỗi `data:image/...;base64` hay link ảnh ngoài nào vào `frontend/`.
2. Chạy kiểm tra server local (`uvicorn app.main:app --app-dir backend --port 8000`) và xác nhận cả 3 trang tải đủ CSS, font, ảnh `/assets/mascot-*.png`, Monaco Editor và kết nối WebSocket không có lỗi console.
3. Đối chiếu toàn bộ checklist ở cuối `docs/UI_INTEGRATION.md` và `skills/ui-golden-ratio.md` trước khi kết thúc.
```
