import { APP_CONFIG } from "./../config.js";

export class HybridCodeRunner {
  constructor({ timeoutMs = 5000 } = {}) {
    this.timeoutMs = timeoutMs;
    this.worker = null;
    this.seq = 0;
  }

  _getWorker() {
    if (!this.worker) {
      this.worker = new Worker("/js/compiler/pyodide-worker.js");
    }
    return this.worker;
  }

  _resetWorker() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }

  runPythonBrowser(code, stdin = "") {
    return new Promise((resolve) => {
      const id = ++this.seq;
      const worker = this._getWorker();

      const timer = window.setTimeout(() => {
        this._resetWorker();
        resolve({
          engine: "pyodide",
          language: "python",
          stdout: "",
          stderr: `Time Limit Exceeded (> ${this.timeoutMs}ms). Kiểm tra vòng lặp vô hạn nhé!`,
          exit_code: 124,
          runtime_ms: this.timeoutMs,
          timed_out: true,
        });
      }, this.timeoutMs);

      worker.onmessage = (event) => {
        if (event.data?.id !== id) return;
        window.clearTimeout(timer);
        resolve(event.data.result);
      };

      worker.onerror = (err) => {
        window.clearTimeout(timer);
        this._resetWorker();
        resolve({
          engine: "pyodide",
          language: "python",
          stdout: "",
          stderr: `Pyodide Worker Error: ${err.message || "Unknown error"}`,
          exit_code: 1,
          runtime_ms: 0,
          timed_out: false,
        });
      };

      worker.postMessage({ id, code, stdin });
    });
  }

  async run({ language, code, stdin = "", roomCode = null, participantId = null }) {
    if (language === "python") {
      return await this.runPythonBrowser(code, stdin);
    }

    const res = await fetch(`${APP_CONFIG.apiBase}/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        room_code: roomCode,
        participant_id: participantId,
        language,
        code,
        stdin,
      }),
    });
    if (!res.ok) {
      throw new Error(`Compiler API error (${res.status})`);
    }
    return await res.json();
  }
}
