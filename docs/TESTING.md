# PyLens Studio — Testing & Verification Report

## 1. Automated Tests Executed (Real Results)

| Suite | Command | Result | Duration |
|---|---|---|---|
| Backend API & Security (`backend/tests/test_api.py`) | `npm run test:api` | **8 passed** | Included in 4.61s total |
| Tracer & Flowchart AST (`backend/tests/test_tracer_and_flowchart.py`) | `npm run test:api` | **8 passed** | Included in 4.61s total |
| Frontend Unit Engines (`src/tests/engines.test.ts`) | `npm run test:unit` | **7 passed, 0 failed** | 398.3ms |
| TypeScript & Production Build | `npm run build` (`tsc -b && vite build`) | **PASSED (`exit 0`)** | 10.72s |
| Secret Scan (regex scan across `src/`, `backend/`, `packages/`, `docs/`) | PowerShell `Select-String` | **0 hits** | <1s |

> Total: **23 / 23 automated checks passing** (1 Starlette deprecation warning in `testclient.py` regarding `httpx` version).

### Key Verified Scenarios

- **BUG-001 (P0 RCE) Regression:** Verified malicious `import os; open(canary, 'w')...` exam submission does NOT execute on the host, creates zero side effects, fails safety & rubric checks, and returns `serverExecuted: false`.
- **Hybrid Exam Grading:** Verified safe client Pyodide proof + private server MCQ grading + AST check + HMAC-SHA256 receipt persisted with `execution_mode = "client-pyodide+server-ast"`.
- **DTO Bounds & Rate Limiting:** Oversized `60 KB` draft rejected with HTTP `422`; 21st request to `/api/tutor/ask` rejected with HTTP `429` + `Retry-After`.
- **AI Tutor Honesty & Prompt Framing:** Unconfigured server returns HTTP `503 AI_NOT_CONFIGURED`; mocked Gemini call verifies `<untrusted_user_code>` delimiters and structured JSON reply parsing.
- **Tracer Engine (`packages/tracer/tracer.py`):** Verified expression collapse, short-circuit skip dimming, void `.sort()` `None` detection, loop matrix capture, list aliasing pulse, SQLite ER table snapshot, `SyntaxError`, and `ZeroDivisionError`.
- **AST Flowchart Engine:** Verified `start`, `end`, `function`, `decision`, `return`, `loop`, `jump`, `io`, `True`/`False`/`Continue` edges, and honest rejection of syntax errors.
- **DS & Algo + Learning Engines (`src/tests/engines.test.ts`):** Verified Bubble, Selection, Insertion, Merge, Quick Sort accuracy, Linear/Binary Search hit & miss, BST insert/search/inorder/delete, deterministic hash bucket, cyclic flowchart layout safety, Socratic leak firewall, PFA, FSRS, and friendly error explanations.

## 2. End-to-End & Visual Browser Journeys (Honest Status)

**Status:** **BLOCKED** — Chrome DevTools MCP could not connect (`ENOENT: C:\Users\userf\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`). No browser E2E or screenshot tests were fabricated.

To run live browser verification locally once Chrome remote debugging or Playwright is installed:
1. Run `npm run api` and `npm run dev` (or `npm run preview` after `npm run build`).
2. Test all 20 journeys across `360px`, `390px`, `768px`, `1024px`, `1440px`, and `1920px`: Run/Stop/Reset, Syntax/Runtime errors, `←`/`→`/`Space` debugger transport, Flow lens + Flowchart Lab node click jump, AI Tutor Setup Required state, DS & Algo stepping, Custom project Create/Rename/Copy/Delete/Import/Download, Light/Dark themes, and axe-core accessibility audit.
