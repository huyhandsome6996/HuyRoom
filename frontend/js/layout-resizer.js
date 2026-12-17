/**
 * Golden-Ratio Resizable Panel Layout (Edge Splitters + 2D Corner Grips)
 * Default ratio: 38.2% / 61.8% (Golden Ratio).
 * Supports pointer drag, double-click reset, localStorage persistence, and live Monaco reflow.
 */

const GOLDEN_SMALL = 38.2;
const GOLDEN_LARGE = 61.8;

function injectStyles() {
  if (document.getElementById("hr-layout-resizer-styles")) return;
  const style = document.createElement("style");
  style.id = "hr-layout-resizer-styles";
  style.textContent = `
    .hr-resizer-host {
      position: relative;
    }
    .hr-resizer-panel {
      position: relative;
    }
    .hr-gutter {
      position: absolute;
      z-index: 25;
      touch-action: none;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background-color 140ms ease;
    }
    .hr-gutter--col {
      top: 10px;
      bottom: 10px;
      width: 14px;
      margin-left: -7px;
      cursor: col-resize;
    }
    .hr-gutter--row {
      left: 10px;
      right: 10px;
      height: 14px;
      margin-top: -7px;
      cursor: row-resize;
    }
    .hr-gutter::after {
      content: "";
      border-radius: 999px;
      background: color-mix(in srgb, var(--hr-outline-variant, #cbd5e1) 75%, transparent);
      transition: all 140ms ease;
      opacity: 0.55;
    }
    .hr-gutter--col::after {
      width: 4px;
      height: 40px;
    }
    .hr-gutter--row::after {
      height: 4px;
      width: 48px;
    }
    .hr-gutter:hover::after,
    .hr-gutter.is-dragging::after {
      background: var(--hr-primary, #db2777);
      opacity: 1;
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--hr-primary, #db2777) 20%, transparent);
    }
    .hr-gutter--col:hover::after,
    .hr-gutter--col.is-dragging::after {
      height: 68px;
      width: 5px;
    }
    .hr-gutter--row:hover::after,
    .hr-gutter--row.is-dragging::after {
      width: 80px;
      height: 5px;
    }

    /* Tactile Corner Grip Handles ("nắm vào góc") */
    .hr-corner-grip {
      position: absolute;
      width: 22px;
      height: 22px;
      z-index: 30;
      touch-action: none;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 6px;
      opacity: 0.45;
      transition: opacity 140ms ease, background-color 140ms ease, transform 140ms ease;
    }
    .hr-corner-grip:hover,
    .hr-corner-grip.is-dragging {
      opacity: 1;
      background: color-mix(in srgb, var(--hr-primary, #db2777) 14%, transparent);
      transform: scale(1.08);
    }
    .hr-corner-grip--br {
      right: 3px;
      bottom: 3px;
      cursor: nwse-resize;
    }
    .hr-corner-grip--bl {
      left: 3px;
      bottom: 3px;
      cursor: nesw-resize;
    }
    .hr-corner-grip--tr {
      right: 3px;
      top: 3px;
      cursor: nesw-resize;
    }
    .hr-corner-grip svg {
      width: 14px;
      height: 14px;
      stroke: var(--hr-on-surface-variant, #64748b);
      stroke-width: 2;
      stroke-linecap: round;
      pointer-events: none;
    }
    .hr-corner-grip:hover svg,
    .hr-corner-grip.is-dragging svg {
      stroke: var(--hr-primary, #db2777);
    }

    body.hr-is-resizing,
    body.hr-is-resizing * {
      user-select: none !important;
      -webkit-user-select: none !important;
    }

    @media (max-width: 1023px) {
      .hr-gutter,
      .hr-corner-grip {
        display: none !important;
      }
    }
  `;
  document.head.appendChild(style);
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function createCornerSvg(corner) {
  if (corner === "bl") {
    return `<svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <line x1="2" y1="5" x2="9" y2="12" />
      <line x1="2" y1="9" x2="5" y2="12" />
    </svg>`;
  }
  if (corner === "tr") {
    return `<svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <line x1="5" y1="2" x2="12" y2="9" />
      <line x1="9" y1="2" x2="12" y2="5" />
    </svg>`;
  }
  return `<svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <line x1="5" y1="12" x2="12" y2="5" />
    <line x1="9" y1="12" x2="12" y2="9" />
  </svg>`;
}

/**
 * Initialize Golden-Ratio resizable splits + corner grips.
 *
 * @param {object} config
 * @param {string} config.storageKey - localStorage key for persisting layout ratios
 * @param {HTMLElement} config.mainGrid - outer 2-column grid
 * @param {number} [config.defaultMainCol=38.2]
 * @param {Array<{
 *   id: string,
 *   el: HTMLElement,
 *   axis: "col" | "row",
 *   defaultPct: number,
 *   minPct?: number,
 *   maxPct?: number,
 * }>} config.splits - all resizable 2-track grid containers (including mainGrid)
 * @param {Array<{
 *   panel: HTMLElement,
 *   corner: "br" | "bl" | "tr",
 *   colSplitId?: string,
 *   rowSplitId?: string,
 *   colInvert?: boolean,
 *   rowInvert?: boolean,
 *   title?: string,
 * }>} config.corners - 2D/1D corner grip handles placed on panels
 * @param {HTMLElement|null} [config.resetButton]
 * @param {() => void} [config.onResize]
 */
export function initGoldenLayoutResizer(config) {
  injectStyles();

  const { storageKey, splits = [], corners = [], resetButton = null, onResize = null } = config;
  const splitMap = new Map();
  const state = {};

  // Load saved ratios
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(storageKey) || "{}") || {};
  } catch {
    saved = {};
  }

  for (const s of splits) {
    const minPct = s.minPct ?? 20;
    const maxPct = s.maxPct ?? 80;
    const initial = typeof saved[s.id] === "number" ? clamp(saved[s.id], minPct, maxPct) : s.defaultPct;
    state[s.id] = initial;
    splitMap.set(s.id, { ...s, minPct, maxPct, gutterEl: null });
    s.el.classList.add("hr-resizer-host");
  }

  let rafPending = false;
  function notifyResize() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      window.dispatchEvent(new Event("resize"));
      if (typeof onResize === "function") onResize();
    });
  }

  function persistState() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }

  function isCustomized() {
    for (const s of splits) {
      if (Math.abs((state[s.id] ?? s.defaultPct) - s.defaultPct) > 0.35) return true;
    }
    return false;
  }

  function updateResetButtonState() {
    if (!resetButton) return;
    const custom = isCustomized();
    resetButton.dataset.customized = custom ? "true" : "false";
    resetButton.classList.toggle("border-primary", custom);
    resetButton.classList.toggle("text-primary", custom);
    resetButton.classList.toggle("bg-lilac-pastel", custom);
  }

  function applyLayout() {
    const isDesktop = window.innerWidth >= 1024;
    for (const [id, spec] of splitMap.entries()) {
      const pct = state[id];
      const rem = +(100 - pct).toFixed(3);
      if (isDesktop) {
        if (spec.axis === "col") {
          spec.el.style.gridTemplateColumns = `minmax(0, ${pct}fr) minmax(0, ${rem}fr)`;
        } else {
          spec.el.style.gridTemplateRows = `minmax(0, ${pct}fr) minmax(0, ${rem}fr)`;
        }
        if (spec.gutterEl) {
          const style = getComputedStyle(spec.el);
          const padStart = parseFloat(spec.axis === "col" ? style.paddingLeft : style.paddingTop) || 0;
          const padEnd = parseFloat(spec.axis === "col" ? style.paddingRight : style.paddingBottom) || 0;
          const rect = spec.el.getBoundingClientRect();
          const innerSize = (spec.axis === "col" ? rect.width : rect.height) - padStart - padEnd;
          const posPx = padStart + (innerSize * pct) / 100;
          if (spec.axis === "col") {
            spec.gutterEl.style.left = `${posPx}px`;
          } else {
            spec.gutterEl.style.top = `${posPx}px`;
          }
        }
      } else {
        spec.el.style.gridTemplateColumns = "";
        spec.el.style.gridTemplateRows = "";
      }
    }
    updateResetButtonState();
    notifyResize();
  }

  function resetToGoldenRatio(specificId = null) {
    if (specificId && splitMap.has(specificId)) {
      state[specificId] = splitMap.get(specificId).defaultPct;
    } else {
      for (const [id, spec] of splitMap.entries()) {
        state[id] = spec.defaultPct;
      }
    }
    persistState();
    applyLayout();
  }

  function attachDrag(handleEl, { colSplitId = null, rowSplitId = null, colInvert = false, rowInvert = false }) {
    handleEl.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || window.innerWidth < 1024) return;
      e.preventDefault();
      e.stopPropagation();

      handleEl.classList.add("is-dragging");
      document.body.classList.add("hr-is-resizing");
      try { handleEl.setPointerCapture(e.pointerId); } catch {}

      const startX = e.clientX;
      const startY = e.clientY;
      const colSpec = colSplitId ? splitMap.get(colSplitId) : null;
      const rowSpec = rowSplitId ? splitMap.get(rowSplitId) : null;
      const startColPct = colSpec ? state[colSplitId] : null;
      const startRowPct = rowSpec ? state[rowSplitId] : null;
      const colRect = colSpec ? colSpec.el.getBoundingClientRect() : null;
      const rowRect = rowSpec ? rowSpec.el.getBoundingClientRect() : null;

      function onMove(ev) {
        if (colSpec && colRect && colRect.width > 0) {
          const dx = (ev.clientX - startX) * (colInvert ? -1 : 1);
          const deltaPct = (dx / colRect.width) * 100;
          state[colSplitId] = clamp(+(startColPct + deltaPct).toFixed(2), colSpec.minPct, colSpec.maxPct);
        }
        if (rowSpec && rowRect && rowRect.height > 0) {
          const dy = (ev.clientY - startY) * (rowInvert ? -1 : 1);
          const deltaPct = (dy / rowRect.height) * 100;
          state[rowSplitId] = clamp(+(startRowPct + deltaPct).toFixed(2), rowSpec.minPct, rowSpec.maxPct);
        }
        applyLayout();
      }

      function onUp() {
        handleEl.classList.remove("is-dragging");
        document.body.classList.remove("hr-is-resizing");
        handleEl.removeEventListener("pointermove", onMove);
        handleEl.removeEventListener("pointerup", onUp);
        handleEl.removeEventListener("pointercancel", onUp);
        persistState();
      }

      handleEl.addEventListener("pointermove", onMove);
      handleEl.addEventListener("pointerup", onUp);
      handleEl.addEventListener("pointercancel", onUp);
    });

    handleEl.addEventListener("dblclick", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (colSplitId && rowSplitId) {
        resetToGoldenRatio(colSplitId);
        resetToGoldenRatio(rowSplitId);
      } else if (colSplitId) {
        resetToGoldenRatio(colSplitId);
      } else if (rowSplitId) {
        resetToGoldenRatio(rowSplitId);
      }
    });
  }

  // Create edge splitters for every split container
  for (const [id, spec] of splitMap.entries()) {
    const gutter = document.createElement("div");
    gutter.className = `hr-gutter hr-gutter--${spec.axis}`;
    gutter.setAttribute("role", "separator");
    gutter.setAttribute("aria-orientation", spec.axis === "col" ? "vertical" : "horizontal");
    gutter.title = "Kéo để chỉnh kích thước • Nháy đúp để về tỷ lệ vàng";
    spec.el.appendChild(gutter);
    spec.gutterEl = gutter;
    attachDrag(gutter, spec.axis === "col" ? { colSplitId: id } : { rowSplitId: id });
  }

  // Create tactile corner grip handles ("nắm vào góc")
  for (const c of corners) {
    if (!c.panel) continue;
    c.panel.classList.add("hr-resizer-panel");
    const grip = document.createElement("div");
    grip.className = `hr-corner-grip hr-corner-grip--${c.corner}`;
    grip.title = c.title || "Nắm vào góc kéo để chỉnh bố cục • Nháy đúp để về tỷ lệ vàng";
    grip.innerHTML = createCornerSvg(c.corner);
    c.panel.appendChild(grip);
    attachDrag(grip, {
      colSplitId: c.colSplitId || null,
      rowSplitId: c.rowSplitId || null,
      colInvert: Boolean(c.colInvert),
      rowInvert: Boolean(c.rowInvert),
    });
  }

  if (resetButton) {
    resetButton.addEventListener("click", () => resetToGoldenRatio());
  }

  // Keep gutter positions synced when window resizes
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const isDesktop = window.innerWidth >= 1024;
      for (const [id, spec] of splitMap.entries()) {
        if (!isDesktop || !spec.gutterEl) continue;
        const pct = state[id];
        const style = getComputedStyle(spec.el);
        const padStart = parseFloat(spec.axis === "col" ? style.paddingLeft : style.paddingTop) || 0;
        const padEnd = parseFloat(spec.axis === "col" ? style.paddingRight : style.paddingBottom) || 0;
        const rect = spec.el.getBoundingClientRect();
        const innerSize = (spec.axis === "col" ? rect.width : rect.height) - padStart - padEnd;
        const posPx = padStart + (innerSize * pct) / 100;
        if (spec.axis === "col") spec.gutterEl.style.left = `${posPx}px`;
        else spec.gutterEl.style.top = `${posPx}px`;
      }
    }, 60);
  });

  // Initial apply after layout paint
  requestAnimationFrame(() => applyLayout());

  return {
    reset: () => resetToGoldenRatio(),
    apply: () => applyLayout(),
  };
}

export { GOLDEN_SMALL, GOLDEN_LARGE };
