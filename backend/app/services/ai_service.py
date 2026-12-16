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


SOCRATIC_INKSCAPE_PROMPT = (
    "Bạn là trợ lý học thiết kế đồ họa vector Inkscape (SGK Tin học 10 - Kết nối tri thức, Bài 12) của lớp học HuyRoom. "
    "NHIỆM VỤ: Đọc cấu trúc mã SVG hiện tại của học sinh và giúp các em tự phát hiện lỗi thiết kế hoặc thao tác bằng tiếng Việt dễ hiểu, khích lệ.\n"
    "QUY TẮC BẮT BUỘC:\n"
    "1. TUYỆT ĐỐI KHÔNG viết lại mã SVG hoàn chỉnh để học sinh chép.\n"
    "2. Chỉ hướng dẫn bằng thao tác Inkscape trong Bài 12 (vẽ hình tròn/elip, hình chữ nhật, ngôi sao 5 cánh Spoke ratio 0.4, "
    "nháy lần 1 co giãn / nháy lần 2 xoay, Duplicate Ctrl+D, Click bảng màu tô nền, Shift+Click tô viền, đưa lớp lên/xuống Raise/Lower).\n"
    "3. Trả lời ngắn gọn đúng 3 mục:\n"
    "   - **Vị trí cần xem:** Chỉ rõ hình hoặc thứ tự lớp (layer/order) đang có vấn đề.\n"
    "   - **Nguyên nhân:** Giải thích thân thiện (ví dụ: hình chữ nhật vẽ sau đang che ngôi sao, hoặc chưa nhân bản/xoay cánh hoa).\n"
    "   - **Câu hỏi gợi mở:** Đặt 1 câu hỏi nhỏ kèm tên công cụ/phím tắt để học sinh tự chỉnh.\n"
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

        is_inkscape = language == "inkscape"

        if not self._settings.ai_api_key.strip():
            if is_inkscape:
                has_rect = "<rect" in code
                has_star = "<polygon" in code or 'data-shape="star"' in code
                has_ellipse = "<ellipse" in code or "<circle" in code
                rect_after_star = has_rect and has_star and (code.rfind("<rect") > code.rfind("<polygon"))
                if rect_after_star:
                    fallback = (
                        "1. **Vị trí cần xem:** Kiểm tra thứ tự lớp giữa hình chữ nhật và hình ngôi sao trong bản vẽ.\n"
                        "2. **Nguyên nhân:** Trong SVG/Inkscape, hình chữ nhật vẽ sau sẽ nằm ở lớp trên và che khuất hình ngôi sao vẽ trước.\n"
                        "3. **Câu hỏi gợi mở:** Em hãy dùng công cụ Chọn (Select), nháy vào hình chữ nhật rồi bấm nút Đưa xuống lớp dưới (Lower / PageDown) trên Thanh điều khiển thuộc tính xem ngôi sao có hiện ra không nhé!"
                    )
                elif has_ellipse and not has_rect:
                    fallback = (
                        "1. **Vị trí cần xem:** Quan sát các cánh hoa (hình elip) quanh đài hoa ở giữa.\n"
                        "2. **Nguyên nhân:** Để vẽ bông hoa đều và đẹp trong Bài 12, em cần nhân bản cánh hoa (chuột phải → Duplicate hoặc Ctrl+D) và xoay từng cánh.\n"
                        "3. **Câu hỏi gợi mở:** Em đã thử nháy chuột lần 2 vào cánh hoa bằng công cụ Select để hiện mũi tên cong xoay chưa?"
                    )
                else:
                    fallback = (
                        "1. **Vị trí cần xem:** Quan sát các hình cơ bản và màu nền/viền trên vùng trang vẽ.\n"
                        "2. **Nguyên nhân:** Trong Bài 12, em dùng 4 công cụ chính (Chọn, Hình chữ nhật, Hình tròn/elip, Đa giác/Ngôi sao) kết hợp bảng màu dưới đáy.\n"
                        "3. **Câu hỏi gợi mở:** Em nhớ mẹo Inkscape không: nháy chuột trái vào bảng màu để tô nền (Fill), còn giữ Shift + nháy chuột vào bảng màu sẽ đổi màu gì nhỉ?"
                    )
                return fallback, "offline-inkscape-socratic"

            fallback = (
                "1. **Vị trí cần xem:** Hãy kiểm tra dòng được nhắc đến trong khung báo lỗi (hoặc câu lệnh gần vị trí bạn vừa sửa).\n"
                "2. **Nguyên nhân:** Trợ lý AI chưa được cấu hình `AI_API_KEY` trên server, nhưng thông báo lỗi thường chỉ thẳng cú pháp hoặc kiểu dữ liệu chưa khớp.\n"
                "3. **Câu hỏi gợi mở:** Bạn hãy thử đọc lại dòng báo lỗi cuối cùng và kiểm tra dấu ngoặc, dấu hai chấm `:` hoặc tên biến xem đã khớp chưa nhé!"
            )
            return fallback, "offline-socratic-fallback"

        system_prompt = SOCRATIC_INKSCAPE_PROMPT if is_inkscape else SOCRATIC_SYSTEM_PROMPT
        user_content = (
            f"Ngôn ngữ / Chế độ: {language}\n"
            f"Đề bài hiện tại:\n{assignment_prompt or '(Không có đề bài)'}\n\n"
            f"{'Mã SVG bản vẽ hiện tại của học sinh' if is_inkscape else 'Code hiện tại của học sinh'}:\n```{'xml' if is_inkscape else language}\n{code}\n```\n\n"
            f"Thông báo lỗi / ghi chú:\n{stderr or '(Không có lỗi biên dịch)'}\n\n"
            f"Câu hỏi thêm của học sinh: {question or 'Giúp em kiểm tra bài với ạ.'}"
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
                {"role": "system", "content": system_prompt},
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
