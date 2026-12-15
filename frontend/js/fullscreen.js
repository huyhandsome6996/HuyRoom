/**
 * Fullscreen toggle utility for HuyRoom classrooms.
 * - Press 'k' (outside typing inputs/editor) or 'Alt+K' (anywhere) to toggle fullscreen.
 * - Clicking the attached button also toggles fullscreen.
 */
export function initFullscreenShortcut({ buttonEl, iconEl, labelEl } = {}) {
  const isFullscreen = () => Boolean(document.fullscreenElement);

  function isTypingTarget(target) {
    if (!target || !(target instanceof Element)) return false;
    const tag = target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    if (target.isContentEditable) return true;
    if (target.closest(".monaco-editor")) return true;
    return false;
  }

  function syncButtonUI() {
    const active = isFullscreen();
    if (iconEl) {
      iconEl.textContent = active ? "fullscreen_exit" : "fullscreen";
    }
    if (labelEl) {
      labelEl.textContent = active ? "Thoát (K)" : "Toàn màn hình (K)";
    }
    if (buttonEl) {
      buttonEl.setAttribute("aria-pressed", String(active));
      buttonEl.title = active ? "Thoát toàn màn hình (Phím K hoặc Alt+K)" : "Toàn màn hình (Phím K hoặc Alt+K)";
    }
    window.setTimeout(() => window.dispatchEvent(new Event("resize")), 80);
  }

  async function toggleFullscreen() {
    try {
      if (!isFullscreen()) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if browser blocks programmatic fullscreen
    }
  }

  if (buttonEl) {
    buttonEl.addEventListener("click", () => {
      toggleFullscreen();
    });
  }

  document.addEventListener("fullscreenchange", syncButtonUI);

  window.addEventListener("keydown", (e) => {
    const key = (e.key || "").toLowerCase();
    if (key !== "k") return;

    // Alt+K works anywhere (even inside Monaco Editor)
    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      toggleFullscreen();
      return;
    }

    // Plain 'k' works whenever user is not typing in an input or code editor
    if (!e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(e.target)) {
      e.preventDefault();
      toggleFullscreen();
    }
  });

  syncButtonUI();
  return { toggleFullscreen };
}
