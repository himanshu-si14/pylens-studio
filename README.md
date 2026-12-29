# PyLens Studio

A browser-first Python learning, coding, and four-lens execution visualization platform built with **React 19 + TypeScript + Vite**, **Pyodide 314 (CPython 3.14 WebAssembly)**, **CodeMirror 6**, **D3**, and a layered **FastAPI + SQLite 3.50** backend.

## Highlights

- **Four Synchronized Runtime Lenses** driven by one AST + `sys.monitoring` execution trace (`packages/tracer/tracer.py`):
  - **Lens A · Expression Collapse:** Inline sub-expression values, short-circuit operand dimming, and void `None` return alerts (`t = t.sort()`).
  - **Lens B · Projection Box Loop Matrix:** Every loop iteration displayed side-by-side as columns with changed-cell highlights.
  - **Lens C · Heap, Aliasing & File Tape:** Live stack frames, `id()` reference pointers, aliasing alarms on shared mutation, and `O(1)` file streaming with visible `\n` glyphs.
  - **Lens D · SQLite Crow’s Foot ER:** Live schema introspection, PK/FK connectors, `PRAGMA foreign_keys` status, and row diffs.
- **12 Original Interactive Chapters** (with a 6-stage learning loop: Objectives, Concepts, Pitfalls with 1-click Buggy/Fixed runs, Debug Notes, FSRS Recall, and Glossary), **146 glossary terms**, **57 exercises & labs**, **24 quiz questions**, and **5 summative exams**.
- **7 Explained Projects** (Courier Shift Billing, Solar Microgrid Telemetry Audit, Harbor Notes Text Profiler, Indie Bookshop & Workshop SQL, Global Weather Station Map, Link Graph & Influence Ranker, Engineering Support ETL & Trends) plus a client-only local `.txt`/`.csv` drop zone.
- **Adaptive Mastery & Practice:** 2D Adaptive Parsons puzzles, Faded Worked Examples, Examplar Wheat/Chaff QA gates, Deterministic Whyline causal queries, progressive error-translation fading, PFA skill tracking, and FSRS spaced repetition.
- **Optional Sync Backend:** FastAPI + SQLite 3.50 with `scrypt` password hashing, `HttpOnly` sessions, state sync, and subprocess-isolated summative exam grading with HMAC-SHA256 receipts.

## Quick Start

### 1. Frontend (Browser WASM Runtime)

```bash
npm install
npm run sync:pyodide   # copies self-hosted Pyodide 314 WASM assets into public/pyodide/
npm run dev            # http://localhost:5173
```

### 2. Optional Backend API (Auth, Persistence & Exam Grading)

Requires Python 3.12+ with `fastapi` and `uvicorn`:

```bash
python -m pip install fastapi uvicorn
npm run api            # http://127.0.0.1:8000 (Swagger UI at /docs)
```

Vite proxies `/api` requests automatically to `http://127.0.0.1:8000`. Set `PYLENS_SECRET_KEY` and `PYLENS_DB_PATH` in production environments.

### 3. Production Build

```bash
npm run build
npm run preview
```

## Project Structure

```text
PyLens/
├── packages/tracer/tracer.py      # Standalone CPython AST + PEP 669 execution tracer
├── backend/
│   ├── main.py                    # ASGI entry compatibility shim
│   └── app/                       # Layered FastAPI app (core, db, schemas, repositories, services, routers)
├── scripts/sync-pyodide.mjs       # Self-hosted Pyodide asset sync script
└── src/
    ├── app/                       # App shell, ErrorBoundary, main entry
    ├── components/                # CommandBar, SettingsDrawer, RichText, ToastStack, TypeChip, Icons
    ├── data/                      # Original 12 chapters, extras, datasets, glossary, exercises, projects, quizzes
    ├── features/                  # Lazy-loaded slices (landing, auth, account, workbench, practice, curriculum, projects, assessments, mastery)
    ├── runtime/                   # Pyodide worker client, worker, friendly error explanations
    ├── services/                  # API client, FSRS, PFA, Socratic guide
    ├── store/                     # Zustand sliced state store
    └── styles/                    # OKLCH light/dark tokens, layout, components
```

## License

© 2026 PyLens Studio. All original platform code, visualizers, curriculum, datasets, exercises, projects, and assessments in this repository belong to PyLens Studio.
