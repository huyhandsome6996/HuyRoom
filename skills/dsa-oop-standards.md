# Skill: DSA & OOP Engineering Standards for HuyRoom

Mọi AI Coding Agent và lập trình viên đóng góp cho **HuyRoom** phải tuân thủ bộ tiêu chuẩn cấu trúc dữ liệu, giải thuật và lập trình hướng đối tượng (OOP / SOLID) dưới đây nhằm đảm bảo hệ thống chạy mượt trên tài nguyên hạn chế (Render Free Tier 512MB RAM) khi cả lớp cùng gõ code realtime.

---

## 1. Nguyên tắc Lập trình Hướng Đối tượng (SOLID)

| Nguyên tắc | Ứng dụng cụ thể trong HuyRoom | Phản mẫu cần tránh (Anti-pattern) |
| :--- | :--- | :--- |
| **S — Single Responsibility** | Tách biệt rõ: `RoomHub` (quản lý kết nối WS in-memory), `RoomService` (CRUD phòng/đề bài), `CompilerService` (biên dịch), `AIHintService` (gợi ý Socratic). | Nhồi hết query DB, gửi WebSocket và gọi API AI vào chung một hàm route FastAPI. |
| **O — Open/Closed** | Định nghĩa `BaseCompilerAdapter` (ABC) và `BaseAIProvider` (ABC). Muốn thêm Judge0 hoặc Gemini chỉ cần tạo class mới kế thừa, không sửa code gọi cũ. | Dùng chuỗi `if engine == "piston": ... elif engine == "judge0": ...` rải rác khắp nơi. |
| **L — Liskov Substitution** | Mọi `CompilerAdapter` đều nhận `ExecutionRequest` và trả `ExecutionResult` chuẩn hóa (`stdout`, `stderr`, `exit_code`, `runtime_ms`, `timed_out`). | Adapter này trả dict raw, adapter kia ném HTTPException làm vỡ tầng trên. |
| **I — Interface Segregation** | Tách schema request/response cho Học sinh và Giáo viên (`StudentJoinResponse` vs `TeacherRoomDetailResponse`). | Dùng chung 1 DTO khổng lồ vô tình lộ `teacher_token` cho học sinh. |
| **D — Dependency Inversion** | Router và Service nhận `Session` (DB) và `BaseCompilerAdapter` qua FastAPI `Depends(...)` thay vì khởi tạo cứng bên trong. | Khởi tạo `httpx.Client()` hoặc `sqlite3.connect()` cứng trong hàm xử lý. |

---

## 2. Cấu trúc Dữ liệu & Tối ưu Độ phức tạp cho Realtime WebSocket

### 2.1. Quản lý Phòng học & Kết nối: Hash Map lồng nhau $O(1)$
Không bao giờ lưu danh sách kết nối trong `list` rồi duyệt tuyến tính $O(N)$ mỗi khi học sinh gõ một phím.

- **Cấu trúc chuẩn trong `RoomHub`:**
  ```python
  from dataclasses import dataclass, field
  from collections import deque
  from fastapi import WebSocket

  @dataclass
  class RoomState:
      # Tra cứu WebSocket của học sinh theo participant_id: O(1)
      students: dict[str, WebSocket] = field(default_factory=dict)
      # Hỗ trợ giáo viên mở nhiều tab Dashboard cùng lúc: O(1) thêm/xóa
      teachers: set[WebSocket] = field(default_factory=set)
      # Ánh xạ mỗi kết nối giáo viên đang focus xem học sinh nào: O(1)
      teacher_focus: dict[WebSocket, str | None] = field(default_factory=dict)
      # Bộ nhớ đệm code mới nhất theo participant_id để giáo viên bấm vào thấy ngay: O(1)
      latest_code: dict[str, dict] = field(default_factory=dict)
      # Ring buffer (giới hạn cố định 20 kết quả gần nhất) tránh rò rỉ RAM: O(1) append
      recent_events: deque[dict] = field(default_factory=lambda: deque(maxlen=20))
  ```

### 2.2. Bảng Độ phức tạp Mục tiêu (Time & Space Complexity)

| Thao tác nghiệp vụ | Cấu trúc dữ liệu | Độ phức tạp Thời gian | Độ phức tạp Bộ nhớ |
| :--- | :--- | :---: | :---: |
| Tìm phòng theo `room_code` | `dict[str, RoomState]` | $O(1)$ | $O(R)$ ($R$: số phòng hoạt động) |
| Tìm WebSocket của học sinh | `RoomState.students[pid]` | $O(1)$ | $O(S)$ ($S$: số học sinh trong phòng) |
| Giáo viên sửa trực tiếp 1 học sinh | Tra cứu trực tiếp `students[pid]` | $O(1)$ | $O(1)$ |
| Học sinh gõ phím gửi lên giáo viên | Chỉ gửi toàn văn cho giáo viên đang `focus == pid` | $O(T)$ ($T \approx 1$) | $O(\text{len(code)})$ |
| Lưu lịch sử log tạm in-memory | `collections.deque(maxlen=20)` | $O(1)$ | $O(1)$ cố định (không phình RAM) |
| Giới hạn hàng đợi biên dịch Piston | `asyncio.Semaphore(K)` | $O(1)$ acquire/release | $O(K)$ |
| Rate-limit AI Hint theo học sinh | `dict[str, float]` (monotonic timestamp) | $O(1)$ | $O(S)$ |

### 2.3. Tối ưu Băng thông & Ghi CSDL (Debouncing + Coalescing)
1. **Frontend Debounce (`150ms`):** Học sinh gõ nhanh 10 ký tự/giây không được bắn 10 frame WebSocket. Gom thay đổi trong cửa sổ `150ms` thành 1 bản tin `code_change`.
2. **Backend DB Write Coalescing:** Không thực hiện `UPDATE code_snapshots` xuống PostgreSQL/SQLite ở mỗi frame WebSocket. Cập nhật ngay trong RAM (`RoomState.latest_code`) trong $O(1)$, chỉ flush xuống DB sau mỗi `2s` không gõ, khi bấm **Run**, hoặc khi học sinh ngắt kết nối.
3. **Tránh N+1 Query:** Khi tải Dashboard giáo viên (`GET /api/v1/rooms/{code}`), dùng truy vấn gộp hoặc `selectinload` thay vì lặp từng học sinh để query riêng.

---

## 3. Ví dụ Mẫu Chuẩn (Strategy Pattern + Concurrency Guard)
```python
from abc import ABC, abstractmethod
import asyncio

class BaseCompilerAdapter(ABC):
    @abstractmethod
    async def execute(self, language: str, code: str, stdin: str = "") -> dict:
        """Thực thi mã nguồn trong môi trường cô lập và trả về kết quả chuẩn hóa."""

class ThrottledCompilerService:
    def __init__(self, adapter: BaseCompilerAdapter, max_concurrency: int = 8) -> None:
        self._adapter = adapter
        self._semaphore = asyncio.Semaphore(max_concurrency)

    async def run(self, language: str, code: str, stdin: str = "") -> dict:
        async with self._semaphore:
            return await self._adapter.execute(language=language, code=code, stdin=stdin)
```

---

## 4. Checklist Kiểm tra trước khi Merge / Commit
- [ ] Không có vòng lặp tìm kiếm tuyến tính `for item in list` cho dữ liệu có thể đánh chỉ mục bằng `dict`/`set`.
- [ ] Mọi bộ đệm in-memory (log, lịch sử, rate-limit) đều có giới hạn kích thước (`maxlen`) hoặc cơ chế dọn dẹp khi phòng đóng để chống memory leak trên Render 512MB RAM.
- [ ] Mọi tác vụ I/O mạng (Piston API, AI API) đều dùng `async`/`await` với `httpx.AsyncClient` và có `timeout` tường minh (không dùng `requests` đồng bộ làm nghẽn Event Loop FastAPI).
- [ ] Các lớp mới tuân thủ SOLID, có đầy đủ Python type hints và tách khỏi tầng Router.
- [ ] Xử lý ngắt kết nối WebSocket (`WebSocketDisconnect`) luôn có khối `finally` để giải phóng bộ nhớ trong `RoomHub`.
