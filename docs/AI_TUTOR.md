# PyLens Studio — AI Python Tutor

PyLens Studio separates two distinct helper systems so learners are never misled:

1. **Deterministic Socratic Guide (`PyLens Guide`, `src/services/socraticGuide.ts`):** Local, offline, zero-LLM rule engine scoped strictly to Chapters 1–N with an effort gate and solution-leak firewall. Clearly labeled *"Local deterministic Socratic engine"*.
2. **Server-Backed AI Python Tutor (`backend/app/services/ai_tutor.py` + `src/features/tutor/AiTutorPanel.tsx`):** Real LLM proxy endpoint that uses configured server-side API keys exclusively.

## 1. API Endpoints (`backend/app/routers/tutor.py`)

- `GET /api/tutor/status`: Returns `{ configured, provider, model, modes, requiredEnvVars }`. Never returns API keys.
- `POST /api/tutor/ask`: Validates `mode` and payload bounds, applies rate limiting (`20 req/min` per user/IP), calls the configured LLM provider using Python stdlib `urllib.request`, and returns structured JSON:
  `{ ok, provider, model, mode, summary, explanation, steps[], suggestedCode }`.
- **Unconfigured behavior:** Returns HTTP `503` with `{"code": "AI_NOT_CONFIGURED", ...}`. The frontend renders an honest **Setup Required** banner rather than hardcoded or fake AI replies.

## 2. Supported Server Environment Variables

Set **any one** on the backend server (never in `VITE_*` frontend variables):

- `GEMINI_API_KEY` (optional `GEMINI_MODEL`, default `gemini-3.5-flash-lite` with automatic fallback to `gemini-3.8-flash`)
- `OPENAI_API_KEY` (optional `OPENAI_MODEL`, default `gpt-4o-mini`)
- `ANTHROPIC_API_KEY` (optional `ANTHROPIC_MODEL`, default `claude-3-5-haiku-latest`)

## 3. Supported Modes & Context

Modes: `explain-code`, `explain-selection`, `explain-variable`, `explain-error`, `find-bug`, `suggest-improvement`, `generate-example`, `step-by-step`, `practice-questions`, `compare-solutions`.

Context sent (strictly bounded): current code (`<= 20 KB`), selected lines (`<= 4 KB`), optional compare code (`<= 8 KB`), execution status, current line, stdout (`<= 4 KB`), traceback (`<= 4 KB`), variable snapshot (`<= 40` entries), and call stack (`<= 20` frames).

## 4. Safety & UX Guarantees

- **Prompt-injection framing:** User code, selections, stdout, tracebacks, and questions are wrapped in `<untrusted_*>` delimiters with explicit system instructions forbidding override of tutor rules.
- **Reviewable code suggestions:** Returned `suggestedCode` is displayed in a distinct diff/preview block with **Apply Suggestion** and **Dismiss** controls — the tutor never silently overwrites the editor.
