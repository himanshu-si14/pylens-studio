# PyLens Studio — Interactive Input Audit

## 1. Existing Execution Architecture
- **Frontend:** React 19 + TypeScript + Vite SPA.
- **Python Runtime:** Pyodide `314.0.8` (CPython 3.14 WASM) executing inside a dedicated ES Web Worker (`src/runtime/pyodide.worker.ts`) orchestrated by `src/runtime/pyodideClient.ts`.
- **Cross-Origin Isolation:** `COOP: same-origin`, `COEP: require-corp`, `CORP: same-origin` verified live on `https://pylens-studio.vercel.app/` and configured in `vite.config.ts` + `vercel.json`, enabling `SharedArrayBuffer` and `Atomics.wait()`.
- **Tracer:** `packages/tracer/tracer.py` overrides `input` inside the learner namespace with `_custom_input(prompt="")`.

## 2. Original Root Cause of `EOFError`
Originally, `_custom_input(prompt="")` consumed only pre-filled lines from `stdin_queue` (`stdinText.split('\n')`). When a learner ran a script containing `input()` without first populating the Workbench **Stdin Queue** tab (or from **Flowchart Lab** / **Projects Studio**, which lacked queue inputs), `_custom_input` immediately raised:

```text
EOFError: EOF when reading input() — add lines in the Stdin Queue below the editor before running.
```

## 3. Additional Gaps Identified in First Interactive Pass (`dea016e`)
1. **Double prompt rendering:** `stdout_buf.write(prompt)` fired before posting `stdoutSoFar` to `<LiveInputPrompt />`, which rendered both `stdoutSoFar` and `<label>{req.prompt}</label>`.
2. **Pyodide `JsProxy` dict conversion risk:** Returning a JS object directly into Python required explicit `.to_py()` conversion in the worker wrapper so `isinstance(resp, dict)` holds strictly.
3. **No per-input `requestId` / `sequence` / `executionId` protocol:** Duplicate rapid clicks or stale responses were not rejected via a pure state machine reducer.
4. **No distinction between `Stop` (`KeyboardInterrupt`), `Send EOF` (`EOFError`), and empty string (`""`).**
5. **No line highlight sync while paused on `input()`.**
6. **Stdin Queue lacked `Add Line`, `Remove Line`, and `Clear Queue` controls.**

## 4. Files Updated
- `src/runtime/executionProtocol.ts` *(new)*
- `packages/tracer/tracer.py`
- `src/runtime/pyodide.worker.ts`
- `src/runtime/pyodideClient.ts`
- `src/components/LiveInputPrompt.tsx`
- `src/features/workbench/ConsoleErrors.tsx`
- `src/features/workbench/WorkbenchView.tsx`
- `src/features/flowchart/FlowchartLab.tsx`
- `src/features/projects/ProjectsView.tsx`
- `backend/tests/test_interactive_input.py` *(new)*
- `src/tests/executionProtocol.test.ts` *(new)*
