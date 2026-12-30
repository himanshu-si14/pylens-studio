import { useEffect, useState } from 'react';
import { pyodideClient } from '../../runtime/pyodideClient';
import { useStudioStore } from '../../store/useStudioStore';
import type { ExecutionResult, FlowchartResult, TraceStep } from '../../types/schema';
import { QuestionIcon, TableIcon } from '../../components/Icons';
import { RichText } from '../../components/RichText';
import { FlowchartCanvas } from '../flowchart';
import { LensExpression } from './lenses/LensExpression';
import { LensHeapFileTape } from './lenses/LensHeapFileTape';
import { LensProjectionBox } from './lenses/LensProjectionBox';
import { LensSqlEr } from './lenses/LensSqlEr';

interface Props {
  result: ExecutionResult | null;
  step: TraceStep | null;
  code: string;
  whylineOpen: boolean;
  onToggleWhyline: () => void;
  onJumpToStep: (idx: number) => void;
  onJumpToSourceLine?: (line: number) => void;
}

export function VisualizerDock({
  result,
  step,
  code,
  whylineOpen,
  onToggleWhyline,
  onJumpToStep,
  onJumpToSourceLine,
}: Props) {
  const activeLens = useStudioStore((s) => s.activeLens);
  const setActiveLens = useStudioStore((s) => s.setActiveLens);
  const [accessibleTable, setAccessibleTable] = useState(false);
  const [selectedLine, setSelectedLine] = useState<number>(1);
  const [selectedVar, setSelectedVar] = useState<string>('');
  const [flowChart, setFlowChart] = useState<FlowchartResult | null>(null);
  const [flowLoading, setFlowLoading] = useState(false);

  useEffect(() => {
    if (activeLens !== 'F') return;
    let alive = true;
    setFlowLoading(true);
    pyodideClient
      .buildFlowchart(code)
      .then((fc) => {
        if (alive) setFlowChart(fc);
      })
      .catch((err) => {
        if (alive) {
          setFlowChart({
            ok: false,
            error: err instanceof Error ? err.message : String(err),
            nodes: [],
            edges: [],
            warnings: [],
          });
        }
      })
      .finally(() => {
        if (alive) setFlowLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [activeLens, code]);

  const codeLines = code.split('\n');
  const allVars = Array.from(
    new Set(
      (result?.steps ?? []).flatMap((s) => s.frames.flatMap((f) => f.locals.map((l) => l.name)))
    )
  );

  // Deterministic Whyline answers derived strictly from captured trace (zero LLM)
  const computeWhylineAnswer = () => {
    if (!result) return 'Run the program first so Whyline can inspect the captured execution trace.';
    const targetVar = selectedVar || allVars[0];
    const lineRan = result.executedLines.includes(selectedLine);

    if (targetVar) {
      let lastChangeStep: number | null = null;
      let lastVal = '';
      for (const s of result.steps) {
        for (const f of s.frames) {
          const hit = f.locals.find((l) => l.name === targetVar && l.changed);
          if (hit) {
            lastChangeStep = s.stepIndex;
            lastVal = hit.valueRepr;
          }
        }
      }
      if (lastChangeStep !== null) {
        return `Variable \`${targetVar}\` last changed at Step ${lastChangeStep + 1} (Line ${result.steps[lastChangeStep].line}) to ${lastVal}.`;
      }
    }

    if (!lineRan) {
      const skipped = result.steps.flatMap((s) => s.skippedRanges).find((sk) => sk.line === selectedLine);
      if (skipped) {
        return `Line ${selectedLine} was skipped because: ${skipped.reason}.`;
      }
      if (result.error && result.error.line < selectedLine) {
        return `Line ${selectedLine} never ran because ${result.error.type} aborted execution earlier on Line ${result.error.line}.`;
      }
      return `Line ${selectedLine} never executed — either its enclosing \`if\`/\`for\`/\`def\` condition was not entered, or it is a blank/comment line.`;
    }

    const hits = result.steps.filter((s) => s.line === selectedLine);
    return `Line ${selectedLine} executed ${hits.length} time(s) (first at Step ${hits[0].stepIndex + 1}, last at Step ${hits[hits.length - 1].stepIndex + 1}).`;
  };

  const findLastChangeStep = () => {
    if (!result) return null;
    const targetVar = selectedVar || allVars[0];
    if (!targetVar) return null;
    let found: number | null = null;
    for (const s of result.steps) {
      if (s.frames.some((f) => f.locals.some((l) => l.name === targetVar && l.changed))) {
        found = s.stepIndex;
      }
    }
    return found;
  };

  const lastChangeIdx = findLastChangeStep();

  return (
    <section className="pane pane-viz" aria-label="Four-Lens Glass Interpreter Visualizer">
      <div className="pane-header">
        <div className="seg-group" role="tablist" aria-label="Visualization Lenses">
          {(
            [
              ['A', 'A · Expr'],
              ['B', 'B · Loop'],
              ['C', 'C · Heap'],
              ['D', 'D · SQL'],
              ['F', 'Flow'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              className="seg-btn"
              aria-selected={activeLens === id}
              onClick={() => setActiveLens(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-row">
          <button
            type="button"
            className={`btn btn-sm btn-icon-sm ${whylineOpen ? 'btn-primary' : ''}`}
            onClick={onToggleWhyline}
            aria-label="Toggle Deterministic Whyline Inspector"
            title="Ask Whyline (Causal Trace Queries)"
          >
            <QuestionIcon size={14} />
          </button>
          <button
            type="button"
            className={`btn btn-sm btn-icon-sm ${accessibleTable ? 'btn-primary' : ''}`}
            onClick={() => setAccessibleTable((v) => !v)}
            aria-pressed={accessibleTable}
            aria-label="Toggle Accessible State Table view"
            title="Accessible State Table"
          >
            <TableIcon size={14} />
          </button>
        </div>
      </div>

      {/* Deterministic Whyline Drawer */}
      {whylineOpen && (
        <div
          style={{
            borderBottom: '1px solid var(--hairline-strong)',
            background: 'var(--bg-elevated)',
            padding: '10px 12px',
          }}
          className="stack-sm"
        >
          <div className="flex-between">
            <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
              Deterministic Whyline (Zero LLM)
            </span>
            {lastChangeIdx !== null && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onJumpToStep(lastChangeIdx)}
              >
                Jump to Step {lastChangeIdx + 1}
              </button>
            )}
          </div>
          <div className="whyline-grid">
            <div>
              <label htmlFor="why-line" className="xs muted">
                Why did / didn’t line run?
              </label>
              <select
                id="why-line"
                className="field-select"
                style={{ padding: '4px 6px', fontSize: 12 }}
                value={selectedLine}
                onChange={(e) => {
                  setSelectedVar('');
                  setSelectedLine(Number(e.target.value));
                }}
              >
                {codeLines.map((txt, i) => (
                  <option key={i} value={i + 1}>
                    L{i + 1}: {txt.trim().slice(0, 26) || '(blank)'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="why-var" className="xs muted">
                Where did variable change?
              </label>
              <select
                id="why-var"
                className="field-select"
                style={{ padding: '4px 6px', fontSize: 12 }}
                value={selectedVar}
                onChange={(e) => setSelectedVar(e.target.value)}
              >
                <option value="">(inspect line)</option>
                {allVars.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="small" style={{ margin: 0, background: 'var(--bg-surface)', padding: '7px 9px', border: '1px solid var(--hairline)' }}>
            <RichText text={computeWhylineAnswer()} />
          </p>
        </div>
      )}

      <div className="pane-body">
        {activeLens === 'A' && <LensExpression step={step} code={code} />}
        {activeLens === 'B' && <LensProjectionBox result={result} activeLine={step?.line ?? 0} />}
        {activeLens === 'C' && <LensHeapFileTape step={step} accessibleTable={accessibleTable} />}
        {activeLens === 'D' && <LensSqlEr step={step} accessibleTable={accessibleTable} />}
        {activeLens === 'F' && (
          <FlowchartCanvas
            chart={flowChart}
            loading={flowLoading}
            executedLines={result?.executedLines ?? []}
            activeLine={step?.line ?? null}
            onSelectLine={onJumpToSourceLine}
          />
        )}
      </div>
    </section>
  );
}
