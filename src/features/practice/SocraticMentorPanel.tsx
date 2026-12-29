import { useState } from 'react';
import { generateSocraticReply, type SocraticResponse } from '../../services/socraticGuide';
import { useStudioStore } from '../../store/useStudioStore';
import type { ExecutionResult } from '../../types/schema';
import { CheckIcon, LockIcon, UnlockIcon } from '../../components/Icons';

interface Props {
  workspaceKey: string;
  chapterId: number;
  code: string;
  referenceSolution: string;
  lastResult: ExecutionResult | null;
}

/**
 * Guardrailed Socratic Mentor ("PyLens Guide", PRD §2.6).
 * Opt-in, Mandatory Effort Gate, chapter-scoped rules (<350 tok), AST Leak Firewall.
 */
export function SocraticMentorPanel({
  workspaceKey,
  chapterId,
  code,
  referenceSolution,
  lastResult,
}: Props) {
  const effort = useStudioStore((s) => s.effortGate[workspaceKey]) ?? {
    ranCode: false,
    ranQa: false,
    hypothesis: '',
  };
  const recordEffort = useStudioStore((s) => s.recordEffort);

  const [hypInput, setHypInput] = useState(effort.hypothesis);
  const [turns, setTurns] = useState<Array<{ user?: string; reply: SocraticResponse }>>([]);

  const unlocked = effort.ranCode || effort.ranQa || effort.hypothesis.trim().length >= 8;

  const askGuide = () => {
    const reply = generateSocraticReply({
      chapterId,
      code,
      hypothesis: hypInput,
      lastResult,
      referenceSolution,
    });
    setTurns((prev) => [...prev, { user: hypInput || 'Why is my code behaving this way?', reply }]);
  };

  return (
    <div style={{ padding: 14 }} className="stack-md">
      <div className="flex-between flex-wrap">
        <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
          PyLens Guide (Socratic · Opt-In)
        </span>
        <span className={`badge ${unlocked ? 'badge-pass' : 'badge-warn'}`}>
          {unlocked ? <UnlockIcon size={11} /> : <LockIcon size={11} />}
          <span>{unlocked ? 'Effort Gate Unlocked' : 'Effort Gate Locked'}</span>
        </span>
      </div>

      <p className="xs muted" style={{ margin: 0 }}>
        Local deterministic Socratic engine scoped strictly to Chapters 1–{chapterId} (no external LLM calls; solution-leak firewall active).
      </p>

      {!unlocked && (
        <div className="lab-callout" style={{ margin: 0 }}>
          <strong className="small">Mandatory Effort Gate</strong>
          <p className="xs secondary" style={{ margin: '4px 0 8px' }}>
            Unlock the guide by (1) running code at least once, (2) running the QA suite, or (3) writing a one-sentence hypothesis stating what you expected to happen.
          </p>
          <label htmlFor="hyp-input" className="field-label">
            One-sentence hypothesis
          </label>
          <textarea
            id="hyp-input"
            rows={2}
            className="field-textarea"
            placeholder="I expected the loop to stop at 40, but it kept adding..."
            value={hypInput}
            onChange={(e) => setHypInput(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-sm btn-primary"
            style={{ marginTop: 8 }}
            disabled={hypInput.trim().length < 8}
            onClick={() => recordEffort(workspaceKey, { hypothesis: hypInput.trim() })}
          >
            Submit Hypothesis &amp; Unlock
          </button>
        </div>
      )}

      {unlocked && (
        <div className="stack-md">
          <div>
            <label htmlFor="hyp-ask" className="field-label">
              What did you expect to happen?
            </label>
            <textarea
              id="hyp-ask"
              rows={2}
              className="field-textarea"
              placeholder="Optional: describe your hypothesis or specific line..."
              value={hypInput}
              onChange={(e) => setHypInput(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ marginTop: 8 }}
              onClick={askGuide}
            >
              Ask One Socratic Question
            </button>
          </div>

          <div className="stack-sm">
            {turns.map((t, i) => (
              <div key={i} className="lab-callout" style={{ margin: 0 }}>
                <div className="flex-between flex-wrap" style={{ marginBottom: 6 }}>
                  <span className="xs muted">{t.reply.scopeBadge}</span>
                  <span className="badge badge-pass">
                    <CheckIcon size={11} />
                    <span>AST Firewall: {t.reply.firewallStatus}</span>
                  </span>
                </div>
                <p className="small" style={{ margin: 0, lineHeight: 1.5 }}>
                  {t.reply.question}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
