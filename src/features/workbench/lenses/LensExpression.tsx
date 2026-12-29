import type { TraceStep } from '../../../types/schema';
import { AlertIcon } from '../../../components/Icons';
import { TypeChip } from '../../../components/TypeChip';

interface Props {
  step: TraceStep | null;
  code: string;
}

export function LensExpression({ step, code }: Props) {
  if (!step) {
    return (
      <div style={{ padding: 16 }} className="small muted">
        Press <strong>Run &amp; Trace</strong> to inspect intra-line AST expression collapse, short-circuit dimming, and void <code>None</code> alerts.
      </div>
    );
  }

  const lines = code.split('\n');
  const activeLineText = lines[step.line - 1] ?? '';

  const voidAlerts = step.expressions.filter((e) => e.voidNone);
  const skipped = step.skippedRanges;

  return (
    <div style={{ padding: 14 }} className="stack-md">
      <div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>
          Active Line <span className="mono tnum">L{step.line}</span> · Event: <code>{step.event}</code>
        </div>
        <div
          className="mono"
          style={{
            padding: '10px 12px',
            border: '1px solid var(--hairline-strong)',
            background: 'var(--bg-surface)',
            fontSize: 13,
            overflowX: 'auto',
          }}
        >
          {activeLineText || '(blank line)'}
        </div>
      </div>

      {voidAlerts.length > 0 && (
        <div className="lab-callout lab-callout-warn" style={{ margin: 0 }}>
          <div className="flex-row" style={{ marginBottom: 4 }}>
            <AlertIcon size={14} />
            <strong className="small">Void Return Trap Detected</strong>
          </div>
          <p className="xs" style={{ margin: 0 }}>
            <code>{voidAlerts[0].expr}</code> mutated in place and returned <code>None</code>. Never assign it back (avoid <code>t = t.sort()</code>); use <code>sorted(t)</code> when you need a new copy.
          </p>
        </div>
      )}

      {skipped.length > 0 && (
        <div className="lab-callout" style={{ margin: 0 }}>
          <div className="eyebrow" style={{ marginBottom: 4, color: 'var(--accent-cobalt)' }}>
            Short-Circuit X-Ray
          </div>
          {skipped.map((sk, i) => (
            <div key={i} className="small" style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <code className="cm-shortcircuit-dim">
                {(lines[sk.line - 1] ?? '').slice(sk.col, sk.endCol) || 'right operand'}
              </code>
              <span className="badge badge-warn">{sk.reason}</span>
            </div>
          ))}
        </div>
      )}

      <div>
        <div className="eyebrow" style={{ marginBottom: 6 }}>
          Sub-Expression Collapse Ledger
        </div>
        {step.expressions.length === 0 ? (
          <p className="small muted" style={{ margin: 0 }}>
            No compound sub-expressions evaluated on this step. Step forward to a line with arithmetic, comparisons, calls, or indexing.
          </p>
        ) : (
          <table className="lab-table">
            <thead>
              <tr>
                <th>Expression</th>
                <th>→ Value</th>
                <th>Type</th>
              </tr>
            </thead>
            <tbody>
              {step.expressions.map((e) => (
                <tr key={e.id}>
                  <td>
                    <code className={e.skipped ? 'cm-shortcircuit-dim' : ''}>{e.expr}</code>
                  </td>
                  <td className="mono tnum">
                    {e.skipped ? (
                      <span className="badge">SKIPPED</span>
                    ) : e.voidNone ? (
                      <span className="badge badge-warn">∅ None (void)</span>
                    ) : (
                      <strong>{e.valueRepr}</strong>
                    )}
                  </td>
                  <td>{e.skipped ? <span className="xs muted">—</span> : <TypeChip typeName={e.typeName} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {step.returnValue && (
        <div className="lab-callout lab-callout-success" style={{ margin: 0 }}>
          <span className="eyebrow">Return from {step.funcName}()</span>
          <div className="mono" style={{ marginTop: 4, fontWeight: 600 }}>
            {step.returnValue}
          </div>
        </div>
      )}
    </div>
  );
}
