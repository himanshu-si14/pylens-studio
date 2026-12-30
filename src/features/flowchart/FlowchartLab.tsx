import { useEffect, useState } from 'react';
import { pyodideClient } from '../../runtime/pyodideClient';
import { useStudioStore } from '../../store/useStudioStore';
import type { ExecutionResult, FlowchartResult } from '../../types/schema';
import { PlayIcon, StopIcon } from '../../components/Icons';
import { LiveInputPrompt } from '../../components/LiveInputPrompt';
import { CodeEditorPane } from '../workbench/CodeEditorPane';
import { FlowchartCanvas } from './FlowchartCanvas';

const FLOW_PRESETS = [
  {
    id: 'branch',
    label: 'Branching & Guard',
    code: `hours = 46\nrate = 12\nif hours > 40:\n    extra = hours - 40\n    pay = 40 * rate + extra * rate * 1.5\nelse:\n    pay = hours * rate\nprint("Pay:", pay)`,
  },
  {
    id: 'loop',
    label: 'Loop + Break',
    code: `total = 0\nfor n in [4, 7, -1, 12]:\n    if n < 0:\n        break\n    total = total + n\nprint("Total:", total)`,
  },
  {
    id: 'func',
    label: 'Function & Return',
    code: `def grade_score(score):\n    if score >= 90:\n        return "A"\n    elif score >= 75:\n        return "B"\n    else:\n        return "C"\n\nresult = grade_score(84)\nprint(result)`,
  },
];

export function FlowchartLab() {
  const keywordMode = useStudioStore((s) => s.keywordMode);
  const [code, setCode] = useState(FLOW_PRESETS[0].code);
  const [chart, setChart] = useState<FlowchartResult | null>(null);
  const [exec, setExec] = useState<ExecutionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [jumpSignal, setJumpSignal] = useState<{ line: number; seq: number } | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [awaitingInput, setAwaitingInput] = useState(false);
  const [waitingLine, setWaitingLine] = useState<number | null>(null);

  useEffect(() => pyodideClient.subscribeInput((req) => {
    setAwaitingInput(Boolean(req));
    setWaitingLine(req?.line ?? null);
  }), []);

  const handleGenerate = async (alsoRun = false) => {
    setLoading(true);
    setErrMsg(null);
    if (alsoRun) setExec(null);
    try {
      const fc = await pyodideClient.buildFlowchart(code);
      setChart(fc);
      if (alsoRun && fc.ok) {
        const res = await pyodideClient.runPython(code, [], false);
        setExec(res);
      } else if (!fc.ok) {
        setExec(null);
      }
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="workbench-root">
      <div className="workbench-subbar">
        <div className="flex-row flex-wrap">
          <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>Flowchart Lab</span>
          <span className="small muted">Real Python AST → Control-Flow Graph</span>
          <select
            aria-label="Load flowchart sample"
            className="select-compact"
            onChange={(e) => {
              const p = FLOW_PRESETS.find((x) => x.id === e.target.value);
              if (p) {
                setCode(p.code);
                setChart(null);
                setExec(null);
              }
            }}
          >
            {FLOW_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-row flex-wrap">
          <button type="button" className="btn btn-sm" disabled={loading} onClick={() => handleGenerate(false)}>
            Generate Flowchart
          </button>
          {loading ? (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => pyodideClient.interrupt()}
            >
              <StopIcon size={12} />
              <span>Stop</span>
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => handleGenerate(true)}>
              <PlayIcon size={12} />
              <span>Generate &amp; Highlight Run</span>
            </button>
          )}
        </div>
      </div>

      {errMsg && (
        <div className="lab-callout lab-callout-error xs" style={{ margin: 0, borderTop: 0, borderRight: 0 }}>
          {errMsg}
        </div>
      )}

      <div
        className="tri-pane-shell"
        style={{ gridTemplateColumns: 'minmax(0, 0.92fr) minmax(0, 1.08fr)' }}
      >
        <section className="pane pane-editor" style={{ borderRight: '1px solid var(--hairline)' }}>
          <div className="pane-header">
            <span className="eyebrow">flowchart_input.py</span>
            <span className="xs muted">Click any graph node to jump to its line</span>
          </div>
          <CodeEditorPane
            value={code}
            onChange={setCode}
            step={
              waitingLine
                ? {
                    stepIndex: 0,
                    line: waitingLine,
                    event: 'line',
                    funcName: '<module>',
                    stdoutSoFar: '',
                    frames: [],
                    heap: [],
                    aliasingEvents: [],
                    expressions: [],
                    skippedRanges: [],
                  }
                : null
            }
            errorLine={chart?.ok === false ? (chart.errorLine ?? null) : (exec?.error?.line ?? null)}
            keywordMode={keywordMode}
            onRunHotkey={() => handleGenerate(true)}
            jumpToLine={jumpSignal}
          />
          {(exec || awaitingInput || loading) && (
            <div className="console-drawer">
              <div className="console-header">
                <span className="eyebrow">Run Output</span>
                {awaitingInput ? (
                  <span className="badge badge-cobalt">Waiting for input()</span>
                ) : loading ? (
                  <span className="badge">Running…</span>
                ) : exec ? (
                  <span className={`badge ${exec.ok ? 'badge-pass' : 'badge-fail'}`}>
                    {exec.ok ? `OK · ${exec.durationMs}ms` : 'ERROR'}
                  </span>
                ) : null}
              </div>
              <div className="console-body">
                <LiveInputPrompt />
                {exec && (
                  <pre className={exec.ok ? 'stdout-pre' : 'traceback-pre'}>
                    {exec.ok ? exec.stdout || '(no output)' : exec.error?.traceback}
                  </pre>
                )}
              </div>
            </div>
          )}
        </section>

        <section className="pane pane-viz">
          <FlowchartCanvas
            chart={chart}
            loading={loading}
            executedLines={exec?.executedLines ?? []}
            activeLine={waitingLine ?? exec?.error?.line ?? null}
            onSelectLine={(line) => setJumpSignal({ line, seq: Date.now() })}
          />
        </section>
      </div>
    </div>
  );
}
