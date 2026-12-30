# PyLens Studio — Execution State Machine

Defined by `ExecutionLifecycle` and `transitionExecutionState()` in `src/runtime/executionProtocol.ts`.

## States
`IDLE` · `INITIALIZING` · `RUNNING` · `WAITING_FOR_INPUT` · `COMPLETED` · `FAILED` · `CANCELLED` · `TIMED_OUT`

## Legal Transitions
```text
IDLE → INITIALIZING → IDLE
IDLE → RUNNING → COMPLETED
RUNNING → WAITING_FOR_INPUT → RUNNING → COMPLETED
RUNNING → WAITING_FOR_INPUT → RUNNING → WAITING_FOR_INPUT → ... → COMPLETED
RUNNING → FAILED
RUNNING → CANCELLED
WAITING_FOR_INPUT → CANCELLED
RUNNING → TIMED_OUT
```

## Invariants
- A new `execution-started` resets `submittedRequestIds`, `inputSequence`, `activeInput`, and `lastError`.
- Events carrying a non-matching `executionId` are ignored (no stale cross-run overwrite).
- `COMPLETED`, `FAILED`, `CANCELLED`, and `TIMED_OUT` always clear `activeInput`.
- Compute timeout watchdog (`15s`) pauses strictly during `WAITING_FOR_INPUT` and re-arms on `stdin-accepted`.
- `WorkbenchView` and `FlowchartLab` mirror `WAITING_FOR_INPUT` line number into CodeMirror (and Flowchart SVG active node) without advancing trace steps prematurely.
