/**
 * Multi-theme palette manager & switcher UI for HuyRoom.
 * - Persists selected palette in localStorage ("huyroom_theme")
 * - Syncs across open browser tabs
 * - Dispatches "huyroom:themechange" so Monaco Editor switches between vs / vs-dark live
 */

export const THEME_STORAGE_KEY = "huyroom_theme";

export const THEMES = [
  {
    id: "default",
    name: "Mặc định",
    subtitle: "Periwinkle Pastel",
    monaco: "vs",
    swatches: ["#5B6CFF", "#F8FAFF", "#1FB88A"],
  },
  {
    id: "matcha",
    name: "Trà Xanh",
    subtitle: "Matcha dịu mắt",
    monaco: "vs",
    swatches: ["#2D8A68", "#F4F9F5", "#F5A642"],
  },
  {
    id: "sakura",
    name: "Anh Đào",
    subtitle: "Sakura ngọt ngào",
    monaco: "vs",
    swatches: ["#D94B7C", "#FFF7FA", "#20B596"],
  },
  {
    id: "latte",
    name: "Giấy Ấm",
    subtitle: "Warm Latte chống mỏi mắt",
    monaco: "vs",
    swatches: ["#C85A32", "#FAF5EE", "#2BB689"],
  },
  {
    id: "ocean",
    name: "Biển Xanh",
    subtitle: "Ocean mát mẻ",
    monaco: "vs",
    swatches: ["#0284C7", "#F2F9FF", "#18B894"],
  },
  {
    id: "midnight",
    name: "Đêm Sâu",
    subtitle: "Midnight Dark Mode",
    monaco: "vs-dark",
    swatches: ["#7484FF", "#121629", "#2ED3A2"],
  },
];

const THEME_MAP = new Map(THEMES.map((t) => [t.id, t]));

export function getSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && THEME_MAP.has(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return "default";
}

export function getThemeMeta(themeId) {
  return THEME_MAP.get(themeId) || THEMES[0];
}

export function getMonacoTheme(themeId = getSavedTheme()) {
  return getThemeMeta(themeId).monaco;
}

export function applyTheme(themeId, { persist = true } = {}) {
  const meta = getThemeMeta(themeId);
  document.documentElement.setAttribute("data-theme", meta.id);
  document.documentElement.dataset.monacoTheme = meta.monaco;

  if (meta.monaco === "vs-dark") {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }

  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, meta.id);
    } catch {
      // ignore
    }
  }

  window.dispatchEvent(
    new CustomEvent("huyroom:themechange", {
      detail: { id: meta.id, monaco: meta.monaco, meta },
    })
  );
  return meta;
}

export function initThemeSwitcher(mountEl) {
  const initialMeta = applyTheme(getSavedTheme(), { persist: false });
  if (!mountEl) return { applyTheme };

  mountEl.className = "relative inline-flex items-center";

  const triggerBtn = document.createElement("button");
  triggerBtn.type = "button";
  triggerBtn.id = "btn-theme-switcher";
  triggerBtn.setAttribute("aria-haspopup", "listbox");
  triggerBtn.setAttribute("aria-expanded", "false");
  triggerBtn.title = "Đổi dải màu giao diện";
  triggerBtn.className =
    "inline-flex items-center justify-center gap-fib-5 bg-surface-container-low hover:bg-lilac-pastel text-on-surface border border-outline-variant font-headline text-label-sm px-fib-13 py-fib-8 rounded-full transition-colors duration-state-change ease-state-change";

  const swatchDot = document.createElement("span");
  swatchDot.className = "w-3 h-3 rounded-full border border-outline-variant shrink-0";
  swatchDot.style.backgroundColor = initialMeta.swatches[0];
  swatchDot.setAttribute("aria-hidden", "true");

  const paletteIcon = document.createElement("span");
  paletteIcon.className = "material-symbols-outlined text-[17px]";
  paletteIcon.setAttribute("aria-hidden", "true");
  paletteIcon.textContent = "palette";

  const btnLabel = document.createElement("span");
  btnLabel.className = "hidden sm:inline";
  btnLabel.textContent = initialMeta.name;

  triggerBtn.append(paletteIcon, swatchDot, btnLabel);

  const popover = document.createElement("div");
  popover.id = "theme-switcher-menu";
  popover.setAttribute("role", "listbox");
  popover.setAttribute("aria-label", "Chọn bảng màu giao diện");
  popover.hidden = true;
  popover.className =
    "hr-theme-popover absolute right-0 top-[calc(100%+8px)] z-50 w-[248px] bg-surface-container border border-outline-variant rounded-lg p-fib-8 hr-shadow-card flex flex-col gap-fib-5";

  const headerRow = document.createElement("div");
  headerRow.className = "px-fib-8 py-fib-5 flex items-center justify-between border-b border-outline-variant";
  const headerTitle = document.createElement("span");
  headerTitle.className = "font-headline text-label-sm text-on-surface";
  headerTitle.textContent = "Bảng màu giao diện";
  const headerHint = document.createElement("span");
  headerHint.className = "font-code text-[11px] text-on-surface-variant";
  headerHint.textContent = `${THEMES.length} mẫu`;
  headerRow.append(headerTitle, headerHint);
  popover.appendChild(headerRow);

  const optionButtons = new Map();

  for (const theme of THEMES) {
    const opt = document.createElement("button");
    opt.type = "button";
    opt.setAttribute("role", "option");
    opt.dataset.themeOption = theme.id;
    opt.className =
      "w-full flex items-center justify-between gap-fib-8 px-fib-8 py-fib-8 rounded-md text-left transition-colors duration-state-change hover:bg-surface-container-low";

    const left = document.createElement("div");
    left.className = "flex items-center gap-fib-8 min-w-0";

    const swatchesWrap = document.createElement("span");
    swatchesWrap.className = "inline-flex items-center -space-x-1 shrink-0";
    swatchesWrap.setAttribute("aria-hidden", "true");
    theme.swatches.forEach((hex) => {
      const dot = document.createElement("span");
      dot.className = "w-3.5 h-3.5 rounded-full border border-outline-variant";
      dot.style.backgroundColor = hex;
      swatchesWrap.appendChild(dot);
    });

    const textWrap = document.createElement("div");
    textWrap.className = "min-w-0";
    const titleEl = document.createElement("span");
    titleEl.className = "block font-headline text-label-sm text-on-surface leading-tight";
    titleEl.textContent = theme.name;
    const subEl = document.createElement("span");
    subEl.className = "block font-body text-[11.5px] text-on-surface-variant truncate leading-tight";
    subEl.textContent = theme.subtitle;
    textWrap.append(titleEl, subEl);

    left.append(swatchesWrap, textWrap);

    const checkIcon = document.createElement("span");
    checkIcon.className = "material-symbols-outlined text-[16px] text-primary shrink-0 opacity-0";
    checkIcon.setAttribute("aria-hidden", "true");
    checkIcon.textContent = "check_circle";

    opt.append(left, checkIcon);
    opt.addEventListener("click", () => {
      applyTheme(theme.id);
      closeMenu();
    });

    optionButtons.set(theme.id, { opt, checkIcon });
    popover.appendChild(opt);
  }

  function syncMenuUI(activeId) {
    const meta = getThemeMeta(activeId);
    swatchDot.style.backgroundColor = meta.swatches[0];
    btnLabel.textContent = meta.name;

    optionButtons.forEach(({ opt, checkIcon }, id) => {
      const isSelected = id === meta.id;
      opt.setAttribute("aria-selected", String(isSelected));
      if (isSelected) {
        opt.classList.add("bg-lilac-pastel");
        checkIcon.classList.remove("opacity-0");
      } else {
        opt.classList.remove("bg-lilac-pastel");
        checkIcon.classList.add("opacity-0");
      }
    });
  }

  function openMenu() {
    popover.hidden = false;
    triggerBtn.setAttribute("aria-expanded", "true");
  }

  function closeMenu() {
    popover.hidden = true;
    triggerBtn.setAttribute("aria-expanded", "false");
  }

  triggerBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (popover.hidden) openMenu();
    else closeMenu();
  });

  document.addEventListener("click", (e) => {
    if (!popover.hidden && !mountEl.contains(e.target)) {
      closeMenu();
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !popover.hidden) {
      closeMenu();
      triggerBtn.focus();
    }
  });

  window.addEventListener("huyroom:themechange", (e) => {
    syncMenuUI(e.detail?.id || getSavedTheme());
  });

  window.addEventListener("storage", (e) => {
    if (e.key === THEME_STORAGE_KEY && e.newValue) {
      applyTheme(e.newValue, { persist: false });
    }
  });

  mountEl.append(triggerBtn, popover);
  syncMenuUI(initialMeta.id);

  return { applyTheme };
}
