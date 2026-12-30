# PyLens Studio — Architecture

## 1. Current Layered Architecture

```text
Browser (React 19 + TS + Vite SPA)
├── App Shell (src/app/App.tsx, CommandBar, SettingsDrawer, ToastStack, ErrorBoundary)
├── State Layer (Zustand: ui, auth, workspace, mastery + localStorage persistence)
├── Feature Slices (src/features/*)
│   ├── landing/       Home & interactive Lens A preview
│   ├── auth/          Sign In / Sign Up (optional sync account)
│   ├── account/       SQLite profile, submissions & signed receipts
│   ├── workbench/     Tri-pane Learn · Code (CM6) · Visualize (Lenses A–D, Whyline, Scrubber)
│   ├── flowchart/     [NEW] Python AST-to-Flowchart Lab (SVG pan/zoom + live trace sync)
│   ├── tutor/         [NEW] Real server-backed AI Python Tutor (10 modes + reviewable diffs)
│   ├── visualizers/   [NEW] Real operation-driven Data Structures & Algorithms Lab
│   ├── practice/      Parsons (dnd-kit), Faded Editor, QA Wheat/Chaff, Socratic Guide
│   ├── curriculum/    12 chapters, 146 glossary terms, 57 labs, 39-KC DAG
│   ├── projects/      7 guided projects + Break & Repair + custom local project CRUD
│   ├── assessments/   24 quizzes + 5 summative exams
│   └── mastery/       PFA probabilities, FSRS review queue, error unscaffolding
├── Execution Layer (src/runtime/* + packages/tracer/tracer.py)
│   └── Pyodide 314.0.8 Web Worker (isolated browser WASM thread)
│       ├── AST rewriter + PEP 669 sys.monitoring execution tracer
│       ├── Mounted /data sample datasets
│       └── Python ast.parse() flowchart graph builder
└── Backend API (FastAPI + Pydantic v2 + SQLite 3.50 via api/index.py on Vercel)
    ├── /api/health            DB & runtime diagnostics
    ├── /api/auth/*            scrypt auth, HttpOnly cookie + Bearer session tokens
    ├── /api/state             Full workspace hydration
    ├── /api/practice/*        Telemetry, drafts, snapshots, quizzes, QA failing examples
    ├── /api/reviews/*         FSRS card scheduling & logs
    ├── /api/assessments/*     Server MCQ grading, AST safety/rubric check, signed receipts
    └── /api/tutor/*           [NEW] Server-side LLM tutor proxy (env key, rate-limited, safe)
```

## 2. Key Architectural Decisions

1. **Preserve React + TypeScript + Vite:** Repo is already clean, strictly typed, and builds in 15s. Zero framework migration.
2. **Browser-First Python Execution (Pyodide 314 WASM):** Gives students zero-setup CPython 3.14, real `ast` module, `sqlite3`, and zero server compute cost. Web Worker prevents UI blocking, with `SharedArrayBuffer` SIGINT interrupt when cross-origin isolated and worker termination fallback otherwise. Note: a Web Worker is NOT a security boundary against malicious host-independent abuse of the tab itself, so watchdogs and step caps bound execution.
3. **Never Run Untrusted Python on the API Host:** Exam submission removes `subprocess.run` on user code. Server validates MCQs privately, runs static AST rubric & safety analysis, and accepts client Pyodide execution proofs (clearly labeled) unless a dedicated external sandbox URL (`PYLENS_RUNNER_URL`) is explicitly configured.
4. **Single-Source AST Flowchart Generation:** Flowcharts run through Python's actual `ast.parse()` inside `tracer.py` inside the Pyodide worker — zero regex parsing, zero false structure.
5. **Honest AI Tutor Proxy:** API keys live exclusively on the server. When no provider key (`GEMINI_API_KEY`, `OPENAI_API_KEY`, or `ANTHROPIC_API_KEY`) is configured, the API returns `503 AI_NOT_CONFIGURED` and the UI displays an honest setup-required panel rather than fake answers.
6. **Zero New Heavy Dependencies:** Reuses React, D3/SVG, CodeMirror 6 compartments, Python stdlib (`ast`, `urllib.request`), and existing `pytest`/`httpx` test tools.

## 3. Known Architectural Constraints

- **Vercel Serverless SQLite (`/tmp/pylens.db`):** Ephemeral across cold starts/redeploys. Managed Postgres (e.g., Neon) is recommended for durable multi-instance production persistence.
- **Synchronous `input()`:** Pyodide worker currently uses pre-queued `stdin` lines rather than blocking browser modal prompts.
- **Single-process in-memory rate limiting:** Effective per warm worker; distributed Redis/KV rate limiting is recommended for multi-region production scale.
