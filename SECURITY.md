# Security Policy — HuyRoom

## Secret & Credential Management
- **Never commit `.env`, `*.db`, or API keys/tokens** to Git history.
- Use `.env.example` as a template locally and inject production secrets (`SECRET_KEY`, `DATABASE_URL`, `AI_API_KEY`) via Render Environment Variables.
- Use Git Credential Manager (`credential.helper=manager`) or SSH keys for Git authentication—never embed Personal Access Tokens inside `.git/config` remote URLs.

## Code Execution Sandbox Rules
- User-submitted Python runs client-side inside an isolated **Pyodide Web Worker** with a hard 5-second termination timeout.
- Multi-language execution (`cpp`, `java`, `javascript`) routes through **Piston API** with concurrency limits (`asyncio.Semaphore`) and output truncation.
- Never execute untrusted user code with `eval()`, `exec()`, or unsandboxed `subprocess` calls on the backend server.
