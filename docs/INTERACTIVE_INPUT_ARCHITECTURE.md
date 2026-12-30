# PyLens Studio — Interactive Input Architecture

## 1. Approaches Evaluated

| Approach | Evaluation | Decision |
|---|---|---|
| **A. Web Worker + `SharedArrayBuffer` + `Atomics.wait()`** | Suspends the actual synchronous CPython 3.14 worker thread without blocking React's UI thread, preserves 100% ordinary `input()` syntax inside loops/functions/try-except, requires zero AST rewriting, and is natively enabled by PyLens Studio's verified `COOP`/`COEP`/`CORP` headers. | **Selected** |
| **B. JSPI / async stack switching** | Browser support remains inconsistent across older Safari/Firefox builds and deployment environments. | Rejected (portability risk) |
| **C. AST rewrite `input()` → `await _input()`** | Breaks ordinary synchronous call stacks across nested functions, lambdas, default arguments, `eval`, and PEP 669 line tracing semantics. | Rejected (semantic fragility) |

## 2. How Suspension & Resumption Work

1. On worker boot (`init`), `pyodideClient` allocates three `SharedArrayBuffer`s when `self.crossOriginIsolated` is true:
   - `interruptBuffer` (`1 byte` `Uint8Array`): `SIGINT = 2` for immediate `KeyboardInterrupt`.
   - `inputCtrlBuffer` (`8 bytes` `Int32Array(2)`): `[0]` signal (`0=WAITING`, `1=VALUE`, `2=CANCEL`, `3=EOF`), `[1]` UTF-8 byte length.
   - `inputDataBuffer` (`16,384 bytes` `Uint8Array`): raw UTF-8 encoded user input line.
2. `_custom_input(prompt)` first consumes preloaded `stdin_queue` lines (resetting cursor on each new run). Once exhausted, it invokes `_pylens_input_wrapper(prompt, stdout_before_prompt, call_line, seq)`.
3. The worker posts `stdin-request` (with unique `executionId`, `inputRequestId`, `prompt`, `stdoutBeforePrompt`, `line`, and `sequence`) and loops `Atomics.wait(inputCtrlView, 0, SIG_WAITING, 120)`:
   - Checks `interruptView[0] === 2` every `120ms` so **Stop** cancels cleanly even while waiting.
   - On `SIG_VALUE (1)`: decodes exact UTF-8 bytes, resets signal to `0`, returns `{ action: "value", value }` (converted via `.to_py()` in Pyodide).
   - On `SIG_EOF (3)`: returns `{ action: "eof" }` → Python raises genuine `EOFError`.
   - On `SIG_CANCEL (2)`: returns `{ action: "cancel" }` → Python raises `KeyboardInterrupt`.
4. **Watchdog separation:** `pyodideClient` pauses the `15s` compute execution timer upon `stdin-request` and re-arms it only when the user submits input or sends EOF.
5. **Fallback:** If a browser lacks `SharedArrayBuffer` / cross-origin isolation, `_custom_input` consumes `stdin_queue` and raises a clear `EOFError` pointing to the Stdin Queue.
