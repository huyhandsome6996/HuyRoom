from abc import ABC, abstractmethod
import asyncio
import time
import httpx

from app.core.config import Settings, get_settings
from app.schemas.dto import ExecutionRequest, ExecutionResult

PISTON_LANGUAGE_MAP: dict[str, tuple[str, str, str]] = {
    # language -> (piston_name, version, filename)
    "python": ("python", "3.10.0", "main.py"),
    "cpp": ("c++", "10.2.0", "main.cpp"),
    "javascript": ("javascript", "18.15.0", "main.js"),
    "java": ("java", "15.0.2", "Main.java"),
}


class BaseCompilerAdapter(ABC):
    """Strategy interface for isolated code execution engines."""

    @abstractmethod
    async def execute(self, request: ExecutionRequest) -> ExecutionResult:
        """Execute user source code safely in an isolated sandbox."""


class PistonCompilerAdapter(BaseCompilerAdapter):
    """Open-source Piston API adapter (public or self-hosted Docker)."""

    def __init__(self, settings: Settings) -> None:
        self._base_url = settings.piston_api_url.rstrip("/")
        self._timeout_s = settings.compiler_timeout_seconds
        self._max_output = settings.compiler_max_output_chars

    def _truncate(self, text: str) -> str:
        if len(text) <= self._max_output:
            return text
        return text[: self._max_output] + "\n...[Output truncated]"

    async def execute(self, request: ExecutionRequest) -> ExecutionResult:
        piston_lang, version, filename = PISTON_LANGUAGE_MAP.get(
            request.language, PISTON_LANGUAGE_MAP["python"]
        )
        payload = {
            "language": piston_lang,
            "version": version,
            "files": [{"name": filename, "content": request.code}],
            "stdin": request.stdin,
            "compile_timeout": 10000,
            "run_timeout": min(self._timeout_s * 1000, 5000),
            "compile_memory_limit": -1,
            "run_memory_limit": 128 * 1024 * 1024,
        }

        start = time.perf_counter()
        try:
            async with httpx.AsyncClient(timeout=self._timeout_s + 2) as client:
                resp = await client.post(f"{self._base_url}/execute", json=payload)
                resp.raise_for_status()
                data = resp.json()
        except httpx.TimeoutException:
            elapsed = int((time.perf_counter() - start) * 1000)
            return ExecutionResult(
                engine="piston",
                language=request.language,
                stdout="",
                stderr=f"Time Limit Exceeded (> {self._timeout_s}s).",
                exit_code=124,
                runtime_ms=elapsed,
                timed_out=True,
            )
        except httpx.HTTPError as exc:
            elapsed = int((time.perf_counter() - start) * 1000)
            return ExecutionResult(
                engine="piston",
                language=request.language,
                stdout="",
                stderr=f"Compiler service unreachable: {exc}",
                exit_code=1,
                runtime_ms=elapsed,
                timed_out=False,
            )

        elapsed = int((time.perf_counter() - start) * 1000)
        compile_stage = data.get("compile") or {}
        run_stage = data.get("run") or {}

        if compile_stage.get("code", 0) != 0:
            return ExecutionResult(
                engine="piston",
                language=request.language,
                stdout=self._truncate(compile_stage.get("stdout", "")),
                stderr=self._truncate(compile_stage.get("stderr") or compile_stage.get("output", "")),
                exit_code=int(compile_stage.get("code", 1)),
                runtime_ms=elapsed,
                timed_out=False,
            )

        return ExecutionResult(
            engine="piston",
            language=request.language,
            stdout=self._truncate(run_stage.get("stdout", "")),
            stderr=self._truncate(run_stage.get("stderr", "")),
            exit_code=int(run_stage.get("code", 0)),
            runtime_ms=elapsed,
            timed_out=run_stage.get("signal") == "SIGKILL",
        )


class CompilerService:
    """Concurrency-guarded compiler facade applying bounded asyncio.Semaphore."""

    def __init__(self, adapter: BaseCompilerAdapter, max_concurrent_jobs: int = 8) -> None:
        self._adapter = adapter
        self._semaphore = asyncio.Semaphore(max_concurrent_jobs)

    async def execute(self, request: ExecutionRequest) -> ExecutionResult:
        async with self._semaphore:
            return await self._adapter.execute(request)


_settings = get_settings()
compiler_service = CompilerService(
    adapter=PistonCompilerAdapter(_settings),
    max_concurrent_jobs=_settings.compiler_max_concurrent_jobs,
)
