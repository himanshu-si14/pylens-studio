import { useMemo, useRef, useState } from 'react';
import type { FlowchartNode, FlowchartResult } from '../../types/schema';
import { RotateIcon, TableIcon } from '../../components/Icons';
import { computeFlowchartLayout, type PositionedNode } from './layout';

interface Props {
  chart: FlowchartResult | null;
  loading?: boolean;
  executedLines?: number[];
  activeLine?: number | null;
  onSelectLine?: (line: number) => void;
}

function nodeColors(kind: FlowchartNode['kind'], isActive: boolean, wasRun: boolean) {
  if (isActive) {
    return { fill: 'var(--accent-cobalt-soft)', stroke: 'var(--accent-cobalt)', sw: 2.4 };
  }
  if (wasRun) {
    return { fill: 'var(--status-success-soft)', stroke: 'var(--status-success)', sw: 1.8 };
  }
  switch (kind) {
    case 'start':
    case 'end':
      return { fill: 'var(--bg-elevated)', stroke: 'var(--ink-primary)', sw: 1.6 };
    case 'decision':
      return { fill: 'var(--status-warn-soft)', stroke: 'var(--status-warn)', sw: 1.5 };
    case 'loop':
      return { fill: 'var(--accent-cobalt-soft)', stroke: 'var(--accent-cobalt)', sw: 1.5 };
    case 'io':
      return { fill: 'var(--type-str-bg)', stroke: 'var(--type-str)', sw: 1.4 };
    case 'function':
    case 'return':
      return { fill: 'var(--type-fn-bg)', stroke: 'var(--type-fn)', sw: 1.4 };
    case 'jump':
      return { fill: 'var(--status-error-soft)', stroke: 'var(--status-error)', sw: 1.4 };
    default:
      return { fill: 'var(--bg-surface)', stroke: 'var(--hairline-strong)', sw: 1.3 };
  }
}

export function FlowchartCanvas({
  chart,
  loading = false,
  executedLines = [],
  activeLine = null,
  onSelectLine,
}: Props) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState<{ sx: number; sy: number; px: number; py: number } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const layout = useMemo(
    () => (chart?.ok ? computeFlowchartLayout(chart.nodes, chart.edges) : null),
    [chart]
  );

  const executedSet = useMemo(() => new Set(executedLines), [executedLines]);
  const nodeMap = useMemo(
    () => new Map((layout?.nodes ?? []).map((n) => [n.id, n])),
    [layout]
  );

  if (loading) {
    return (
      <div style={{ padding: 20 }} className="small muted">
        Parsing Python AST inside Pyodide 314…
      </div>
    );
  }

  if (!chart) {
    return (
      <div style={{ padding: 20 }} className="small muted">
        Generate a flowchart to visualize control flow, branches, loops, and functions from Python&apos;s real AST.
      </div>
    );
  }

  if (!chart.ok) {
    return (
      <div className="lab-callout lab-callout-error" style={{ margin: 14 }} role="alert">
        <strong className="small">Cannot build flowchart (Syntax Error)</strong>
        <p className="xs secondary" style={{ margin: '4px 0 0' }}>{chart.error}</p>
        {chart.errorLine && onSelectLine && (
          <button
            type="button"
            className="btn btn-sm"
            style={{ marginTop: 8 }}
            onClick={() => onSelectLine(chart.errorLine!)}
          >
            Jump to Line {chart.errorLine}
          </button>
        )}
      </div>
    );
  }

  const renderShape = (n: PositionedNode, isActive: boolean, wasRun: boolean) => {
    const c = nodeColors(n.kind, isActive, wasRun);
    const cx = n.x + n.w / 2;
    const cy = n.y + n.h / 2;
    if (n.kind === 'start' || n.kind === 'end') {
      return (
        <rect x={n.x + 18} y={n.y} width={n.w - 36} height={n.h} rx={n.h / 2} fill={c.fill} stroke={c.stroke} strokeWidth={c.sw} />
      );
    }
    if (n.kind === 'decision') {
      const pts = `${cx},${n.y} ${n.x + n.w},${cy} ${cx},${n.y + n.h} ${n.x},${cy}`;
      return <polygon points={pts} fill={c.fill} stroke={c.stroke} strokeWidth={c.sw} />;
    }
    if (n.kind === 'io') {
      const sk = 12;
      const pts = `${n.x + sk},${n.y} ${n.x + n.w},${n.y} ${n.x + n.w - sk},${n.y + n.h} ${n.x},${n.y + n.h}`;
      return <polygon points={pts} fill={c.fill} stroke={c.stroke} strokeWidth={c.sw} />;
    }
    return (
      <rect
        x={n.x}
        y={n.y}
        width={n.w}
        height={n.h}
        rx={n.kind === 'loop' ? 8 : 4}
        fill={c.fill}
        stroke={c.stroke}
        strokeWidth={c.sw}
        strokeDasharray={n.kind === 'loop' ? '5 2' : undefined}
      />
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 280 }}>
      <div
        className="flex-between flex-wrap"
        style={{
          padding: '8px 12px',
          borderBottom: '1px solid var(--hairline)',
          background: 'var(--bg-surface)',
          gap: 8,
        }}
      >
        <div className="flex-row xs mono muted">
          <span>{chart.nodes.length} nodes</span>
          <span>·</span>
          <span>{chart.edges.length} edges</span>
          {activeLine != null && <span className="badge badge-cobalt">Active L{activeLine}</span>}
        </div>
        <div className="flex-row">
          <button type="button" className="btn btn-sm" onClick={() => setZoom((z) => Math.max(0.45, +(z - 0.15).toFixed(2)))} aria-label="Zoom out">
            −
          </button>
          <span className="mono xs tnum" style={{ minWidth: 38, textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
          <button type="button" className="btn btn-sm" onClick={() => setZoom((z) => Math.min(2.0, +(z + 0.15).toFixed(2)))} aria-label="Zoom in">
            +
          </button>
          <button
            type="button"
            className="btn btn-sm btn-icon-sm"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            aria-label="Reset flowchart layout view"
            title="Reset View"
          >
            <RotateIcon size={13} />
          </button>
          <button
            type="button"
            className="btn btn-sm btn-icon-sm"
            onClick={() => setShowTable((v) => !v)}
            aria-pressed={showTable}
            aria-label="Toggle accessible flowchart node list"
            title="Accessible Node Table"
          >
            <TableIcon size={13} />
          </button>
        </div>
      </div>

      {chart.warnings.length > 0 && (
        <div className="lab-callout lab-callout-warn xs" style={{ margin: 0, borderTop: 0, borderRight: 0, padding: '6px 12px' }}>
          {chart.warnings.join(' · ')}
        </div>
      )}

      {showTable ? (
        <div style={{ flex: 1, overflow: 'auto', padding: 12 }}>
          <table className="lab-table">
            <thead>
              <tr><th>Line</th><th>Kind</th><th>Node</th><th>Action</th></tr>
            </thead>
            <tbody>
              {chart.nodes.map((n) => (
                <tr key={n.id}>
                  <td className="mono xs tnum">L{n.line}</td>
                  <td><span className="badge">{n.kind}</span></td>
                  <td className="mono xs">{n.label}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        setSelectedId(n.id);
                        onSelectLine?.(n.line);
                      }}
                    >
                      Go to L{n.line}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            minHeight: 240,
            overflow: 'hidden',
            background: 'var(--bg-canvas)',
            cursor: dragging ? 'grabbing' : 'grab',
            position: 'relative',
          }}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('g[data-node]')) return;
            setDragging({ sx: e.clientX, sy: e.clientY, px: pan.x, py: pan.y });
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            setPan({ x: dragging.px + (e.clientX - dragging.sx), y: dragging.py + (e.clientY - dragging.sy) });
          }}
          onPointerUp={() => setDragging(null)}
          onPointerLeave={() => setDragging(null)}
        >
          <svg
            ref={svgRef}
            width="100%"
            height="100%"
            viewBox={`0 0 ${layout!.width} ${layout!.height}`}
            role="img"
            aria-label="Python AST Control-Flow Flowchart"
          >
            <defs>
              <marker id="fc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--ink-muted)" />
              </marker>
              <marker id="fc-arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--status-success)" />
              </marker>
            </defs>

            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Edges */}
              {layout!.edges.map((e) => {
                const a = nodeMap.get(e.from);
                const b = nodeMap.get(e.to);
                if (!a || !b) return null;
                const ax = a.x + a.w / 2;
                const ay = a.y + a.h;
                const bx = b.x + b.w / 2;
                const by = b.y;
                const isBackEdge = b.y <= a.y;
                const activeEdge = executedSet.has(a.line) && executedSet.has(b.line);

                let d = '';
                let lx = (ax + bx) / 2;
                let ly = (ay + by) / 2;
                if (isBackEdge) {
                  const gutterX = Math.max(a.x + a.w, b.x + b.w) + 34;
                  d = `M ${a.x + a.w} ${a.y + a.h / 2} C ${gutterX} ${a.y + a.h / 2}, ${gutterX} ${b.y + b.h / 2}, ${b.x + b.w} ${b.y + b.h / 2}`;
                  lx = gutterX + 4;
                  ly = (a.y + b.y + a.h) / 2;
                } else {
                  const midY = (ay + by) / 2;
                  d = `M ${ax} ${ay} C ${ax} ${midY}, ${bx} ${midY}, ${bx} ${by}`;
                }

                return (
                  <g key={e.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke={activeEdge ? 'var(--status-success)' : 'var(--hairline-strong)'}
                      strokeWidth={activeEdge ? 1.8 : 1.25}
                      strokeDasharray={isBackEdge ? '4 3' : undefined}
                      markerEnd={activeEdge ? 'url(#fc-arrow-active)' : 'url(#fc-arrow)'}
                    />
                    {e.label && (
                      <text
                        x={lx}
                        y={ly - 3}
                        textAnchor="middle"
                        fontSize="10"
                        fontFamily="var(--font-code)"
                        fill={activeEdge ? 'var(--status-success)' : 'var(--ink-muted)'}
                        fontWeight="600"
                      >
                        {e.label}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Nodes */}
              {layout!.nodes.map((n) => {
                const isActive = activeLine !== null && activeLine >= n.line && activeLine <= n.endLine;
                const wasRun = n.kind !== 'start' && n.kind !== 'end' && executedSet.has(n.line);
                const isSelected = selectedId === n.id;
                const labelShort = n.label.length > 26 ? `${n.label.slice(0, 25)}…` : n.label;
                return (
                  <g
                    key={n.id}
                    data-node={n.id}
                    style={{ cursor: 'pointer' }}
                    tabIndex={0}
                    role="button"
                    aria-label={`${n.kind} on line ${n.line}: ${n.label}`}
                    onClick={() => {
                      setSelectedId(n.id);
                      onSelectLine?.(n.line);
                    }}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter' || ev.key === ' ') {
                        ev.preventDefault();
                        setSelectedId(n.id);
                        onSelectLine?.(n.line);
                      }
                    }}
                  >
                    {renderShape(n, isActive || isSelected, wasRun)}
                    <text
                      x={n.x + n.w / 2}
                      y={n.y + n.h / 2 + 4}
                      textAnchor="middle"
                      fontSize="11.5"
                      fontFamily="var(--font-code)"
                      fill="var(--ink-primary)"
                      fontWeight={isActive || n.kind === 'start' || n.kind === 'end' ? 700 : 500}
                    >
                      {labelShort}
                    </text>
                    <text
                      x={n.x + 8}
                      y={n.y - 4}
                      fontSize="9"
                      fontFamily="var(--font-code)"
                      fill="var(--ink-muted)"
                    >
                      L{n.line}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      )}
    </div>
  );
}
