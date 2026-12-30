# PyLens Studio — Trace & Flowchart Schema

## 1. Hybrid Execution Tracer (`packages/tracer/tracer.py`)

PyLens Studio captures real runtime execution using two synchronized Python 3.14 mechanisms:

1. **Semantic-preserving AST rewriter (`_ExpressionRewriter`):** Wraps sub-expressions (`__pl_eval`), boolean short-circuit guards (`__pl_bool`), and comparisons (`__pl_compare`) for Lens A intra-line collapse, void method `None` warnings (`.sort()`, `.append()`, etc.), and skipped-operand dimming. Leaves f-strings untouched to preserve format specs.
2. **Scoped PEP 669 `sys.monitoring` hooks:** Registers `LINE`, `PY_START`, `PY_RETURN`, and `RAISE` callbacks strictly on `<learner.py>` code objects (`tool_id = DEBUGGER_ID`), freed cleanly in `finally`.

## 2. Bounded Trace Schema (`ExecutionResult` / `TraceStep`)

Defined in `src/types/schema.ts`:

```ts
interface TraceStep {
  stepIndex: number;
  line: number;
  event: 'line' | 'call' | 'return' | 'exception';
  funcName: string;
  stdoutSoFar: string;          // capped tail (4,000 chars)
  frames: StackFrame[];         // locals: { name, valueRepr, typeName, refId?, changed? }
  heap: HeapObject[];           // mutable/immutable objects with aliasCount
  aliasingEvents: Array<{ objectId: string; vars: string[]; message: string }>;
  expressions: ExprEvalRecord[]; // capped to last 16 per step
  skippedRanges: Array<{ line: number; col: number; endCol: number; reason: string }>;
  fileTape?: FileTapeEvent | null;
  sqlSnapshot?: { lastQuery: string; foreignKeysEnabled: boolean; tables: SqlTableInfo[] } | null;
  exception?: { type: string; message: string; line: number } | null;
  returnValue?: string | null;
}
```

### Memory & Safety Bounds

- `_MAX_STEPS = 2000` (sets `truncated: true` when exceeded; `totalStepCount` records true count).
- `_MAX_HEAP_ITEMS = 14` per container object.
- `_MAX_SQL_ROWS = 24` per table snapshot.
- `_safe_repr(val, max_len=64)` catches exceptions and truncates long representations without invoking unsafe mutations.
- Loop matrix summarizes loops longer than 35 iterations (first 25 + marker + last 10).

## 3. Control-Flow Flowchart Schema (`FlowchartResult`)

Generated strictly by Python stdlib `ast.parse()` inside `build_flowchart(source)`:

```ts
interface FlowchartNode {
  id: string;
  kind: 'start' | 'end' | 'process' | 'io' | 'call' | 'decision' | 'loop' | 'jump' | 'return' | 'function';
  label: string;
  line: number;
  endLine: number;
}

interface FlowchartEdge {
  id: string;
  from: string;
  to: string;
  label: string; // "True", "False", "Next", "Loop", "Done", "Break", "Continue", "except ..."
}
```

If Python raises `SyntaxError`, `build_flowchart` returns `{ ok: false, error, errorLine, nodes: [], edges: [] }`. Unsupported constructs (`match`, `with`) emit an explicit simplified-view notice in `warnings[]`.
