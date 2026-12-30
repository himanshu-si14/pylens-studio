# PyLens Studio — Execution Engine

## 1. Runtime Selection Decision

PyLens Studio uses **Pyodide `314.0.8` (CPython 3.14 compiled to WebAssembly)** running inside a dedicated ES Web Worker (`src/runtime/pyodide.worker.ts`), managed by `src/runtime/pyodideClient.ts`.

| Criterion | Browser Pyodide 314 (Chosen) | Unrestricted Server Subprocess (Removed) |
|---|---|---|
| Host security | Never executes untrusted code on API server | Critical P0 RCE risk (BUG-001 — removed) |
| Startup & latency | Local WASM assets (`public/pyodide/`), zero server round-trip per run | Network latency + container cold start |
| Cost & scale | Zero server compute per student run | Scales linearly with CPU/RAM |
| Libraries | Full CPython 3.14 stdlib including `ast` & `sqlite3` | Full stdlib + arbitrary OS packages |
| Interruption | `SharedArrayBuffer` SIGINT (`2`) when cross-origin isolated; worker termination fallback | Process kill signal |

> **Security caveat:** A Web Worker is **not** a full security sandbox against malicious code consuming the user's own browser tab resources. Execution is bounded by a `15s` client watchdog timeout and `_MAX_STEPS = 2000` trace cap.

## 2. Execution Lifecycle

```text
IDLE → LOADING → READY → RUNNING → COMPLETED / FAILED / CANCELLED / TIMED_OUT / ERROR
```

- **Monotonic request IDs & workspace guards:** `pyodideClient` assigns `reqSeq++` per request and tracks `inFlight`. Both `WorkbenchView` and `ProjectsView` maintain `runSeqRef` so switching chapters/projects or hitting Stop immediately invalidates any late response.
- **Worker crash handling:** `worker.onerror` rejects all pending promises immediately and resets `workerReady = false`.
- **Pre-ready virtual filesystem queue:** Calls to `writeFile(name, content)` before initialization completes are buffered in `pendingFiles` and flushed automatically when the worker signals `ready`.
- **Per-run timeout watchdog:** Every run/QA call carries a `15s` timeout (`8s` for Flowchart AST parsing). Timeout cleanly terminates and respawns the worker with state `timed_out`.

## 3. Input (`input()`) Handling & Limitations

Pyodide executes synchronously inside the worker. Currently, `input()` consumes lines supplied up-front in the **Stdin Queue** tab (`ConsoleErrors.tsx`).

- **Limitation documented honestly:** True interactive mid-execution pause/resume modal `input()` prompts are **not** currently wired over `Atomics.wait`. The UI explicitly labels the queue *"Lines supplied sequentially to `input()` calls (one per line)"* rather than pretending a fake prompt interacts live.

## 4. AST Flowchart RPC

The worker also exposes `{ type: 'flowchart', requestId, code }`, invoking `build_flowchart()` in `packages/tracer/tracer.py` via Python's genuine `ast.parse()`. Invalid Python returns `{ ok: false, error, errorLine }` rather than a misleading diagram.
