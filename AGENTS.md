# AGENTS.md — HuyRoom AI Coding Agent Operating Manual

Tài liệu này là **nguồn chân lý bắt buộc (Single Source of Truth)** cho mọi AI Coding Agent (Claude Code, Codex CLI, Cline, OpenCode, Cursor, Antigravity IDE) làm việc trên kho mã nguồn **HuyRoom**.

---

## 1. Bối cảnh & Mục tiêu dự án
- **Tên dự án:** HuyRoom (Realtime Live Coding Classroom).
- **Phạm vi MVP:** Hỗ trợ lớp học nhiều học sinh (Dashboard giáo viên xem danh sách học sinh theo phòng và bấm vào từng bạn để xem/sửa code thời gian thực; dạy 1-1 là trường hợp con với 1 học sinh).
- **Kiến trúc tổng thể:**
  - **Backend:** Python **FastAPI** + Uvicorn (ASGI) + Native WebSockets + SQLAlchemy 2.0 + Pydantic v2.
  - **Frontend:** **HTML5, CSS3, Vanilla JavaScript** (ES Modules, không dùng React/Vue/Next.js build step) + **Monaco Editor** (CDN) + **Stitch AI Design System** (`design/stitch_export/`).
  - **Database:** **SQLite** tại local (`DATABASE_URL=sqlite:///./huyroom.db`), tự động chuyển sang **PostgreSQL** trên **Render** thông qua biến môi trường `DATABASE_URL`.
  - **Code Execution:** **Hybrid Compiler** — **Pyodide (Web Worker)** chạy Python trên trình duyệt học sinh + **Piston API** (qua Backend Adapter) cho đa ngôn ngữ (C++, Java, JS, Python dự phòng).
  - **AI Assistant:** Gợi ý sửa lỗi theo phương pháp Socratic (giải thích lỗi + gợi mở tư duy, **cấm trả về lời giải hoàn chỉnh**).

---

## 2. Bản đồ tài liệu bắt buộc đọc trước khi code
| Tài liệu | Mục đích | Khi nào phải đọc |
| :--- | :--- | :--- |
| `docs/TECH_STACK.md` | Lý do chọn FastAPI, chiến lược DB SQLite $\leftrightarrow$ PostgreSQL, deploy Render | Trước khi thêm dependency hoặc sửa config |
| `docs/FLOW.md` | Luồng nghiệp vụ chi tiết & Sequence Diagram | Trước khi sửa logic phòng học / WebSocket / AI |
| `docs/ERD.md` | Thiết kế CSDL (Mermaid ERD, bảng, khóa, index) | Trước khi sửa `backend/app/models/` hoặc migration |
| `docs/API_SPEC.md` | Hợp đồng REST API & WebSocket JSON payloads | Trước khi sửa `api/`, `ws/` hoặc `frontend/js/` |
| `docs/COMPILER.md` | Kiến trúc Pyodide Web Worker + Piston Adapter | Trước khi sửa tính năng biên dịch/chạy code |
| `docs/UI_INTEGRATION.md` | Hướng dẫn ghép thiết kế Stitch AI vào `frontend/` & bảng khóa DOM ID | Trước khi sửa HTML/CSS giao diện |
| `skills/dsa-oop-standards.md` | Quy chuẩn OOP (SOLID), DSA & độ phức tạp thuật toán | Bắt buộc áp dụng cho mọi file Python/JS mới |
| `skills/ui-golden-ratio.md` | Chuẩn giao diện Tỉ lệ vàng (`1 : 1.618`) & bảng màu pastel Stitch AI | Bắt buộc áp dụng cho mọi file HTML/CSS |

---

## 3. Cấu trúc thư mục chuẩn (Cấm phá vỡ)
```text
HuyRoom/
├── AGENTS.md
├── PROMPT_UI_AGENT.md             # Master Prompt sẵn sàng dán cho Agent làm giao diện
├── SECURITY.md                    # Quy chuẩn bảo mật secrets & sandbox
├── render.yaml
├── .env.example
├── .github/workflows/ci.yml       # CI kiểm tra cú pháp & chặn lộ secret
├── design/
│   └── stitch_export/             # Ngăn chứa bản thiết kế gốc đã làm sạch từ Stitch AI
│       └── stitch_huyroom_live_coding_classroom/
│           ├── huyroom_design_system.md
│           ├── huyroom_landing_join_create_room/code.clean.html
│           ├── huyroom_student_live_coding_workspace/code.clean.html
│           └── huyroom_teacher_classroom_dashboard/code.clean.html
├── backend/
│   ├── requirements.txt
│   └── app/
│       ├── main.py                # Khởi tạo FastAPI, CORS, Router, mount frontend/
│       ├── core/
│       │   ├── config.py          # Pydantic Settings + normalize DATABASE_URL
│       │   ├── database.py        # SQLAlchemy Engine/Session (SQLite & PostgreSQL)
│       │   └── security.py        # Room code & teacher token generator
│       ├── models/                # SQLAlchemy ORM Models (không chứa business logic)
│       ├── schemas/               # Pydantic v2 Schemas (Request/Response validation)
│       ├── services/              # Business logic (RoomService, CompilerService, AIService)
│       ├── api/                   # FastAPI APIRouter (chỉ điều phối, gọi Service)
│       └── ws/                    # RoomHub (in-memory O(1) index) & WebSocket endpoints
├── frontend/
│   ├── index.html                 # Trang vào phòng (Học sinh) / Tạo phòng (Giáo viên)
│   ├── workspace.html             # Không gian thực hành học sinh
│   ├── teacher.html               # Dashboard giáo viên theo dõi & live-edit lớp
│   ├── assets/                    # Tài nguyên hình ảnh tĩnh (/assets/mascot-*.png)
│   │   ├── mascot-hero.png
│   │   └── mascot-avatar.png
│   ├── css/
│   │   ├── tokens.css             # Biến CSS Tỉ lệ vàng (1 : 1.618), bảng màu pastel
│   │   └── main.css               # Layout & components
│   └── js/
│       ├── config.js              # Cấu hình API_BASE & WS_BASE tự nhận diện origin
│       ├── editor.js              # Wrapper Monaco Editor (debounce + tránh echo loop)
│       ├── ws-client.js           # WebSocket client có auto-reconnect & heartbeat
│       └── compiler/
│           ├── pyodide-worker.js  # Web Worker chạy Python an toàn, hỗ trợ kill timeout
│           └── runner.js          # Hybrid dispatcher (Pyodide vs Piston API)
├── docs/
└── skills/
```

---

## 4. Lệnh chạy Local & Kiểm thử
```bash
# Cài đặt thư viện
pip install -r backend/requirements.txt

# Chạy Backend + phục vụ Frontend tại http://localhost:8000
uvicorn app.main:app --app-dir backend --reload --host 0.0.0.0 --port 8000

# Kiểm tra sức khỏe server
curl http://localhost:8000/api/v1/health

# Kiểm tra cú pháp Python toàn dự án trước khi commit
python -m compileall backend/app
```

---

## 5. Quy ước đặt tên (Naming Conventions)
- **Python (Backend):**
  - Module, file, hàm, biến: `snake_case` (ví dụ: `compiler_service.py`, `get_room_by_code`).
  - Class, Exception, Schema: `PascalCase` (ví dụ: `RoomHub`, `PistonCompilerAdapter`).
  - Hằng số: `UPPER_SNAKE_CASE` (ví dụ: `MAX_OUTPUT_CHARS`).
  - Type hints đầy đủ cho mọi tham số hàm và kiểu trả về.
- **JavaScript (Frontend):**
  - File: `kebab-case.js` (ví dụ: `ws-client.js`, `pyodide-worker.js`).
  - Hàm, biến: `camelCase`; Class: `PascalCase`; Hằng số: `UPPER_SNAKE_CASE`.
- **CSS:**
  - Custom properties theo tiền tố `--hr-` (ví dụ: `--hr-phi`, `--hr-space-md`, `--hr-bg-canvas`).
  - Class đặt tên theo quy tắc BEM đơn giản (`.hr-workspace__editor`, `.hr-card--active`).
- **Database:** Tên bảng số nhiều `snake_case` (`rooms`, `participants`, `assignments`, `code_snapshots`, `execution_logs`, `ai_hint_logs`).

---

## 6. Nguyên tắc bất di bất dịch (Architectural Guardrails)
1. **Không phá vỡ tính thuần Vanilla ES Module của Frontend:** KHÔNG cài thêm Webpack, Vite, React, Next.js hay node_modules bundler. Frontend phải chạy trực tiếp khi FastAPI mount static.
2. **Không làm hỏng hợp đồng DOM ID khi sửa UI:** Trước khi sửa HTML, đối chiếu bảng `id` bắt buộc trong `docs/UI_INTEGRATION.md`.
3. **Không nhúng ảnh Base64 vào HTML/CSS:** Mọi hình ảnh minh họa phải đặt trong `frontend/assets/` và gọi qua `/assets/...`.
4. **Tuyệt đối không dùng `eval()` / `exec()` / `subprocess` chạy code học sinh trên server:** Mọi hành động chạy code phải đi qua **Pyodide Web Worker** (client-side) hoặc **Piston Sandbox API** (isolated container).
5. **Không phá vỡ tính tương thích SQLite $\leftrightarrow$ PostgreSQL:** Không viết raw SQL đặc thù riêng của SQLite hay PostgreSQL. Luôn dùng SQLAlchemy ORM/Core.
6. **Không gửi trực tiếp mật khẩu/PAT/API Key vào code:** Mọi secret chỉ đọc từ biến môi trường (`.env` hoặc Render Environment Variables).
7. **Tránh Echo Loop trên WebSocket Editor:** Khi áp dụng `code_update` nhận từ đối phương vào Monaco Editor, phải đặt cờ `isApplyingRemoteChange = true`.
8. **Tuân thủ phân tầng Clean Architecture:** `api/` và `ws/` chỉ nhận request, xác thực schema và gọi `services/`; `services/` xử lý nghiệp vụ; `models/` chỉ khai báo cấu trúc bảng.
9. **Cập nhật tài liệu đồng bộ:** Nếu thêm endpoint mới, bảng DB mới hoặc sự kiện WebSocket mới, BẮT BUỘC cập nhật lại `docs/API_SPEC.md` và `docs/ERD.md` trong cùng commit.

---

## 7. Quy trình Git & Commit (Conventional Commits)
- Định dạng commit: `<type>(<scope>): <mô tả ngắn gọn>`
  - `feat(ui): integrate Stitch Golden Ratio design across 3 classroom screens`
  - `feat(ws): add teacher direct edit synchronization`
  - `fix(compiler): terminate pyodide worker on infinite loop`
  - `docs(ui): add Stitch integration guide and DOM ID contract`
- Trước khi commit:
  1. Chạy `python -m compileall backend/app` đảm bảo không có lỗi cú pháp.
  2. Kiểm tra `git status` để chắc chắn không commit `.env`, `*.db`, hay `__pycache__/`.
  3. Đối chiếu checklist trong `skills/dsa-oop-standards.md`, `skills/ui-golden-ratio.md` và `docs/UI_INTEGRATION.md`.
