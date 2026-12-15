# Skill: Golden Ratio (1 : 1.618) UI Design System for HuyRoom

Mọi màn hình HTML/CSS trong **HuyRoom** phải áp dụng hệ thống **Tỉ lệ vàng ($\varphi \approx 1.618$)** kết hợp thẩm mỹ **Chuyên nghiệp, hiện đại nhưng ngộ nghĩnh, dễ thương, thân thiện** (gam màu sáng/pastel dịu mắt, bo góc mềm mại, trợ lý linh vật vui nhộn) để học sinh hào hứng viết code.

---

## 1. Hằng số Toán học & Quy luật Chia Khung (Layout Proportions)

Từ hằng số vàng $\varphi = 1.618$:
- **Tỉ lệ phân chia nhị phân chuẩn:** $\frac{1}{1 + \varphi} \approx \mathbf{38.2\%}$ và $\frac{\varphi}{1 + \varphi} \approx \mathbf{61.8\%}$.
- **Tỉ lệ phân chia bậc 2** (chia tiếp phần $38.2\%$ hoặc $61.8\%$ theo $\varphi$): $\mathbf{23.6\%}$ và $\mathbf{38.2\%}$.

### Áp dụng trực tiếp cho 3 màn hình chính của HuyRoom

1. **Màn hình 1 — Vào phòng / Tạo phòng (`index.html`):**
   - Bố cục 2 cột trên Desktop:
     - Cột trái (**38.2%**): Khung giới thiệu vui nhộn, linh vật HuyRoom (chú mèo/robot lập trình thân thiện) và trạng thái lớp học.
     - Cột phải (**61.8%**): Thẻ hành động chính (Tab "Học sinh vào phòng" & "Giáo viên tạo phòng") với ô nhập mã phòng to, rõ ràng.
2. **Màn hình 2 — Không gian Thực hành Học sinh (`workspace.html`):**
   - Chia ngang (Horizontal Split):
     - Cột trái (**38.2%**): **Đề bài thực hành** + **Thẻ Trợ lý AI Gợi ý (Socratic Mascot)** xếp theo chiều dọc (trên **61.8%** đề bài, dưới **38.2%** khung trợ lý AI).
     - Cột phải (**61.8%**): Không gian lập trình chính.
   - Chia dọc bên trong cột phải (**61.8%**):
     - Trên (**61.8%** chiều cao): **Monaco Code Editor** (khung gõ code chính, rộng rãi, ưu tiên tầm nhìn).
     - Dưới (**38.2%** chiều cao): **Khung Input (stdin) & Output / Console** (bản thân thanh này cũng chia `38.2%` Input / `61.8%` Output).
3. **Màn hình 3 — Dashboard Giáo viên (`teacher.html`):**
   - Chia ngang (Horizontal Split):
     - Cột trái (**38.2%**): Danh sách lớp học (thẻ từng học sinh với avatar tròn ngộ nghĩnh, chấm xanh online, badge `Pass / Error / AI Hint`) + hộp **Giao đề bài nhanh**.
     - Cột phải (**61.8%**): **Live Code Inspector & Direct Editor** (trên **61.8%** Monaco Editor đồng bộ trực tiếp bài học sinh đang chọn; dưới **38.2%** Output chạy code + thanh thao tác nhanh: Highlight dòng lỗi, Bật/Tắt AI).

---

## 2. Hệ thống Chữ (Golden Typography Scale)

Dùng hệ số nhân $\varphi = 1.618$ và bước trung gian $\sqrt{\varphi} \approx 1.272$ từ cỡ chữ gốc `16px (1rem)`:

| Token CSS | Công thức | Giá trị (px / rem) | Ứng dụng |
| :--- | :--- | :---: | :--- |
| `--hr-text-xs` | $1 / \sqrt{\varphi}$ | `12.6px` (`0.786rem`) | Badge trạng thái, nhãn thời gian, dòng phụ |
| `--hr-text-sm` | chuẩn nhỏ | `14px` (`0.875rem`) | Code editor, console output, nút phụ |
| `--hr-text-base` | $1$ | `16px` (`1rem`) | Văn bản đề bài, nội dung chính (`line-height: 1.618`) |
| `--hr-text-md` | $\sqrt{\varphi}$ | `20.4px` (`1.272rem`) | Tiêu đề panel, tên học sinh đang chọn |
| `--hr-text-lg` | $\varphi$ | `25.9px` (`1.618rem`) | Tiêu đề trang, mã phòng `HUY402` |
| `--hr-text-xl` | $\varphi^2$ | `41.9px` (`2.618rem`) | Tiêu đề Hero ở màn hình chào mừng |

- **Font khuyến nghị:**
  - Giao diện (UI): `'Nunito'`, `'Quicksand'`, hoặc `'Plus Jakarta Sans'` (nét bo tròn thân thiện, đọc tiếng Việt sắc nét).
  - Code & Console: `'JetBrains Mono'`, `'Fira Code'`, `monospace`.
- **Chiều cao dòng (Line-height):** Luôn đặt `1.618` cho đoạn văn bản đọc đề bài để mắt học sinh không bị mỏi.

---

## 3. Hệ thống Khoảng cách Fibonacci / Golden Spacing

Dùng dãy Fibonacci (xấp xỉ lũy thừa $\varphi$) để mọi padding, margin và gap hài hòa tuyệt đối:

| Token CSS | Giá trị | Ứng dụng |
| :--- | :---: | :--- |
| `--hr-space-2xs` | `5px` | Khoảng cách giữa icon và nhãn badge |
| `--hr-space-xs` | `8px` | Gap nhỏ giữa các nút toolbar |
| `--hr-space-sm` | `13px` | Padding nội bộ thẻ học sinh, ô input |
| `--hr-space-md` | `21px` | Padding tiêu chuẩn của Card / Panel, gap giữa 2 cột |
| `--hr-space-lg` | `34px` | Khoảng cách giữa các khu vực lớn |
| `--hr-space-xl` | `55px` | Chiều cao Top Navigation Bar (`55px`) |

---

## 4. Bảng màu Pastel Thân thiện & Bo góc Mềm

```css
:root {
  --hr-phi: 1.618;
  --hr-ratio-minor: 38.2%;
  --hr-ratio-major: 61.8%;

  /* Bảng màu sáng / pastel dịu mắt */
  --hr-bg-canvas: #F8FAFF;       /* Nền kem xanh siêu dịu */
  --hr-bg-surface: #FFFFFF;      /* Nền thẻ trắng sạch */
  --hr-bg-pastel-mint: #E8F8F2;  /* Nhấn trạng thái Pass / Online */
  --hr-bg-pastel-peach: #FFF1E6; /* Nhấn hộp AI Gợi ý / Thông báo ấm */
  --hr-bg-pastel-lilac: #F1EDFF; /* Nhấn thẻ học sinh đang chọn */

  --hr-primary: #5B6CFF;         /* Xanh tím hiện đại, tươi sáng */
  --hr-primary-hover: #4657EE;
  --hr-accent-mint: #1FB88A;     /* Nút Run Code nổi bật */
  --hr-accent-amber: #FF9F43;    /* Nút AI Gợi ý thân thiện */
  --hr-danger-soft: #FF6B7A;     /* Báo lỗi dịu mắt, không gây hoảng sợ */

  --hr-text-main: #232946;
  --hr-text-muted: #64708A;
  --hr-border-soft: #E3E8F7;

  /* Bo góc mềm theo Fibonacci */
  --hr-radius-sm: 8px;
  --hr-radius-md: 13px;
  --hr-radius-lg: 21px;
  --hr-radius-pill: 999px;
}
```

---

## 5. Quy tắc Responsive (Desktop $\rightarrow$ Tablet $\rightarrow$ Mobile)
- **Desktop ($\ge 1024\text{px}$):** Giữ nguyên lưới chia cột `grid-template-columns: 38.2fr 61.8fr;` và chiều dọc `grid-template-rows: 61.8fr 38.2fr;`.
- **Tablet ($768\text{px} - 1023\text{px}$):** Thu gọn cột trái thành ngăn kéo (collapsible drawer) hoặc xếp dọc tỉ lệ `auto / 1fr`, ưu tiên tối thiểu `55vh` cho Monaco Editor.
- **Mobile ($< 768\text{px}$):** Chuyển sang thanh chuyển Tab gọn gàng (`Đề bài` | `Code` | `Output` | `AI`), tránh ép 2 cột chen chúc.

---

## 6. Checklist Kiểm tra UI trước khi Commit
- [ ] Layout chính sử dụng đúng biến `--hr-ratio-minor` (`38.2%`) và `--hr-ratio-major` (`61.8%`) hoặc `38.2fr 61.8fr`.
- [ ] Mọi khoảng cách (`padding`, `gap`, `margin`) chỉ sử dụng các token `--hr-space-*` (không điền số tùy tiện như `17px`, `23px`).
- [ ] Mọi màu sắc đọc từ `css/tokens.css`, đảm bảo độ tương phản chữ $\ge 4.5:1$ (WCAG AA).
- [ ] Thông báo lỗi code có tông màu dịu (`--hr-danger-soft`) đi kèm gợi ý thân thiện để học sinh không sợ sai.
- [ ] Không dùng `innerHTML` khi render code hoặc `stdout`/`stderr`.
