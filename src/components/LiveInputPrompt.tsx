import { useEffect, useRef, useState } from 'react';
import { INPUT_MAX_BYTES, pyodideClient, type LiveInputRequest } from '../runtime/pyodideClient';

/**
 * Authoritative single-copy inline terminal prompt for Python `input()`.
 *
 * Guarantees:
 * - Renders `stdoutBeforePrompt` strictly ONCE above the active prompt (no double prompts).
 * - Preserves empty strings (`""`), spaces, and Unicode raw without frontend type conversion.
 * - Rejects duplicate rapid submissions and binds every reply to `(executionId, requestId)`.
 * - Exposes a distinct `Send EOF` control (`EOFError`) separate from empty string and Stop.
 */
export function LiveInputPrompt() {
  const [req, setReq] = useState<LiveInputRequest | null>(null);
  const [val, setVal] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => pyodideClient.subscribeInput((next) => {
    setReq(next);
    setSubmitting(false);
    if (next) setVal('');
  }), []);

  useEffect(() => {
    if (req) inputRef.current?.focus();
  }, [req]);

  if (!req) return null;

  const byteLen = new TextEncoder().encode(val).byteLength;
  const overLimit = byteLen > INPUT_MAX_BYTES;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || overLimit) return;
    setSubmitting(true);
    const ok = pyodideClient.submitInput(val, req.executionId, req.requestId);
    if (!ok) setSubmitting(false);
    else setVal('');
  };

  const triggerEof = () => {
    if (submitting) return;
    setSubmitting(true);
    const ok = pyodideClient.sendEof(req.executionId, req.requestId);
    if (!ok) setSubmitting(false);
  };

  return (
    <div
      style={{
        border: '1px solid var(--accent-cobalt-border)',
        borderLeft: '3px solid var(--accent-cobalt)',
        borderRadius: 'var(--radius-xs)',
        background: 'var(--accent-cobalt-soft)',
        padding: '10px 12px',
        marginBottom: 8,
      }}
      role="region"
      aria-live="polite"
      aria-label="Interactive Python input prompt"
    >
      <div className="flex-between flex-wrap" style={{ marginBottom: 6, gap: 6 }}>
        <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
          Waiting for input{req.line ? ` · Line ${req.line}` : ''} · #{req.sequence}
        </span>
        <span className="mono xs muted">{req.requestId}</span>
      </div>

      {req.stdoutBeforePrompt && (
        <pre
          className="stdout-pre xs"
          style={{
            marginBottom: 8,
            paddingBottom: 6,
            borderBottom: '1px solid var(--hairline)',
            color: 'var(--ink-secondary)',
          }}
        >
          {req.stdoutBeforePrompt}
        </pre>
      )}

      <form onSubmit={submit} className="flex-row flex-wrap" style={{ gap: 8 }}>
        <label
          htmlFor={`live-py-input-${req.requestId}`}
          className="mono small"
          style={{ fontWeight: 600, color: 'var(--ink-primary)', whiteSpace: 'pre-wrap' }}
        >
          {req.prompt || '>'}
        </label>
        <input
          id={`live-py-input-${req.requestId}`}
          ref={inputRef}
          type="text"
          disabled={submitting}
          className="field-input mono"
          style={{ flex: '1 1 180px', height: 32, padding: '4px 10px' }}
          placeholder="Type response (Enter to submit; empty allowed)…"
          value={val}
          onChange={(e) => setVal(e.target.value)}
        />
        <button type="submit" disabled={submitting || overLimit} className="btn btn-primary btn-sm">
          {submitting ? 'Sending…' : 'Submit'}
        </button>
        <button
          type="button"
          disabled={submitting}
          className="btn btn-sm btn-ghost"
          onClick={triggerEof}
          title="Send End-of-File (raises EOFError in Python)"
        >
          Send EOF
        </button>
      </form>

      {overLimit && (
        <p className="xs" style={{ margin: '6px 0 0', color: 'var(--status-error)' }}>
          Input exceeds {INPUT_MAX_BYTES.toLocaleString()} UTF-8 bytes ({byteLen.toLocaleString()} bytes).
        </p>
      )}
    </div>
  );
}
