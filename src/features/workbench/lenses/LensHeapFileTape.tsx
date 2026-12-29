import type { TraceStep } from '../../../types/schema';
import { AlertIcon, LockIcon, UnlockIcon } from '../../../components/Icons';
import { TypeChip } from '../../../components/TypeChip';

interface Props {
  step: TraceStep | null;
  accessibleTable: boolean;
}

/**
 * Lens C: Reference Heap, Aliasing Alarm, Call Frames & File Tape Head (PRD §2.1).
 * SVG stack/heap Bezier pointers paired with redundant id() badges, mutability locks,
 * and toggleable Accessible State Table.
 */
export function LensHeapFileTape({ step, accessibleTable }: Props) {
  if (!step) {
    return (
      <div style={{ padding: 16 }} className="small muted">
        Press <strong>Run &amp; Trace</strong> to visualize call frames, object <code>id()</code> references, aliasing pulses, and streaming File Tape reads.
      </div>
    );
  }

  const fileTape = step.fileTape;
  const frames = step.frames;
  const heap = step.heap;
  const aliases = step.aliasingEvents;

  // Compute SVG layout positions for curved reference pointers
  const leftRows: Array<{ frameName: string; varName: string; refId?: string; y: number; valueRepr: string }> = [];
  let ly = 36;
  for (const f of frames) {
    for (const loc of f.locals) {
      leftRows.push({ frameName: f.name, varName: loc.name, refId: loc.refId, y: ly, valueRepr: loc.valueRepr });
      ly += 28;
    }
    ly += 14;
  }

  const heapYMap = new Map<string, number>();
  let ry = 36;
  for (const obj of heap) {
    heapYMap.set(obj.id, ry);
    const extra = obj.items ? Math.min(obj.items.length, 4) * 14 : 0;
    ry += 44 + extra;
  }
  const svgHeight = Math.max(180, ly + 16, ry + 16);

  return (
    <div style={{ padding: 14 }} className="stack-md">
      {aliases.length > 0 && (
        <div className="lab-callout lab-callout-error" role="alert" style={{ margin: 0 }}>
          <div className="flex-row" style={{ marginBottom: 4 }}>
            <AlertIcon size={14} />
            <strong className="small">Aliasing Pulse Detected</strong>
          </div>
          {aliases.map((al, i) => (
            <p key={i} className="xs" style={{ margin: 0 }}>
              {al.message}
            </p>
          ))}
        </div>
      )}

      {/* File Tape Head for Ch 7 open() streaming */}
      {fileTape && (
        <section
          style={{
            border: '1px solid var(--hairline-strong)',
            background: 'var(--bg-surface)',
            padding: 12,
          }}
          className="stack-sm"
          aria-label="File Tape Head Visualizer"
        >
          <div className="flex-between">
            <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
              File Tape Head · {fileTape.filename}
            </span>
            <span className={`badge ${fileTape.ramMode === 'stream-O1' ? 'badge-pass' : 'badge-warn'}`}>
              {fileTape.ramMode === 'stream-O1' ? 'O(1) Stream' : 'Buffered RAM'}
            </span>
          </div>
          <div className="mono xs" style={{ background: 'var(--bg-sunken)', padding: '8px 10px', border: '1px solid var(--hairline)', overflowX: 'auto' }}>
            {fileTape.linePreview.replace(/\r/g, '␍').replace(/\n/g, '↵\n')}
          </div>
          <div>
            <div className="flex-between xs muted tnum" style={{ marginBottom: 3 }}>
              <span>Cursor line {fileTape.cursorLine} / {fileTape.totalLines}</span>
              <span>{fileTape.bytesRead} / {fileTape.totalBytes} bytes · {fileTape.method}</span>
            </div>
            <div className="mastery-bar-track">
              <div
                className="mastery-bar-fill"
                data-band={fileTape.ramMode === 'stream-O1' ? 'high' : 'low'}
                style={{ width: `${Math.min(100, Math.round((fileTape.bytesRead / Math.max(1, fileTape.totalBytes)) * 100))}%` }}
              />
            </div>
          </div>
        </section>
      )}

      {accessibleTable ? (
        <div className="stack-md">
          <div>
            <div className="eyebrow" style={{ marginBottom: 6 }}>Accessible State Table — Stack Frames</div>
            <table className="lab-table">
              <thead>
                <tr>
                  <th>Frame</th>
                  <th>Variable</th>
                  <th>Type</th>
                  <th>Value / Ref ID</th>
                </tr>
              </thead>
              <tbody>
                {frames.flatMap((f) =>
                  f.locals.map((loc) => (
                    <tr key={`${f.name}-${loc.name}`}>
                      <td className="mono xs">{f.name}</td>
                      <td className="mono" style={{ fontWeight: loc.changed ? 700 : 500 }}>{loc.name}</td>
                      <td><TypeChip typeName={loc.typeName} /></td>
                      <td className="mono xs">{loc.refId ? `-> ${loc.refId} (${loc.valueRepr})` : loc.valueRepr}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {heap.length > 0 && (
            <div>
              <div className="eyebrow" style={{ marginBottom: 6 }}>Heap Objects</div>
              <table className="lab-table">
                <thead>
                  <tr>
                    <th>id()</th>
                    <th>Type</th>
                    <th>Mutability</th>
                    <th>Aliases</th>
                    <th>Contents</th>
                  </tr>
                </thead>
                <tbody>
                  {heap.map((o) => (
                    <tr key={o.id}>
                      <td className="mono xs">{o.id}</td>
                      <td><TypeChip typeName={o.typeName} /></td>
                      <td className="xs">{o.mutable ? 'Mutable' : 'Immutable'}</td>
                      <td className="mono tnum">{o.aliasCount}</td>
                      <td className="mono xs">{o.repr}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="stack-sm">
          <div className="flex-between">
            <span className="eyebrow">Stack Frames &amp; Heap Reference Graph</span>
            <span className="xs muted mono tnum">{frames.length} frame(s) · {heap.length} heap obj(s)</span>
          </div>

          <div style={{ border: '1px solid var(--hairline)', background: 'var(--bg-surface)', overflowX: 'auto' }}>
            <svg
              width="100%"
              viewBox={`0 0 540 ${svgHeight}`}
              style={{ minWidth: 420, display: 'block' }}
              role="img"
              aria-label={`Stack frames and heap graph at line ${step.line}: ${frames.length} active frames and ${heap.length} heap objects`}
            >
              <text x="16" y="20" fill="var(--ink-muted)" fontSize="10" fontWeight="600" letterSpacing="0.06em">
                STACK FRAMES
              </text>
              <text x="290" y="20" fill="var(--ink-muted)" fontSize="10" fontWeight="600" letterSpacing="0.06em">
                HEAP OBJECTS (id() TAGS)
              </text>
              <line x1="255" y1="8" x2="255" y2={svgHeight - 8} stroke="var(--hairline)" strokeDasharray="3 3" />

              {/* Curved Bezier Pointers */}
              {leftRows.map((row) => {
                if (!row.refId) return null;
                const ty = heapYMap.get(row.refId);
                if (ty === undefined) return null;
                const obj = heap.find((h) => h.id === row.refId);
                const isAliased = (obj?.aliasCount ?? 0) >= 2 && obj?.mutable;
                return (
                  <path
                    key={`edge-${row.frameName}-${row.varName}`}
                    d={`M 232 ${row.y + 9} C 265 ${row.y + 9}, 256 ${ty + 14}, 288 ${ty + 14}`}
                    fill="none"
                    stroke={isAliased ? 'var(--status-error)' : 'var(--accent-cobalt)'}
                    strokeWidth={isAliased ? 2 : 1.5}
                  />
                );
              })}

              {/* Left Stack Bindings */}
              {leftRows.map((row) => (
                <g key={`row-${row.frameName}-${row.varName}`}>
                  <rect
                    x="14"
                    y={row.y - 2}
                    width="218"
                    height="23"
                    fill="var(--bg-canvas)"
                    stroke="var(--hairline)"
                  />
                  <text x="22" y={row.y + 13} fill="var(--ink-primary)" fontSize="11.5" fontFamily="var(--font-code)" fontWeight="600">
                    {row.varName}
                  </text>
                  <text
                    x="224"
                    y={row.y + 13}
                    textAnchor="end"
                    fill={row.refId ? 'var(--accent-cobalt)' : 'var(--ink-secondary)'}
                    fontSize="11"
                    fontFamily="var(--font-code)"
                  >
                    {row.refId ? `● ${row.refId}` : row.valueRepr.slice(0, 18)}
                  </text>
                </g>
              ))}

              {/* Right Heap Objects */}
              {heap.map((obj) => {
                const ty = heapYMap.get(obj.id) ?? 36;
                const isAliased = obj.mutable && obj.aliasCount >= 2;
                const extra = obj.items ? Math.min(obj.items.length, 4) * 14 : 0;
                const h = 34 + extra;
                return (
                  <g key={obj.id}>
                    <rect
                      x="288"
                      y={ty}
                      width="238"
                      height={h}
                      fill={isAliased ? 'var(--status-error-soft)' : 'var(--bg-canvas)'}
                      stroke={isAliased ? 'var(--status-error)' : 'var(--hairline-strong)'}
                      strokeWidth={isAliased ? 2 : 1}
                    />
                    <text x="296" y={ty + 14} fill="var(--ink-muted)" fontSize="10" fontFamily="var(--font-code)">
                      {obj.typeName} · {obj.id} · {obj.mutable ? 'mutable' : 'immutable'}
                    </text>
                    {isAliased && (
                      <text x="518" y={ty + 14} textAnchor="end" fill="var(--status-error)" fontSize="9.5" fontWeight="700">
                        ALIAS ×{obj.aliasCount}
                      </text>
                    )}
                    {obj.items && obj.items.length > 0 ? (
                      obj.items.slice(0, 4).map((item, i) => (
                        <text
                          key={i}
                          x="298"
                          y={ty + 29 + i * 14}
                          fill="var(--ink-primary)"
                          fontSize="10.5"
                          fontFamily="var(--font-code)"
                        >
                          {item.key !== undefined ? `[${item.key}] ` : ''}
                          {item.valueRepr}
                        </text>
                      ))
                    ) : (
                      <text x="298" y={ty + 28} fill="var(--ink-primary)" fontSize="10.5" fontFamily="var(--font-code)">
                        {obj.repr.slice(0, 30)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Mutability legend */}
          <div className="flex-row flex-wrap xs muted">
            <span className="flex-row" style={{ gap: 4 }}>
              <LockIcon size={12} /> Immutable: <code>str</code>, <code>tuple</code>
            </span>
            <span className="flex-row" style={{ gap: 4 }}>
              <UnlockIcon size={12} /> Mutable: <code>list</code>, <code>dict</code>, <code>set</code>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
