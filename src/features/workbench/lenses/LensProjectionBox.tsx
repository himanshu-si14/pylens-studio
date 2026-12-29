import type { ExecutionResult } from '../../../types/schema';

interface Props {
  result: ExecutionResult | null;
  activeLine: number;
}

export function LensProjectionBox({ result, activeLine }: Props) {
  const loops = result ? Object.values(result.loopMatrix) : [];

  if (!result) {
    return (
      <div style={{ padding: 16 }} className="small muted">
        Run a script containing a <code>for</code> or <code>while</code> loop to populate the Projection Box iteration matrix.
      </div>
    );
  }

  if (loops.length === 0) {
    return (
      <div style={{ padding: 16 }} className="stack-sm">
        <div className="eyebrow">Projection Box Loop Matrix</div>
        <p className="small muted" style={{ margin: 0 }}>
          No loop iterations recorded in this script. Try Chapter 5, 8, 9, or 10 to inspect accumulating variables across every column.
        </p>
      </div>
    );
  }

  return (
    <div style={{ padding: 14 }} className="stack-lg">
      {loops.map((loop) => {
        const vars = loop.variables;
        const iters = loop.iterations;

        return (
          <section key={loop.loopLine} className="stack-sm">
            <div className="flex-between">
              <span className="eyebrow" style={{ color: activeLine === loop.loopLine ? 'var(--accent-cobalt)' : undefined }}>
                Loop at Line <span className="mono tnum">L{loop.loopLine}</span>
              </span>
              <span className="badge tnum">
                {iters.length} col{iters.length === 1 ? '' : 's'}
                {loop.summarized ? ' · summarized' : ''}
              </span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="proj-table">
                <thead>
                  <tr>
                    <th scope="col">var</th>
                    {iters.map((it, idx) => (
                      <th key={idx} scope="col">
                        {it._summary ? '…' : `i=${idx}`}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {vars.map((v) => (
                    <tr key={v}>
                      <th scope="row" style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
                        {v}
                      </th>
                      {iters.map((it, idx) => {
                        if (it._summary) {
                          return (
                            <td key={idx} className="muted xs" title={it._summary}>
                              …
                            </td>
                          );
                        }
                        const val = it[v] ?? '—';
                        const prevVal = idx > 0 ? (iters[idx - 1]._summary ? undefined : iters[idx - 1][v]) : undefined;
                        const changed = idx > 0 && prevVal !== undefined && val !== prevVal;
                        return (
                          <td
                            key={idx}
                            className={changed ? 'proj-cell-changed' : undefined}
                            title={changed ? `Changed from ${prevVal} to ${val}` : val}
                          >
                            {val}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
      <p className="xs muted" style={{ margin: 0 }}>
        Changed cells are outlined in Okabe-Ito bluish-teal. Long loops automatically summarize intermediate iterations (first 25 + final 10).
      </p>
    </div>
  );
}
