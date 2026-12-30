import { useEffect, useState } from 'react';
import { MOUNTED_DATASETS } from '../../data/datasets';
import { getFriendlyExplanation, normalizeErrorFamily } from '../../runtime/friendlyErrors';
import { pyodideClient } from '../../runtime/pyodideClient';
import { getUnscaffoldingStage } from '../../services/pfa';
import { useStudioStore } from '../../store/useStudioStore';
import type { ExecutionResult } from '../../types/schema';
import { AlertIcon, CheckIcon } from '../../components/Icons';
import { LiveInputPrompt } from '../../components/LiveInputPrompt';

interface Props {
  result: ExecutionResult | null;
  stdinText: string;
  onChangeStdin: (v: string) => void;
  onJumpToLine: () => void;
}

export function ConsoleErrors({ result, stdinText, onChangeStdin, onJumpToLine }: Props) {
  const [tab, setTab] = useState<'output' | 'stdin' | 'files'>('output');
  const [expandedHint, setExpandedHint] = useState(false);
  const errorMastery = useStudioStore((s) => s.errorMastery);

  useEffect(() => pyodideClient.subscribeInput((req) => {
    if (req) setTab('output');
  }), []);

  const err = result?.error;
  const family = err ? normalizeErrorFamily(err.type) : null;
  const mastery = family ? (errorMastery[family] ?? 0.25) : 0.25;
  const stage = getUnscaffoldingStage(mastery);
  const friendly = err ? getFriendlyExplanation(err.type, err.message) : null;

  return (
    <div className="console-drawer" aria-label="Execution Output and Error Console">
      <div className="console-header">
        <div className="seg-group" role="tablist" aria-label="Console view">
          <button
            type="button"
            role="tab"
            className="seg-btn"
            aria-selected={tab === 'output'}
            onClick={() => setTab('output')}
          >
            Output {err ? '(Error)' : ''}
          </button>
          <button
            type="button"
            role="tab"
            className="seg-btn"
            aria-selected={tab === 'stdin'}
            onClick={() => setTab('stdin')}
          >
            Stdin Queue
          </button>
          <button
            type="button"
            role="tab"
            className="seg-btn"
            aria-selected={tab === 'files'}
            onClick={() => setTab('files')}
          >
            /data Files ({Object.keys(MOUNTED_DATASETS).length})
          </button>
        </div>

        {result && (
          <div className="flex-row">
            <span className={`badge ${result.ok ? 'badge-pass' : 'badge-fail'}`}>
              {result.ok ? <CheckIcon size={11} /> : <AlertIcon size={11} />}
              <span>{result.ok ? 'PASS' : 'FAIL'}</span>
            </span>
            <span className="mono xs tnum muted">{result.durationMs}ms</span>
          </div>
        )}
      </div>

      <div className="console-body">

      {tab === 'output' && (
        <div className="stack-sm">
          <LiveInputPrompt />
          {!result && (
            <p className="xs muted" style={{ margin: 0 }}>
              Press <strong>Run &amp; Trace</strong> (or <kbd>Ctrl+Enter</kbd>) to execute inside Pyodide 314 (CPython 3.14 WebAssembly).
            </p>
          )}
          {result && result.stdout && <pre className="stdout-pre">{result.stdout}</pre>}
          {result && result.ok && !result.stdout && (
            <p className="xs muted" style={{ margin: 0 }}>(Program completed with no printed output.)</p>
          )}
          {err && (
            <div className="stack-sm">
              {/* Raw CPython 3.14 traceback ALWAYS shown first (PRD §2.5) */}
              <pre
                className="traceback-pre"
                onClick={onJumpToLine}
                title="Click to jump to error line"
              >
                {err.traceback}
              </pre>

              {friendly && stage === 1 && (
                <div className="lab-callout" style={{ margin: 0, padding: '8px 10px' }}>
                  <div className="flex-between" style={{ marginBottom: 2 }}>
                    <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
                      Stage 1 · Novice Translation ({err.type} mastery {Math.round(mastery * 100)}%)
                    </span>
                  </div>
                  <p className="xs" style={{ margin: 0 }}>
                    {friendly.summary} {friendly.action}
                  </p>
                </div>
              )}

              {friendly && stage === 2 && (
                <div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setExpandedHint((v) => !v)}
                  >
                    {expandedHint ? 'Hide Translation' : 'Translate Traceback (Stage 2 Fading)'}
                  </button>
                  {expandedHint && (
                    <div className="lab-callout" style={{ margin: '6px 0 0', padding: '8px 10px' }}>
                      <p className="xs" style={{ margin: 0 }}>
                        {friendly.summary} {friendly.action}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {stage === 3 && (
                <div className="xs muted">
                  Stage 3 · Fluent Debugging ({Math.round(mastery * 100)}% mastery): raw CPython traceback shown directly. Use Whyline to inspect provenance.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'stdin' && (
        <div className="stack-sm">
          <label htmlFor="stdin-queue" className="xs muted">
            Lines supplied sequentially to <code>input()</code> calls (one per line):
          </label>
          <textarea
            id="stdin-queue"
            rows={3}
            className="field-textarea field-textarea-mono"
            value={stdinText}
            onChange={(e) => onChangeStdin(e.target.value)}
            placeholder="45&#10;10"
          />
        </div>
      )}

      {tab === 'files' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {Object.entries(MOUNTED_DATASETS).map(([name, content]) => (
            <span key={name} className="badge mono tnum" title={`${content.length} chars mounted at /data/${name}`}>
              {name} ({content.split('\n').length}L)
            </span>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}
