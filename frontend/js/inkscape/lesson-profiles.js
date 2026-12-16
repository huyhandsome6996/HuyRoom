/**
 * Inkscape Lesson Profiles & Authentic Inkscape 1.4 Upstream UI Metadata
 * Grounded in SGK Tin học 10 (Kết nối tri thức với cuộc sống) — §4.12 (Tiết 18 - TH)
 * Uses official multicolor symbolic SVG icons & 431-color inkscape.gpl palette from gitlab.com/inkscape/inkscape (INKSCAPE_1_4).
 */
import { INKSCAPE_UPSTREAM_ICONS, INKSCAPE_OFFICIAL_PALETTE } from "/js/inkscape/upstream-assets.js";

export function getUpstreamIcon(name, fallbackSvg = "") {
  return INKSCAPE_UPSTREAM_ICONS[name] || fallbackSvg;
}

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
    "PHÍM TẮT: Ctrl+K = Toàn màn hình giống hệt Inkscape thật • Click bảng màu = Tô nền (Fill) • Shift+Click = Tô viền (Stroke).",
  ].join("\n"),
};

/**
 * Exact 23 Inkscape Desktop Windows Toolbox tools (rows: 3 - 5 - 4 - 4 - 4 - 3)
 * Active §4.12 tools run live code; other tools stay authentic visual shells.
 */
export const INKSCAPE_TOOLBOX = [
  // Row 1 (3): Pointer, Node Editor, Shape Builder
  { id: "select", name: "Select and transform objects (Chọn & biến đổi)", shortcut: "S", row: 1, icon: getUpstreamIcon("tool-pointer") },
  { id: "node", name: "Edit paths by nodes (Chỉnh sửa nút)", shortcut: "N", row: 1, lockedHint: "Chỉnh sửa điểm neo (Node) sẽ học ở Bài 13 — Bài 12 dùng Chọn (S) để co giãn và xoay nhé!", icon: getUpstreamIcon("tool-node-editor") },
  { id: "shapebuilder", name: "Shape Builder (Ghép hình)", shortcut: "X", row: 1, lockedHint: "Công cụ ghép hình nâng cao — chưa cần dùng ở Bài 12.", icon: getUpstreamIcon("draw-booleans") },

  // Row 2 (5): Rectangle, Ellipse, Star/Polygon, 3D Box, Spiral
  { id: "rect", name: "Create rectangles and squares (Hình chữ nhật / vuông)", shortcut: "R", row: 2, icon: getUpstreamIcon("draw-rectangle") },
  { id: "ellipse", name: "Create circles, ellipses, and arcs (Hình tròn / elip)", shortcut: "E", row: 2, icon: getUpstreamIcon("draw-ellipse") },
  { id: "star", name: "Create stars and polygons (Đa giác / Ngôi sao)", shortcut: "*", row: 2, icon: getUpstreamIcon("draw-polygon-star") },
  { id: "box3d", name: "Create 3D boxes (Hộp 3D)", shortcut: "B", row: 2, lockedHint: "Vẽ khối hộp 3D — nằm ngoài phạm vi Bài 12.", icon: getUpstreamIcon("draw-cuboid") },
  { id: "spiral", name: "Create spirals (Hình xoắn ốc)", shortcut: "I", row: 2, lockedHint: "Hình xoắn ốc — nằm ngoài phạm vi Bài 12.", icon: getUpstreamIcon("draw-spiral") },

  // Row 3 (4): Pen, Pencil, Calligraphy, Text
  { id: "pen", name: "Draw Bezier curves and straight lines (Bút Bezier)", shortcut: "B", row: 3, lockedHint: "Công cụ Bút Bezier — sẽ học ở Bài 13.", icon: getUpstreamIcon("draw-path") },
  { id: "pencil", name: "Draw freehand lines (Vẽ tự do)", shortcut: "P", row: 3, lockedHint: "Công cụ vẽ tự do — sẽ học ở Bài 13.", icon: getUpstreamIcon("draw-freehand") },
  { id: "calligraphy", name: "Draw calligraphic or brush strokes (Bút thư pháp)", shortcut: "C", row: 3, lockedHint: "Bút thư pháp — nằm ngoài phạm vi Bài 12.", icon: getUpstreamIcon("draw-calligraphic") },
  { id: "text", name: "Create and edit text objects (Văn bản)", shortcut: "T", row: 3, lockedHint: "Công cụ Văn bản — sẽ học ở Bài 14.", icon: getUpstreamIcon("draw-text") },

  // Row 4 (4): Gradient, Mesh, Dropper, Paint Bucket
  { id: "gradient", name: "Create and edit gradients (Tô chuyển sắc)", shortcut: "G", row: 4, lockedHint: "Tô chuyển sắc — sẽ học ở Bài 13. Bài 12 dùng bảng màu dưới đáy để tô màu đơn sắc nhé!", icon: getUpstreamIcon("color-gradient") },
  { id: "mesh", name: "Create and edit meshes (Lưới màu)", shortcut: "", row: 4, lockedHint: "Lưới màu nâng cao — nằm ngoài phạm vi Bài 12.", icon: getUpstreamIcon("mesh-gradient") },
  { id: "dropper", name: "Pick colors from image (Hút màu)", shortcut: "D", row: 4, lockedHint: "Hút màu — chưa cần dùng ở Bài 12.", icon: getUpstreamIcon("color-picker") },
  { id: "bucket", name: "Fill bounded areas (Đổ màu)", shortcut: "U", row: 4, lockedHint: "Bài 12 chỉ cần chọn hình rồi Click màu ở bảng màu dưới đáy!", icon: getUpstreamIcon("color-fill") },

  // Row 5 (4): Tweak, Spray, Eraser, Connector
  { id: "tweak", name: "Tweak objects by sculpting or painting", shortcut: "W", row: 5, lockedHint: "Biến dạng tự do — nằm ngoài phạm vi Bài 12.", icon: getUpstreamIcon("tool-tweak") },
  { id: "spray", name: "Spray objects by sculpting or painting", shortcut: "A", row: 5, lockedHint: "Phun đối tượng — nằm ngoài phạm vi Bài 12.", icon: getUpstreamIcon("tool-spray") },
  { id: "eraser", name: "Erase existing paths (Tẩy)", shortcut: "Shift+E", row: 5, lockedHint: "Muốn xóa hình ở Bài 12, chọn hình rồi bấm phím Delete nhé!", icon: getUpstreamIcon("draw-eraser") },
  { id: "connector", name: "Create diagram connectors (Đường nối sơ đồ)", shortcut: "O", row: 5, lockedHint: "Nối sơ đồ — nằm ngoài phạm vi Bài 12.", icon: getUpstreamIcon("draw-connector") },

  // Row 6 (3): Measure, Zoom, Pages
  { id: "measure", name: "Measure objects (Thước đo)", shortcut: "M", row: 6, lockedHint: "Thước đo khoảng cách — chưa cần dùng ở Bài 12.", icon: getUpstreamIcon("tool-measure") },
  { id: "zoom", name: "Zoom in or out (Phóng to / Thu nhỏ)", shortcut: "Z", row: 6, lockedHint: "Bạn có thể chỉnh mức thu phóng ở ô Z: 66% góc dưới phải nhé!", icon: getUpstreamIcon("zoom") },
  { id: "pages", name: "Create and edit document pages (Quản lý trang)", shortcut: "", row: 6, lockedHint: "Quản lý nhiều trang — chưa cần dùng ở Bài 12.", icon: getUpstreamIcon("tool-pages") },
];

/**
 * Exact Inkscape 1.4 Right Commands Bar (share/ui/toolbar-commands.ui)
 */
export const INKSCAPE_COMMANDS_GROUPS = [
  [
    { action: "file_new", title: "Create new document (Ctrl+N)", icon: getUpstreamIcon("document-new") },
    { action: "file_open_svg", title: "Open an existing document (Ctrl+O)", icon: getUpstreamIcon("document-open") },
    { action: "file_save_svg", title: "Save document (Ctrl+S)", icon: getUpstreamIcon("document-save") },
    { action: "shell_print", title: "Print document (Ctrl+P)", lockedHint: "In trực tiếp — hãy lưu file .svg để nộp bài nhé!", icon: getUpstreamIcon("document-print") },
  ],
  [
    { action: "file_open_svg", title: "Import SVG (Ctrl+I)", icon: getUpstreamIcon("document-import") },
    { action: "file_save_svg", title: "Export SVG (Shift+Ctrl+E)", icon: getUpstreamIcon("document-export") },
  ],
  [
    { action: "edit_undo", title: "Undo last action (Ctrl+Z)", icon: getUpstreamIcon("edit-undo") },
    { action: "edit_redo", title: "Do again last undone action (Ctrl+Y)", icon: getUpstreamIcon("edit-redo") },
  ],
  [
    { action: "edit_duplicate", title: "Copy / Duplicate (Ctrl+D)", icon: getUpstreamIcon("edit-copy") },
    { action: "edit_delete", title: "Cut / Delete (Del)", icon: getUpstreamIcon("edit-cut") },
    { action: "edit_duplicate", title: "Paste / Duplicate (Ctrl+D)", icon: getUpstreamIcon("edit-paste") },
  ],
  [
    { action: "view_zoom_fit", title: "Zoom to fit page in window", icon: getUpstreamIcon("zoom-fit-selection") },
    { action: "view_zoom_fit", title: "Zoom to fit drawing", icon: getUpstreamIcon("zoom-fit-drawing") },
    { action: "view_zoom_fit", title: "Zoom to fit page", icon: getUpstreamIcon("zoom-fit-page") },
    { action: "view_zoom_fit", title: "Center page in window", icon: getUpstreamIcon("zoom-center-page") },
  ],
  [
    { action: "edit_duplicate", title: "Duplicate selected objects (Ctrl+D)", icon: getUpstreamIcon("edit-duplicate") },
    { action: "shell_clone", title: "Create a clone (Alt+D)", lockedHint: "Tạo bản sao liên kết (Clone) — Bài 12 dùng Duplicate (Ctrl+D) nhé!", icon: getUpstreamIcon("edit-clone") },
    { action: "shell_unlink", title: "Unlink clone (Shift+Alt+D)", lockedHint: "Hủy liên kết Clone — chưa cần dùng ở Bài 12.", icon: getUpstreamIcon("edit-clone-unlink") },
  ],
  [
    { action: "shell_group", title: "Group selected objects (Ctrl+G)", lockedHint: "Nhóm đối tượng (Group) — sẽ học ở Bài 13.", icon: getUpstreamIcon("object-group") },
    { action: "shell_ungroup", title: "Ungroup selected groups (Shift+Ctrl+G)", lockedHint: "Tách nhóm (Ungroup) — sẽ học ở Bài 13.", icon: getUpstreamIcon("object-ungroup") },
  ],
  [
    { action: "shell_fill_stroke", title: "Fill and Stroke (Shift+Ctrl+F)", lockedHint: "Hộp thoại Fill & Stroke nâng cao — Bài 12 dùng bảng màu đáy nhé!", icon: getUpstreamIcon("dialog-fill-and-stroke") },
    { action: "shell_text_font", title: "Text and Font (Shift+Ctrl+T)", lockedHint: "Chỉnh phông chữ — sẽ học ở Bài 14.", icon: getUpstreamIcon("dialog-text-and-font") },
    { action: "shell_objects", title: "Layers and Objects (Shift+Ctrl+L)", lockedHint: "Quản lý lớp (Layers) — sẽ học ở Bài 13.", icon: getUpstreamIcon("dialog-objects") },
    { action: "shell_align", title: "Align and Distribute (Shift+Ctrl+A)", lockedHint: "Căn lề tự động — sẽ học ở Bài 13.", icon: getUpstreamIcon("dialog-align-and-distribute") },
    { action: "shell_doc_props", title: "Document Properties (Shift+Ctrl+D)", lockedHint: "Trang vẽ đã chuẩn A4 (210 × 297 mm) cho Bài 12 rồi!", icon: getUpstreamIcon("document-properties") },
    { action: "shell_prefs", title: "Preferences (Shift+Ctrl+P)", lockedHint: "Tùy chỉnh phần mềm — chưa cần dùng ở Bài 12.", icon: getUpstreamIcon("preferences-system") },
  ],
];

export const INKSCAPE_MENUS = [
  {
    id: "file",
    label: "File",
    items: [
      { action: "file_new", label: "New (Tạo bản vẽ mới)", shortcut: "Ctrl+N" },
      { action: "file_open_svg", label: "Open... (Mở tệp .svg)", shortcut: "Ctrl+O" },
      { action: "file_save_svg", label: "Save (Lưu tệp .svg)", shortcut: "Ctrl+S" },
      { action: "file_export_png", label: "Export PNG Image...", lockedHint: "Xuất ảnh PNG — ở Bài 12 các em chỉ cần lưu tệp .svg chuẩn là đủ nhé!" },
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
      { action: "layer_panel", label: "Layers and Objects...", lockedHint: "Quản lý nhiều lớp (Layers) — học ở Bài 13." },
    ],
  },
  {
    id: "object",
    label: "Object",
    items: [
      { action: "object_raise_top", label: "Raise to Top (Lên trên cùng)", shortcut: "Home" },
      { action: "object_raise", label: "Raise (Lên 1 lớp)", shortcut: "PgUp" },
      { action: "object_lower", label: "Lower (Xuống 1 lớp)", shortcut: "PgDn" },
      { action: "object_lower_bottom", label: "Lower to Bottom (Xuống dưới cùng)", shortcut: "End" },
      { action: "object_group", label: "Group (Nhóm đối tượng)", shortcut: "Ctrl+G", lockedHint: "Lệnh Nhóm/Tách nhóm — sẽ học ở Bài 13." },
      { action: "object_fill_stroke", label: "Fill and Stroke...", shortcut: "Shift+Ctrl+F", lockedHint: "Hộp thoại Fill & Stroke nâng cao — sẽ học ở Bài 13. Ở Bài 12 dùng bảng màu dưới đáy nhé!" },
    ],
  },
  {
    id: "path",
    label: "Path",
    items: [
      { action: "path_union", label: "Union (Hợp)", shortcut: "Ctrl++", lockedHint: "Phép toán Path (Hợp/Hiệu/Giao) — sẽ học ở Bài 13." },
      { action: "path_difference", label: "Difference (Hiệu)", shortcut: "Ctrl+-", lockedHint: "Phép toán Path (Hợp/Hiệu/Giao) — sẽ học ở Bài 13." },
      { action: "path_intersection", label: "Intersection (Giao)", shortcut: "Ctrl+*", lockedHint: "Phép toán Path (Hợp/Hiệu/Giao) — sẽ học ở Bài 13." },
    ],
  },
  {
    id: "text",
    label: "Text",
    items: [
      { action: "text_put_on_path", label: "Put on Path", lockedHint: "Làm việc với Văn bản — sẽ học ở Bài 14." },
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
      { action: "help_shell", label: "Inkscape Manual (Bài 12 KNTT)", lockedHint: "Bấm nút 'Đề bài & AI' (hoặc thoát Ctrl+K) để xem hướng dẫn 2 nhiệm vụ SGK nhé!" },
    ],
  },
];

// Official 431-color Inkscape Default Palette split into 2 authentic scrollable rows (even/odd or top/bottom halves)
const _allPalette = INKSCAPE_OFFICIAL_PALETTE.map(([color, label]) => ({ color, label }));
export { INKSCAPE_OFFICIAL_PALETTE };
// Row 1: exact 14 grays + 12 primary colors + first half of hue ramps (matches desktop top strip)
export const INKSCAPE_PALETTE_ROW1 = [
  ..._allPalette.slice(0, 26),
  ..._allPalette.slice(26).filter((_, idx) => idx % 2 === 0),
];
// Row 2: companion tints/shades below (exact 2-row compact strip seen in Windows Inkscape)
export const INKSCAPE_PALETTE_ROW2 = [
  ..._allPalette.slice(26).filter((_, idx) => idx % 2 === 1),
];
