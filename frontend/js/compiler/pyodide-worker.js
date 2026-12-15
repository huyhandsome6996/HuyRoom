let pyodideReadyPromise = null;

async function ensurePyodide() {
  if (!pyodideReadyPromise) {
    pyodideReadyPromise = (async () => {
      const base = ["https", "://", "cdn.jsdelivr.net/pyodide/v0.26.4/full/"].join("");
      importScripts(`${base}pyodide.js`);
      return await loadPyodide({ indexURL: base });
    })();
  }
  return pyodideReadyPromise;
}

self.onmessage = async (event) => {
  const { id, code, stdin } = event.data;
  const start = performance.now();
  try {
    const pyodide = await ensurePyodide();
    const stdout = [];
    const stderr = [];
    const lines = String(stdin || "").split(/\r?\n/);
    let idx = 0;

    pyodide.setStdout({ batched: (line) => stdout.push(line) });
    pyodide.setStderr({ batched: (line) => stderr.push(line) });
    pyodide.setStdin({
      stdin: () => (idx < lines.length ? lines[idx++] : undefined),
    });

    await pyodide.runPythonAsync(code);
    self.postMessage({
      id,
      result: {
        engine: "pyodide",
        language: "python",
        stdout: stdout.join("\n"),
        stderr: stderr.join("\n"),
        exit_code: 0,
        runtime_ms: Math.round(performance.now() - start),
        timed_out: false,
      },
    });
  } catch (err) {
    self.postMessage({
      id,
      result: {
        engine: "pyodide",
        language: "python",
        stdout: "",
        stderr: String(err),
        exit_code: 1,
        runtime_ms: Math.round(performance.now() - start),
        timed_out: false,
      },
    });
  }
};
