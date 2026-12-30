import { useEffect, useRef, useState } from 'react';
import { getChapter } from '../../data/chapters';
import { EXERCISES, getExercisesForChapter } from '../../data/exercises';
import { apiClient } from '../../services/apiClient';
import { normalizeErrorFamily } from '../../runtime/friendlyErrors';
import { pyodideClient } from '../../runtime/pyodideClient';
import { useStudioStore } from '../../store/useStudioStore';
import type { ExecutionResult, LayoutPreset, RetreatSnapshot } from '../../types/schema';
import { CheckIcon, PlayIcon, StopIcon } from '../../components/Icons';
import { CodeEditorPane } from './CodeEditorPane';
import { ConsoleErrors } from './ConsoleErrors';
import { FadedEditor } from '../practice/FadedEditor';
import { ParsonsCanvas } from '../practice/ParsonsCanvas';
import { ProsePane } from './ProsePane';
import { TransportScrubber } from './TransportScrubber';
import { VisualizerDock } from './VisualizerDock';

export function WorkbenchView() {
  const chapterId = useStudioStore((s) => s.chapterId);
  const exerciseId = useStudioStore((s) => s.exerciseId);
  const activeRung = useStudioStore((s) => s.activeRung);
  const setActiveRung = useStudioStore((s) => s.setActiveRung);
  const layoutPreset = useStudioStore((s) => s.layoutPreset);
  const applyPreset = useStudioStore((s) => s.applyPreset);
  const paneRatios = useStudioStore((s) => s.paneRatios);
  const setPaneRatios = useStudioStore((s) => s.setPaneRatios);
  const mobilePane = useStudioStore((s) => s.mobilePane);
  const setMobilePane = useStudioStore((s) => s.setMobilePane);
  const keywordMode = useStudioStore((s) => s.keywordMode);
  const setActiveLens = useStudioStore((s) => s.setActiveLens);
  const draftCodeByKey = useStudioStore((s) => s.draftCodeByKey);
  const setDraftCode = useStudioStore((s) => s.setDraftCode);
  const stdinByKey = useStudioStore((s) => s.stdinByKey);
  const setStdin = useStudioStore((s) => s.setStdin);
  const snapshots = useStudioStore((s) => s.snapshots);
  const addSnapshot = useStudioStore((s) => s.addSnapshot);
  const recordRunAttempt = useStudioStore((s) => s.recordRunAttempt);
  const ruminatePrompt = useStudioStore((s) => s.ruminatePrompt);
  const dismissRuminatePrompt = useStudioStore((s) => s.dismissRuminatePrompt);
  const recordEffort = useStudioStore((s) => s.recordEffort);
  const recordErrorOutcome = useStudioStore((s) => s.recordErrorOutcome);
  const markExerciseSolved = useStudioStore((s) => s.markExerciseSolved);
  const pushToast = useStudioStore((s) => s.pushToast);
  const setProseMode = useStudioStore((s) => s.setProseMode);
  const activeLens = useStudioStore((s) => s.activeLens);
  const backendHealth = useStudioStore((s) => s.backendHealth);
  const user = useStudioStore((s) => s.user);

  const chapter = getChapter(chapterId);
  const chapterExercises = getExercisesForChapter(chapterId);
  const activeExercise = exerciseId
    ? (EXERCISES.find((e) => e.id === exerciseId) ?? null)
    : null;

  const workspaceKey = activeExercise
    ? `${activeExercise.id}-r${activeRung}`
    : `ch-${chapter.chapterId}`;

  const defaultSource =
    activeExercise && activeRung === 4 && activeExercise.transfer
      ? activeExercise.transfer.starterCode
      : activeExercise
        ? activeExercise.starterCode
        : chapter.defaultCode;

  const code = draftCodeByKey[workspaceKey] ?? defaultSource;
  const stdinText =
    stdinByKey[workspaceKey] ??
    activeExercise?.stdinSample ??
    chapter.defaultStdin ??
    '';

  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [running, setRunning] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [whylineOpen, setWhylineOpen] = useState(false);
  const [rescueOpen, setRescueOpen] = useState(false);
  const [testBanner, setTestBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const [draggingSplit, setDraggingSplit] = useState<0 | 1 | null>(null);
  const [selectedCode, setSelectedCode] = useState('');
  const [wordWrap, setWordWrap] = useState(false);
  const [jumpToLine, setJumpToLine] = useState<{ line: number; seq: number } | null>(null);
  const [execState, setExecState] = useState<'idle' | 'running' | 'awaiting_input' | 'completed' | 'failed' | 'cancelled'>('idle');
  const [waitingLine, setWaitingLine] = useState<number | null>(null);

  const shellRef = useRef<HTMLDivElement>(null);
  const runSeqRef = useRef(0);
  const activeWsRef = useRef(workspaceKey);
  activeWsRef.current = workspaceKey;

  useEffect(() => pyodideClient.subscribeInput((req) => {
    if (req) {
      setExecState('awaiting_input');
      setWaitingLine(req.line);
      setMobilePane('code');
    } else {
      setWaitingLine(null);
      setExecState((cur) => (cur === 'awaiting_input' ? 'running' : cur));
    }
  }), [setMobilePane]);

  // Warm Pyodide worker automatically when entering Workbench
  useEffect(() => {
    pyodideClient.warmup();
  }, []);

  // Playback timer
  useEffect(() => {
    if (!playing || !result || result.steps.length === 0) return;
    const id = window.setInterval(() => {
      setStepIdx((cur) => {
        if (cur >= result.steps.length - 1) {
          setPlaying(false);
          return cur;
        }
        return cur + 1;
      });
    }, 340);
    return () => window.clearInterval(id);
  }, [playing, result]);

  // Reset transient trace and invalidate any in-flight stale run when switching workspace (BUG-002)
  useEffect(() => {
    runSeqRef.current += 1;
    setRunning(false);
    setPlaying(false);
    setResult(null);
    setStepIdx(0);
    setTestBanner(null);
    setRescueOpen(false);
    setSelectedCode('');
    setExecState('idle');
  }, [workspaceKey]);

  // Wire promised debugger transport keyboard shortcuts (←, →, Space) outside editors/inputs (BUG-003)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          Boolean(target.closest('.cm-editor')));
      if (inEditable || !result || result.steps.length === 0) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        setStepIdx((cur) => Math.max(0, cur - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        setStepIdx((cur) => Math.min(result.steps.length - 1, cur + 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [result]);

  // Keyboard-operable pane resize pointer tracking
  useEffect(() => {
    if (draggingSplit === null) return;
    const onMove = (e: PointerEvent) => {
      if (!shellRef.current) return;
      const rect = shellRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      const [p0, p1, p2] = paneRatios;
      if (draggingSplit === 0) {
        const next0 = Math.min(60, Math.max(18, pct));
        const next1 = Math.max(22, p0 + p1 - next0);
        setPaneRatios([Math.round(next0), Math.round(next1), Math.max(0, 100 - Math.round(next0) - Math.round(next1))]);
      } else {
        const rightBound = Math.min(82, Math.max(38, pct));
        const next1 = Math.max(22, rightBound - p0);
        const next2 = Math.max(18, 100 - p0 - next1);
        setPaneRatios([p0, Math.round(next1), Math.round(next2)]);
      }
      void p2;
    };
    const onUp = () => setDraggingSplit(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [draggingSplit, paneRatios, setPaneRatios]);

  const handleRun = async () => {
    const myRunId = ++runSeqRef.current;
    const myWsKey = workspaceKey;
    setRunning(true);
    setExecState('running');
    setPlaying(false);
    setTestBanner(null);
    const stdinLines = stdinText.length > 0 ? stdinText.split('\n') : [];
    try {
      const exec = await pyodideClient.runPython(code, stdinLines, true);
      if (runSeqRef.current !== myRunId || activeWsRef.current !== myWsKey) return;
      setResult(exec);
      setStepIdx(0);
      setExecState(exec.ok ? 'completed' : 'failed');
      recordEffort(activeExercise?.id ?? `ch-${chapter.chapterId}`, { ranCode: true });

      if (exec.ok) {
        recordRunAttempt(code, null);
        addSnapshot({
          workspaceKey,
          code,
          isGreen: true,
          label: `${exec.durationMs}ms · OK`,
        });
        // Auto-select Lens D if script touched sqlite3
        if (exec.steps.some((s) => s.sqlSnapshot && s.sqlSnapshot.tables.length > 0)) {
          setActiveLens('D');
        } else if (exec.steps.some((s) => s.fileTape)) {
          setActiveLens('C');
        } else if (Object.keys(exec.loopMatrix).length > 0 && chapter.chapterId === 5) {
          setActiveLens('B');
        }

        // Verify exercise test case if an exercise is active
        if (activeExercise) {
          const check = activeExercise.testCases[0];
          const outLower = exec.stdout.toLowerCase();
          const expList =
            activeRung === 4 && activeExercise.transfer?.expectedContains
              ? activeExercise.transfer.expectedContains
              : check?.expectedContains ?? [];
          const passed = expList.every((needle) => outLower.includes(needle.toLowerCase()));
          if (passed) {
            markExerciseSolved(activeExercise.id, activeExercise.kcIds);
            setTestBanner({
              ok: true,
              text: `PASS — Output matched expected check (${expList.join(', ')}). PFA mastery updated.`,
            });
          } else {
            setTestBanner({
              ok: false,
              text: `Ran cleanly, but expected output containing: ${expList.join(', ')}.`,
            });
          }
        }
      } else {
        const fam = exec.error ? normalizeErrorFamily(exec.error.type) : null;
        if (fam) recordErrorOutcome(fam, false);
        recordRunAttempt(code, exec.error?.type ?? 'Error');
        addSnapshot({
          workspaceKey,
          code,
          isGreen: false,
          label: exec.error?.type ?? 'Error',
          errorType: exec.error?.type,
        });
        if (user) {
          apiClient
            .logPracticeEvent({
              workspaceKey,
              exerciseId: activeExercise?.id ?? null,
              rung: activeExercise ? activeRung : null,
              code,
              passed: false,
              errorClass: exec.error?.type ?? 'Error',
              durationMs: exec.durationMs,
              kcIds: activeExercise?.kcIds ?? [],
            })
            .catch(() => {});
        }
      }
    } catch (err) {
      if (runSeqRef.current !== myRunId || activeWsRef.current !== myWsKey) return;
      setExecState('failed');
      setResult({
        ok: false,
        engine: 'pyodide-314',
        pythonVersion: '3.14',
        durationMs: 0,
        stdout: '',
        stderr: err instanceof Error ? err.message : String(err),
        steps: [],
        truncated: false,
        totalStepCount: 0,
        loopMatrix: {},
        executedLines: [],
        error: {
          type: 'RuntimeError',
          message: err instanceof Error ? err.message : String(err),
          line: 1,
          traceback: err instanceof Error ? err.message : String(err),
        },
      });
    } finally {
      if (runSeqRef.current === myRunId && activeWsRef.current === myWsKey) {
        setRunning(false);
      }
    }
  };

  const handleDownloadPy = () => {
    const fname = activeExercise ? `${activeExercise.id}.py` : `pylens_ch${chapter.chapterId}.py`;
    const blob = new Blob([code], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fname;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(`Downloaded ${fname}`, 'success');
  };

  const handleLoadSnippet = (nextCode: string, lens?: 'A' | 'B' | 'C' | 'D', nextStdin?: string) => {
    setDraftCode(workspaceKey, nextCode);
    if (lens) setActiveLens(lens);
    if (nextStdin !== undefined) setStdin(workspaceKey, nextStdin);
    setMobilePane('code');
  };

  const handleRestoreSnapshot = (snap: RetreatSnapshot) => {
    setDraftCode(workspaceKey, snap.code);
  };

  const currentStep = result?.steps[stepIdx] ?? null;
  const scopedSnapshots = snapshots.filter((s) => s.workspaceKey === workspaceKey);

  const [r0, r1, r2] = paneRatios;
  const gridCols = `${r0 > 0 ? `${r0}fr` : '0fr'} ${r0 > 0 ? '5px' : '0px'} ${r1}fr ${r2 > 0 ? '5px' : '0px'} ${r2 > 0 ? `${r2}fr` : '0fr'}`;

  const handleSplitterKey = (which: 0 | 1, e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const delta = e.key === 'ArrowRight' ? 3 : -3;
    if (which === 0) {
      const n0 = Math.min(60, Math.max(18, r0 + delta));
      const n1 = Math.max(22, r0 + r1 - n0);
      setPaneRatios([n0, n1, Math.max(0, 100 - n0 - n1)]);
    } else {
      const n1 = Math.min(72, Math.max(22, r1 + delta));
      const n2 = Math.max(18, 100 - r0 - n1);
      setPaneRatios([r0, n1, n2]);
    }
  };

  return (
    <div className="workbench-root">
      {/* Compact Workbench Subbar */}
      <div className="workbench-subbar">
        <div className="flex-row flex-wrap">
          <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
            {activeExercise ? activeExercise.code : `CH ${chapter.chapterId} SANDBOX`}
          </span>
          <strong className="small">
            {activeExercise ? activeExercise.title : chapter.shortTitle}
          </strong>
          {activeExercise && (
            <div className="seg-group" role="tablist" aria-label="Four-Rung Mastery Ladder">
              {(
                [
                  [1, 'R1 Parsons'],
                  [2, 'R2 Faded'],
                  [3, 'R3 Guided'],
                  [4, 'R4 Transfer'],
                ] as const
              ).map(([rung, label]) => (
                <button
                  key={rung}
                  type="button"
                  role="tab"
                  className="seg-btn"
                  aria-selected={activeRung === rung}
                  onClick={() => setActiveRung(rung)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-row flex-wrap">
          <div className="seg-group desktop-only" role="group" aria-label="Layout presets">
            {(
              [
                ['study', 'Study'],
                ['code', 'Code'],
                ['read', 'Read'],
                ['project', 'Split'],
              ] as Array<[LayoutPreset, string]>
            ).map(([preset, label]) => (
              <button
                key={preset}
                type="button"
                className="seg-btn"
                aria-pressed={layoutPreset === preset}
                onClick={() => applyPreset(preset)}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setActiveLens('F');
              setMobilePane('visualize');
            }}
          >
            Flowchart
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setProseMode('tutor');
              setMobilePane('learn');
            }}
          >
            <span
              className="ai-dot"
              style={{
                background: backendHealth?.aiTutorConfigured ? 'var(--status-success)' : undefined,
              }}
              aria-hidden="true"
            />
            <span>AI Tutor</span>
          </button>
          {running ? (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                runSeqRef.current += 1;
                setRunning(false);
                setExecState('cancelled');
                pyodideClient.interrupt();
              }}
            >
              <StopIcon size={12} />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleRun}
              title="Run & Trace in Pyodide 314 (Ctrl+Enter)"
            >
              <PlayIcon size={12} />
              <span>Run &amp; Trace</span>
            </button>
          )}
          <span className="badge mono xs" aria-live="polite">
            {execState}
          </span>
        </div>
      </div>

      {/* Mobile 3-tab selector (<1024px) */}
      <div className="mobile-pane-tabs" role="tablist" aria-label="Mobile workspace panes">
        {(['learn', 'code', 'visualize'] as const).map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            className="mobile-pane-tab"
            aria-selected={mobilePane === p}
            onClick={() => setMobilePane(p)}
          >
            {p === 'learn' ? 'Learn' : p === 'code' ? 'Code' : 'Visualize'}
          </button>
        ))}
      </div>

      {/* Resizable Tri-Pane Grid */}
      <div
        ref={shellRef}
        className="tri-pane-shell"
        style={{ gridTemplateColumns: gridCols }}
      >
        <div
          className="workbench-pane-slot"
          data-desktop-hidden={r0 <= 0 ? 'true' : undefined}
          data-mobile-hidden={mobilePane !== 'learn' ? 'true' : undefined}
        >
          <ProsePane
            chapter={chapter}
            activeExercise={activeExercise}
            code={code}
            selectedCode={selectedCode}
            executionStatus={execState}
            currentStep={currentStep}
            lastResult={result}
            onLoadSnippet={handleLoadSnippet}
            onApplySuggestedCode={(next) => {
              setDraftCode(workspaceKey, next);
              pushToast('Applied AI Tutor suggestion to editor.', 'success');
            }}
          />
        </div>

        {r0 > 0 && (
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="Resize prose and editor panes"
            aria-valuenow={r0}
            aria-valuemin={18}
            aria-valuemax={60}
            className="pane-splitter"
            data-dragging={draggingSplit === 0 ? 'true' : undefined}
            onPointerDown={() => setDraggingSplit(0)}
            onKeyDown={(e) => handleSplitterKey(0, e)}
          />
        )}

        {/* Center Pane: Instrumented CodeMirror 6 OR Rung 1 Parsons / Rung 2 Faded */}
        <section
          className="pane pane-editor"
          data-mobile-hidden={mobilePane !== 'code' ? 'true' : undefined}
          aria-label="Code and Practice Editor"
        >
          <div className="pane-header">
            <span className="eyebrow">
              {activeExercise
                ? `Rung ${activeRung} · ${activeExercise.title}`
                : `main.py · Ch ${chapter.chapterId}`}
            </span>
            <div className="flex-row flex-wrap">
              {activeExercise && activeRung === 3 && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setRescueOpen((v) => !v)}
                >
                  {rescueOpen ? 'Hide Parsons Rescue' : 'Parsons Rescue'}
                </button>
              )}
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                aria-pressed={wordWrap}
                onClick={() => setWordWrap((w) => !w)}
              >
                {wordWrap ? 'Wrap: On' : 'Wrap: Off'}
              </button>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={handleDownloadPy}
              >
                Download .py
              </button>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => {
                  setDraftCode(workspaceKey, defaultSource);
                  pushToast('Reset editor to starter code.', 'info');
                }}
              >
                Reset
              </button>
            </div>
          </div>

          {testBanner && (
            <div
              className={`lab-callout ${testBanner.ok ? 'lab-callout-success' : 'lab-callout-warn'}`}
              style={{ margin: 0, borderLeftWidth: 3, borderTop: 0, borderRight: 0, padding: '7px 12px' }}
              role="status"
            >
              <div className="flex-row xs">
                <CheckIcon size={12} />
                <span>{testBanner.text}</span>
              </div>
            </div>
          )}

          {activeExercise && activeRung === 1 ? (
            <div className="pane-body">
              <div style={{ padding: '10px 12px 0' }}>
                <p className="small secondary" style={{ margin: '0 0 8px' }}>
                  {activeExercise.prompt}
                </p>
              </div>
              <ParsonsCanvas
                exercise={activeExercise}
                onSolved={() => markExerciseSolved(activeExercise.id, activeExercise.kcIds)}
              />
            </div>
          ) : activeExercise && activeRung === 2 ? (
            <div className="pane-body">
              <FadedEditor
                exercise={activeExercise}
                onSolved={() => markExerciseSolved(activeExercise.id, activeExercise.kcIds)}
              />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              {activeExercise && activeRung === 4 && activeExercise.transfer && (
                <div className="lab-callout" style={{ margin: 0, borderTop: 0, borderRight: 0, padding: '8px 12px' }}>
                  <div className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
                    Rung 4 · Contextual Transfer (No Starters / No Subgoals)
                  </div>
                  <p className="xs" style={{ margin: '2px 0 0' }}>
                    {activeExercise.transfer.prompt}
                  </p>
                </div>
              )}

              {activeExercise && activeRung === 3 && rescueOpen ? (
                <div className="pane-body" style={{ borderBottom: '1px solid var(--hairline)' }}>
                  <ParsonsCanvas
                    exercise={activeExercise}
                    rescueMode
                    onSolved={() => {}}
                    onCloseDrawer={() => setRescueOpen(false)}
                  />
                </div>
              ) : (
                <CodeEditorPane
                  value={code}
                  onChange={(next) => setDraftCode(workspaceKey, next)}
                  step={
                    currentStep ??
                    (waitingLine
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
                      : null)
                  }
                  errorLine={result?.error?.line ?? null}
                  keywordMode={keywordMode}
                  wordWrap={wordWrap}
                  onRunHotkey={handleRun}
                  onSelectionChange={setSelectedCode}
                  jumpToLine={jumpToLine}
                />
              )}

              <TransportScrubber
                result={result}
                stepIdx={stepIdx}
                playing={playing}
                onChangeStep={(idx) => {
                  setPlaying(false);
                  setStepIdx(idx);
                }}
                onTogglePlay={() => setPlaying((p) => !p)}
                onNextLoop={() => {
                  if (!result) return;
                  const loopLines = new Set(Object.values(result.loopMatrix).map((l) => l.loopLine));
                  const next = result.steps.findIndex((s, i) => i > stepIdx && loopLines.has(s.line));
                  if (next >= 0) setStepIdx(next);
                }}
                onJumpException={() => {
                  if (!result) return;
                  const exc = result.steps.findIndex((s) => s.exception != null);
                  if (exc >= 0) setStepIdx(exc);
                }}
                snapshots={scopedSnapshots}
                onRestoreSnapshot={handleRestoreSnapshot}
                ruminatePrompt={ruminatePrompt}
                onDismissRuminate={dismissRuminatePrompt}
              />

              <ConsoleErrors
                result={result}
                stdinText={stdinText}
                onChangeStdin={(v) => setStdin(workspaceKey, v)}
                onJumpToLine={() => {
                  if (!result?.error) return;
                  const hit = result.steps.findIndex((s) => s.line === result.error!.line);
                  if (hit >= 0) setStepIdx(hit);
                }}
              />
            </div>
          )}
        </section>

        {r2 > 0 && (
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="Resize editor and visualizer panes"
            aria-valuenow={r2}
            aria-valuemin={18}
            aria-valuemax={60}
            className="pane-splitter"
            data-dragging={draggingSplit === 1 ? 'true' : undefined}
            onPointerDown={() => setDraggingSplit(1)}
            onKeyDown={(e) => handleSplitterKey(1, e)}
          />
        )}

        <div
          className="workbench-pane-slot"
          data-desktop-hidden={r2 <= 0 ? 'true' : undefined}
          data-mobile-hidden={mobilePane !== 'visualize' ? 'true' : undefined}
        >
          <VisualizerDock
            result={result}
            step={currentStep}
            code={code}
            whylineOpen={whylineOpen}
            onToggleWhyline={() => setWhylineOpen((v) => !v)}
            onJumpToStep={(idx) => setStepIdx(idx)}
            onJumpToSourceLine={(line) => {
              setJumpToLine({ line, seq: Date.now() });
              setMobilePane('code');
            }}
          />
        </div>
      </div>

      {/* Precision IDE Bottom Status Bar */}
      <footer className="ide-status-bar desktop-only" aria-label="Workbench status bar">
        <div className="ide-status-group">
          <span className="ide-status-item" data-state={execState}>
            <span className="status-dot" data-state={execState} aria-hidden="true" />
            <span>{execState.toUpperCase()}</span>
          </span>
          <span className="ide-status-item">CPython 3.14 WASM</span>
          <span className="ide-status-item">Lens {activeLens}</span>
          <span className="ide-status-item">
            {result ? `Step ${stepIdx + 1}/${Math.max(1, result.steps.length)}` : 'No trace'}
          </span>
          <span className="ide-status-item">Wrap: {wordWrap ? 'ON' : 'OFF'}</span>
        </div>
        <div className="ide-status-group">
          <span className="ide-status-item">Ctrl+Enter Run</span>
          <span className="ide-status-item">←/→ Step</span>
          <span className="ide-status-item">Space Play</span>
          <span className="ide-status-item">{chapterExercises.length} ch labs</span>
        </div>
      </footer>
    </div>
  );
}
