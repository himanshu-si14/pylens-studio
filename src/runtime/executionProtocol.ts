/**
 * Typed Interactive Execution & Stdin Communication Protocol (pure TypeScript).
 *
 * Shared by the Pyodide Web Worker bridge, React console UI, and Node unit tests.
 * Guarantees:
 * - Every execution has a unique `executionId`.
 * - Every input prompt has a unique `requestId` (`input-001`, ...) and monotonic `sequence`.
 * - Stale responses, duplicate submissions, and cross-session leaks are rejected strictly.
 * - Distinct empty-string input (`""`) vs EOF (`stdin-eof`) vs cancellation (`execution-stop`).
 */

export type ExecutionLifecycle =
  | 'IDLE'
  | 'INITIALIZING'
  | 'RUNNING'
  | 'WAITING_FOR_INPUT'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'TIMED_OUT';

export interface StdinRequestEvent {
  type: 'stdin-request';
  executionId: string;
  requestId: string;
  prompt: string;
  stdoutBeforePrompt: string;
  line: number | null;
  sequence: number;
}

export interface StdinResponseCommand {
  type: 'stdin-response';
  executionId: string;
  requestId: string;
  value: string;
}

export interface StdinEofCommand {
  type: 'stdin-eof';
  executionId: string;
  requestId: string;
}

export interface ExecutionStopCommand {
  type: 'execution-stop';
  executionId: string;
}

export type RuntimeEvent =
  | { type: 'execution-initializing'; detail: string }
  | { type: 'execution-ready'; pythonVersion?: string }
  | { type: 'execution-started'; executionId: string }
  | { type: 'stdout'; executionId: string; text: string }
  | { type: 'stderr'; executionId: string; text: string }
  | StdinRequestEvent
  | { type: 'stdin-accepted'; executionId: string; requestId: string }
  | { type: 'execution-completed'; executionId: string }
  | { type: 'execution-failed'; executionId: string; error: string }
  | { type: 'execution-cancelled'; executionId: string }
  | { type: 'execution-timeout'; executionId: string; detail: string };

export interface ExecutionSessionState {
  lifecycle: ExecutionLifecycle;
  executionId: string | null;
  activeInput: StdinRequestEvent | null;
  submittedRequestIds: Record<string, true>;
  inputSequence: number;
  lastError: string | null;
}

export const INITIAL_SESSION_STATE: ExecutionSessionState = {
  lifecycle: 'IDLE',
  executionId: null,
  activeInput: null,
  submittedRequestIds: {},
  inputSequence: 0,
  lastError: null,
};

export function createExecutionId(seq: number): string {
  return `exec-${seq}-${Date.now().toString(36)}`;
}

export function createInputRequestId(sequence: number): string {
  return `input-${String(sequence).padStart(3, '0')}`;
}

export function canAcceptStdinResponse(
  state: ExecutionSessionState,
  cmd: StdinResponseCommand | StdinEofCommand
): { ok: true } | { ok: false; reason: string } {
  if (state.lifecycle !== 'WAITING_FOR_INPUT' || !state.activeInput) {
    return { ok: false, reason: 'Execution is not waiting for input.' };
  }
  if (!state.executionId || cmd.executionId !== state.executionId) {
    return { ok: false, reason: 'Stale executionId rejected.' };
  }
  if (cmd.requestId !== state.activeInput.requestId) {
    return { ok: false, reason: 'Stale or mismatched requestId rejected.' };
  }
  if (state.submittedRequestIds[cmd.requestId]) {
    return { ok: false, reason: 'Duplicate input submission rejected.' };
  }
  return { ok: true };
}

/**
 * Pure state machine reducer enforcing valid lifecycle transitions and session isolation.
 */
export function transitionExecutionState(
  state: ExecutionSessionState,
  event: RuntimeEvent
): ExecutionSessionState {
  switch (event.type) {
    case 'execution-initializing':
      return { ...state, lifecycle: 'INITIALIZING', activeInput: null, lastError: null };

    case 'execution-ready':
      if (state.lifecycle === 'RUNNING' || state.lifecycle === 'WAITING_FOR_INPUT') return state;
      return { ...state, lifecycle: 'IDLE', activeInput: null };

    case 'execution-started':
      return {
        lifecycle: 'RUNNING',
        executionId: event.executionId,
        activeInput: null,
        submittedRequestIds: {},
        inputSequence: 0,
        lastError: null,
      };

    case 'stdin-request':
      if (!state.executionId || event.executionId !== state.executionId) return state;
      if (state.lifecycle !== 'RUNNING' && state.lifecycle !== 'WAITING_FOR_INPUT') return state;
      if (state.submittedRequestIds[event.requestId]) return state;
      return {
        ...state,
        lifecycle: 'WAITING_FOR_INPUT',
        activeInput: event,
        inputSequence: Math.max(state.inputSequence, event.sequence),
      };

    case 'stdin-accepted':
      if (!state.executionId || event.executionId !== state.executionId) return state;
      if (!state.activeInput || state.activeInput.requestId !== event.requestId) return state;
      return {
        ...state,
        lifecycle: 'RUNNING',
        activeInput: null,
        submittedRequestIds: {
          ...state.submittedRequestIds,
          [event.requestId]: true,
        },
      };

    case 'execution-completed':
      if (state.executionId !== event.executionId) return state;
      return { ...state, lifecycle: 'COMPLETED', activeInput: null, lastError: null };

    case 'execution-failed':
      if (state.executionId !== event.executionId) return state;
      return { ...state, lifecycle: 'FAILED', activeInput: null, lastError: event.error };

    case 'execution-cancelled':
      if (state.executionId !== event.executionId) return state;
      return { ...state, lifecycle: 'CANCELLED', activeInput: null, lastError: null };

    case 'execution-timeout':
      if (state.executionId !== event.executionId) return state;
      return { ...state, lifecycle: 'TIMED_OUT', activeInput: null, lastError: event.detail };

    case 'stdout':
    case 'stderr':
      return state;
  }
}

/**
 * Truncate UTF-8 encoding cleanly at a codepoint boundary without emitting partial bytes.
 */
export function encodeUtf8Bounded(text: string, maxBytes: number): { bytes: Uint8Array; truncated: boolean } {
  const encoder = new TextEncoder();
  const full = encoder.encode(text);
  if (full.byteLength <= maxBytes) return { bytes: full, truncated: false };
  let end = maxBytes;
  // Walk back over UTF-8 continuation bytes (10xxxxxx)
  while (end > 0 && (full[end] & 0b1100_0000) === 0b1000_0000) {
    end -= 1;
  }
  return { bytes: full.subarray(0, end), truncated: true };
}
