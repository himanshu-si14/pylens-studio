import { useEffect, useRef, useState } from 'react';
import { pyodideClient, type LiveInputRequest } from '../runtime/pyodideClient';

/**
 * Real synchronous terminal prompt shown when CPython 3.14 pauses at input()
 * inside the Pyodide Web Worker via SharedArrayBuffer + Atomics.wait().
 */
export function LiveInputPrompt() {
  const [req, setReq] = useState<LiveInputRequest | null>(null);
  const [val, setVal] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => pyodideClient.subscribeInput((next) => {
    setReq(next);
    if (next) setVal('');
  }), []);

  useEffect(() => {
    if (req) inputRef.current?.focus();
  }, [req]);

  if (!req) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    pyodideClient.submitInput(val);
    setVal('');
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
      aria-label="Python input() prompt"
    >
      {req.stdoutSoFar && (
        <pre
          className="stdout-pre xs"
          style={{
            marginBottom: 8,
            paddingBottom: 6,
            borderBottom: '1px solid var(--hairline)',
            color: 'var(--ink-secondary)',
          }}
        >
          {req.stdoutSoFar}
        </pre>
      )}
      <form onSubmit={submit} className="flex-row flex-wrap" style={{ gap: 8 }}>
        <label htmlFor="live-py-input" className="mono small" style={{ fontWeight: 600, color: 'var(--accent-cobalt)' }}>
          {req.prompt || 'input() >'}
        </label>
        <input
          id="live-py-input"
          ref={inputRef}
          type="text"
          className="field-input mono"
          style={{ flex: '1 1 160px', height: 32, padding: '4px 10px' }}
          placeholder="Type value and press Enter…"
          value={val}
          onChange={(e) => setVal(e.target.value)}
        />
        <button type="submit" className="btn btn-primary btn-sm">
          Enter
        </button>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => pyodideClient.cancelInput()}>
          Cancel
        </button>
      </form>
    </div>
  );
}
