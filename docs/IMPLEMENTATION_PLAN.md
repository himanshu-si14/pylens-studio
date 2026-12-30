# PyLens Studio — Implementation Plan

## Execution Sequence & Priorities

1. **Phase 0 — Discovery & Audit (Done):** Inspect codebase, verify baseline build (`tsc -b && vite build`), record browser limitation, write audit/bug/architecture/plan docs.
2. **Phase 2 — Security & Runtime Stabilization (P0/P1):**
   - Eliminate P0 host RCE in `backend/app/services/grader.py`.
   - Harden `backend/app/schemas/api.py` (`max_length` bounds) + add reusable in-memory rate limiter (`backend/app/core/rate_limit.py`).
   - Harden `src/runtime/pyodideClient.ts` & `pyodide.worker.ts` (explicit lifecycle enum, `inFlight` tracking, `worker.onerror` rejections, pre-ready file queue, run timeout watchdog, flowchart RPC).
   - Fix `WorkbenchView.tsx` stale run guard, wire promised keyboard shortcuts (`←`, `→`, `Space`), add Download `.py` / Reset / Saved state.
   - Fix `ProjectsView.tsx` error handling, stale run guard, Interrupt/Reset/Download `.py`, plus local custom project CRUD (create, rename, duplicate, delete, import `.py`).
   - Fix `SettingsDrawer.tsx` (`Escape` close + Reset confirmation) and copy drift (`AuthView.tsx`, `AccountView.tsx`).
3. **Phase 3 & 4 — Editor & Shell Polish (P2):**
   - Upgrade `CodeEditorPane.tsx` with `Compartment` updates (preserving undo history), `bracketMatching()`, `foldGutter()`, `highlightActiveLine()`, word wrap toggle, real selection callback, and `jumpToLine()`.
   - Extend `CommandBar.tsx` cleanly for **Flowchart** and **DS & Algo** labs (responsive horizontal scroll on mobile, zero overflow at 1024px+).
4. **Phase 6 — Flowchart Lab (P2):**
   - Add `build_flowchart(source)` in `packages/tracer/tracer.py` using Python's real `ast.parse()`.
   - Build `src/features/flowchart/FlowchartLab.tsx` + reusable `FlowchartCanvas.tsx` (pan/zoom SVG, node selection → jump to line, accessible node table, live trace execution path highlighting, honest syntax-error feedback).
   - Integrate `Flow` lens tab inside `VisualizerDock.tsx` + standalone `Flowchart` route.
5. **Phase 7 — Real Server-Backed AI Python Tutor (P2):**
   - Add `backend/app/services/ai_tutor.py` + `backend/app/routers/tutor.py` (Gemini / OpenAI / Anthropic via stdlib `urllib.request`, server env keys only, rate limit, input caps, prompt-injection delimiters, honest `503 AI_NOT_CONFIGURED`).
   - Build `src/features/tutor/AiTutorPanel.tsx` (10 modes, learning level, full live context, unified reviewable code diff with Apply/Dismiss, honest unconfigured state).
   - Add `AI Tutor` tab inside `ProsePane.tsx`.
6. **Phase 8 — Interactive Data Structure & Algorithm Visualizer (P2):**
   - Build pure operation-trace engines (`src/features/visualizers/engines.ts`) for Array/List, Stack, Queue, Linked List, BST, Hash Table + Bubble/Selection/Insertion/Merge/Quick Sort + Linear/Binary Search.
   - Build `src/features/visualizers/VisualizersView.tsx` with real step-by-step history, comparisons/swaps counters, Big-O badges, and accessible tabular fallback.
7. **Phase 9 — Automated Testing, Docs & Release Readiness:**
   - Add `backend/tests/test_api.py` and `backend/tests/test_tracer_and_flowchart.py` (`pytest`).
   - Add `src/tests/engines.test.ts` (Node 24 `node --test`).
   - Run full `npm run build`, `pytest`, Node unit tests, secret scan, and write all remaining required `docs/*.md` files.
   - Do **NOT** deploy to production without explicit authorization.
