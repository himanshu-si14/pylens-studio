import { useEffect, useState } from 'react';
import { apiClient, type TutorReply, type TutorStatusInfo } from '../../services/apiClient';
import type { ExecutionResult, TraceStep } from '../../types/schema';
import { AlertIcon, CheckIcon, LockIcon } from '../../components/Icons';

interface Props {
  code: string;
  selectedCode: string;
  executionStatus: string;
  lastResult: ExecutionResult | null;
  currentStep: TraceStep | null;
  onApplySuggestedCode: (nextCode: string) => void;
}

const FALLBACK_MODES = [
  { id: 'explain-code', label: 'Explain Code' },
  { id: 'explain-selection', label: 'Explain Selected Lines' },
  { id: 'explain-variable', label: 'Explain Current Variable' },
  { id: 'explain-error', label: 'Explain Error' },
  { id: 'find-bug', label: 'Find the Bug' },
  { id: 'suggest-improvement', label: 'Suggest Improvement' },
  { id: 'generate-example', label: 'Generate Example' },
  { id: 'step-by-step', label: 'Explain Step by Step' },
  { id: 'practice-questions', label: 'Generate Practice Questions' },
  { id: 'compare-solutions', label: 'Compare Two Solutions' },
];

export function AiTutorPanel({
  code,
  selectedCode,
  executionStatus,
  lastResult,
  currentStep,
  onApplySuggestedCode,
}: Props) {
  const [status, setStatus] = useState<TutorStatusInfo | null>(null);
  const [mode, setMode] = useState('explain-code');
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [question, setQuestion] = useState('');
  const [compareCode, setCompareCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState<TutorReply | null>(null);
  const [dismissedDiff, setDismissedDiff] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient
      .tutorStatus()
      .then((s) => {
        if (active) setStatus(s);
      })
      .catch(() => {
        if (active) {
          setStatus({
            configured: false,
            provider: null,
            model: null,
            modes: FALLBACK_MODES,
            requiredEnvVars: ['GEMINI_API_KEY', 'OPENAI_API_KEY', 'ANTHROPIC_API_KEY'],
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const ask = async () => {
    setLoading(true);
    setError(null);
    setDismissedDiff(false);
    try {
      const vars =
        currentStep?.frames.flatMap((f) =>
          f.locals.map((l) => ({ scope: f.name, name: l.name, type: l.typeName, value: l.valueRepr }))
        ) ?? [];
      const stack = currentStep?.frames.map((f) => `${f.name}:${f.line}`) ?? [];
      const res = await apiClient.askTutor({
        mode,
        level,
        code,
        selectedCode: selectedCode || undefined,
        compareCode: mode === 'compare-solutions' ? compareCode : undefined,
        question: question.trim() || undefined,
        executionStatus,
        currentLine: currentStep?.line ?? lastResult?.error?.line ?? null,
        stdout: lastResult?.stdout?.slice(0, 4000) || undefined,
        traceback: lastResult?.error?.traceback?.slice(0, 4000) || undefined,
        variableSnapshot: vars.slice(0, 40),
        callStack: stack.slice(0, 20),
      });
      setReply(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI Tutor request failed.');
    } finally {
      setLoading(false);
    }
  };

  const modes = status?.modes?.length ? status.modes : FALLBACK_MODES;
  const configured = Boolean(status?.configured);

  return (
    <div style={{ padding: 14 }} className="stack-md">
      <div className="flex-between flex-wrap">
        <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
          AI Python Tutor (Server Proxy)
        </span>
        <span className={`badge ${configured ? 'badge-pass' : 'badge-warn'}`}>
          {configured ? <CheckIcon size={11} /> : <LockIcon size={11} />}
          <span>{configured ? `${status!.provider} · ${status!.model}` : 'Setup Required'}</span>
        </span>
      </div>

      {!configured && (
        <div className="lab-callout lab-callout-warn" style={{ margin: 0 }}>
          <div className="flex-row small" style={{ fontWeight: 600 }}>
            <AlertIcon size={14} />
            <span>No AI Provider Key Configured</span>
          </div>
          <p className="xs secondary" style={{ margin: '4px 0 0', lineHeight: 1.5 }}>
            PyLens Studio never returns hardcoded or fake AI replies. To enable live AI tutoring, set one of these server environment variables and restart the API:
            {' '}
            <code>GEMINI_API_KEY</code>, <code>OPENAI_API_KEY</code>, or <code>ANTHROPIC_API_KEY</code>.
            In the meantime, switch to the local deterministic <strong>Guide</strong> tab for chapter-scoped Socratic hints.
          </p>
        </div>
      )}

      <div className="stack-sm">
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: 8 }}>
          <div>
            <label htmlFor="tutor-mode" className="field-label">Mode</label>
            <select
              id="tutor-mode"
              className="field-select"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
            >
              {modes.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="tutor-level" className="field-label">Level</label>
            <select
              id="tutor-level"
              className="field-select"
              value={level}
              onChange={(e) => setLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
        </div>

        {selectedCode && (
          <div className="xs muted" style={{ background: 'var(--bg-sunken)', padding: '6px 8px', border: '1px solid var(--hairline)' }}>
            Selected context attached ({selectedCode.split('\n').length} line(s)).
          </div>
        )}

        {mode === 'compare-solutions' && (
          <div>
            <label htmlFor="tutor-compare" className="field-label">Second Solution to Compare</label>
            <textarea
              id="tutor-compare"
              rows={4}
              className="field-textarea field-textarea-mono"
              value={compareCode}
              onChange={(e) => setCompareCode(e.target.value)}
              placeholder="Paste alternative Python implementation..."
            />
          </div>
        )}

        <div>
          <label htmlFor="tutor-q" className="field-label">Optional Question</label>
          <textarea
            id="tutor-q"
            rows={2}
            className="field-textarea"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., Why did the loop skip the last element?"
          />
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={!configured || loading}
          onClick={ask}
        >
          {loading ? 'Thinking…' : 'Ask AI Tutor'}
        </button>
      </div>

      {error && (
        <div className="lab-callout lab-callout-error xs" role="alert" style={{ margin: 0 }}>
          {error}
        </div>
      )}

      {reply && (
        <article className="stack-sm" style={{ border: '1px solid var(--hairline-strong)', background: 'var(--bg-surface)', padding: 12, borderRadius: 'var(--radius-sm)' }}>
          <div className="flex-between flex-wrap">
            <strong className="small">{reply.summary}</strong>
            <span className="mono xs muted">{reply.provider} · {reply.model}</span>
          </div>
          <p className="small secondary" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
            {reply.explanation}
          </p>
          {reply.steps.length > 0 && (
            <ol className="xs secondary" style={{ margin: 0, paddingLeft: 18 }}>
              {reply.steps.map((s, i) => (
                <li key={i} style={{ marginBottom: 3 }}>{s}</li>
              ))}
            </ol>
          )}
          {reply.suggestedCode && !dismissedDiff && (
            <div style={{ borderTop: '1px solid var(--hairline)', paddingTop: 10 }} className="stack-sm">
              <div className="flex-between flex-wrap">
                <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
                  Proposed Code Change (Review Before Applying)
                </span>
                <div className="flex-row">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onApplySuggestedCode(reply.suggestedCode!)}
                  >
                    Apply Suggestion
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => setDismissedDiff(true)}
                  >
                    Dismiss
                  </button>
                </div>
              </div>
              <pre className="mono xs" style={{ margin: 0, padding: 8, background: 'var(--bg-diff-insert)', border: '1px solid var(--hairline)', overflowX: 'auto' }}>
                {reply.suggestedCode}
              </pre>
            </div>
          )}
        </article>
      )}
    </div>
  );
}
