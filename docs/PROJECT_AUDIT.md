# PyLens Studio — Project Audit (Baseline)

**Audit date:** 2026-12-30  
**Repository:** `c:\Users\userf\OneDrive\Desktop\PyLens` (branch `main`, HEAD `07d2b16`)  
**Live deployment target:** `https://pylens-studio.vercel.app/`  

## 1. Inspection Scope & Limitations

- **Source code inspection:** Completed on all core frontend, runtime, tracer, build, deployment, and backend modules.
- **Baseline build check:** `npm run build` (`tsc -b && vite build`) **PASSED** (`exit 0`, 15.00s, `dist/assets/index-DlNAye7z.js` 398.52 kB gzip 122.09 kB, `codemirror` 363.80 kB, `workbench` 137.93 kB).
- **Local environment:** Node `v24.18.1`, Python `3.14.6` (`pytest`, `httpx`, `fastapi`, `pydantic`, `uvicorn` installed), `public/pyodide/pyodide.asm.wasm` present.
- **Live website browser inspection:** **UNAVAILABLE / BLOCKED** — Chrome DevTools MCP failed on first call (`list_pages`) with `ENOENT: no such file or directory, open 'C:\Users\userf\AppData\Local\Google\Chrome\User Data\DevToolsActivePort'`. Live UI behavior is therefore marked **Needs verification** where not covered by code/local runtime checks.

## 2. Existing Technology Stack (Preserved)

| Layer | Technology | Notes |
|---|---|---|
| Frontend UI | React `19.1.0`, TypeScript `~5.8.3`, Vite `6.3.5` | Existing TS codebase preserved (no rewrite to JS) |
| State Management | Zustand `5.0.8` (4 slices + `persist`) | `ui`, `auth`, `workspace`, `mastery` |
| Code Editor | CodeMirror `6` (`view`, `state`, `lang-python`, `language`, `commands`) | Custom inline trace chip & short-circuit decorations |
| Visualization | D3 `7.9.0`, custom SVG | Force graph PageRank, ER Crow's Foot, File Tape, charts |
| Drag-and-Drop | `@dnd-kit/core` `6.3.1` | 2D Adaptive Parsons puzzles |
| Python Runtime | Pyodide `314.0.8` (CPython 3.14 WASM) in ES Web Worker | COOP/COEP/CORP headers for `SharedArrayBuffer` interrupt |
| Tracer | `packages/tracer/tracer.py` (1,233 lines) | AST rewriter + PEP 669 `sys.monitoring` + SQLite hook |
| Backend API | FastAPI + Pydantic v2 + SQLite 3.50 (WAL, FK ON) | Layered routers, repos, services, schemas |
| Deployment | Vercel (`vercel.json`, `api/index.py`) | Vite SPA + serverless FastAPI on single origin |

## 3. Feature Inventory & Baseline Status

| Product Area | Status | Evidence / Notes |
|---|---|---|
| Home / Landing | Fully functional | Interactive Lens A step preview, syllabus ledger, project cards, metrics |
| Navigation & Theme | Fully functional | Light (Mineral Paper) / Dark (Instrument Slate), fonts, responsive 2-row header |
| Python Playground / Workbench | Partially functional | Real Pyodide + CodeMirror 6, **missing** keyboard shortcuts wired for scrubber, download `.py`, execution ID guard, sandbox reset, bracket matching/folding/word-wrap |
| Python Execution Engine | Partially functional | Real WASM worker + SIGINT interrupt; `worker.onerror` doesn't reject pending calls; no per-run timeout watchdog; `writeFile` drops writes before ready; `input()` is pre-queued stdin (not live interactive pause/resume) |
| Visual Debugger (4 Lenses) | Fully functional (with gaps) | Real AST + `sys.monitoring` trace drives Lens A/B/C/D, Whyline, Retreat Rail, Scrub slider; lacks dedicated Flowchart view & live trace highlighting on CFG |
| Flowchart Lab | **Not implemented** | No Python AST-to-flowchart module or interactive graph UI exists |
| AI Python Tutor | **Not implemented** (local Socratic only) | `socraticGuide.ts` is strictly deterministic local rule-based questions (honestly labeled). No real LLM API backend or diff-review suggestion UI |
| Data Structure Visualizer | **Not implemented** | No standalone interactive Stack/Queue/Linked List/BST/Hash Table lab |
| Algorithm Visualizer | **Not implemented** | No sorting/searching operation-step visualizer |
| Learn Python (Curriculum) | Fully functional | 12 original chapters, 6-stage loop, 146 glossary terms, 39 KCs, interactive widgets |
| Coding Challenges & QA | Fully functional | 57 labs (R1 Parsons, R2 Faded, R3 Guided, R4 Transfer), Examplar Wheat/Chaff QA board |
| Assessments & Exams | **Critical security flaw (P0)** | 24 quizzes work. Backend `/api/assessments/{id}/submit` runs untrusted user Python via `subprocess.run([sys.executable, "-I", ...])` directly on the server host without OS sandbox |
| Projects & History | Partially functional | 7 guided projects + Break & Repair + client CSV/TXT drop zone. Missing `try/catch` on run, Interrupt/Download/Reset, and user CRUD custom projects |
| Auth & Account Sync | Fully functional | scrypt + salted hashes, HttpOnly cookies + Bearer fallback, SQLite sync |
| Mastery (PFA + FSRS) | Fully functional | Calm dashboard, spaced-review rating, error unscaffolding stages 1–3 |
| Settings Drawer | Partially functional | Missing `Escape` close & confirmation before destructive Local Progress reset |
| Automated Tests | **Not implemented** | No `pytest`, unit, integration, or E2E test suite in repo |
| Documentation (`docs/`) | **Not implemented** | No `docs/` folder existed prior to this audit |

## 4. Major Baseline Findings Summary

1. **P0 Security Vulnerability:** `backend/app/services/grader.py` executes arbitrary user Python on the server host process with only `-I` and a 3s timeout. Must be eliminated immediately.
2. **P1 Execution Reliability Gaps:** Missing stale-run ID guards in `WorkbenchView.tsx` and `ProjectsView.tsx`, silent hanging promises on `worker.onerror`, missing run timeout watchdog, dropped pre-ready `writeFile` calls, and missing `try/catch` in `ProjectsView.tsx`.
3. **P1 Dead Shortcut Affordances:** `TransportScrubber.tsx` advertises `←`, `→`, and `Space` shortcuts, but no `keydown` listener is attached.
4. **P2 Feature Gaps vs Vision:** Flowchart Lab (real Python AST), server-backed AI Python Tutor (with honest unconfigured state + reviewable diffs), Data Structure & Algorithm Visualizer, custom project CRUD & `.py` export, and editor polish (bracket matching, code folding, active-line highlight, word wrap, selection sync).
5. **P2 Missing Rate Limiting & Input Bounds:** Backend auth/sync endpoints lack rate limiting and strict max-length bounds on some payload fields (`code`, `workspaceKey`, `label`, `assertionJson`).
6. **P3 Copy Drift:** `AuthView.tsx` cites `"27 skills"` (actual: `39`), `AccountView.tsx` hardcodes `"/ 57"`.
