import time
import httpx
from fastapi import HTTPException

from app.core.config import Settings, get_settings

SOCRATIC_SYSTEM_PROMPT = (
    "Bạn là trợ lý học lập trình Socratic thân thiện của lớp học HuyRoom. "
    "NHIỆM VỤ: Giúp học sinh tự phát hiện và sửa lỗi trong mã nguồn bằng tiếng Việt dễ hiểu, khích lệ.\n"
    "QUY TẮC BẮT BUỘC:\n"
    "1. TUYỆT ĐỐI KHÔNG viết lại toàn bộ code đáp án hoàn chỉnh để học sinh chép.\n"
    "2. Trả lời ngắn gọn đúng 3 mục:\n"
    "   - **Vị trí cần xem:** Chỉ rõ dòng hoặc khối lệnh đang có vấn đề.\n"
    "   - **Nguyên nhân:** Giải thích lỗi cú pháp hoặc logic bằng ngôn ngữ thân thiện.\n"
    "   - **Câu hỏi gợi mở:** Đặt 1 câu hỏi nhỏ để học sinh tự sửa.\n"
)


class AIHintService:
    """Socratic AI mentor with O(1) per-participant cooldown guard."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        # O(1) lookup: participant_id -> last monotonic timestamp
        self._last_request_ts: dict[str, float] = {}

    def _enforce_cooldown(self, participant_id: str) -> None:
        now = time.monotonic()
        cooldown = self._settings.ai_hint_rate_limit_seconds
        last = self._last_request_ts.get(participant_id)
        if last is not None and (now - last) < cooldown:
            wait_s = int(cooldown - (now - last)) + 1
            raise HTTPException(
                status_code=429,
                detail=f"Bạn vui lòng thử tự sửa và đợi thêm {wait_s} giây trước khi xin gợi ý tiếp nhé.",
            )
        self._last_request_ts[participant_id] = now

    async def generate_hint(
        self,
        *,
        participant_id: str,
        language: str,
        assignment_prompt: str,
        code: str,
        stderr: str,
        question: str,
    ) -> tuple[str, str]:
        self._enforce_cooldown(participant_id)

        if not self._settings.ai_api_key.strip():
            fallback = (
                "1. **Vị trí cần xem:** Hãy kiểm tra dòng được nhắc đến trong khung báo lỗi (hoặc câu lệnh gần vị trí bạn vừa sửa).\n"
                "2. **Nguyên nhân:** Trợ lý AI chưa được cấu hình `AI_API_KEY` trên server, nhưng thông báo lỗi thường chỉ thẳng cú pháp hoặc kiểu dữ liệu chưa khớp.\n"
                "3. **Câu hỏi gợi mở:** Bạn hãy thử đọc lại dòng báo lỗi cuối cùng và kiểm tra dấu ngoặc, dấu hai chấm `:` hoặc tên biến xem đã khớp chưa nhé!"
            )
            return fallback, "offline-socratic-fallback"

        user_content = (
            f"Ngôn ngữ: {language}\n"
            f"Đề bài hiện tại:\n{assignment_prompt or '(Không có đề bài)'}\n\n"
            f"Code hiện tại của học sinh:\n```{language}\n{code}\n```\n\n"
            f"Thông báo lỗi (stderr):\n{stderr or '(Không có lỗi biên dịch, học sinh hỏi về logic)'}\n\n"
            f"Câu hỏi thêm của học sinh: {question or 'Giúp em tìm lỗi với ạ.'}"
        )

        url = f"{self._settings.ai_api_base_url.rstrip('/')}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self._settings.ai_api_key}",
            "Content-Type": "application/json",
        }
        body = {
            "model": self._settings.ai_model,
            "temperature": 0.4,
            "max_tokens": 450,
            "messages": [
                {"role": "system", "content": SOCRATIC_SYSTEM_PROMPT},
                {"role": "user", "content": user_content},
            ],
        }

        async with httpx.AsyncClient(timeout=20) as client:
            resp = await client.post(url, headers=headers, json=body)
            if resp.status_code >= 400:
                raise HTTPException(status_code=502, detail="Không thể kết nối tới nhà cung cấp AI.")
            data = resp.json()

        hint_text = data["choices"][0]["message"]["content"].strip()
        return hint_text, self._settings.ai_model


ai_hint_service = AIHintService(get_settings())
