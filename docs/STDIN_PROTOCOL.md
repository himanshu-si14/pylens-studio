# PyLens Studio — Stdin Communication Protocol

Implemented as pure TypeScript in `src/runtime/executionProtocol.ts`.

## 1. Identifiers
- **`executionId`**: Unique per program run (`exec-<seq>-<base36Timestamp>`).
- **`requestId`**: Unique per `input()` call inside an execution (`input-001`, `input-002`, …).
- **`sequence`**: Monotonic integer starting at `1` per execution.

## 2. Worker → UI Events
- `execution-initializing` / `execution-ready`
- `execution-started`: `{ type, executionId }`
- `stdin-request`: `{ type, executionId, requestId, prompt, stdoutBeforePrompt, line, sequence }`
- `execution-completed` / `execution-failed` / `execution-cancelled` / `execution-timeout`

## 3. UI → Worker Commands
- **`stdin-response`** (`SIG_VALUE = 1`): Raw string encoded with `encodeUtf8Bounded(value, 16384)` (never converted to numbers in JS; safe UTF-8 codepoint boundary truncation). Empty string `""` writes `byteLength = 0` with `SIG_VALUE = 1`.
- **`stdin-eof`** (`SIG_EOF = 3`): Distinct explicit End-of-File triggering genuine Python `EOFError("EOF when reading a line")`.
- **`execution-stop`** (`SIG_CANCEL = 2` + `interruptBuffer[0] = 2`): Cancels waiting or running execution immediately via `KeyboardInterrupt`.

## 4. Safety & Isolation Rules
- `canAcceptStdinResponse()` rejects replies if:
  1. Lifecycle is not `WAITING_FOR_INPUT` or no `activeInput` exists.
  2. `cmd.executionId !== state.executionId` (stale session).
  3. `cmd.requestId !== state.activeInput.requestId` (mismatched request).
  4. `state.submittedRequestIds[cmd.requestId]` is already set (duplicate submission).
- Single-copy prompt invariant: `stdoutBeforePrompt` is captured **before** writing `prompt` into `stdout_buf`, so `<LiveInputPrompt />` displays prior output once and the active prompt label once.
