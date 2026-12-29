import { useState } from 'react';
import { RichText } from '../../components/RichText';
import { FORUM_TOP_ENGINEERS, FORUM_TOP_TEAMS, PAGERANK_DELTAS } from '../../data/datasets';
import type { ChapterExtras } from '../../types/schema';

/**
 * Interactive lab-notebook widgets supporting core Python mental models & benchmarks.
 */

const PYTHON_KEYWORDS: Array<{ word: string; group: string; role: string }> = [
  { word: 'False', group: 'Values', role: 'Boolean false literal' },
  { word: 'None', group: 'Values', role: 'Absence of a value (void return / sentinel)' },
  { word: 'True', group: 'Values', role: 'Boolean true literal' },
  { word: 'and', group: 'Logic', role: 'Short-circuit logical conjunction' },
  { word: 'or', group: 'Logic', role: 'Short-circuit logical disjunction' },
  { word: 'not', group: 'Logic', role: 'Logical negation' },
  { word: 'is', group: 'Logic', role: 'Object identity test (same heap id)' },
  { word: 'in', group: 'Logic', role: 'Membership / loop iteration keyword' },
  { word: 'if', group: 'Control', role: 'Start conditional branch' },
  { word: 'elif', group: 'Control', role: 'Chained conditional branch' },
  { word: 'else', group: 'Control', role: 'Fallback branch when prior tests fail' },
  { word: 'for', group: 'Control', role: 'Definite iteration over a sequence' },
  { word: 'while', group: 'Control', role: 'Indefinite loop while condition holds' },
  { word: 'break', group: 'Control', role: 'Exit innermost loop immediately' },
  { word: 'continue', group: 'Control', role: 'Skip to next iteration of loop' },
  { word: 'pass', group: 'Control', role: 'No-op placeholder statement' },
  { word: 'def', group: 'Structure', role: 'Define a function object' },
  { word: 'return', group: 'Structure', role: 'Send a value back to the caller' },
  { word: 'lambda', group: 'Structure', role: 'Anonymous single-expression function' },
  { word: 'class', group: 'Structure', role: 'Define a custom object blueprint' },
  { word: 'yield', group: 'Structure', role: 'Produce a value lazily from a generator' },
  { word: 'import', group: 'Modules', role: 'Load a module into the namespace' },
  { word: 'from', group: 'Modules', role: 'Import specific names from a module' },
  { word: 'as', group: 'Modules', role: 'Bind an alias (import / except / with)' },
  { word: 'try', group: 'Errors', role: 'Wrap risky code to catch exceptions' },
  { word: 'except', group: 'Errors', role: 'Handle a caught exception family' },
  { word: 'finally', group: 'Errors', role: 'Cleanup block executed unconditionally' },
  { word: 'raise', group: 'Errors', role: 'Trigger an exception deliberately' },
  { word: 'assert', group: 'Errors', role: 'Check an invariant during debugging' },
  { word: 'with', group: 'Context', role: 'Manage resources safely (auto-close files)' },
  { word: 'del', group: 'Scope', role: 'Delete a binding, index, or slice' },
  { word: 'global', group: 'Scope', role: 'Reference module-level variable inside def' },
  { word: 'nonlocal', group: 'Scope', role: 'Reference enclosing function variable' },
  { word: 'async', group: 'Async', role: 'Declare an asynchronous coroutine' },
  { word: 'await', group: 'Async', role: 'Pause coroutine until awaitable resolves' },
];

export function ChapterInteractiveWidget({
  kind,
}: {
  kind: NonNullable<ChapterExtras['specialWidget']>;
}) {
  const [selectedKw, setSelectedKw] = useState(PYTHON_KEYWORDS[0]);
  const [nameMode, setNameMode] = useState<'mnemonic' | 'short' | 'hash'>('mnemonic');
  const [loopStyle, setLoopStyle] = useState<'words' | 'pizza'>('words');
  const [cmpA, setCmpA] = useState('6');
  const [cmpB, setCmpB] = useState('2');
  const [teamTab, setTeamTab] = useState<'orgs' | 'people'>('orgs');

  if (kind === 'keywords-35') {
    return (
      <div className="lab-widget" aria-label="35 Python reserved keywords explorer">
        <div className="flex-between flex-wrap" style={{ marginBottom: 10 }}>
          <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
            Interactive Explorer · All 35 Python Reserved Keywords
          </span>
          <span className="badge mono xs">{selectedKw.group}</span>
        </div>
        <div className="kw-grid">
          {PYTHON_KEYWORDS.map((item) => {
            const active = selectedKw.word === item.word;
            return (
              <button
                key={item.word}
                type="button"
                className="kw-chip mono"
                aria-pressed={active}
                onClick={() => setSelectedKw(item)}
              >
                {item.word}
              </button>
            );
          })}
        </div>
        <div className="lab-widget-readout">
          <strong className="mono" style={{ color: 'var(--accent-cobalt)' }}>
            {selectedKw.word}
          </strong>
          <span className="small secondary"> — {selectedKw.role}.</span>
          <p className="xs muted" style={{ margin: '4px 0 0' }}>
            Dog vs. Cat analogy: these 35 words belong to Python’s built-in grammar — always reserve them for language syntax, never variable names.
          </p>
        </div>
      </div>
    );
  }

  if (kind === 'mnemonic-toggle') {
    const snippet =
      nameMode === 'mnemonic'
        ? `hours = 35.0\nrate = 12.50\npay = hours * rate\nprint(pay)`
        : nameMode === 'short'
          ? `a = 35.0\nb = 12.50\nc = a * b\nprint(c)`
          : `x1q3z9ahd = 35.0\nx1q3z9afd = 12.50\nx1q3p9afd = x1q3z9ahd * x1q3z9afd\nprint(x1q3p9afd)`;

    return (
      <div className="lab-widget" aria-label="Mnemonic naming comparison">
        <div className="flex-between flex-wrap" style={{ marginBottom: 10 }}>
          <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
            Interactive Lab · Python Sees All Three Identically
          </span>
          <div className="seg-group" role="group" aria-label="Naming readability style">
            {(
              [
                ['mnemonic', 'Mnemonic'],
                ['short', 'Cryptic (a/b/c)'],
                ['hash', 'Random (x1q3…)'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="seg-btn"
                aria-pressed={nameMode === id}
                onClick={() => setNameMode(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <pre className="mono small" style={{ margin: 0, padding: '10px 12px', background: 'var(--bg-sunken)', border: '1px solid var(--hairline)' }}>
          {snippet}
        </pre>
        <p className="xs secondary" style={{ margin: '8px 0 12px' }}>
          <RichText
            text={
              nameMode === 'mnemonic'
                ? 'Humans immediately know this computes payroll (`437.5`). Python executes it identically to the other two!'
                : nameMode === 'short'
                  ? 'Valid Python (`437.5`), yet another reader has to guess what `a`, `b`, and `c` represent.'
                  : 'Look closely at line 3 (`x1q3p9afd` vs `x1q3z9ahd`)! Unreadable names hide typos in plain sight.'
            }
          />
        </p>

        <div className="flex-between flex-wrap" style={{ paddingTop: 10, borderTop: '1px solid var(--hairline)', marginBottom: 8 }}>
          <span className="xs muted">Reserved keywords (<strong style={{ color: 'var(--syn-keyword)' }}>for</strong>, <strong style={{ color: 'var(--syn-keyword)' }}>in</strong>) vs. chosen names:</span>
          <div className="seg-group" role="group" aria-label="Loop variable choice">
            <button type="button" className="seg-btn" aria-pressed={loopStyle === 'words'} onClick={() => setLoopStyle('words')}>
              word / words
            </button>
            <button type="button" className="seg-btn" aria-pressed={loopStyle === 'pizza'} onClick={() => setLoopStyle('pizza')}>
              slice / pizza
            </button>
          </div>
        </div>
        <pre className="mono xs" style={{ margin: 0, padding: '8px 12px', background: 'var(--bg-sunken)', border: '1px solid var(--hairline)' }}>
          <span style={{ color: 'var(--syn-keyword)', fontWeight: 600 }}>for</span>{' '}
          {loopStyle === 'words' ? 'word' : 'slice'}{' '}
          <span style={{ color: 'var(--syn-keyword)', fontWeight: 600 }}>in</span>{' '}
          {loopStyle === 'words' ? 'words' : 'pizza'}:{'\n'}    print({loopStyle === 'words' ? 'word' : 'slice'})
        </pre>
      </div>
    );
  }

  if (kind === 'comparison-ops') {
    const a = Number(cmpA);
    const b = Number(cmpB);
    const ops: Array<{ op: string; meaning: string; result: boolean }> = [
      { op: '==', meaning: 'equal to', result: a === b },
      { op: '!=', meaning: 'not equal to', result: a !== b },
      { op: '>', meaning: 'greater than', result: a > b },
      { op: '<', meaning: 'less than', result: a < b },
      { op: '>=', meaning: 'greater or equal', result: a >= b },
      { op: '<=', meaning: 'less or equal', result: a <= b },
      { op: 'is', meaning: 'same object identity', result: Object.is(a, b) },
      { op: 'is not', meaning: 'different identity', result: !Object.is(a, b) },
    ];

    return (
      <div className="lab-widget" aria-label="8 Python comparison operators tester">
        <div className="flex-between flex-wrap" style={{ marginBottom: 10 }}>
          <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
            Interactive Lab · All 8 Comparison Operators
          </span>
          <div className="flex-row mono xs">
            <label className="flex-row">
              a =
              <input
                aria-label="Comparison value a"
                type="number"
                className="field-input field-input-mono"
                style={{ width: 64, padding: '3px 6px' }}
                value={cmpA}
                onChange={(e) => setCmpA(e.target.value)}
              />
            </label>
            <label className="flex-row">
              b =
              <input
                aria-label="Comparison value b"
                type="number"
                className="field-input field-input-mono"
                style={{ width: 64, padding: '3px 6px' }}
                value={cmpB}
                onChange={(e) => setCmpB(e.target.value)}
              />
            </label>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 6 }}>
          {ops.map((item) => (
            <div key={item.op} className="cmp-card">
              <div className="flex-between">
                <code className="mono" style={{ fontWeight: 700, color: 'var(--accent-cobalt)' }}>
                  a {item.op} b
                </code>
                <span className={`badge ${item.result ? 'badge-pass' : 'badge-fail'}`}>
                  {item.result ? 'True' : 'False'}
                </span>
              </div>
              <span className="xs muted">{item.meaning}</span>
            </div>
          ))}
        </div>
        <p className="xs muted" style={{ margin: '8px 0 0' }}>
          Syntax reminder: Python uses <code>&lt;=</code> and <code>&gt;=</code> — never <code>=&lt;</code> or <code>=&gt;</code>. Reserve <code>is</code> / <code>is not</code> for <code>None</code> checks rather than numbers.
        </p>
      </div>
    );
  }

  if (kind === 'sequence-matrix') {
    const rows = [
      ['Syntax', "'abc' / \"abc\"", '[1, 2, 3]', '(1, 2, 3)  |  (1,)'],
      ['Mutable?', 'No (immutable)', 'Yes (in-place edits)', 'No (immutable)'],
      ['Hashable (dict key)?', 'Yes', 'No (TypeError)', 'Yes (if items hashable)'],
      ['Common trap', 's[0] = "J" crashes', 't = t.sort() -> None', 'Missing comma: ("a")'],
      ['Best for', 'Text & headers', 'Dynamic collections', 'Records, swaps, DSU'],
    ];
    return (
      <div className="lab-widget" aria-label="Strings vs Lists vs Tuples comparison">
        <div className="eyebrow" style={{ color: 'var(--accent-cobalt)', marginBottom: 8 }}>
          Comparison Matrix · Strings vs. Lists vs. Tuples
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="lab-table xs" style={{ fontSize: 13 }}>
            <thead>
              <tr>
                <th>Property</th>
                <th>str</th>
                <th>list</th>
                <th>tuple</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([prop, s, l, t]) => (
                <tr key={prop}>
                  <td style={{ fontWeight: 600 }}>{prop}</td>
                  <td className="mono">{s}</td>
                  <td className="mono">{l}</td>
                  <td className="mono">{t}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Chapter 12 shows PageRank convergence curve + normalized support team benchmarks
  const maxDelta = 0.6;
  const w = 440;
  const h = 150;
  const padL = 44;
  const padB = 26;
  const plotW = w - padL - 16;
  const plotH = h - 22 - padB;
  const pts = PAGERANK_DELTAS.map((d) => {
    const x = padL + ((d.iter - 1) / 49) * plotW;
    const y = 12 + (1 - Math.min(d.delta, maxDelta) / maxDelta) * plotH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  const teamRows = teamTab === 'orgs' ? FORUM_TOP_TEAMS : FORUM_TOP_ENGINEERS;
  const maxCount = Math.max(...teamRows.map((r) => r.count));

  return (
    <div className="stack-md">
      <div className="lab-widget" aria-label="PageRank 50-iteration convergence chart">
        <div className="flex-between flex-wrap" style={{ marginBottom: 6 }}>
          <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
            Convergence Benchmark · Link Influence Ranker
          </span>
          <span className="badge mono xs">iter 45–50: delta = 0.0</span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block', background: 'var(--bg-sunken)', border: '1px solid var(--hairline)' }} role="img" aria-label="PageRank convergence curve plunging from 0.5412 at iteration 1 to 0.0 by iteration 45">
          {[0, 0.3, 0.6].map((tick) => {
            const y = 12 + (1 - tick / maxDelta) * plotH;
            return (
              <g key={tick}>
                <line x1={padL} y1={y} x2={w - 16} y2={y} stroke="var(--hairline)" strokeDasharray="3 3" />
                <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="var(--ink-muted)" fontFamily="var(--font-code)">
                  {tick.toFixed(1)}
                </text>
              </g>
            );
          })}
          {[1, 6, 15, 30, 45, 50].map((it) => {
            const x = padL + ((it - 1) / 49) * plotW;
            return (
              <text key={it} x={x} y={h - 8} textAnchor="middle" fontSize="10" fill="var(--ink-muted)" fontFamily="var(--font-code)">
                {it}
              </text>
            );
          })}
          <polyline fill="none" stroke="var(--accent-cobalt)" strokeWidth="2.2" points={pts} />
          {PAGERANK_DELTAS.filter((d) => [1, 2, 3, 6, 35, 50].includes(d.iter)).map((d) => {
            const x = padL + ((d.iter - 1) / 49) * plotW;
            const y = 12 + (1 - Math.min(d.delta, maxDelta) / maxDelta) * plotH;
            return (
              <g key={d.iter}>
                <circle cx={x} cy={y} r="3.5" fill="var(--accent-cobalt)" />
                {d.iter === 1 && (
                  <text x={x + 8} y={y + 4} fontSize="10" fill="var(--ink-primary)" fontFamily="var(--font-code)">
                    0.5412
                  </text>
                )}
                {d.iter === 6 && (
                  <text x={x + 6} y={y - 6} fontSize="10" fill="var(--ink-primary)" fontFamily="var(--font-code)">
                    0.0156
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        <p className="xs muted" style={{ margin: '6px 0 0' }}>
          <RichText text="Average change per node drops sharply across the first 6 iterations (`0.5412 → 0.0156`), reaching exact stability (`0.0`) by iteration 45." />
        </p>
      </div>

      <div className="lab-widget" aria-label="Support forum top contributors and teams">
        <div className="flex-between flex-wrap" style={{ marginBottom: 10 }}>
          <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
            Sample Benchmark · Normalized Support Metrics
          </span>
          <div className="seg-group" role="group" aria-label="Toggle support leaderboard">
            <button type="button" className="seg-btn" aria-pressed={teamTab === 'orgs'} onClick={() => setTeamTab('orgs')}>
              Top 5 Teams
            </button>
            <button type="button" className="seg-btn" aria-pressed={teamTab === 'people'} onClick={() => setTeamTab('people')}>
              Top 5 Engineers
            </button>
          </div>
        </div>
        <div className="stack-sm">
          {teamRows.map((row) => (
            <div key={row.label} style={{ display: 'grid', gridTemplateColumns: 'minmax(150px, 1.3fr) minmax(80px, 2fr) 56px', gap: 10, alignItems: 'center' }}>
              <span className="mono xs" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={row.label}>
                {row.label}
              </span>
              <div className="mastery-bar-track">
                <div className="mastery-bar-fill" style={{ width: `${(row.count / maxCount) * 100}%` }} />
              </div>
              <span className="mono xs tnum" style={{ textAlign: 'right', fontWeight: 600 }}>
                {row.count.toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
