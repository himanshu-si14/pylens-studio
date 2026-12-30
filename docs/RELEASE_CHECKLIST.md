# PyLens Studio — Release Readiness Checklist

**Status:** **Ready for staging / local testing** (NOT deployed to production — awaiting explicit authorization and production environment variables).

## Pre-Release Verification

- [x] **P0 Security resolved:** Host `subprocess.run` RCE removed from `backend/app/services/grader.py`; regression test passes (`test_exam_grader_never_executes_untrusted_code_on_host`).
- [x] **Secret scan clean:** Zero hardcoded API keys, tokens, or credentials across source tree.
- [x] **Backend test suite passes:** `npm run test:api` (`16 passed, 1 warning in 4.61s`).
- [x] **Frontend unit test suite passes:** `npm run test:unit` (`7 passed, 0 failed`).
- [x] **Production build & TypeScript check:** `npm run build` (`tsc -b && vite build`) **PASSED (`exit 0`, 10.72s)**.
- [x] **Required documentation complete:** All 12 files present in `docs/`.
- [ ] **Live browser E2E & visual QA (360–1920px):** **BLOCKED** — Chrome DevTools MCP could not connect (`DevToolsActivePort` missing). Run Playwright/Chrome manually before promoting to production.
- [ ] **Production environment configuration (before deploy):**
  - Set `PYLENS_SECRET_KEY` (stable random 32+ byte secret) in Vercel Environment Variables.
  - Optional: Set `GEMINI_API_KEY`, `OPENAI_API_KEY`, or `ANTHROPIC_API_KEY` to enable live AI Python Tutor responses (otherwise app honestly shows Setup Required).
  - Recommended for scale: Migrate `/tmp/pylens.db` to managed Postgres (e.g., Neon) and move rate limiting to Redis/Upstash.
- [ ] **Explicit deployment authorization:** Do not push/deploy to production until approved by project owner.
