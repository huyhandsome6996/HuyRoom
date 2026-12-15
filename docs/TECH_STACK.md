# TECH_STACK.md — Đánh giá & Chốt Kiến trúc Kỹ thuật HuyRoom

## 1. Đánh giá Backend: FastAPI vs. Django + Django Channels

HuyRoom là nền tảng dạy lập trình thời gian thực (Realtime Sync WebSocket + API nhẹ + deploy trên Render gói Free/Starter với giới hạn 512MB RAM).

| Tiêu chí | **FastAPI (Được chọn)** | Django + Django Channels |
| :--- | :--- | :--- |
| **WebSocket Realtime** | Hỗ trợ `async/await` ASGI gốc, quản lý phòng qua `RoomHub` in-memory cực gọn, không cần cài thêm Redis cho MVP single-instance. | Cần cấu hình thêm Channels, ASGI router riêng, Daphne/Uvicorn và bắt buộc Redis Channel Layer khi muốn broadcast chuẩn. |
| **RAM & Cold-Start trên Render** | ~45–65 MB RAM, khởi động < 2 giây. Rất hợp với Render Free Tier (512 MB RAM). | ~120–180 MB RAM (cộng thêm Redis service), khởi động chậm hơn. |
| **Tốc độ phát triển & Bảo trì** | Code ngắn, rõ ràng, có sẵn Pydantic v2 validation và Swagger UI (`/docs`) tự động cho Frontend/AI Agent kiểm thử. | Mạnh về Django Admin và Auth phức tạp, nhưng dư thừa vì học sinh HuyRoom vào bằng Mã phòng + Tên (không cần đăng ký tài khoản nặng). |
| **Khả năng mở rộng (Scale)** | Dễ cắm thêm Redis Pub/Sub vào `RoomHub` khi nâng cấp lên multi-worker mà không đổi giao diện WebSocket. | Mở rộng tốt với `channels_redis`, nhưng cấu hình nặng ngay từ ngày đầu. |

**Kết luận:** Chọn **FastAPI + Uvicorn + SQLAlchemy 2.0 + Pydantic v2** để đạt hiệu năng Realtime tối ưu, tiêu thụ ít RAM trên Render và có cấu trúc sạch, thân thiện với cả lập trình viên quen Python/Django lẫn các AI Coding Agent.

---

## 2. Frontend: Thuần HTML5 + CSS3 + Vanilla JavaScript + Monaco Editor
- **Không dùng bước build (Zero Build Step):** Không dùng React/Vite/Webpack. Backend FastAPI phục vụ thẳng thư mục `frontend/` qua `StaticFiles`, giúp đồng bộ 1 repo, 1 lần deploy duy nhất trên Render, không gặp lỗi CORS rườm rà.
- **Monaco Editor (CDN):** Nhúng trực tiếp lõi trình soạn thảo của VS Code qua CDN AMD loader (hỗ trợ syntax highlighting Python/C++/Java/JS, auto-indent, đánh dấu dòng lỗi).
- **Thiết kế hệ thống:** Tách rõ `css/tokens.css` (Tỉ lệ vàng `1 : 1.618`, bảng màu pastel thân thiện) và `css/main.css`.

---

## 3. Chiến lược Cơ sở dữ liệu: SQLite (Local) $\leftrightarrow$ PostgreSQL (Render)

### Vấn đề khi deploy lên Render
Hệ thống tệp tin (ephemeral filesystem) của Render Web Service sẽ **bị xóa sạch mỗi khi redeploy hoặc restart container**. Nếu dùng SQLite trên Render, toàn bộ dữ liệu phòng học, đề bài và lịch sử code của học sinh sẽ mất trắng.

### Giải pháp cấu hình chuyển đổi mượt (Zero-Code-Change)
- **Môi trường Local:** Mặc định dùng `DATABASE_URL=sqlite:///./huyroom.db` để học sinh/dev chạy ngay mà không cần cài PostgreSQL.
- **Môi trường Production (Render):** `render.yaml` tự động khai báo một Render Managed PostgreSQL (`huyroom-db`) và tiêm biến môi trường `DATABASE_URL` vào Web Service.
- **Chuẩn hóa URL tự động (`backend/app/core/config.py`):** Render thường cấp chuỗi bắt đầu bằng `postgres://`, trong khi SQLAlchemy 2.0 yêu cầu `postgresql+psycopg://` (hoặc `postgresql://`). Hàm `normalize_database_url()` tự động chuyển đổi tiền tố và chỉ truyền `check_same_thread=False` khi backend là SQLite.
- **Tương thích kiểu dữ liệu:** Mọi model trong `backend/app/models/` dùng kiểu chuẩn SQLAlchemy (`String`, `Text`, `Boolean`, `DateTime`, `Integer`), không dùng kiểu độc quyền của riêng SQLite hay PostgreSQL.

---

## 4. Kiến trúc Deploy trên Render (`render.yaml`)
```text
[Trình duyệt Học sinh / Giáo viên]
   ├── HTTP/HTTPS (HTML/CSS/JS + REST API) ──▶ [Render Web Service: FastAPI + Uvicorn]
   ├── WSS (Realtime Code Sync & Output)   ──▶ [RoomHub In-Memory Manager]
   ├── Chạy Python (Client-side Sandbox)   ──▶ [Pyodide WebAssembly trong Web Worker]
   └── Chạy C++/Java/JS (Fallback/Multi)   ──▶ [FastAPI CompilerService] ──▶ [Piston API Sandbox]
                                                      │
                                                      ▼
                                           [Render PostgreSQL DB]
```
- **WebSocket Keep-Alive:** `render.yaml` cấu hình `--ws-ping-interval 25 --ws-ping-timeout 20` để tránh Render proxy ngắt kết nối WebSocket khi người dùng tạm dừng gõ.
- **Health Check:** Endpoint `GET /api/v1/health` trả về trạng thái ứng dụng và kết nối database.
