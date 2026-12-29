import type { TraceStep } from '../../../types/schema';
import { AlertIcon, CheckIcon, DatabaseIcon } from '../../../components/Icons';

interface Props {
  step: TraceStep | null;
  accessibleTable: boolean;
}

/**
 * Lens D: Live SQLite Crow's Foot ER Diagram & Row Diff Lens (PRD §2.1 & §5.2).
 * Driven directly from Python sqlite3 set_trace_callback + PRAGMA table_info /
 * foreign_key_list introspection.
 */
export function LensSqlEr({ step, accessibleTable }: Props) {
  const snap = step?.sqlSnapshot;

  if (!snap || snap.tables.length === 0) {
    return (
      <div style={{ padding: 16 }} className="stack-sm">
        <div className="flex-row eyebrow">
          <DatabaseIcon size={14} />
          <span>SQLite Crow’s Foot ER Lens</span>
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          No SQLite tables created at this execution step yet. Open <strong>Chapter 11</strong> (or run any <code>sqlite3</code> script) to inspect live tables, PK/FK Crow’s Foot connectors, <code>PRAGMA foreign_keys</code> enforcement, and animated row-level diffs.
        </p>
      </div>
    );
  }

  const tables = snap.tables;

  // Simple layered horizontal layout
  const nodeW = 210;
  const gapX = 56;
  const positions = new Map<string, { x: number; y: number; h: number }>();
  tables.forEach((t, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const h = 34 + t.columns.length * 19;
    positions.set(t.name, {
      x: 18 + col * (nodeW + gapX),
      y: 24 + row * 185,
      h,
    });
  });

  const maxH = Math.max(
    220,
    ...Array.from(positions.values()).map((p) => p.y + p.h + 24)
  );
  const svgW = Math.max(520, tables.length > 1 ? 18 * 2 + nodeW * 2 + gapX : nodeW + 36);

  return (
    <div style={{ padding: 14 }} className="stack-md">
      {/* Explicit PRAGMA foreign_keys status (Python disables by default!) */}
      <div className="flex-between flex-wrap" style={{ gap: 8 }}>
        <span className={`badge ${snap.foreignKeysEnabled ? 'badge-pass' : 'badge-warn'}`}>
          {snap.foreignKeysEnabled ? <CheckIcon size={12} /> : <AlertIcon size={12} />}
          <span>PRAGMA foreign_keys = {snap.foreignKeysEnabled ? 'ON' : 'OFF (default)'}</span>
        </span>
        <span className="xs muted mono tnum">{tables.length} active table(s)</span>
      </div>

      {/* Last traced SQL query */}
      <div style={{ border: '1px solid var(--hairline)', background: 'var(--bg-sunken)', padding: '8px 10px' }}>
        <div className="eyebrow" style={{ marginBottom: 4 }}>Last cur.execute() Statement</div>
        <pre className="stdout-pre" style={{ fontSize: 11.5 }}>{snap.lastQuery}</pre>
      </div>

      {snap.joinHint && (
        <div className="lab-callout" style={{ margin: 0, padding: '8px 12px' }}>
          <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>JOIN … ON Active</span>
          <div className="xs secondary" style={{ marginTop: 2 }}>
            Matching foreign-key rows across linked tables using Crow’s Foot edges below.
          </div>
        </div>
      )}

      {!accessibleTable && (
        <div style={{ border: '1px solid var(--hairline)', background: 'var(--bg-surface)', overflowX: 'auto' }}>
          <svg
            width="100%"
            viewBox={`0 0 ${svgW} ${maxH}`}
            style={{ minWidth: 440, display: 'block' }}
            role="img"
            aria-label={`Crow's Foot ER diagram with ${tables.length} SQLite tables`}
          >
            {/* Crow's Foot FK connectors (smart anchor selection for left/right/vertical pairs) */}
            {tables.flatMap((t) =>
              t.foreignKeys.map((fk, fi) => {
                const from = positions.get(t.name);
                const to = positions.get(fk.toTable);
                if (!from || !to) return null;
                const y1 = from.y + 42 + fi * 14;
                const y2 = to.y + 34;
                let x1: number;
                let x2: number;
                let dirChild: number;
                let dirParent: number;
                if (from.x > to.x) {
                  x1 = from.x;
                  x2 = to.x + nodeW;
                  dirChild = -1;
                  dirParent = 1;
                } else if (from.x < to.x) {
                  x1 = from.x + nodeW;
                  x2 = to.x;
                  dirChild = 1;
                  dirParent = -1;
                } else {
                  x1 = from.x + nodeW;
                  x2 = to.x + nodeW;
                  dirChild = 1;
                  dirParent = 1;
                }
                const c1x = x1 + dirChild * 28;
                const c2x = x2 + dirParent * 28;
                return (
                  <g key={`${t.name}-${fk.fromCol}-${fk.toTable}`}>
                    <path
                      d={`M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`}
                      fill="none"
                      stroke="var(--accent-cobalt)"
                      strokeWidth="1.75"
                    />
                    {/* Crow's foot prongs at child (many) side */}
                    <path
                      d={`M ${x1 + dirChild * 8} ${y1 - 5} L ${x1} ${y1} L ${x1 + dirChild * 8} ${y1 + 5}`}
                      fill="none"
                      stroke="var(--accent-cobalt)"
                      strokeWidth="1.5"
                    />
                    {/* Single bar at parent (one) side */}
                    <line
                      x1={x2 + dirParent * 6}
                      y1={y2 - 6}
                      x2={x2 + dirParent * 6}
                      y2={y2 + 6}
                      stroke="var(--accent-cobalt)"
                      strokeWidth="1.75"
                    />
                  </g>
                );
              })
            )}

            {/* Table nodes */}
            {tables.map((t) => {
              const pos = positions.get(t.name)!;
              const diffColor =
                t.lastDiff?.op === 'INSERT'
                  ? 'var(--status-success)'
                  : t.lastDiff?.op === 'DELETE'
                    ? 'var(--status-error)'
                    : t.lastDiff?.op === 'UPDATE'
                      ? 'var(--status-warn)'
                      : 'var(--hairline-strong)';
              return (
                <g key={t.name}>
                  <rect
                    x={pos.x}
                    y={pos.y}
                    width={nodeW}
                    height={pos.h}
                    fill="var(--bg-canvas)"
                    stroke={diffColor}
                    strokeWidth={t.lastDiff ? 1.8 : 1}
                  />
                  <rect
                    x={pos.x}
                    y={pos.y}
                    width={nodeW}
                    height={26}
                    fill="var(--bg-elevated)"
                  />
                  <line x1={pos.x} y1={pos.y + 26} x2={pos.x + nodeW} y2={pos.y + 26} stroke="var(--hairline)" />
                  <text x={pos.x + 10} y={pos.y + 17} fill="var(--ink-primary)" fontSize="12" fontWeight="700" fontFamily="var(--font-code)">
                    {t.name}
                  </text>
                  <text x={pos.x + nodeW - 8} y={pos.y + 17} textAnchor="end" fill="var(--ink-muted)" fontSize="10" fontFamily="var(--font-code)">
                    {t.rows.length} row{t.rows.length === 1 ? '' : 's'}
                  </text>

                  {t.columns.map((c, ci) => {
                    const isFk = t.foreignKeys.some((fk) => fk.fromCol === c.name);
                    const tag = c.pk ? 'PK' : isFk ? 'FK' : c.unique ? 'UQ' : '';
                    return (
                      <g key={c.name}>
                        <text
                          x={pos.x + 10}
                          y={pos.y + 44 + ci * 19}
                          fill="var(--ink-primary)"
                          fontSize="11"
                          fontFamily="var(--font-code)"
                        >
                          {c.name}
                        </text>
                        <text
                          x={pos.x + nodeW - 8}
                          y={pos.y + 44 + ci * 19}
                          textAnchor="end"
                          fill={c.pk || isFk ? 'var(--accent-cobalt)' : 'var(--ink-muted)'}
                          fontSize="10"
                          fontWeight={tag ? '700' : '400'}
                          fontFamily="var(--font-code)"
                        >
                          {tag ? `${tag} · ` : ''}
                          {c.type}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Live table row previews & diffs */}
      <div className="stack-md">
        {tables.map((t) => (
          <div key={t.name}>
            <div className="flex-between" style={{ marginBottom: 4 }}>
              <strong className="mono small">{t.name}</strong>
              {t.lastDiff && (
                <span
                  className={`badge ${
                    t.lastDiff.op === 'INSERT'
                      ? 'badge-pass'
                      : t.lastDiff.op === 'DELETE'
                        ? 'badge-fail'
                        : 'badge-cobalt'
                  }`}
                >
                  {t.lastDiff.op}: {t.lastDiff.summary}
                </span>
              )}
            </div>
            {t.rows.length === 0 ? (
              <p className="xs muted" style={{ margin: 0 }}>(0 rows)</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="proj-table">
                  <thead>
                    <tr>
                      {t.columns.map((c) => (
                        <th key={c.name}>
                          {c.name}
                          {c.pk ? ' [PK]' : ''}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {t.rows.slice(0, 8).map((r, ri) => (
                      <tr
                        key={ri}
                        style={{
                          background:
                            t.lastDiff?.rowIndex === ri
                              ? t.lastDiff.op === 'INSERT'
                                ? 'var(--bg-diff-insert)'
                                : 'var(--bg-diff-update)'
                              : undefined,
                        }}
                      >
                        {t.columns.map((c) => (
                          <td key={c.name}>{r[c.name] === null ? 'NULL' : String(r[c.name])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
