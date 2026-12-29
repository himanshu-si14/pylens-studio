import { useState } from 'react';
import { RichText } from '../../components/RichText';
import { useStudioStore } from '../../store/useStudioStore';
import type { FigureSlot } from '../../types/schema';

/**
 * Interactive chapter figures supporting live exploration of core concepts.
 */
export function ChapterFigureSlot({ figure }: { figure: FigureSlot }) {
  const setRoute = useStudioStore((s) => s.setRoute);
  const setActiveProjectSlug = useStudioStore((s) => s.setActiveProjectSlug);

  const [hwStage, setHwStage] = useState(0);
  const [scY, setScY] = useState(0);
  const [scX] = useState(6);
  const [sliceStart, setSliceStart] = useState(1);
  const [sliceEnd, setSliceEnd] = useState(4);
  const [aliased, setAliased] = useState(true);
  const [mutated, setMutated] = useState(false);

  const word = 'banana';

  return (
    <figure
      style={{
        margin: '14px 0',
        border: '1px solid var(--hairline-strong)',
        background: 'var(--bg-surface)',
        padding: 12,
      }}
    >
      <div className="flex-between" style={{ marginBottom: 8 }}>
        <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
          {figure.figureNumber} · Live Interactive View
        </span>
        <span className="xs muted">{figure.title}</span>
      </div>

      {figure.widgetType === 'hardware-flow' && (
        <div className="stack-sm">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
            {['Disk (Source)', 'RAM (Active)', 'CPU (Execute)', 'Output / I/O'].map((label, idx) => (
              <button
                key={label}
                type="button"
                className="btn btn-sm"
                style={{
                  borderColor: hwStage === idx ? 'var(--accent-cobalt)' : undefined,
                  background: hwStage === idx ? 'var(--accent-cobalt-soft)' : undefined,
                  color: hwStage === idx ? 'var(--accent-cobalt)' : undefined,
                  fontSize: 11,
                  padding: '0 4px',
                }}
                onClick={() => setHwStage(idx)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="xs secondary" style={{ margin: 0 }}>
            {[
              '1. Source code (.py) persists safely in Secondary Memory (SSD / OPFS) even when power is off.',
              '2. Python loads the parsed bytecode and active variables into fast, volatile Main Memory (RAM).',
              '3. The CPU fetches, decodes, and runs each instruction sequentially at billions of cycles per second.',
              '4. Results emit to stdout, network, or write back to Secondary Memory.',
            ][hwStage]}
          </p>
        </div>
      )}

      {(figure.widgetType === 'branch-flow' || figure.widgetType === 'short-circuit-flow') && (
        <div className="stack-sm">
          <div className="flex-row flex-wrap small">
            <label htmlFor={`sc-y-${figure.id}`} className="mono xs">
              y = {scY} (x = {scX}):
            </label>
            <input
              id={`sc-y-${figure.id}`}
              type="range"
              min={0}
              max={5}
              value={scY}
              onChange={(e) => setScY(Number(e.target.value))}
              className="scrubber-range"
              style={{ maxWidth: 140 }}
            />
            <span className={`badge ${scY === 0 ? 'badge-warn' : 'badge-pass'}`}>
              {scY === 0 ? 'y != 0 is False → RIGHT SKIPPED' : `x / y = ${(scX / scY).toFixed(1)} → ${scX / scY > 2 ? 'True' : 'False'}`}
            </span>
          </div>
          <div className="mono xs" style={{ padding: '8px 10px', background: 'var(--bg-sunken)', border: '1px solid var(--hairline)' }}>
            <span>(y != 0) and </span>
            <span className={scY === 0 ? 'cm-shortcircuit-dim' : ''}>(x / y &gt; 2)</span>
          </div>
        </div>
      )}

      {figure.widgetType === 'string-ruler' && (
        <div className="stack-sm">
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${word.length}, 1fr)`, gap: 2, textAlign: 'center' }}>
            {word.split('').map((ch, idx) => {
              const inSlice = idx >= sliceStart && idx < sliceEnd;
              return (
                <div
                  key={idx}
                  style={{
                    border: `1px solid ${inSlice ? 'var(--accent-cobalt)' : 'var(--hairline)'}`,
                    background: inSlice ? 'var(--accent-cobalt-soft)' : 'var(--bg-canvas)',
                    padding: '6px 0',
                  }}
                >
                  <div className="xs muted mono tnum">{idx}</div>
                  <div className="mono" style={{ fontWeight: 700, fontSize: 15 }}>{ch}</div>
                  <div className="xs muted mono tnum">{idx - word.length}</div>
                </div>
              );
            })}
          </div>
          <div className="flex-between flex-wrap xs mono">
            <label className="flex-row">
              start: {sliceStart}
              <input type="range" min={0} max={word.length} value={sliceStart} onChange={(e) => setSliceStart(Number(e.target.value))} />
            </label>
            <label className="flex-row">
              end: {sliceEnd}
              <input type="range" min={0} max={word.length} value={sliceEnd} onChange={(e) => setSliceEnd(Number(e.target.value))} />
            </label>
            <span className="badge badge-cobalt">
              fruit[{sliceStart}:{sliceEnd}] == &quot;{word.slice(sliceStart, sliceEnd)}&quot;
            </span>
          </div>
        </div>
      )}

      {figure.widgetType === 'aliasing-graph' && (
        <div className="stack-sm">
          <div className="flex-row flex-wrap">
            <button type="button" className={`btn btn-sm ${aliased ? 'btn-primary' : ''}`} onClick={() => { setAliased(true); setMutated(false); }}>
              b = a (Alias)
            </button>
            <button type="button" className={`btn btn-sm ${!aliased ? 'btn-primary' : ''}`} onClick={() => { setAliased(false); setMutated(false); }}>
              b = a[:] (Copy)
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setMutated(true)}>
              Run b[0] = 17
            </button>
          </div>
          <div className="mono xs" style={{ padding: 8, background: 'var(--bg-sunken)', border: '1px solid var(--hairline)' }}>
            a = [{mutated && aliased ? '17' : '1'}, 2, 3] ({aliased ? 'same id 0x1a0' : 'id 0x1a0'})
            <br />
            b = [{mutated ? '17' : '1'}, 2, 3] ({aliased ? 'same id 0x1a0 — ALIASED' : 'id 0x2f4 — distinct copy'})
          </div>
        </div>
      )}

      {figure.widgetType === 'file-tape' && (
        <p className="xs secondary" style={{ margin: 0 }}>
          Run the Chapter 7 script to animate the live <strong>File Tape Head</strong> inside Lens C with visible <code>↵</code> (<code>\n</code>) glyphs and O(1) RAM bar.
        </p>
      )}

      {figure.widgetType === 'er-diagram' && (
        <p className="xs secondary" style={{ margin: 0 }}>
          Run the Chapter 11 script to stream live SQLite tables, PK/FK Crow’s Foot connectors, and row diffs directly inside <strong>Lens D</strong>.
        </p>
      )}

      {(figure.widgetType === 'stations-map' || figure.widgetType === 'pagerank-graph' || figure.widgetType === 'forum-chart') && (
        <div className="flex-between flex-wrap">
          <span className="xs secondary">Full interactive visualization lives inside Explained Projects Studio.</span>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => {
              setActiveProjectSlug(
                figure.widgetType === 'stations-map'
                  ? 'station-map-explorer'
                  : figure.widgetType === 'pagerank-graph'
                    ? 'pagerank-visualizer'
                    : 'forum-metrics-etl'
              );
              setRoute('projects');
            }}
          >
            Launch Capstone Studio →
          </button>
        </div>
      )}

      <figcaption className="xs muted" style={{ marginTop: 8 }}>
        <RichText text={figure.caption} />
      </figcaption>
    </figure>
  );
}
