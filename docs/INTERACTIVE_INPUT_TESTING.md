# PyLens Studio — Interactive Input Testing Matrix

## Automated Test Coverage

| Test Suite | Tests | Status |
|---|---|---|
| `backend/tests/test_interactive_input.py` (`pytest`) | Single & sequential `name`/`age` (single-copy prompt check), `ValueError` on invalid `int()`, empty string `""`, `for` loop (3 iterations), inside function, no-prompt `input()`, spaces, Unicode (`नमस्ते PyLens 🚀`), cancel (`KeyboardInterrupt`), explicit EOF (`EOFError`), output ordering, no-input program, queue exhaustion → live input | **10 passed** (part of 27 passed in 3.12s) |
| `backend/tests/test_tracer_and_flowchart.py` (`pytest`) | Tracer + AST Flowchart + 4-arg interactive handler roundtrip & EOF | **9 passed** (part of 27 passed in 3.12s) |
| `backend/tests/test_api.py` (`pytest`) | API security, auth, DTO bounds, rate limits, AI Tutor proxy | **8 passed** (part of 27 passed in 3.12s) |
| `src/tests/executionProtocol.test.ts` (`node --test`) | Lifecycle transitions, sequential `input-001`/`input-002`, duplicate submission rejection, stale `executionId` & mismatched `requestId` rejection, cancel clears active input, UTF-8 safe boundary truncation | **11/11 unit tests passed** (includes 7 engine tests) |
| `npm run build` (`tsc -b && vite build`) | Strict TypeScript + production bundle | **PASSED (`25.63s`)** |

## Blocked / Unverified Live Browser Cases
- End-to-end visual browser verification of `<LiveInputPrompt />` typing, mobile virtual keyboard focus, and `SharedArrayBuffer` suspension across Chrome/Safari/Firefox is **Blocked** in this environment because Chrome DevTools MCP has no active remote debugging port (`ENOENT: DevToolsActivePort`).
- Live production HTTP `COOP`/`COEP`/`CORP` isolation headers were previously verified (`200 OK`, `same-origin`, `require-corp`, `same-origin`).
