# HuyRoom — Live Coding Classroom Platform

**HuyRoom** là nền tảng dạy lập trình trực tuyến thời gian thực (Realtime Live Coding Classroom) hỗ trợ dạy theo **lớp nhiều học sinh** lẫn **kèm 1-1**. Giáo viên giảng bài, giao đề thực hành, theo dõi trực tiếp từng dòng code học sinh gõ qua Dashboard, can thiệp sửa lỗi tức thời, chạy code an toàn và bật/tắt trợ lý AI gợi ý sửa lỗi (không đưa thẳng đáp án).

## Tính năng cốt lõi (MVP)
- **Classroom Mode & 1-1 Mode:** Giáo viên tạo phòng (sinh mã phòng 6 ký tự), xem danh sách học sinh trực tuyến và bấm vào từng học sinh để xem/sửa code trực tiếp.
- **Realtime Code Sync (WebSockets):** Đồng bộ từng thay đổi code, vị trí con trỏ và kết quả chạy code (Output/Error) theo thời gian thực giữa giáo viên và học sinh.
- **Hybrid Open-Source Compiler:**
  - **Pyodide (WebAssembly + Web Worker):** Chạy Python ngay trên trình duyệt học sinh, không tốn CPU/RAM server và chặn đứng rủi ro chạy code độc hại.
  - **Piston API Adapter:** Mở rộng đa ngôn ngữ (C++, Java, JavaScript, Python dự phòng) chạy trong sandbox cô lập.
- **Socratic AI Hint Assistant:** Giáo viên bật/tắt AI theo từng phòng. AI chỉ giải thích lỗi và gợi ý tư duy, tuyệt đối không in toàn bộ lời giải.
- **Zero-Friction Deploy on Render:** Chạy SQLite mặc định ở local, tự động chuyển mượt sang PostgreSQL trên Render thông qua `render.yaml`.

## Cấu trúc thư mục
```text
HuyRoom/
├── AGENTS.md                   # Luật chơi & hướng dẫn bắt buộc cho AI Coding Agents
├── render.yaml                 # Render Blueprint (1-click deploy Web + PostgreSQL)
├── .env.example                # Mẫu biến môi trường
├── backend/
│   ├── requirements.txt
│   └── app/
│       ├── main.py             # FastAPI entrypoint + mount static frontend
│       ├── core/               # Config, Database (SQLite/PostgreSQL), Security
│       ├── models/             # SQLAlchemy 2.0 ORM models (khớp docs/ERD.md)
│       ├── schemas/            # Pydantic v2 request/response DTOs
│       ├── api/                # REST API endpoints (/api/v1/...)
│       ├── ws/                 # Realtime RoomHub (O(1) lookup, WebSocket router)
│       └── services/           # Compiler (Piston), AI Hint, Room management
├── frontend/
│   ├── index.html              # Màn hình vào phòng (Học sinh & Giáo viên)
│   ├── workspace.html          # Không gian code thực hành (Monaco + Pyodide + AI)
│   ├── teacher.html            # Dashboard quản lý lớp & Live-edit từng học sinh
│   ├── css/                    # Design tokens chuẩn Tỉ lệ vàng (1 : 1.618)
│   └── js/
│       ├── config.js           # API/WS URL auto-discovery
│       ├── editor.js           # Monaco Editor loader & helper
│       ├── ws-client.js        # Reconnecting WebSocket client
│       └── compiler/           # Pyodide Web Worker + Hybrid Runner (Pyodide/Piston)
├── docs/
│   ├── TECH_STACK.md           # Phân tích FastAPI vs Django Channels & DB strategy
│   ├── FLOW.md                 # Đặc tả luồng nghiệp vụ & Mermaid Sequence Diagram
│   ├── ERD.md                  # Mermaid ERD & chi tiết bảng cơ sở dữ liệu
│   ├── API_SPEC.md             # Chuẩn REST API & WebSocket events (JSON mẫu)
│   └── COMPILER.md             # Kiến trúc Hybrid Compiler (Pyodide + Piston)
└── skills/
    ├── dsa-oop-standards.md    # Quy tắc DSA, SOLID & tối ưu độ phức tạp
    └── ui-golden-ratio.md      # Hệ thống thiết kế chuẩn Tỉ lệ vàng (1 : 1.618)
```

## Chạy nhanh tại máy cá nhân (Local Quickstart)
```bash
# 1. Tạo môi trường ảo Python
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate

# 2. Cài đặt thư viện
pip install -r backend/requirements.txt

# 3. Tạo file cấu hình môi trường
copy .env.example .env

# 4. Khởi chạy server (tự tạo SQLite huyroom.db & phục vụ cả Frontend + Backend)
uvicorn app.main:app --app-dir backend --reload --host 0.0.0.0 --port 8000
```
Mở trình duyệt tại `http://localhost:8000` (giao diện web) và `http://localhost:8000/docs` (Swagger UI).

## Dành cho AI Coding Agents
Trước khi sửa bất kỳ file nào, hãy đọc tuần tự:
1. `AGENTS.md`
2. `docs/TECH_STACK.md`, `docs/FLOW.md`, `docs/ERD.md`, `docs/API_SPEC.md`, `docs/COMPILER.md`
3. `skills/dsa-oop-standards.md` và `skills/ui-golden-ratio.md`
