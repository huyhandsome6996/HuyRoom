# Skill: Golden Ratio (1 : 1.618) UI Design System for HuyRoom

Mọi màn hình HTML/CSS trong **HuyRoom** phải tuân thủ hệ thống **Tỉ lệ vàng ($\varphi \approx 1.618$)** đã đồng bộ giữa `frontend/css/tokens.css` và bộ thiết kế **Stitch AI** (`design/stitch_export/stitch_huyroom_live_coding_classroom/huyroom_design_system.md`): phong cách **chuyên nghiệp, hiện đại, sáng sủa, thân thiện và ngộ nghĩnh** để học sinh hứng thú học lập trình.

---

## 1. Hằng số Toán học & Quy luật Chia Khung (Layout Proportions)

Từ hằng số vàng $\varphi = 1.618$:
- **Tỉ lệ phân chia nhị phân chuẩn:** $\frac{1}{1 + \varphi} \approx \mathbf{38.2\%}$ và $\frac{\varphi}{1 + \varphi} \approx \mathbf{61.8\%}$.
- **Grid chuẩn trên Desktop (`>= 1024px`):** `grid-template-columns: 38.2fr 61.8fr;` và `grid-template-rows: 61.8fr 38.2fr;`.

### Áp dụng trực tiếp cho 3 màn hình chính của HuyRoom

1. **Màn hình 1 — Vào phòng / Tạo phòng (`frontend/index.html`):**
   - Nền chấm bi dịu mắt (`dot-grid-bg`, khoảng cách `21px`), biểu tượng code bay nhẹ (`{ }`, `</>`, `λ`, `def()`).
   - Cột trái (**38.2%**): Thẻ gradient pastel tím-xanh bạc hà, ảnh linh vật `/assets/mascot-hero.png`, khẩu hiệu khích lệ và 3 huy hiệu tính năng (`Đồng bộ thời gian thực`, `Biên dịch tức thì`, `Gợi ý thông minh`).
   - Cột phải (**61.8%**): Thẻ trắng sạch có thanh chuyển tab dạng viên thuốc (`Học sinh vào phòng` / `Giáo viên tạo phòng`), ô nhập mã phòng chữ in hoa cỡ lớn (`HUY402`) và nút hành động chính nổi bật.
2. **Màn hình 2 — Không gian Thực hành Học sinh (`frontend/workspace.html`):**
   - Thanh Topbar cao `55px` (`--hr-space-xl`) chứa logo + avatar `/assets/mascot-avatar.png`, tên phòng, huy hiệu trạng thái đồng bộ xanh bạc hà có chấm nhịp đập (`animate-pulse`), huy hiệu ngôn ngữ và nút `Giơ tay` (`Raise Hand`).
   - Cột trái (**38.2%**) chia dọc:
     - Trên (**61.8%**): **Đề bài thực hành** (tiêu đề, mô tả Markdown dễ đọc với `line-height: 1.618`, 2 hộp ví dụ Input/Output nền pastel).
     - Dưới (**38.2%**): **Trợ lý AI Gợi ý (`AI Hint Buddy`)** nền đào ấm (`#FFF1E6`), nút cam `#FF9F43` (`Gợi ý sửa lỗi — Không lộ đáp án!`) và bong bóng gợi ý 3 bước Socratic (*1. Vị trí cần xem / 2. Nguyên nhân / 3. Câu hỏi gợi mở*).
   - Cột phải (**61.8%**) chia dọc:
     - Trên (**61.8%**): **Monaco Code Editor** (`#editor-container`) kèm thanh công cụ (`Chạy code` xanh ngọc `#1FB88A`, `Nạp code mẫu`, huy hiệu nổi khi giáo viên đang cùng sửa code).
     - Dưới (**38.2%**): Chia ngang `38.2fr 61.8fr` cho **Input (`stdin`)** và **Output & Lỗi** (thẻ lỗi hồng san hô dịu `#FFF0F2` viền `#FF6B7A` để học sinh không sợ sai).
3. **Màn hình 3 — Dashboard Giáo viên (`frontend/teacher.html`):**
   - Thanh Topbar cao `55px`: Tên lớp, nút sao chép mã phòng & link mời, công tắc bật/tắt **AI Gợi ý**, chọn ngôn ngữ và nút `+ Giao đề bài mới`.
   - Cột trái (**38.2%**): **Danh sách lớp trực tuyến (Live Roster)** kèm ô tìm kiếm, bộ lọc (`Tất cả`, `Cần hỗ trợ`, `Đang lỗi`), danh sách thẻ học sinh có avatar tròn pastel, chấm xanh online, badge trạng thái (`Đang gõ...`, `Đạt`, `Lỗi`, `Đã dùng AI`) và ngăn/modal giao đề bài nhanh.
   - Cột phải (**61.8%**) chia dọc:
     - Trên (**61.8%**): **Live Code Inspector** gắn Monaco Editor (`#teacher-editor`) đồng bộ trực tiếp code học sinh đang chọn + nút đánh dấu dòng lỗi.
     - Dưới (**38.2%**): Chia ngang `61.8fr 38.2fr` cho **Kết quả chạy gần nhất của học sinh** và **Nhật ký gợi ý AI (`AI Hint Log`)**.

---

## 2. Hệ thống Chữ (Golden Typography Scale)

Dùng hệ số nhân $\varphi = 1.618$ và bước trung gian $\sqrt{\varphi} \approx 1.272$ từ cỡ chữ gốc `16px (1rem)`:

| Token CSS / Stitch | Giá trị | Font Family | Ứng dụng |
| :--- | :---: | :--- | :--- |
| `--hr-text-xs` / `label-sm` | `12.6px` (`0.786rem`) | `Plus Jakarta Sans` (700) | Badge trạng thái, nhãn phụ, timestamp |
| `--hr-text-sm` / `code` | `14px` (`0.875rem`) | `JetBrains Mono` (400–600) | Monaco Editor, Console Output, stdin |
| `--hr-text-base` / `body-md` | `16px` (`1rem`) | `Nunito` (500, `lh: 1.618`) | Đề bài thực hành, giải thích gợi ý AI |
| `--hr-text-md` / `title-lg` | `20.4px` (`1.272rem`) | `Plus Jakarta Sans` (700) | Tiêu đề card, tên học sinh đang xem |
| `--hr-text-lg` / `headline-md` | `25.9px` (`1.618rem`) | `Plus Jakarta Sans` (800) | Tiêu đề khu vực, mã phòng `HUY402` |
| `--hr-text-xl` / `display-lg` | `41.9px` (`2.618rem`) | `Plus Jakarta Sans` (800) | Tiêu đề Hero màn hình chào mừng |

- **Icon hệ thống:** Sử dụng **Google Material Symbols Outlined** (`material-symbols-outlined`) đồng bộ với thiết kế Stitch AI.

---

## 3. Hệ thống Khoảng cách & Bo góc Fibonacci

| Token CSS / Stitch | Giá trị | Ứng dụng |
| :--- | :---: | :--- |
| `--hr-space-2xs` / `fib-5` | `5px` | Khoảng cách giữa icon và chữ trong badge |
| `--hr-space-xs` / `fib-8` | `8px` | Gap nhỏ giữa các nút toolbar |
| `--hr-space-sm` / `fib-13` | `13px` | Padding nội bộ thẻ học sinh, ô input, bo góc `rounded-md` (`13px`) |
| `--hr-space-md` / `fib-21` | `21px` | Padding chuẩn của Card/Panel, gap lưới chính, bo góc `rounded-lg` (`21px`) |
| `--hr-space-lg` / `fib-34` | `34px` | Khoảng cách khối lớn trên Landing Hero |
| `--hr-space-xl` / `nav-height` | `55px` | Chiều cao thanh Top Navigation Bar |

---

## 4. Bảng màu Pastel Thân thiện (Đồng bộ Stitch Design System)

```css
:root {
  --hr-phi: 1.618;
  --hr-ratio-minor: 38.2%;
  --hr-ratio-major: 61.8%;

  /* Canvas & Surfaces */
  --hr-bg-canvas: #F8FAFF;           /* surface */
  --hr-bg-surface: #FFFFFF;          /* surface-container */
  --hr-bg-surface-low: #F4F6FC;      /* surface-container-low */
  --hr-terminal-surface: #1E243D;    /* terminal-surface */

  /* Pastel Accents */
  --hr-bg-pastel-mint: #E8F8F2;      /* mint-pastel (Pass / Synced) */
  --hr-bg-pastel-peach: #FFF1E6;     /* peach-pastel (AI Hint Buddy) */
  --hr-bg-pastel-lilac: #F1EDFF;     /* lilac-pastel (Selected Student) */

  /* Interactive & Semantic Colors */
  --hr-primary: #5B6CFF;             /* primary */
  --hr-primary-hover: #4657EE;       /* primary-hover */
  --hr-accent-mint: #1FB88A;         /* run-cta */
  --hr-accent-amber: #FF9F43;        /* hint-cta */
  --hr-danger-soft: #FF6B7A;         /* error */
  --hr-danger-container: #FFF0F2;    /* error-container */
  --hr-on-danger-container: #8C1D2B; /* on-error-container */

  --hr-text-main: #232946;           /* on-surface */
  --hr-text-muted: #64708A;          /* on-surface-variant */
  --hr-border-soft: #E3E8F7;         /* outline-variant */
}
```

---

## 5. Quy tắc Chuyển đổi từ Stitch Export sang Production Frontend
1. **Viewport Height:** Thay `min-h-[1024px]` (có gắn `data-stitch-vh`) bằng `min-h-screen` trên `index.html` và `h-screen overflow-hidden` (trên desktop `lg:`) cho `workspace.html` / `teacher.html`.
2. **Monaco Editor Mounting:** Không giữ `<pre>` code giả lập của Stitch; luôn mount `SyncedMonacoEditor` vào `#editor-container` và `#teacher-editor` với chiều cao linh hoạt (`flex-1 min-h-[260px]`).
3. **Asset Paths:** Luôn dùng ảnh đã tách sẵn tại `/assets/mascot-hero.png` và `/assets/mascot-avatar.png`, tuyệt đối không nhúng chuỗi base64 dài vào HTML.
4. **WCAG Contrast:** Chữ trên nút `primary` (`#5B6CFF`) dùng màu trắng `#FFFFFF`; chữ trên nút `run-cta` (`#1FB88A`) và `hint-cta` (`#FF9F43`) dùng `#232946`.

---

## 6. Checklist Kiểm tra UI trước khi Commit
- [ ] Layout chính chia đúng `38.2fr 61.8fr` (ngang) và `61.8fr 38.2fr` (dọc) trên desktop.
- [ ] Mọi khoảng cách tuân theo chuỗi Fibonacci (`5px, 8px, 13px, 21px, 34px, 55px`).
- [ ] Toàn bộ nhãn giao diện đã được Việt hóa tự nhiên, thân thiện với học sinh.
- [ ] Monaco Editor co giãn chuẩn khi resize cửa sổ mà không bị xung đột CSS.
- [ ] Không dùng `innerHTML` khi hiển thị code hoặc `stdout`/`stderr` của học sinh.
