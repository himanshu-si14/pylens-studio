# PyLens Studio — Security Controls & Threat Model

## 1. Critical Finding Resolved (BUG-001 · P0)

Previously, `backend/app/services/grader.py` ran untrusted user-submitted Python code via `subprocess.run([sys.executable, "-I", ...])` directly inside the FastAPI host/serverless container. Even with `-I` and a 3.0s timeout, arbitrary code could read environment variables (`PYLENS_SECRET_KEY`, API keys), inspect `/tmp/pylens.db`, open outbound network connections, or exhaust host resources.

**Remediation:**
- Host `subprocess.run` execution has been **removed completely**.
- `/api/assessments/{exam_id}/submit` now performs:
  1. Private server-side MCQ grading against `EXAM_SPECS` answer keys.
  2. Static AST structural rubric checks & safety audit blocking dangerous imports (`os`, `sys`, `subprocess`, `socket`, `shutil`, `ctypes`, `multiprocessing`, `threading`, `signal`, `urllib`, `http`, `ftplib`, `pathlib`, `importlib`) and calls (`eval`, `exec`, `__import__`, `compile`, `.system`, `.popen`).
  3. Validation of client Pyodide 314 execution output, transparently tagged `executionMode = "client-pyodide+server-ast"` (`serverExecuted = false`) in both API responses and HMAC-signed SQLite `exam_receipts`.
- Verified by automated regression test `test_exam_grader_never_executes_untrusted_code_on_host`.

## 2. Authentication & Session Security

- **Password hashing:** `scrypt` (`n=16384, r=8, p=1, dklen=32`) with random 16-byte per-user salt, verified via `hmac.compare_digest`.
- **Sessions:** 32-byte `token_urlsafe` stored **SHA-256 hashed** in SQLite `sessions` table (never plaintext); 14-day TTL; `HttpOnly`, `SameSite=Lax`, `Secure` when `VERCEL` env is set; Bearer header fallback supported.
- **SQL injection prevention:** Parameterized `?` SQL placeholders across all backend repositories; `PRAGMA foreign_keys = ON`.
- **Security headers:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, plus COOP/COEP/CORP isolation headers in `vercel.json` and `vite.config.ts`.

## 3. Input Validation & Rate Limiting

- **Pydantic v2 `max_length` bounds** enforced on all text DTOs (`workspaceKey <= 120`, `code <= 50 KB`, `stdinText <= 4 KB`, `label <= 120`, `assertionJson <= 4 KB`, tutor inputs capped strictly).
- **Rate limiting (`backend/app/core/rate_limit.py`):**
  - `POST /api/auth/signup`: 15 req/min per IP
  - `POST /api/auth/signin`: 20 req/min per IP
  - `POST /api/tutor/ask`: 20 req/min per user/IP
  - Returns HTTP `429` with `Retry-After` header.
- **Secrets management:** LLM API keys and `PYLENS_SECRET_KEY` exist only on the server; `/api/health` exposes boolean flags (`signingSecretConfigured`, `aiTutorConfigured`) and never leaks secret values.

## 4. Residual Risks & Production Hardening Recommendations

- **Set `PYLENS_SECRET_KEY`** explicitly in Vercel Environment Variables so HMAC receipt signatures remain stable across cold starts (fallback ephemeral random key invalidates cross-instance signature verification).
- **Replace ephemeral `/tmp/pylens.db`** with managed Postgres (e.g., Neon) for durable multi-instance persistence.
- **Distributed rate limiter** (Redis/Upstash) recommended instead of per-process memory buckets in scaled serverless deployments.
- **Client-reported exam stdout:** Without a dedicated isolated execution container/Firecracker sandbox, `codePassed` trusts browser-reported Pyodide stdout while MCQ keys and AST checks remain server-authoritative.
