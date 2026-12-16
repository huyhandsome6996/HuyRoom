/**
 * Inkscape Lesson Profiles & Authentic UI Shell Metadata
 * Grounded in SGK Tin học 10 (Kết nối tri thức với cuộc sống) — §4.12 (Tiết 18 - TH)
 */

export const LESSON_4_12 = {
  id: "bai12",
  code: "§4.12",
  title: "Bài 12: Phần mềm thiết kế đồ họa (Thực hành)",
  subtitle: "Tiết 18 • Làm quen giao diện Inkscape, vẽ hình cơ bản, tô màu & thứ tự lớp",
  activeTools: ["select", "rect", "ellipse", "star"],
  activeMenuActions: [
    "file_new",
    "file_open_svg",
    "file_save_svg",
    "edit_undo",
    "edit_redo",
    "edit_duplicate",
    "edit_delete",
    "object_raise_top",
    "object_raise",
    "object_lower",
    "object_lower_bottom",
  ],
  defaultPrompt: [
    "NHIỆM VỤ 1 — Vẽ một bông hoa (Hình 12.5 SGK):",
    "• Bước 1: Chọn công cụ Hình tròn/Elip (E), vẽ 1 hình tròn làm đài hoa và 1 hình elip làm cánh hoa. Tô màu ở bảng màu dưới đáy.",
    "• Bước 2: Chọn cánh hoa, nháy chuột phải → Duplicate (hoặc Ctrl+D) để nhân bản nhiều cánh hoa.",
    "• Bước 3: Dùng công cụ Chọn (S). Nháy lần 1 để phóng to/thu nhỏ; nháy lần 2 lên cánh hoa để hiện mũi tên cong rồi xoay và xếp quanh đài hoa.",
    "",
    "NHIỆM VỤ 2 — Vẽ Quốc kì Việt Nam (Hình 12.6 SGK):",
    "• Bước 1: Chọn công cụ Đa giác/Ngôi sao (*). Trên Thanh điều khiển thuộc tính, chọn Ngôi sao, đặt Corners = 5 và Spoke ratio = 0.4. Vẽ và tô màu vàng.",
    "• Bước 2: Chọn công cụ Hình chữ nhật (R), vẽ nền lá cờ tỉ lệ 2:3 và tô màu đỏ (lúc này hình chữ nhật sẽ che ngôi sao).",
    "• Bước 3: Dùng công cụ Chọn (S), chọn hình chữ nhật đỏ rồi bấm nút Đưa xuống lớp dưới (Lower / PageDown) trên thanh thuộc tính để ngôi sao hiện ra.",
    "",
    "MẸO BẢNG MÀU INKSCAPE: Click chuột trái = tô màu nền (Fill) • Giữ Shift + Click = tô màu viền (Stroke).",
  ].join("\n"),
};

/**
 * Full Inkscape Toolbox in authentic vertical order.
 * Only tools listed in LESSON_4_12.activeTools have live code enabled;
 * all others remain visible as familiar Inkscape UI shells with lesson tooltips.
 */
export const INKSCAPE_TOOLBOX = [
  {
    id: "select",
    name: "Chọn và biến đổi đối tượng",
    shortName: "Select",
    shortcut: "S",
    lesson: "§4.12",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 3l12 9-5.5 1.5L9 19 5 3z" fill="currentColor" fill-opacity="0.18"/></svg>`,
  },
  {
    id: "node",
    name: "Chỉnh sửa điểm nút đường cong (Node)",
    shortName: "Node",
    shortcut: "N",
    lesson: "§4.14",
    lockedHint: "Công cụ Chỉnh điểm nút (Node) — sẽ học ở Bài 14 (chưa mở trong Tiết 18).",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 18C8 6 16 6 20 18"/><rect x="10" y="7" width="4" height="4" fill="currentColor"/><circle cx="4" cy="18" r="2"/><circle cx="20" cy="18" r="2"/></svg>`,
  },
  {
    id: "rect",
    name: "Vẽ hình chữ nhật và hình vuông",
    shortName: "Rectangle",
    shortcut: "R",
    lesson: "§4.12",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="6" width="16" height="12" rx="1.5" fill="currentColor" fill-opacity="0.16"/></svg>`,
  },
  {
    id: "box3d",
    name: "Vẽ hộp 3D (3D Box)",
    shortName: "3D Box",
    shortcut: "X",
    lesson: "Nâng cao",
    lockedHint: "Công cụ Hộp 3D — không nằm trong nội dung thực hành Bài 12.",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>`,
  },
  {
    id: "ellipse",
    name: "Vẽ hình tròn, hình elip và cung",
    shortName: "Circle/Ellipse",
    shortcut: "E",
    lesson: "§4.12",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="12" rx="8.5" ry="6.5" fill="currentColor" fill-opacity="0.16"/></svg>`,
  },
  {
    id: "star",
    name: "Vẽ đa giác và ngôi sao",
    shortName: "Star/Polygon",
    shortcut: "*",
    lesson: "§4.12",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l2.7 5.6 6.2.9-4.5 4.4 1.1 6.1L12 17.1 6.5 20l1.1-6.1-4.5-4.4 6.2-.9L12 3z" fill="currentColor" fill-opacity="0.18"/></svg>`,
  },
  {
    id: "spiral",
    name: "Vẽ đường xoắn ốc (Spiral)",
    shortName: "Spiral",
    shortcut: "I",
    lesson: "Nâng cao",
    lockedHint: "Công cụ Xoắn ốc (Spiral) — không nằm trong nội dung thực hành Bài 12.",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 12a1 1 0 1 0 1 1 2.5 2.5 0 1 1-2.5-2.5 4.5 4.5 0 1 1 4.5 4.5 6.8 6.8 0 1 1-6.8-6.8"/></svg>`,
  },
  {
    id: "pen",
    name: "Vẽ đường cong Bézier (Pen)",
    shortName: "Bézier Pen",
    shortcut: "B",
    lesson: "§4.14",
    lockedHint: "Công cụ Đường cong Bézier (Pen) — sẽ học ở Bài 14 (chưa mở trong Tiết 18).",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 19l7-7-3-3-7 7-2 5 5-2z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18"/></svg>`,
  },
  {
    id: "pencil",
    name: "Vẽ nét tự do (Pencil)",
    shortName: "Pencil",
    shortcut: "P",
    lesson: "§4.14",
    lockedHint: "Công cụ Bút chì tự do — sẽ học ở Bài 14 (chưa mở trong Tiết 18).",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M17 3a2.8 2.8 0 1 1 4 4L8 20l-5 1 1-5L17 3z"/></svg>`,
  },
  {
    id: "calligraphy",
    name: "Bút thư pháp (Calligraphy)",
    shortName: "Calligraphy",
    shortcut: "C",
    lesson: "Nâng cao",
    lockedHint: "Công cụ Bút thư pháp — không nằm trong nội dung thực hành Bài 12.",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 4c-5 1-9 5-11 10l-3 6 6-3c5-2 9-6 10-11z"/></svg>`,
  },
  {
    id: "text",
    name: "Tạo và chỉnh sửa văn bản (Text)",
    shortName: "Text",
    shortcut: "T",
    lesson: "§4.14",
    lockedHint: "Công cụ Văn bản (Text) — sẽ học ở Bài 14 (chưa mở trong Tiết 18).",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M5 6h14M12 6v13M9 19h6"/></svg>`,
  },
  {
    id: "gradient",
    name: "Tô màu chuyển sắc (Gradient)",
    shortName: "Gradient",
    shortcut: "G",
    lesson: "§4.13",
    lockedHint: "Công cụ Gradient — sẽ học ở Bài 13 (chưa mở trong Tiết 18).",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="5" width="16" height="14" rx="2"/><line x1="7" y1="12" x2="17" y2="12"/><circle cx="7" cy="12" r="2" fill="currentColor"/><rect x="15" y="10" width="4" height="4"/></svg>`,
  },
  {
    id: "dropper",
    name: "Chọn màu từ hình (Dropper)",
    shortName: "Dropper",
    shortcut: "D",
    lesson: "§4.13",
    lockedHint: "Công cụ Hút màu (Dropper) — sẽ học ở Bài 13 (chưa mở trong Tiết 18).",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M19 5a2.1 2.1 0 0 0-3 0l-2 2-1-1-2 2 1 1-6 6v4h4l6-6 1 1 2-2-1-1 2-2a2.1 2.1 0 0 0 0-3z"/></svg>`,
  },
  {
    id: "bucket",
    name: "Đổ màu vùng kín (Paint Bucket)",
    shortName: "Bucket",
    shortcut: "U",
    lesson: "Nâng cao",
    lockedHint: "Công cụ Đổ màu — không nằm trong nội dung thực hành Bài 12.",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M19 11l-8-8-7 7 8 8 7-7z"/><path d="M20 14c1.5 2 2 3.2 2 4a2 2 0 1 1-4 0c0-.8.5-2 2-4z"/></svg>`,
  },
  {
    id: "tweak",
    name: "Tinh chỉnh đối tượng (Tweak)",
    shortName: "Tweak",
    shortcut: "W",
    lesson: "Nâng cao",
    lockedHint: "Công cụ Tinh chỉnh (Tweak) — không nằm trong nội dung thực hành Bài 12.",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="8" cy="12" r="3"/><circle cx="16" cy="8" r="2.5"/><circle cx="16" cy="16" r="2.5"/></svg>`,
  },
  {
    id: "zoom",
    name: "Phóng to / Thu nhỏ (Zoom)",
    shortName: "Zoom",
    shortcut: "Z",
    lesson: "Nâng cao",
    lockedHint: "Bạn có thể thu phóng nhanh bằng thanh Zoom ở góc dưới phải.",
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="6.5"/><line x1="16" y1="16" x2="20.5" y2="20.5"/></svg>`,
  },
];

/**
 * Authentic Inkscape top menu bar structure.
 * Items with `action` in LESSON_4_12.activeMenuActions execute live;
 * others act as educational UI shells.
 */
export const INKSCAPE_MENUS = [
  {
    id: "file",
    label: "File",
    items: [
      { action: "file_new", label: "New (Trang mới)", shortcut: "Ctrl+N" },
      { action: "file_open_svg", label: "Open... (Mở file .svg)", shortcut: "Ctrl+O" },
      { action: "file_save_svg", label: "Save (Lưu file .svg)", shortcut: "Ctrl+S" },
      { action: "file_export_png", label: "Export PNG Image...", shortcut: "Shift+Ctrl+E", lockedHint: "Xuất ảnh PNG sẽ thực hành ở Bài 15." },
    ],
  },
  {
    id: "edit",
    label: "Edit",
    items: [
      { action: "edit_undo", label: "Undo (Hoàn tác)", shortcut: "Ctrl+Z" },
      { action: "edit_redo", label: "Redo (Làm lại)", shortcut: "Ctrl+Y" },
      { action: "edit_duplicate", label: "Duplicate (Nhân bản)", shortcut: "Ctrl+D" },
      { action: "edit_delete", label: "Delete (Xóa đối tượng)", shortcut: "Del" },
    ],
  },
  {
    id: "view",
    label: "View",
    items: [
      { action: "view_grid", label: "Page Grid (Lưới trang)", lockedHint: "Chế độ lưới nâng cao — chưa cần dùng ở Bài 12." },
      { action: "view_guides", label: "Guides (Đường gióng)", lockedHint: "Đường gióng — chưa cần dùng ở Bài 12." },
    ],
  },
  {
    id: "layer",
    label: "Layer",
    items: [
      { action: "layer_panel", label: "Layers and Objects...", lockedHint: "Quản lý nhiều lớp (Layers) — học sâu hơn ở Bài 13." },
    ],
  },
  {
    id: "object",
    label: "Object",
    items: [
      { action: "object_raise_top", label: "Raise to Top (Đưa lên trên cùng)", shortcut: "Home" },
      { action: "object_raise", label: "Raise (Đưa lên 1 lớp)", shortcut: "PgUp" },
      { action: "object_lower", label: "Lower (Đưa xuống 1 lớp)", shortcut: "PgDn" },
      { action: "object_lower_bottom", label: "Lower to Bottom (Đưa xuống dưới cùng)", shortcut: "End" },
      { action: "object_group", label: "Group (Nhóm đối tượng)", shortcut: "Ctrl+G", lockedHint: "Lệnh Nhóm/Tách nhóm — sẽ học ở Bài 13." },
      { action: "object_fill_stroke", label: "Fill and Stroke...", shortcut: "Shift+Ctrl+F", lockedHint: "Hộp thoại Fill & Stroke nâng cao — sẽ học ở Bài 13. Ở Bài 12 dùng bảng màu dưới đáy nhé!" },
    ],
  },
  {
    id: "path",
    label: "Path",
    items: [
      { action: "path_union", label: "Union (Hợp)", shortcut: "Ctrl++", lockedHint: "Các phép toán Path (Hợp/Hiệu/Giao) — sẽ học ở Bài 13." },
      { action: "path_difference", label: "Difference (Hiệu)", shortcut: "Ctrl+-", lockedHint: "Các phép toán Path (Hợp/Hiệu/Giao) — sẽ học ở Bài 13." },
      { action: "path_intersection", label: "Intersection (Giao)", shortcut: "Ctrl+*", lockedHint: "Các phép toán Path (Hợp/Hiệu/Giao) — sẽ học ở Bài 13." },
    ],
  },
  {
    id: "text",
    label: "Text",
    items: [
      { action: "text_put_on_path", label: "Put on Path (Đặt chữ theo đường cong)", lockedHint: "Làm việc với Văn bản — sẽ học ở Bài 14." },
    ],
  },
  {
    id: "filters",
    label: "Filters",
    items: [
      { action: "filters_shell", label: "Shadows and Glows...", lockedHint: "Bộ lọc hiệu ứng (Filters) — nằm ngoài phạm vi Bài 12." },
    ],
  },
  {
    id: "extensions",
    label: "Extensions",
    items: [
      { action: "ext_shell", label: "Manage Extensions...", lockedHint: "Tiện ích mở rộng — nằm ngoài phạm vi Bài 12." },
    ],
  },
  {
    id: "help",
    label: "Help",
    items: [
      { action: "help_shell", label: "Inkscape Manual (Bài 12 KNTT)", lockedHint: "Xem hướng dẫn 2 nhiệm vụ thực hành ở bảng Đề bài bên phải nhé!" },
    ],
  },
];

/**
 * Curated Inkscape Default Color Palette for bottom bar
 * (Starts with 'none', grayscale, Vietnam flag red/yellow, flower pastels & standard hues)
 */
export const INKSCAPE_PALETTE = [
  { color: "none", label: "Không màu (None)" },
  { color: "#000000", label: "Đen" },
  { color: "#333333", label: "Xám đậm" },
  { color: "#666666", label: "Xám vừa" },
  { color: "#999999", label: "Xám nhạt" },
  { color: "#CCCCCC", label: "Bạc" },
  { color: "#FFFFFF", label: "Trắng" },
  { color: "#DA251D", label: "Đỏ Quốc kì (#DA251D)" },
  { color: "#FF0000", label: "Đỏ tươi" },
  { color: "#FF5252", label: "Đỏ san hô" },
  { color: "#FF7F2A", label: "Cam" },
  { color: "#FF9F43", label: "Cam ấm" },
  { color: "#FFCC00", label: "Vàng đậm" },
  { color: "#FFFF00", label: "Vàng Quốc kì (#FFFF00)" },
  { color: "#FFE680", label: "Vàng nhạt" },
  { color: "#80E522", label: "Xanh cốm" },
  { color: "#2ECC71", label: "Xanh lá tươi" },
  { color: "#1FB88A", label: "Xanh ngọc" },
  { color: "#008000", label: "Xanh lá đậm" },
  { color: "#00D4AA", label: "Ngọc lam" },
  { color: "#38BDF8", label: "Xanh da trời" },
  { color: "#0066FF", label: "Xanh dương" },
  { color: "#5B6CFF", label: "Xanh tím HuyRoom" },
  { color: "#1E3A8A", label: "Xanh navy" },
  { color: "#8B5CF6", label: "Tím violet" },
  { color: "#C084FC", label: "Tím oải hương" },
  { color: "#EC4899", label: "Hồng đậm" },
  { color: "#FF80B2", label: "Hồng cánh hoa" },
  { color: "#FBCFE8", label: "Hồng phấn" },
  { color: "#A05A2C", label: "Nâu gỗ" },
  { color: "#D4AA00", label: "Vàng đồng" },
];
