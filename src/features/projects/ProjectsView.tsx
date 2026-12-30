import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  CAMPUS_LINK_GRAPH,
  FORUM_TIME_SERIES,
  FORUM_TOP_TOPICS,
  STATIONS_SNAPSHOT,
} from '../../data/datasets';
import { PROJECTS } from '../../data/projects';
import { pyodideClient } from '../../runtime/pyodideClient';
import { useStudioStore } from '../../store/useStudioStore';
import type { ExecutionResult } from '../../types/schema';
import { PlayIcon, StopIcon, TableIcon, UploadIcon } from '../../components/Icons';
import { LiveInputPrompt } from '../../components/LiveInputPrompt';
import { CodeEditorPane } from '../workbench/CodeEditorPane';

function computePageRank(damping: number, iterations: number) {
  const nodes = CAMPUS_LINK_GRAPH.nodes;
  const ids = nodes.map((n) => n.id);
  const out = new Map<string, string[]>();
  ids.forEach((id) => out.set(id, []));
  CAMPUS_LINK_GRAPH.edges.forEach((e) => out.get(e.source)?.push(e.target));

  let ranks: Record<string, number> = {};
  ids.forEach((id) => { ranks[id] = 1.0; });
  let lastDelta = 0;

  for (let it = 0; it < iterations; it++) {
    const nxt: Record<string, number> = {};
    ids.forEach((id) => { nxt[id] = 1 - damping; });
    for (const src of ids) {
      const targets = out.get(src) ?? [];
      if (targets.length > 0) {
        const share = (damping * ranks[src]) / targets.length;
        for (const dst of targets) nxt[dst] += share;
      }
    }
    lastDelta = ids.reduce((acc, id) => acc + Math.abs(nxt[id] - ranks[id]), 0) / ids.length;
    ranks = nxt;
  }

  return { ranks, delta: lastDelta };
}

function PageRankForceGraph() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [damping, setDamping] = useState(0.85);
  const [iters, setIters] = useState(14);
  const [showList, setShowList] = useState(false);

  const { ranks, delta } = useMemo(() => computePageRank(damping, iters), [damping, iters]);

  const sortedNodes = useMemo(
    () =>
      [...CAMPUS_LINK_GRAPH.nodes]
        .map((n) => ({ ...n, score: ranks[n.id] ?? 1 }))
        .sort((a, b) => b.score - a.score),
    [ranks]
  );

  useEffect(() => {
    if (!svgRef.current || showList) return;
    const width = 520;
    const height = 300;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    type SimNode = d3.SimulationNodeDatum & { id: string; label: string; score: number };
    const simNodes: SimNode[] = CAMPUS_LINK_GRAPH.nodes.map((n) => ({
      id: n.id,
      label: n.label,
      score: ranks[n.id] ?? 1,
    }));
    const simLinks = CAMPUS_LINK_GRAPH.edges.map((e) => ({ source: e.source, target: e.target }));

    const rScale = d3
      .scaleSqrt()
      .domain([d3.min(simNodes, (d) => d.score) ?? 0.2, d3.max(simNodes, (d) => d.score) ?? 2])
      .range([9, 24]);

    const sim = d3
      .forceSimulation(simNodes)
      .force('link', d3.forceLink(simLinks).id((d) => (d as SimNode).id).distance(58))
      .force('charge', d3.forceManyBody().strength(-165))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide<SimNode>().radius((d) => rScale(d.score) + 4));

    const g = svg.append('g');
    const link = g
      .selectAll('line')
      .data(simLinks)
      .join('line')
      .attr('stroke', 'var(--hairline-strong)')
      .attr('stroke-width', 1.1)
      .attr('opacity', 0.7);

    const drag = d3
      .drag<SVGGElement, SimNode>()
      .on('start', (ev, d) => {
        if (!ev.active) sim.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (ev, d) => {
        d.fx = ev.x;
        d.fy = ev.y;
      })
      .on('end', (ev, d) => {
        if (!ev.active) sim.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      });

    const node = g
      .selectAll<SVGGElement, SimNode>('g')
      .data(simNodes)
      .join('g')
      .style('cursor', 'grab')
      .call(drag);

    node
      .append('circle')
      .attr('r', (d) => rScale(d.score))
      .attr('fill', 'var(--accent-cobalt-soft)')
      .attr('stroke', 'var(--accent-cobalt)')
      .attr('stroke-width', 1.8);

    node
      .append('text')
      .text((d) => d.label)
      .attr('text-anchor', 'middle')
      .attr('dy', (d) => rScale(d.score) + 12)
      .attr('font-size', 10)
      .attr('font-family', 'var(--font-code)')
      .attr('fill', 'var(--ink-secondary)');

    sim.on('tick', () => {
      link
        .attr('x1', (d) => ((d.source as unknown) as SimNode).x ?? 0)
        .attr('y1', (d) => ((d.source as unknown) as SimNode).y ?? 0)
        .attr('x2', (d) => ((d.target as unknown) as SimNode).x ?? 0)
        .attr('y2', (d) => ((d.target as unknown) as SimNode).y ?? 0);
      node.attr('transform', (d) => `translate(${Math.max(24, Math.min(width - 24, d.x ?? 0))},${Math.max(24, Math.min(height - 24, d.y ?? 0))})`);
    });

    return () => {
      sim.stop();
    };
  }, [ranks, showList]);

  return (
    <div className="stack-sm">
      <div className="flex-between flex-wrap">
        <div className="flex-row flex-wrap xs mono" style={{ gap: '8px 14px' }}>
          <label className="flex-row" style={{ gap: 6 }}>
            damping: {damping.toFixed(2)}
            <input type="range" min={0.1} max={0.95} step={0.05} value={damping} onChange={(e) => setDamping(Number(e.target.value))} />
          </label>
          <label className="flex-row" style={{ gap: 6 }}>
            iters: {iters}
            <input type="range" min={1} max={30} step={1} value={iters} onChange={(e) => setIters(Number(e.target.value))} />
          </label>
        </div>
        <div className="flex-row">
          <span className="badge tnum">Δ = {delta.toFixed(5)}</span>
          <button type="button" className="btn btn-sm btn-icon-sm" onClick={() => setShowList((v) => !v)} title="Toggle accessible rank-sorted list">
            <TableIcon size={13} />
          </button>
        </div>
      </div>

      {showList ? (
        <table className="lab-table">
          <thead><tr><th>Rank</th><th>Page</th><th>Score</th></tr></thead>
          <tbody>
            {sortedNodes.map((n, i) => (
              <tr key={n.id}>
                <td className="mono tnum">#{i + 1}</td>
                <td className="mono xs">{n.label}</td>
                <td className="mono tnum">{n.score.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div style={{ border: '1px solid var(--hairline)', background: 'var(--bg-surface)' }}>
          <svg
            ref={svgRef}
            width="100%"
            viewBox="0 0 520 300"
            role="img"
            aria-label="Draggable D3 Force-Directed PageRank graph"
          />
        </div>
      )}
    </div>
  );
}

function StationsOfflineMap() {
  const [selected, setSelected] = useState(STATIONS_SNAPSHOT[0]);
  const [showTable, setShowTable] = useState(false);

  const projectX = (lon: number) => ((lon + 180) / 360) * 520;
  const projectY = (lat: number) => ((90 - lat) / 180) * 260;

  return (
    <div className="stack-sm">
      <div className="flex-between">
        <span className="eyebrow">Global Stations Snapshot (Offline Vector)</span>
        <button type="button" className="btn btn-sm" onClick={() => setShowTable((v) => !v)}>
          <TableIcon size={12} />
          <span>{showTable ? 'Map View' : 'Table View'}</span>
        </button>
      </div>

      {showTable ? (
        <table className="lab-table">
          <thead><tr><th>Station</th><th>Lat</th><th>Lon</th><th>Cache</th></tr></thead>
          <tbody>
            {STATIONS_SNAPSHOT.map((p) => (
              <tr key={p.name}>
                <td className="small">{p.name}</td>
                <td className="mono xs tnum">{p.lat.toFixed(3)}</td>
                <td className="mono xs tnum">{p.lon.toFixed(3)}</td>
                <td><span className={`badge ${p.cached ? 'badge-pass' : 'badge-warn'}`}>{p.cached ? 'Cached' : 'Queued'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div style={{ border: '1px solid var(--hairline)', background: 'var(--bg-surface)' }}>
          <svg width="100%" viewBox="0 0 520 260" role="img" aria-label="Equirectangular world coordinate map of cached university locations">
            {/* Clean graticule grid */}
            {[-120, -60, 0, 60, 120].map((lon) => (
              <line key={lon} x1={projectX(lon)} y1={0} x2={projectX(lon)} y2={260} stroke="var(--hairline)" strokeDasharray="2 3" />
            ))}
            {[-60, -30, 0, 30, 60].map((lat) => (
              <line key={lat} x1={0} y1={projectY(lat)} x2={520} y2={projectY(lat)} stroke="var(--hairline)" strokeDasharray="2 3" />
            ))}
            {/* Equator hairline */}
            <line x1={0} y1={projectY(0)} x2={520} y2={projectY(0)} stroke="var(--hairline-strong)" />

            {/* Station pins */}
            {STATIONS_SNAPSHOT.map((p) => {
              const cx = projectX(p.lon);
              const cy = projectY(p.lat);
              const active = selected.name === p.name;
              return (
                <g key={p.name} style={{ cursor: 'pointer' }} onClick={() => setSelected(p)}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={active ? 7 : 4.5}
                    fill={p.cached ? 'var(--accent-cobalt)' : 'var(--status-warn)'}
                    stroke="var(--bg-surface)"
                    strokeWidth={1.5}
                  />
                  {active && (
                    <text x={cx + 10} y={cy + 3} fontSize="10" fontFamily="var(--font-code)" fill="var(--ink-primary)" fontWeight="600">
                      {p.name}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          <div style={{ padding: '8px 12px', borderTop: '1px solid var(--hairline)', background: 'var(--bg-elevated)' }} className="flex-between flex-wrap xs">
            <span><strong>{selected.name}</strong> — {selected.display}</span>
            <span className="mono tnum muted">({selected.lat.toFixed(4)}, {selected.lon.toFixed(4)}) · {selected.cached ? 'Cache Hit' : 'Pending'}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function ForumAnalyticsPanel() {
  const [customStats, setCustomStats] = useState<{ name: string; lines: number; topWords: Array<[string, number]> } | null>(null);

  const maxY = 46;
  const xAt = (i: number) => 42 + (i / (FORUM_TIME_SERIES.length - 1)) * 450;
  const yAt = (v: number) => 170 - (v / maxY) * 140;

  const mkPath = (key: 'desert' | 'coastal' | 'valley' | 'gridops') =>
    FORUM_TIME_SERIES.map((r, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i)} ${yAt(r[key])}`).join(' ');

  const handleFileDrop = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const txt = String(reader.result ?? '');
      const counts = new Map<string, number>();
      const stops = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'are']);
      for (const tok of txt.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)) {
        if (tok.length >= 4 && !stops.has(tok)) {
          counts.set(tok, (counts.get(tok) ?? 0) + 1);
        }
      }
      const topWords = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
      setCustomStats({ name: file.name, lines: txt.split('\n').length, topWords });
    };
    reader.readAsText(file);
  };

  return (
    <div className="stack-md">
      {/* Time-Series SVG */}
      <div style={{ border: '1px solid var(--hairline)', background: 'var(--bg-surface)', padding: 10 }}>
        <div className="eyebrow" style={{ marginBottom: 6 }}>Monthly Support Volume (ops.desert.example → desert.example)</div>
        <svg width="100%" viewBox="0 0 520 198" role="img" aria-label="Monthly support volume line chart">
          {[0, 15, 30, 45].map((tick) => (
            <g key={tick}>
              <line x1={38} y1={yAt(tick)} x2={498} y2={yAt(tick)} stroke="var(--hairline)" />
              <text x={32} y={yAt(tick) + 4} textAnchor="end" fontSize="9.5" fontFamily="var(--font-code)" fill="var(--ink-muted)">{tick}</text>
            </g>
          ))}
          {FORUM_TIME_SERIES.map((r, i) => (
            <text key={r.month} x={xAt(i)} y={188} textAnchor="middle" fontSize="9.5" fontFamily="var(--font-code)" fill="var(--ink-muted)">{r.month.slice(5)}</text>
          ))}
          <path d={mkPath('desert')} fill="none" stroke="var(--accent-cobalt)" strokeWidth={2.2} />
          <path d={mkPath('coastal')} fill="none" stroke="var(--status-success)" strokeWidth={1.8} />
          <path d={mkPath('valley')} fill="none" stroke="var(--status-warn)" strokeWidth={1.5} strokeDasharray="4 2" />
        </svg>
        <div className="flex-row flex-wrap xs mono muted" style={{ marginTop: 4 }}>
          <span style={{ color: 'var(--accent-cobalt)' }}>— desert.example</span>
          <span style={{ color: 'var(--status-success)' }}>— coastal.example</span>
          <span style={{ color: 'var(--status-warn)' }}>-- valley.example</span>
        </div>
      </div>

      {/* Word Cloud */}
      <div style={{ border: '1px solid var(--hairline)', background: 'var(--bg-surface)', padding: 12 }}>
        <div className="eyebrow" style={{ marginBottom: 8 }}>Top Topic Cloud</div>
        <div className="flex-row flex-wrap" style={{ gap: '8px 12px' }}>
          {FORUM_TOP_TOPICS.map((w) => (
            <span
              key={w.word}
              className="mono"
              style={{
                fontSize: Math.round(11 + (w.count / 52) * 14),
                fontWeight: w.count >= 25 ? 700 : 500,
                color: w.count >= 30 ? 'var(--accent-cobalt)' : 'var(--ink-secondary)',
              }}
              title={`${w.count} mentions`}
            >
              {w.word}
            </span>
          ))}
        </div>
      </div>

      {/* Drop Your Own Dataset Slot */}
      <div className="lab-callout" style={{ margin: 0 }}>
        <div className="flex-between flex-wrap" style={{ gap: 8 }}>
          <div>
            <strong className="small">Drop Your Own Dataset (Private · Client-Only)</strong>
            <p className="xs muted" style={{ margin: '2px 0 0' }}>
              Analyze any local <code>.txt</code> or <code>.csv</code> file entirely in browser memory — zero bytes leave your machine.
            </p>
          </div>
          <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
            <UploadIcon size={12} />
            <span>Choose .txt/.csv</span>
            <input
              type="file"
              accept=".txt,.csv,.log"
              className="sr-only"
              onChange={(e) => handleFileDrop(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>
        {customStats && (
          <div style={{ marginTop: 10, borderTop: '1px solid var(--hairline)', paddingTop: 8 }}>
            <div className="xs mono" style={{ marginBottom: 4 }}>
              <strong>{customStats.name}</strong> · {customStats.lines} lines
            </div>
            <div className="flex-row flex-wrap">
              {customStats.topWords.map(([word, cnt]) => (
                <span key={word} className="badge mono tnum">
                  {word}: {cnt}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface CustomProject {
  id: string;
  name: string;
  code: string;
  updatedAt: number;
}

const CUSTOM_PROJECTS_KEY = 'pylens-custom-projects-v1';

function loadCustomProjects(): CustomProject[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function ProjectsView() {
  const slug = useStudioStore((s) => s.activeProjectSlug);
  const setSlug = useStudioStore((s) => s.setActiveProjectSlug);
  const keywordMode = useStudioStore((s) => s.keywordMode);
  const pushToast = useStudioStore((s) => s.pushToast);

  const project = PROJECTS.find((p) => p.slug === slug) ?? PROJECTS[0];
  const [fileIdx, setFileIdx] = useState(0);
  const [codeDraft, setCodeDraft] = useState<Record<string, string>>({});
  const [runOut, setRunOut] = useState<ExecutionResult | null>(null);
  const [running, setRunning] = useState(false);
  const [runSeq, setRunSeq] = useState(0);
  const runSeqRef = useRef(0);

  const [customProjects, setCustomProjects] = useState<CustomProject[]>(() => loadCustomProjects());
  const [activeCustomId, setActiveCustomId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_PROJECTS_KEY, JSON.stringify(customProjects));
    } catch {
      // storage quota fallback
    }
  }, [customProjects]);

  const activeCustom = activeCustomId ? (customProjects.find((c) => c.id === activeCustomId) ?? null) : null;
  const activeFile = project.files[Math.min(fileIdx, project.files.length - 1)];
  const draftKey = activeCustom ? `custom:${activeCustom.id}` : `${project.slug}:${activeFile.name}`;
  const code = activeCustom ? activeCustom.code : (codeDraft[draftKey] ?? activeFile.content);

  const setCurrentCode = (next: string) => {
    if (activeCustom) {
      setCustomProjects((prev) =>
        prev.map((c) => (c.id === activeCustom.id ? { ...c, code: next, updatedAt: Date.now() } : c))
      );
      setSavedAt(new Date().toLocaleTimeString());
    } else {
      setCodeDraft((prev) => ({ ...prev, [draftKey]: next }));
    }
  };

  const createCustomProject = () => {
    const label = newName.trim() || `sketch_${customProjects.length + 1}.py`;
    const created: CustomProject = {
      id: `cp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: label.endsWith('.py') ? label : `${label}.py`,
      code: '# New PyLens Studio Project\ndef greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("World"))\n',
      updatedAt: Date.now(),
    };
    setCustomProjects((prev) => [created, ...prev]);
    setActiveCustomId(created.id);
    setNewName('');
    setRunOut(null);
    pushToast(`Created ${created.name}`, 'success');
  };

  const renameCustomProject = (id: string) => {
    const cur = customProjects.find((c) => c.id === id);
    if (!cur) return;
    const next = window.prompt('Rename project file:', cur.name);
    if (!next || !next.trim()) return;
    const clean = next.trim().endsWith('.py') ? next.trim() : `${next.trim()}.py`;
    setCustomProjects((prev) => prev.map((c) => (c.id === id ? { ...c, name: clean, updatedAt: Date.now() } : c)));
  };

  const duplicateCustomProject = (id: string) => {
    const cur = customProjects.find((c) => c.id === id);
    if (!cur) return;
    const copy: CustomProject = {
      ...cur,
      id: `cp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cur.name.replace(/\.py$/i, '') + '_copy.py',
      updatedAt: Date.now(),
    };
    setCustomProjects((prev) => [copy, ...prev]);
    setActiveCustomId(copy.id);
    pushToast(`Duplicated ${copy.name}`, 'success');
  };

  const deleteCustomProject = (id: string) => {
    const cur = customProjects.find((c) => c.id === id);
    if (!cur) return;
    setCustomProjects((prev) => prev.filter((c) => c.id !== id));
    if (activeCustomId === id) setActiveCustomId(null);
    pushToast(`Deleted ${cur.name}`, 'info');
  };

  const importPyFile = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const created: CustomProject = {
        id: `cp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        code: String(reader.result ?? ''),
        updatedAt: Date.now(),
      };
      setCustomProjects((prev) => [created, ...prev]);
      setActiveCustomId(created.id);
      setRunOut(null);
      pushToast(`Imported ${file.name}`, 'success');
    };
    reader.readAsText(file);
  };

  const downloadCurrentFile = () => {
    const name = activeCustom ? activeCustom.name : activeFile.name;
    const blob = new Blob([code], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(`Downloaded ${name}`, 'success');
  };

  const runProjectScript = async () => {
    const mySeq = ++runSeqRef.current;
    setRunSeq(mySeq);
    setRunning(true);
    try {
      const exec = await pyodideClient.runPython(code, [], true);
      if (runSeqRef.current !== mySeq) return;
      setRunOut(exec);
    } catch (err) {
      if (runSeqRef.current !== mySeq) return;
      const msg = err instanceof Error ? err.message : String(err);
      setRunOut({
        ok: false,
        engine: 'pyodide-314',
        pythonVersion: '3.14',
        durationMs: 0,
        stdout: '',
        stderr: msg,
        steps: [],
        truncated: false,
        totalStepCount: 0,
        loopMatrix: {},
        executedLines: [],
        error: { type: 'RuntimeError', message: msg, line: 1, traceback: msg },
      });
      pushToast(msg, 'error');
    } finally {
      if (runSeqRef.current === mySeq) setRunning(false);
    }
  };

  void runSeq;

  return (
    <div className="workbench-root">
      {/* Project Selector Strip */}
      <div className="workbench-subbar">
        <div className="flex-row flex-wrap">
          <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>Projects Studio</span>
          <select
            aria-label="Select Explained Project"
            className="select-compact"
            value={activeCustom ? '__custom__' : project.slug}
            onChange={(e) => {
              if (e.target.value === '__custom__') return;
              runSeqRef.current += 1;
              setRunning(false);
              setActiveCustomId(null);
              setSlug(e.target.value);
              setFileIdx(0);
              setRunOut(null);
            }}
          >
            {PROJECTS.map((p) => (
              <option key={p.slug} value={p.slug}>
                P{p.number}: {p.title} ({p.chaptersSpan})
              </option>
            ))}
            {activeCustom && <option value="__custom__">My File: {activeCustom.name}</option>}
          </select>
          {savedAt && activeCustom && (
            <span className="badge badge-pass mono xs">Saved {savedAt}</span>
          )}
        </div>

        <div className="flex-row flex-wrap">
          <button type="button" className="btn btn-sm" onClick={downloadCurrentFile}>
            Download .py
          </button>
          {!activeCustom && (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => setCodeDraft((prev) => ({ ...prev, [draftKey]: activeFile.content }))}
            >
              Reset
            </button>
          )}
          {running ? (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                runSeqRef.current += 1;
                setRunning(false);
                pyodideClient.interrupt();
              }}
            >
              <StopIcon size={12} />
              <span>Stop</span>
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={runProjectScript}>
              <PlayIcon size={12} />
              <span>Run {activeCustom ? activeCustom.name : activeFile.name}</span>
            </button>
          )}
        </div>
      </div>

      {/* Split-Story 3-Column Studio */}
      <div className="project-grid">
        {/* Left: My Custom Projects + Subgoal Architecture Map + Break & Repair Missions */}
        <aside className="pane pane-prose" style={{ borderRight: '1px solid var(--hairline)' }}>
          <div className="pane-header">
            <span className="eyebrow">Workspace &amp; Guide</span>
            <span className="badge">{activeCustom ? 'Local .py' : project.chaptersSpan}</span>
          </div>
          <div className="pane-body stack-md" style={{ padding: 14 }}>
            <div className="stack-sm" style={{ borderBottom: '1px solid var(--hairline)', paddingBottom: 12 }}>
              <div className="flex-between">
                <span className="eyebrow">My Projects ({customProjects.length})</span>
                <label className="btn btn-sm btn-ghost" style={{ cursor: 'pointer', height: 24, padding: '0 6px' }}>
                  Import .py
                  <input type="file" accept=".py,.txt" className="sr-only" onChange={(e) => importPyFile(e.target.files?.[0] ?? null)} />
                </label>
              </div>
              <div className="flex-row" style={{ gap: 6 }}>
                <input
                  aria-label="New project filename"
                  className="field-input mono"
                  style={{ height: 30, fontSize: 12 }}
                  placeholder="my_script.py"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
                <button type="button" className="btn btn-sm btn-primary" onClick={createCustomProject}>
                  New
                </button>
              </div>
              {customProjects.map((cp) => (
                <div
                  key={cp.id}
                  style={{
                    padding: '6px 8px',
                    border: `1px solid ${activeCustomId === cp.id ? 'var(--accent-cobalt)' : 'var(--hairline)'}`,
                    background: activeCustomId === cp.id ? 'var(--accent-cobalt-soft)' : 'var(--bg-surface)',
                    borderRadius: 'var(--radius-xs)',
                  }}
                >
                  <button
                    type="button"
                    style={{ background: 'transparent', border: 0, padding: 0, cursor: 'pointer', textAlign: 'left', width: '100%' }}
                    onClick={() => {
                      setActiveCustomId(cp.id);
                      setRunOut(null);
                    }}
                  >
                    <div className="mono xs" style={{ fontWeight: 600 }}>{cp.name}</div>
                  </button>
                  <div className="flex-row" style={{ marginTop: 4, gap: 4 }}>
                    <button type="button" className="btn btn-sm btn-ghost" style={{ height: 20, padding: '0 5px', fontSize: 11 }} onClick={() => renameCustomProject(cp.id)}>Rename</button>
                    <button type="button" className="btn btn-sm btn-ghost" style={{ height: 20, padding: '0 5px', fontSize: 11 }} onClick={() => duplicateCustomProject(cp.id)}>Copy</button>
                    <button type="button" className="btn btn-sm btn-ghost" style={{ height: 20, padding: '0 5px', fontSize: 11, color: 'var(--status-error)' }} onClick={() => deleteCustomProject(cp.id)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
            <div>
              <h2 style={{ fontSize: 16, marginBottom: 4 }}>{project.title}</h2>
              <p className="xs secondary" style={{ margin: 0 }}>{project.summary}</p>
            </div>

            <div className="stack-sm">
              <div className="eyebrow">Pipeline Stages</div>
              {project.subgoalSteps.map((st, i) => (
                <div key={st.id} style={{ padding: '8px 10px', border: '1px solid var(--hairline)', borderLeft: '3px solid var(--accent-cobalt)', background: 'var(--bg-surface)' }}>
                  <div className="mono xs" style={{ color: 'var(--accent-cobalt)', fontWeight: 600 }}>
                    {String(i + 1).padStart(2, '0')} · {st.file}
                  </div>
                  <div className="small" style={{ fontWeight: 600 }}>{st.title}</div>
                  <p className="xs muted" style={{ margin: '2px 0 0' }}>{st.detail}</p>
                </div>
              ))}
            </div>

            <div className="stack-sm">
              <div className="eyebrow">Break &amp; Repair Missions</div>
              {project.breakRepairMissions.map((m) => (
                <details key={m.id} style={{ border: '1px solid var(--hairline)', background: 'var(--bg-surface)', padding: '8px 10px' }}>
                  <summary className="xs" style={{ fontWeight: 600, cursor: 'pointer' }}>{m.title}</summary>
                  <p className="xs secondary" style={{ margin: '6px 0' }}>{m.instruction}</p>
                  <pre className="mono xs" style={{ margin: '0 0 6px', padding: 6, background: 'var(--bg-sunken)', border: '1px solid var(--hairline)' }}>{m.brokenSnippet}</pre>
                  <p className="xs muted" style={{ margin: 0 }}><strong>Expected failure:</strong> {m.expectedDiagnosis}</p>
                  <p className="xs" style={{ margin: '4px 0 0', color: 'var(--status-success)' }}><strong>Repair:</strong> {m.fixHint}</p>
                </details>
              ))}
            </div>
          </div>
        </aside>

        {/* Center: Multi-file Editor + Output */}
        <section className="pane pane-editor" style={{ borderRight: '1px solid var(--hairline)' }}>
          <div className="pane-header">
            {activeCustom ? (
              <span className="mono small" style={{ fontWeight: 600 }}>{activeCustom.name}</span>
            ) : (
              <div className="seg-group">
                {project.files.map((f, idx) => (
                  <button
                    key={f.name}
                    type="button"
                    className="seg-btn mono"
                    aria-pressed={idx === fileIdx}
                    onClick={() => setFileIdx(idx)}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            )}
            <span className="xs muted mono">
              {activeCustom ? 'localStorage' : (project.defaultDataset ? `/data/${project.defaultDataset}` : 'no file dep')}
            </span>
          </div>
          <CodeEditorPane
            value={code}
            onChange={setCurrentCode}
            step={null}
            errorLine={runOut?.error?.line ?? null}
            keywordMode={keywordMode}
            onRunHotkey={runProjectScript}
          />
          <div className="console-drawer">
            <div className="console-header">
              <span className="eyebrow">Script Output</span>
            </div>
            <div className="console-body">
              <LiveInputPrompt />
              {runOut ? (
                <pre className={runOut.ok ? 'stdout-pre' : 'traceback-pre'}>
                  {runOut.ok ? runOut.stdout || '(done)' : runOut.error?.traceback}
                </pre>
              ) : (
                <p className="xs muted" style={{ margin: 0 }}>Click <strong>Run</strong> to execute this project script live in Pyodide 314.</p>
              )}
            </div>
          </div>
        </section>

        {/* Right: Live Table / Map / Force Graph / Chart Preview */}
        <section className="pane pane-viz">
          <div className="pane-header">
            <span className="eyebrow">Live Visualization Preview</span>
            <span className="badge badge-cobalt">{project.pipelineKind}</span>
          </div>
          <div className="pane-body" style={{ padding: 14 }}>
            {project.pipelineKind === 'pagerank' && <PageRankForceGraph />}
            {project.pipelineKind === 'stations' && <StationsOfflineMap />}
            {project.pipelineKind === 'forum' && <ForumAnalyticsPanel />}
            {(project.pipelineKind === 'payroll' ||
              project.pipelineKind === 'sensor-log' ||
              project.pipelineKind === 'field-notes' ||
              project.pipelineKind === 'books-sql') && (
              <div className="stack-md">
                <div className="lab-callout" style={{ margin: 0 }}>
                  <div className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>Live Pipeline Summary</div>
                  <p className="small secondary" style={{ margin: '4px 0 0' }}>
                    Run <code>{activeFile.name}</code> to inspect exact output and test the Break &amp; Repair missions on the left.
                  </p>
                </div>
                {runOut?.steps && runOut.steps.some((s) => s.sqlSnapshot?.tables.length) && (
                  <div className="stack-sm">
                    <div className="eyebrow">Normalized SQLite Tables Created</div>
                    {runOut.steps[runOut.steps.length - 1].sqlSnapshot?.tables.map((t) => (
                      <div key={t.name} className="flex-between small" style={{ padding: '6px 10px', border: '1px solid var(--hairline)', background: 'var(--bg-surface)' }}>
                        <span className="mono">{t.name}</span>
                        <span className="badge tnum">{t.rows.length} rows</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
