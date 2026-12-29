import type { ExecutionResult, RetreatSnapshot } from '../../types/schema';
import {
  AlertIcon,
  LoopNextIcon,
  PauseIcon,
  PlayIcon,
  StepBackIcon,
  StepForwardIcon,
} from '../../components/Icons';

interface Props {
  result: ExecutionResult | null;
  stepIdx: number;
  playing: boolean;
  onChangeStep: (idx: number) => void;
  onTogglePlay: () => void;
  onNextLoop: () => void;
  onJumpException: () => void;
  snapshots: RetreatSnapshot[];
  onRestoreSnapshot: (snap: RetreatSnapshot) => void;
  ruminatePrompt: string | null;
  onDismissRuminate: () => void;
}

export function TransportScrubber({
  result,
  stepIdx,
  playing,
  onChangeStep,
  onTogglePlay,
  onNextLoop,
  onJumpException,
  snapshots,
  onRestoreSnapshot,
  ruminatePrompt,
  onDismissRuminate,
}: Props) {
  const total = result?.steps.length ?? 0;
  const maxIdx = Math.max(0, total - 1);
  const currentStep = result?.steps[stepIdx] ?? null;
  const hasExceptionStep = result?.steps.some((s) => s.exception != null) ?? false;

  return (
    <div style={{ flexShrink: 0 }}>
      {/* Anti-Random-Walk Ruminate Prompt (PRD §2.5) */}
      {ruminatePrompt && (
        <div
          className="lab-callout lab-callout-warn flex-between"
          role="status"
          style={{ margin: 0, borderLeftWidth: 3, borderRight: 0, borderBottom: 0, padding: '7px 12px' }}
        >
          <span className="xs">{ruminatePrompt}</span>
          <button type="button" className="btn btn-sm" onClick={onDismissRuminate}>
            Dismiss
          </button>
        </div>
      )}

      {/* Retreat Snapshot Rail (Four R's Flight Recorder, PRD §2.5) */}
      <div className="retreat-rail" aria-label="Retreat Snapshot Rail">
        <span className="eyebrow" style={{ flexShrink: 0 }}>Retreat Rail</span>
        {snapshots.length === 0 ? (
          <span className="xs muted">Green checkpoint dots appear here after every valid run.</span>
        ) : (
          snapshots.map((snap) => (
            <button
              key={snap.id}
              type="button"
              className="retreat-dot"
              data-green={snap.isGreen}
              onClick={() => onRestoreSnapshot(snap)}
              title={`${snap.isGreen ? 'Passing' : 'Error'} checkpoint: ${snap.label} — click to restore non-destructively`}
              aria-label={`Restore ${snap.isGreen ? 'passing' : 'error'} snapshot ${snap.label}`}
            />
          ))
        )}
      </div>

      {/* Anchored Execution Scrubber Bar */}
      <div className="transport-bar">
        <button
          type="button"
          className="btn btn-sm btn-icon-sm"
          onClick={() => onChangeStep(Math.max(0, stepIdx - 1))}
          disabled={total === 0 || stepIdx === 0}
          aria-label="Step Back (Left Arrow)"
          title="Step Back (←)"
        >
          <StepBackIcon size={13} />
        </button>

        <button
          type="button"
          className="btn btn-sm btn-icon-sm"
          onClick={onTogglePlay}
          disabled={total === 0}
          aria-label={playing ? 'Pause playback (Space)' : 'Play execution trace (Space)'}
          title="Play/Pause (Space)"
        >
          {playing ? <PauseIcon size={13} /> : <PlayIcon size={13} />}
        </button>

        <button
          type="button"
          className="btn btn-sm btn-icon-sm"
          onClick={() => onChangeStep(Math.min(maxIdx, stepIdx + 1))}
          disabled={total === 0 || stepIdx >= maxIdx}
          aria-label="Step Forward (Right Arrow)"
          title="Step Forward (→)"
        >
          <StepForwardIcon size={13} />
        </button>

        <button
          type="button"
          className="btn btn-sm btn-icon-sm"
          onClick={onNextLoop}
          disabled={total === 0}
          aria-label="Jump to next loop iteration"
          title="Next Loop Iteration"
        >
          <LoopNextIcon size={13} />
        </button>

        {hasExceptionStep && (
          <button
            type="button"
            className="btn btn-sm btn-icon-sm btn-danger"
            onClick={onJumpException}
            aria-label="Jump to exception step"
            title="Jump to Exception"
          >
            <AlertIcon size={13} />
          </button>
        )}

        <input
          type="range"
          role="slider"
          aria-label="Execution trace step scrubber"
          aria-valuemin={0}
          aria-valuemax={maxIdx}
          aria-valuenow={stepIdx}
          aria-valuetext={
            currentStep
              ? `Step ${stepIdx + 1} of ${total}, line ${currentStep.line}`
              : 'No trace loaded'
          }
          min={0}
          max={maxIdx}
          value={Math.min(stepIdx, maxIdx)}
          disabled={total === 0}
          onChange={(e) => onChangeStep(Number(e.target.value))}
          className="scrubber-range"
        />

        <span className="mono xs tnum muted" style={{ flexShrink: 0 }}>
          {total > 0 ? `Step ${stepIdx + 1} / ${total}` : 'Step 0 / 0'}
          {currentStep ? ` · L${currentStep.line}` : ''}
        </span>
      </div>
    </div>
  );
}
