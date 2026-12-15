# COMPILER.md — Kiến trúc Hybrid Open-Source Compiler cho Render

## 1. Tại sao chọn Kiến trúc Hybrid (Pyodide + Piston)?

Khi deploy trên **Render Web Service** (gói Free/Starter), việc tự chạy Docker-in-Docker cho Judge0 hoặc chạy `subprocess`/`exec()` trực tiếp trên server đều có rủi ro lớn:
- **Không thể chạy `exec()` trực tiếp:** Chỉ cần 1 học sinh gõ `import os; os.system("rm -rf /")` hoặc `print(os.environ)` là lộ toàn bộ biến môi trường (`DATABASE_URL`, `AI_API_KEY`) và sập server.
- **Render không hỗ trợ Docker-in-Docker để nhúng Judge0/Isolate ngay trong 1 Web Service free.**

Vì vậy, HuyRoom triển khai **Hybrid Compiler Pattern**:

| Tầng thực thi | Công nghệ mã nguồn mở | Ngôn ngữ hỗ trợ | Chạy ở đâu? | Ưu điểm trên Render |
| :--- | :--- | :--- | :--- | :--- |
| **Tầng 1 (Chính)** | **Pyodide** (CPython biên dịch sang WebAssembly) | **Python 3** | Trình duyệt học sinh (bên trong **Web Worker**) | **0% CPU/RAM server**, miễn phí vĩnh viễn, không cần mạng sau khi cache, cô lập 100%, diệt vòng lặp vô hạn bằng `worker.terminate()`. |
| **Tầng 2 (Mở rộng)** | **Piston** (`github.com/engineer-man/piston`) | **C++, Java, JavaScript, Python (fallback)** | Sandbox API ngoài hoặc tự host Docker trên VPS/Linux server riêng | Hỗ trợ biên dịch đa ngôn ngữ chuẩn, chạy trong Linux sandbox có giới hạn bộ nhớ & thời gian. |

---

## 2. Cơ chế hoạt động Tầng 1: Pyodide Web Worker (`frontend/js/compiler/`)

### Tệp mã nguồn đã tích hợp sẵn
- `frontend/js/compiler/pyodide-worker.js`: Chạy trong luồng nền riêng (Web Worker), tải Pyodide từ CDN (`cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js`), chuyển hướng `sys.stdout`, `sys.stderr`, và giả lập `sys.stdin` từ hộp nhập dữ liệu (`stdin`) của học sinh.
- `frontend/js/compiler/runner.js`: Lớp điều phối `HybridCodeRunner`:
  1. Nếu ngôn ngữ là `python` và người dùng chọn chế độ nhanh (`pyodide`), gửi `{ code, stdin }` sang `pyodide-worker.js`.
  2. Khởi chạy bộ đếm timeout (`5000ms`). Nếu code rơi vào vòng lặp vô hạn (`while True: pass`), `HybridCodeRunner` gọi `worker.terminate()`, trả về thông báo `Time Limit Exceeded (> 5000ms)` và tự khởi tạo lại worker sạch cho lần chạy tiếp theo.
  3. Sau khi có kết quả `{ stdout, stderr, exit_code, runtime_ms }`, Frontend gửi sự kiện WebSocket `execution_result` lên server để **giáo viên thấy ngay kết quả trên Dashboard** và lưu vào `execution_logs`.

### Hỗ trợ `input()` trong Python trên Web
Vì Web Worker không có cửa sổ terminal tương tác trực tiếp, `pyodide-worker.js` nạp nội dung khung **Input (stdin)** của giao diện vào `io.StringIO(stdin)` và gán cho `sys.stdin`. Học sinh dùng `input()` và `int(input())` hoạt động y hệt khi chấm bài trên các hệ thống thi lập trình.

---

## 3. Cơ chế hoạt động Tầng 2: Piston Adapter (`backend/app/services/compiler_service.py`)

### Kiến trúc Strategy Pattern
- Interface trừu tượng: `BaseCompilerAdapter` định nghĩa phương thức `async def execute(request: ExecutionRequest) -> ExecutionResult`.
- Triển khai chuẩn: `PistonCompilerAdapter` gọi HTTP POST tới `{PISTON_API_URL}/execute` bằng `httpx.AsyncClient`.
- Dễ dàng thay thế hoặc bổ sung `Judge0CompilerAdapter` mà không sửa bất kỳ dòng code nào trong `api/` hay `frontend/`.

### Cấu hình an toàn & giới hạn tài nguyên
- **Concurrency Control:** Dùng `asyncio.Semaphore(settings.compiler_max_concurrent_jobs)` để tránh quá tải khi cả lớp 30 học sinh bấm Run cùng lúc.
- **Timeout:** Cố định `run_timeout` $\le 3000\text{ms}$ và HTTP client timeout `5s`.
- **Output Truncation:** Mọi `stdout`/`stderr` vượt quá `8000` ký tự đều bị cắt gọn kèm ghi chú `...[Output truncated]` để bảo vệ băng thông WebSocket và trình duyệt.

### Tùy chọn tự host Piston trên máy chủ Linux riêng
Nếu muốn tốc độ cực nhanh và không phụ thuộc endpoint công cộng `emkc.org`, chỉ cần chạy 1 container Docker Piston trên máy chủ Linux (ví dụ máy Debian qua Tailscale hoặc VPS) rồi đổi duy nhất biến môi trường trên Render:
```bash
docker run -d --name piston_api --privileged -p 2000:2000 ghcr.io/engineer-man/piston
# Sau đó cập nhật .env / Render env:
# PISTON_API_URL=https://<your-piston-host>/api/v2
```

---

## 4. Checklist Bảo mật Biên dịch (Bắt buộc)
- [ ] Không bao giờ gọi `eval()`, `exec()`, `compile()`, `os.system()`, `subprocess.run()` cho mã nguồn học sinh tại Backend.
- [ ] Luôn chạy Pyodide trong **Web Worker** (không chạy trên Main UI Thread) để có thể cưỡng chế dừng khi gặp vòng lặp vô hạn.
- [ ] Luôn giới hạn độ dài mã nguồn đầu vào ($\le 32\text{ KB}$) và đầu ra ($\le 8\text{ KB}$).
- [ ] Luôn sanitize/escape HTML khi hiển thị `stdout`/`stderr` trên giao diện (`textContent`, tuyệt đối không dùng `innerHTML`).
