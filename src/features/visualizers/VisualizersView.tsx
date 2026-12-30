import { useEffect, useMemo, useState } from 'react';
import {
  ALGO_LIST,
  bstDelete,
  bstInorder,
  bstInsert,
  bstSearch,
  cloneBst,
  hashBucket,
  runAlgorithmTrace,
  type AlgoMeta,
  type BstNode,
} from './engines';
import { PauseIcon, PlayIcon, RotateIcon, StepBackIcon, StepForwardIcon } from '../../components/Icons';

type DsKind = 'list' | 'stack' | 'queue' | 'linked' | 'bst' | 'hash';

function renderBstSvg(root: BstNode | null, highlightSet: Set<number>) {
  const nodes: Array<{ val: number; x: number; y: number }> = [];
  const edges: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

  const walk = (n: BstNode | null, x: number, y: number, spread: number) => {
    if (!n) return;
    nodes.push({ val: n.val, x, y });
    if (n.left) {
      edges.push({ x1: x, y1: y, x2: x - spread, y2: y + 58 });
      walk(n.left, x - spread, y + 58, Math.max(28, spread * 0.54));
    }
    if (n.right) {
      edges.push({ x1: x, y1: y, x2: x + spread, y2: y + 58 });
      walk(n.right, x + spread, y + 58, Math.max(28, spread * 0.54));
    }
  };
  walk(root, 260, 34, 118);

  return (
    <svg width="100%" viewBox="0 0 520 260" role="img" aria-label="Binary Search Tree diagram">
      {edges.map((e, i) => (
        <line key={i} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke="var(--hairline-strong)" strokeWidth={1.6} />
      ))}
      {nodes.map((n) => {
        const hit = highlightSet.has(n.val);
        return (
          <g key={n.val}>
            <circle
              cx={n.x}
              cy={n.y}
              r={18}
              fill={hit ? 'var(--accent-cobalt-soft)' : 'var(--bg-surface)'}
              stroke={hit ? 'var(--accent-cobalt)' : 'var(--ink-primary)'}
              strokeWidth={hit ? 2.4 : 1.5}
            />
            <text
              x={n.x}
              y={n.y + 4}
              textAnchor="middle"
              fontSize="12"
              fontFamily="var(--font-code)"
              fontWeight="700"
              fill="var(--ink-primary)"
            >
              {n.val}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function VisualizersView() {
  const [section, setSection] = useState<'ds' | 'algo'>('ds');

  // ── Data Structure Lab State ─────────────────────────────────────
  const [dsKind, setDsKind] = useState<DsKind>('stack');
  const [valInput, setValInput] = useState('42');
  const [seq, setSeq] = useState<number[]>([12, 24, 36]);
  const [bstRoot, setBstRoot] = useState<BstNode | null>(() => {
    let r: BstNode | null = null;
    for (const v of [50, 30, 70, 20, 40, 65]) r = bstInsert(r, v).root;
    return r;
  });
  const [hashTable, setHashTable] = useState<Array<string[]>>([
    ['cat'], [], ['dog', 'ant'], ['sun'], [], ['map'],
  ]);
  const [highlightNums, setHighlightNums] = useState<number[]>([]);
  const [dsLog, setDsLog] = useState<string[]>(['Ready. Perform real operations below.']);

  const logOp = (msg: string) => setDsLog((prev) => [msg, ...prev.slice(0, 7)]);

  const handleDsInsert = () => {
    if (dsKind === 'hash') {
      const k = valInput.trim();
      if (!k) return;
      const b = hashBucket(k, hashTable.length);
      setHashTable((prev) =>
        prev.map((bucket, idx) => (idx === b && !bucket.includes(k) ? [...bucket, k] : bucket))
      );
      logOp(`Hash("${k}") → bucket ${b}.`);
      return;
    }
    const n = Number(valInput);
    if (!Number.isFinite(n)) return;
    if (dsKind === 'bst') {
      const res = bstInsert(cloneBst(bstRoot), n);
      setBstRoot(res.root);
      setHighlightNums([n]);
      logOp(res.log);
      return;
    }
    setSeq((prev) => [...prev, n]);
    setHighlightNums([n]);
    logOp(
      dsKind === 'stack'
        ? `push(${n}) → top is ${n}.`
        : dsKind === 'queue'
          ? `enqueue(${n}) → rear is ${n}.`
          : `append(${n}) → length is ${seq.length + 1}.`
    );
  };

  const handleDsDelete = () => {
    if (dsKind === 'hash') {
      const k = valInput.trim();
      const b = hashBucket(k, hashTable.length);
      setHashTable((prev) => prev.map((bucket, idx) => (idx === b ? bucket.filter((x) => x !== k) : bucket)));
      logOp(`delete("${k}") from bucket ${b}.`);
      return;
    }
    if (dsKind === 'bst') {
      const n = Number(valInput);
      if (!Number.isFinite(n)) return;
      setBstRoot((prev) => bstDelete(cloneBst(prev), n));
      setHighlightNums([]);
      logOp(`bstDelete(${n}) complete.`);
      return;
    }
    if (seq.length === 0) {
      logOp('Structure is empty — nothing to remove.');
      return;
    }
    if (dsKind === 'queue' || dsKind === 'linked') {
      const [head, ...rest] = seq;
      setSeq(rest);
      setHighlightNums([]);
      logOp(`${dsKind === 'queue' ? 'dequeue()' : 'removeHead()'} → removed ${head}.`);
    } else {
      const popped = seq[seq.length - 1];
      setSeq(seq.slice(0, -1));
      setHighlightNums([]);
      logOp(`pop() → removed ${popped}.`);
    }
  };

  const handleDsSearch = () => {
    if (dsKind === 'hash') {
      const k = valInput.trim();
      const b = hashBucket(k, hashTable.length);
      const found = hashTable[b].includes(k);
      logOp(found ? `Found "${k}" in bucket ${b}.` : `"${k}" not in bucket ${b}.`);
      return;
    }
    const n = Number(valInput);
    if (!Number.isFinite(n)) return;
    if (dsKind === 'bst') {
      const res = bstSearch(bstRoot, n);
      setHighlightNums(res.path);
      logOp(res.found ? `Found ${n}! Path: ${res.path.join(' → ')}` : `${n} not found. Checked: ${res.path.join(' → ')}`);
      return;
    }
    const idx = seq.indexOf(n);
    setHighlightNums(idx >= 0 ? [n] : []);
    logOp(idx >= 0 ? `Found ${n} at index ${idx}.` : `${n} not found.`);
  };

  const handleDsTraverse = () => {
    if (dsKind === 'bst') {
      logOp(`In-order traversal: [${bstInorder(bstRoot).join(', ')}]`);
    } else if (dsKind === 'hash') {
      logOp(`Buckets: ${hashTable.map((b, i) => `${i}:[${b.join(',')}]`).join('  ')}`);
    } else {
      logOp(`Traversal (${dsKind}): [${seq.join(' → ')}]`);
    }
  };

  // ── Algorithm Visualizer State ───────────────────────────────────
  const [algoId, setAlgoId] = useState<AlgoMeta['id']>('bubble');
  const [arrText, setArrText] = useState('34, 12, 49, 8, 27, 19, 41, 15');
  const [targetText, setTargetText] = useState('27');
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const meta = ALGO_LIST.find((m) => m.id === algoId) ?? ALGO_LIST[0];
  const parsedArr = useMemo(
    () =>
      arrText
        .split(/[\s,]+/)
        .map(Number)
        .filter((n) => Number.isFinite(n))
        .slice(0, 18),
    [arrText]
  );

  const steps = useMemo(() => {
    const clean = parsedArr.length > 0 ? parsedArr : [10, 4, 7, 2];
    const tgt = Number(targetText);
    return runAlgorithmTrace(algoId, clean, Number.isFinite(tgt) ? tgt : clean[0]);
  }, [algoId, parsedArr, targetText]);

  useEffect(() => {
    setPlaying(false);
    setStepIdx(0);
  }, [algoId, arrText, targetText]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStepIdx((cur) => {
        if (cur >= steps.length - 1) {
          setPlaying(false);
          return cur;
        }
        return cur + 1;
      });
    }, 360);
    return () => window.clearInterval(id);
  }, [playing, steps.length]);

  const curStep = steps[Math.min(stepIdx, Math.max(0, steps.length - 1))];
  const maxVal = Math.max(1, ...(curStep?.array ?? [1]).map((v) => Math.abs(v)));

  return (
    <div className="scroll-page">
      <div className="page-container">
        <div className="page-header">
          <div>
            <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
              Real-Operation Labs
            </span>
            <h1 className="display-title" style={{ marginTop: 4 }}>
              Data Structures &amp; Algorithms
            </h1>
            <p className="small secondary" style={{ margin: '6px 0 0', maxWidth: '66ch' }}>
              Every state transition, comparison count, swap, and tree lookup below is computed directly by running the real operation in memory — zero pre-baked animations.
            </p>
          </div>
          <div className="seg-group" role="tablist">
            <button type="button" role="tab" className="seg-btn" aria-selected={section === 'ds'} onClick={() => setSection('ds')}>
              Data Structures
            </button>
            <button type="button" role="tab" className="seg-btn" aria-selected={section === 'algo'} onClick={() => setSection('algo')}>
              Sorting &amp; Searching
            </button>
          </div>
        </div>

        {section === 'ds' && (
          <div className="stack-lg">
            <div className="flex-row flex-wrap">
              {(
                [
                  ['list', 'List / Array'],
                  ['stack', 'Stack (LIFO)'],
                  ['queue', 'Queue (FIFO)'],
                  ['linked', 'Linked List'],
                  ['bst', 'Binary Search Tree'],
                  ['hash', 'Hash Table'],
                ] as Array<[DsKind, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`btn btn-sm ${dsKind === id ? 'btn-primary' : ''}`}
                  onClick={() => {
                    setDsKind(id);
                    setHighlightNums([]);
                    if (id === 'hash') setValInput('fox');
                    else setValInput('42');
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-row flex-wrap" style={{ border: '1px solid var(--hairline)', background: 'var(--bg-surface)', padding: 14, borderRadius: 'var(--radius-sm)' }}>
              <input
                aria-label={dsKind === 'hash' ? 'String key' : 'Numeric value'}
                className="field-input"
                style={{ width: 150 }}
                value={valInput}
                onChange={(e) => setValInput(e.target.value)}
                placeholder={dsKind === 'hash' ? 'key name' : 'value'}
              />
              <button type="button" className="btn btn-primary btn-sm" onClick={handleDsInsert}>Insert</button>
              <button type="button" className="btn btn-sm" onClick={handleDsDelete}>Delete / Pop</button>
              <button type="button" className="btn btn-sm" onClick={handleDsSearch}>Search</button>
              <button type="button" className="btn btn-sm" onClick={handleDsTraverse}>Traverse</button>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => {
                  setSeq([12, 24, 36]);
                  let r: BstNode | null = null;
                  for (const v of [50, 30, 70, 20, 40, 65]) r = bstInsert(r, v).root;
                  setBstRoot(r);
                  setHashTable([['cat'], [], ['dog', 'ant'], ['sun'], [], ['map']]);
                  setHighlightNums([]);
                  logOp('Reset to initial sample state.');
                }}
              >
                <RotateIcon size={13} />
                <span>Reset</span>
              </button>
            </div>

            <div style={{ border: '1px solid var(--hairline-strong)', background: 'var(--bg-surface)', borderRadius: 'var(--radius-sm)', padding: 20, minHeight: 210 }}>
              {dsKind === 'bst' && renderBstSvg(bstRoot, new Set(highlightNums))}

              {dsKind === 'hash' && (
                <div className="stack-sm">
                  {hashTable.map((bucket, idx) => (
                    <div key={idx} className="flex-row" style={{ gap: 10 }}>
                      <span className="badge mono tnum" style={{ minWidth: 68 }}>Bucket {idx}</span>
                      {bucket.length === 0 ? (
                        <span className="xs muted">(empty)</span>
                      ) : (
                        bucket.map((k) => (
                          <span key={k} className="badge badge-cobalt mono">{k}</span>
                        ))
                      )}
                    </div>
                  ))}
                </div>
              )}

              {(dsKind === 'list' || dsKind === 'stack' || dsKind === 'queue' || dsKind === 'linked') && (
                <div className="flex-row flex-wrap" style={{ gap: 10, alignItems: 'center' }}>
                  {seq.length === 0 ? (
                    <span className="small muted">(empty {dsKind})</span>
                  ) : (
                    seq.map((v, i) => {
                      const hit = highlightNums.includes(v);
                      return (
                        <div key={`${v}-${i}`} className="flex-row" style={{ gap: 6 }}>
                          <div
                            style={{
                              minWidth: 56,
                              padding: '10px 14px',
                              border: `1.5px solid ${hit ? 'var(--accent-cobalt)' : 'var(--hairline-strong)'}`,
                              background: hit ? 'var(--accent-cobalt-soft)' : 'var(--bg-canvas)',
                              borderRadius: 'var(--radius-xs)',
                              textAlign: 'center',
                            }}
                          >
                            <div className="mono" style={{ fontWeight: 700 }}>{v}</div>
                            <div className="mono xs muted">
                              {dsKind === 'stack' && i === seq.length - 1
                                ? 'TOP'
                                : dsKind === 'queue' && i === 0
                                  ? 'FRONT'
                                  : dsKind === 'queue' && i === seq.length - 1
                                    ? 'REAR'
                                    : `[${i}]`}
                            </div>
                          </div>
                          {dsKind === 'linked' && i < seq.length - 1 && (
                            <span className="mono muted">→</span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div style={{ border: '1px solid var(--hairline)', background: 'var(--bg-sunken)', padding: 12, borderRadius: 'var(--radius-xs)' }}>
              <div className="eyebrow" style={{ marginBottom: 6 }}>Operation History</div>
              {dsLog.map((line, i) => (
                <div key={i} className="mono xs" style={{ color: i === 0 ? 'var(--ink-primary)' : 'var(--ink-muted)' }}>
                  {line}
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'algo' && curStep && (
          <div className="stack-lg">
            <div className="flex-row flex-wrap">
              {ALGO_LIST.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`btn btn-sm ${algoId === m.id ? 'btn-primary' : ''}`}
                  onClick={() => setAlgoId(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex-row flex-wrap" style={{ gap: 12 }}>
              <label className="xs muted flex-row">
                Array:
                <input className="field-input mono" style={{ width: 250 }} value={arrText} onChange={(e) => setArrText(e.target.value)} />
              </label>
              {meta.category === 'search' && (
                <label className="xs muted flex-row">
                  Target:
                  <input className="field-input mono" style={{ width: 90 }} value={targetText} onChange={(e) => setTargetText(e.target.value)} />
                </label>
              )}
              <span className="badge mono">Time: {meta.time}</span>
              <span className="badge mono">Space: {meta.space}</span>
            </div>

            <div style={{ border: '1px solid var(--hairline-strong)', background: 'var(--bg-surface)', borderRadius: 'var(--radius-sm)', padding: 20 }}>
              <div className="flex-between flex-wrap" style={{ marginBottom: 14 }}>
                <div className="flex-row flex-wrap">
                  <span className="badge mono tnum">Step {stepIdx + 1} / {steps.length}</span>
                  <span className="badge mono tnum">Comparisons: {curStep.comparisons}</span>
                  <span className="badge mono tnum">Writes/Swaps: {curStep.swaps}</span>
                </div>
                <div className="flex-row">
                  <button type="button" className="btn btn-sm btn-icon-sm" disabled={stepIdx === 0} onClick={() => setStepIdx((i) => Math.max(0, i - 1))} aria-label="Previous step">
                    <StepBackIcon size={13} />
                  </button>
                  <button type="button" className="btn btn-sm btn-icon-sm" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause' : 'Play'}>
                    {playing ? <PauseIcon size={13} /> : <PlayIcon size={13} />}
                  </button>
                  <button type="button" className="btn btn-sm btn-icon-sm" disabled={stepIdx >= steps.length - 1} onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))} aria-label="Next step">
                    <StepForwardIcon size={13} />
                  </button>
                  <button type="button" className="btn btn-sm btn-icon-sm" onClick={() => { setPlaying(false); setStepIdx(0); }} aria-label="Reset">
                    <RotateIcon size={13} />
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 180, paddingTop: 12 }}>
                {curStep.array.map((v, i) => {
                  const pct = Math.max(12, Math.round((Math.abs(v) / maxVal) * 100));
                  const isFound = curStep.foundIndex === i;
                  const isSwapped = curStep.swapped.includes(i);
                  const isActive = curStep.active.includes(i);
                  const isSorted = curStep.sorted.includes(i);
                  const bg = isFound || isSorted
                    ? 'var(--status-success)'
                    : isSwapped
                      ? 'var(--status-warn)'
                      : isActive
                        ? 'var(--accent-cobalt)'
                        : 'var(--hairline-strong)';
                  return (
                    <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 4 }}>
                      <span className="mono xs tnum">{v}</span>
                      <div style={{ width: '100%', height: `${pct}%`, background: bg, borderRadius: '3px 3px 0 0', transition: 'height 140ms ease' }} />
                      <span className="mono xs muted">{i}</span>
                    </div>
                  );
                })}
              </div>

              <p className="small secondary" style={{ margin: '14px 0 0', borderTop: '1px solid var(--hairline)', paddingTop: 10 }}>
                {curStep.note}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
