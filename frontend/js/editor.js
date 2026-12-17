import { APP_CONFIG } from "./config.js";

function loadMonacoLoader() {
  return new Promise((resolve, reject) => {
    if (window.monaco) return resolve();
    const vsBase = `${APP_CONFIG.cdnBase()}/npm/monaco-editor@0.52.0/min/vs`;
    const script = document.createElement("script");
    script.src = `${vsBase}/loader.js`;
    script.onload = () => {
      window.require.config({ paths: { vs: vsBase } });
      window.require(["vs/editor/editor.main"], () => resolve(), reject);
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

export class SyncedMonacoEditor {
  constructor({ container, language = "python", initialValue = "", onLocalChange, onCursorChange }) {
    this.container = container;
    this.language = language;
    this.initialValue = initialValue;
    this.onLocalChange = onLocalChange || (() => {});
    this.onCursorChange = onCursorChange || null;
    this.editor = null;
    this.fallbackTextarea = null;
    this.isApplyingRemoteChange = false;
    this.debounceTimer = null;
    this.decorations = [];
    this.teacherCursorDecorations = [];
    this.teacherCursorTimer = null;
    this.resizeObserver = null;
    this._onThemeChange = (e) => {
      const nextTheme = e.detail?.monaco || document.documentElement.dataset.monacoTheme || "vs";
      if (window.monaco && this.editor) {
        window.monaco.editor.setTheme(nextTheme);
      }
    };
  }

  async init() {
    try {
      await loadMonacoLoader();
      const initialTheme = document.documentElement.dataset.monacoTheme || "vs";
      this.editor = window.monaco.editor.create(this.container, {
        value: this.initialValue,
        language: this.language,
        theme: initialTheme,
        automaticLayout: true,
        minimap: { enabled: false },
        fontSize: 14,
        fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
        lineHeight: 22,
        roundedSelection: true,
        scrollBeyondLastLine: false,
        padding: { top: 13, bottom: 13 },
      });

      window.addEventListener("huyroom:themechange", this._onThemeChange);

      if (typeof ResizeObserver !== "undefined") {
        this.resizeObserver = new ResizeObserver(() => {
          if (this.editor) {
            this.editor.layout();
          }
        });
        this.resizeObserver.observe(this.container);
      }

      this.editor.onDidChangeModelContent(() => {
        if (this.isApplyingRemoteChange) return;
        window.clearTimeout(this.debounceTimer);
        this.debounceTimer = window.setTimeout(() => {
          const pos = this.editor.getPosition();
          this.onLocalChange({
            content: this.editor.getValue(),
            cursor: pos ? { line: pos.lineNumber, column: pos.column } : null,
          });
        }, 150);
      });

      if (this.onCursorChange) {
        this.editor.onDidChangeCursorPosition((e) => {
          if (this.isApplyingRemoteChange || !e?.position) return;
          this.onCursorChange({
            line: e.position.lineNumber,
            column: e.position.column,
          });
        });
      }
    } catch {
      // Graceful fallback textarea if CDN is offline
      const ta = document.createElement("textarea");
      ta.className = "hr-editor-fallback";
      ta.value = this.initialValue;
      ta.addEventListener("input", () => {
        if (this.isApplyingRemoteChange) return;
        window.clearTimeout(this.debounceTimer);
        this.debounceTimer = window.setTimeout(() => {
          this.onLocalChange({ content: ta.value, cursor: null });
        }, 150);
      });
      this.container.appendChild(ta);
      this.fallbackTextarea = ta;
    }
  }

  getValue() {
    if (this.editor) return this.editor.getValue();
    return this.fallbackTextarea ? this.fallbackTextarea.value : "";
  }

  getCursorLine() {
    if (this.editor) {
      const pos = this.editor.getPosition();
      return pos ? pos.lineNumber : 1;
    }
    return 1;
  }

  applyRemoteValue(newCode, highlightLine = null) {
    this.isApplyingRemoteChange = true;
    try {
      if (this.editor) {
        const currentValue = this.editor.getValue();
        if (currentValue !== newCode) {
          const pos = this.editor.getPosition();
          this.editor.setValue(newCode);
          if (pos) this.editor.setPosition(pos);
        }
        if (highlightLine && window.monaco) {
          this.decorations = this.editor.deltaDecorations(this.decorations, [
            {
              range: new window.monaco.Range(highlightLine, 1, highlightLine, 1),
              options: { isWholeLine: true, className: "hr-remote-highlight" },
            },
          ]);
          this.editor.revealLineInCenter(highlightLine);
        }
      } else if (this.fallbackTextarea) {
        this.fallbackTextarea.value = newCode;
      }
    } finally {
      this.isApplyingRemoteChange = false;
    }
  }

  showTeacherCursor({ line, column = 1, teacherName = "Giáo viên", active = true }) {
    if (!this.editor || !window.monaco) return;
    window.clearTimeout(this.teacherCursorTimer);
    if (!active || !line) {
      this.teacherCursorDecorations = this.editor.deltaDecorations(this.teacherCursorDecorations, []);
      return;
    }
    const model = this.editor.getModel();
    const maxLine = model ? model.getLineCount() : line;
    const safeLine = Math.max(1, Math.min(Number(line) || 1, maxLine));
    const maxCol = model ? model.getLineMaxColumn(safeLine) : 1;
    this.teacherCursorDecorations = this.editor.deltaDecorations(this.teacherCursorDecorations, [
      {
        range: new window.monaco.Range(safeLine, 1, safeLine, maxCol),
        options: {
          isWholeLine: true,
          className: "hr-remote-highlight",
          after: {
            content: `  🐾 ${teacherName} đang chỉ dòng ${safeLine}`,
            inlineClassName: "hr-teacher-inline-tag",
          },
        },
      },
    ]);
    this.teacherCursorTimer = window.setTimeout(() => {
      if (this.editor) {
        this.teacherCursorDecorations = this.editor.deltaDecorations(this.teacherCursorDecorations, []);
      }
    }, 6500);
  }

  setReadOnly(locked) {
    const ro = Boolean(locked);
    if (this.editor) {
      this.editor.updateOptions({ readOnly: ro });
    }
    if (this.fallbackTextarea) {
      this.fallbackTextarea.readOnly = ro;
    }
  }

  setLanguage(lang) {
    this.language = lang;
    if (this.editor && window.monaco) {
      window.monaco.editor.setModelLanguage(this.editor.getModel(), lang);
    }
  }

  dispose() {
    window.clearTimeout(this.debounceTimer);
    window.removeEventListener("huyroom:themechange", this._onThemeChange);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.editor) {
      this.editor.dispose();
      this.editor = null;
    }
  }
}
