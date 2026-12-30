import { MOUNTED_DATASETS } from '../data/datasets';
import type {
  ExamplarMutant,
  ExecutionResult,
  FlowchartResult,
  QaRunResult,
  QaTestCase,
} from '../types/schema';
import {
  INITIAL_SESSION_STATE,
  canAcceptStdinResponse,
  createExecutionId,
  encodeUtf8Bounded,
  transitionExecutionState,
  type ExecutionSessionState,
  type StdinRequestEvent,
} from './executionProtocol';

export type RuntimeState =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'running'
  | 'awaiting_input'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'timed_out'
  | 'error';

export interface RuntimeStatus {
  state: RuntimeState;
  detail: string;
  pythonVersion?: string;
  crossOriginIsolated: boolean;
}

export type LiveInputRequest = StdinRequestEvent;

type StatusListener = (status: RuntimeStatus) => void;
type InputListener = (req: LiveInputRequest | null) => void;

const DEFAULT_RUN_TIMEOUT_MS = 15_000;
export const INPUT_MAX_BYTES = 16_384;

const SIG_VALUE = 1;
const SIG_CANCEL = 2;
const SIG_EOF = 3;

class PyodideClient {
  private worker: Worker | null = null;
  private status: RuntimeStatus = {
    state: 'idle',
    detail: 'Click Run or open Workbench to boot Pyodide 314',
    crossOriginIsolated: typeof self !== 'undefined' && Boolean(self.crossOriginIsolated),
  };
  private session: ExecutionSessionState = INITIAL_SESSION_STATE;
  private listeners = new Set<StatusListener>();
  private inputListeners = new Set<InputListener>();
  private reqSeq = 1;
  private inFlight = 0;
  private pending = new Map<
    number,
    {
      executionId?: string;
      resolve: (val: unknown) => void;
      reject: (err: Error) => void;
      timer?: number;
      timeoutMs?: number;
    }
  >();
  private pendingFiles = new Map<string, string>();
  private interruptArray: Uint8Array | null = null;
  private interruptBuffer: SharedArrayBuffer | null = null;
  private inputCtrlBuffer: SharedArrayBuffer | null = null;
  private inputCtrlArray: Int32Array | null = null;
  private inputDataBuffer: SharedArrayBuffer | null = null;
  private inputDataArray: Uint8Array | null = null;
  private readyPromise: Promise<void> | null = null;
  private readyResolve: (() => void) | null = null;
  private readyReject: ((err: Error) => void) | null = null;
  private workerReady = false;

  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => this.listeners.delete(listener);
  }

  subscribeInput(listener: InputListener): () => void {
    this.inputListeners.add(listener);
    listener(this.session.activeInput);
    return () => this.inputListeners.delete(listener);
  }

  getStatus(): RuntimeStatus {
    return this.status;
  }

  getSessionState(): ExecutionSessionState {
    return this.session;
  }

  private setStatus(partial: Partial<RuntimeStatus>) {
    this.status = { ...this.status, ...partial };
    for (const l of this.listeners) l(this.status);
  }

  private emitInput(req: LiveInputRequest | null) {
    for (const l of this.inputListeners) l(req);
  }

  private armRunTimer(requestId: number) {
    const entry = this.pending.get(requestId);
    if (!entry || !entry.timeoutMs) return;
    if (entry.timer) clearTimeout(entry.timer);
    entry.timer = window.setTimeout(() => {
      if (!this.pending.has(requestId)) return;
      if (entry.executionId) {
        this.session = transitionExecutionState(this.session, {
          type: 'execution-timeout',
          executionId: entry.executionId,
          detail: `Execution timed out after ${Math.round(entry.timeoutMs! / 1000)}s.`,
        });
      }
      this.resetWorker('timed_out', `Execution timed out after ${Math.round(entry.timeoutMs! / 1000)}s.`);
    }, entry.timeoutMs);
  }

  private pauseAllRunTimers() {
    for (const [, p] of this.pending) {
      if (p.timer) {
        clearTimeout(p.timer);
        p.timer = undefined;
      }
    }
  }

  private findNumericRequestForExecution(executionId: string): number | null {
    for (const [id, entry] of this.pending.entries()) {
      if (entry.executionId === executionId) return id;
    }
    return null;
  }

  /**
   * Submit a raw string value to the active matching stdin request.
   * Rejects stale executionIds, mismatched requestIds, and duplicate submissions.
   */
  submitInput(value: string, targetExecutionId?: string, targetRequestId?: string): boolean {
    const active = this.session.activeInput;
    if (!this.inputCtrlArray || !this.inputDataArray || !active) return false;
    const executionId = targetExecutionId ?? active.executionId;
    const requestId = targetRequestId ?? active.requestId;

    const check = canAcceptStdinResponse(this.session, {
      type: 'stdin-response',
      executionId,
      requestId,
      value,
    });
    if (!check.ok) return false;

    const { bytes } = encodeUtf8Bounded(value, INPUT_MAX_BYTES);
    this.inputDataArray.fill(0);
    this.inputDataArray.set(bytes, 0);
    Atomics.store(this.inputCtrlArray, 1, bytes.byteLength);
    Atomics.store(this.inputCtrlArray, 0, SIG_VALUE);
    Atomics.notify(this.inputCtrlArray, 0, 1);

    this.session = transitionExecutionState(this.session, {
      type: 'stdin-accepted',
      executionId,
      requestId,
    });
    this.emitInput(null);
    this.setStatus({ state: 'running', detail: 'Processing input…' });

    const numericId = this.findNumericRequestForExecution(executionId);
    if (numericId !== null) this.armRunTimer(numericId);
    return true;
  }

  /**
   * Send a genuine EOF signal (`EOFError`) distinct from empty-string input (`""`).
   */
  sendEof(targetExecutionId?: string, targetRequestId?: string): boolean {
    const active = this.session.activeInput;
    if (!this.inputCtrlArray || !active) return false;
    const executionId = targetExecutionId ?? active.executionId;
    const requestId = targetRequestId ?? active.requestId;

    const check = canAcceptStdinResponse(this.session, {
      type: 'stdin-eof',
      executionId,
      requestId,
    });
    if (!check.ok) return false;

    Atomics.store(this.inputCtrlArray, 0, SIG_EOF);
    Atomics.notify(this.inputCtrlArray, 0, 1);

    this.session = transitionExecutionState(this.session, {
      type: 'stdin-accepted',
      executionId,
      requestId,
    });
    this.emitInput(null);
    this.setStatus({ state: 'running', detail: 'Sending EOF…' });

    const numericId = this.findNumericRequestForExecution(executionId);
    if (numericId !== null) this.armRunTimer(numericId);
    return true;
  }

  private rejectAllPending(reason: string) {
    this.session = { ...INITIAL_SESSION_STATE, lifecycle: 'IDLE' };
    this.emitInput(null);
    for (const [, p] of this.pending) {
      if (p.timer) clearTimeout(p.timer);
      p.reject(new Error(reason));
    }
    this.pending.clear();
    this.inFlight = 0;
  }

  private flushPendingFiles() {
    if (!this.worker || !this.workerReady || this.pendingFiles.size === 0) return;
    for (const [filename, content] of this.pendingFiles.entries()) {
      this.worker.postMessage({ type: 'write-file', filename, content });
    }
    this.pendingFiles.clear();
  }

  private spawnWorker() {
    if (this.worker) return;
    if (typeof SharedArrayBuffer !== 'undefined' && self.crossOriginIsolated) {
      this.interruptBuffer = new SharedArrayBuffer(1);
      this.interruptArray = new Uint8Array(this.interruptBuffer);
      this.inputCtrlBuffer = new SharedArrayBuffer(8); // 2 x Int32
      this.inputCtrlArray = new Int32Array(this.inputCtrlBuffer);
      this.inputDataBuffer = new SharedArrayBuffer(INPUT_MAX_BYTES);
      this.inputDataArray = new Uint8Array(this.inputDataBuffer);
    } else {
      this.interruptBuffer = null;
      this.interruptArray = null;
      this.inputCtrlBuffer = null;
      this.inputCtrlArray = null;
      this.inputDataBuffer = null;
      this.inputDataArray = null;
    }

    this.workerReady = false;
    this.readyPromise = new Promise<void>((res, rej) => {
      this.readyResolve = res;
      this.readyReject = rej;
    });

    const worker = new Worker(new URL('./pyodide.worker.ts', import.meta.url), {
      type: 'module',
    });

    worker.onmessage = (e) => {
      const msg = e.data;
      if (msg.type === 'status') {
        if (msg.state === 'loading') {
          this.session = transitionExecutionState(this.session, {
            type: 'execution-initializing',
            detail: msg.detail,
          });
        }
        this.setStatus({
          state: msg.state,
          detail: msg.detail,
          pythonVersion: msg.pythonVersion ?? this.status.pythonVersion,
        });
        if (msg.state === 'ready') {
          this.workerReady = true;
          this.session = transitionExecutionState(this.session, {
            type: 'execution-ready',
            pythonVersion: msg.pythonVersion,
          });
          this.flushPendingFiles();
          if (this.readyResolve) {
            this.readyResolve();
            this.readyResolve = null;
            this.readyReject = null;
          }
        } else if (msg.state === 'error' && this.readyReject) {
          this.readyReject(new Error(msg.detail || 'Pyodide failed to initialize'));
          this.readyResolve = null;
          this.readyReject = null;
        }
        return;
      }

      if (msg.type === 'stdin-request') {
        const ev: StdinRequestEvent = {
          type: 'stdin-request',
          executionId: String(msg.executionId ?? ''),
          requestId: String(msg.inputRequestId ?? ''),
          prompt: String(msg.prompt ?? ''),
          stdoutBeforePrompt: String(msg.stdoutBeforePrompt ?? ''),
          line: typeof msg.line === 'number' ? msg.line : null,
          sequence: Number(msg.sequence ?? 1),
        };
        const nextSession = transitionExecutionState(this.session, ev);
        if (nextSession === this.session) return; // Ignore stale worker input requests
        this.session = nextSession;
        // Pause compute watchdog strictly while waiting for human input
        this.pauseAllRunTimers();
        this.emitInput(ev);
        this.setStatus({ state: 'awaiting_input', detail: 'Waiting for input' });
        return;
      }

      if (msg.type === 'result' || msg.type === 'qa-result' || msg.type === 'flowchart-result') {
        const entry = this.pending.get(msg.requestId);
        if (!entry) return;
        if (entry.timer) clearTimeout(entry.timer);
        this.pending.delete(msg.requestId);
        this.inFlight = Math.max(0, this.inFlight - 1);

        if (msg.type === 'result' && entry.executionId && this.session.executionId === entry.executionId) {
          const okFlag = (msg.payload as { ok?: boolean } | null)?.ok;
          const errType = (msg.payload as { error?: { type?: string } } | null)?.error?.type;
          if (msg.error) {
            this.session = transitionExecutionState(this.session, {
              type: 'execution-failed',
              executionId: entry.executionId,
              error: msg.error,
            });
          } else if (errType === 'KeyboardInterrupt') {
            this.session = transitionExecutionState(this.session, {
              type: 'execution-cancelled',
              executionId: entry.executionId,
            });
          } else if (okFlag === false) {
            this.session = transitionExecutionState(this.session, {
              type: 'execution-failed',
              executionId: entry.executionId,
              error: errType ?? 'Error',
            });
          } else {
            this.session = transitionExecutionState(this.session, {
              type: 'execution-completed',
              executionId: entry.executionId,
            });
          }
          this.emitInput(null);
        }

        if (msg.error) {
          entry.reject(new Error(msg.error));
          if (this.inFlight === 0) {
            this.setStatus({ state: 'failed', detail: msg.error });
          }
        } else {
          entry.resolve(msg.payload);
          if (this.inFlight === 0) {
            const okFlag = (msg.payload as { ok?: boolean } | null)?.ok;
            const errType = (msg.payload as { error?: { type?: string } } | null)?.error?.type;
            this.setStatus({
              state:
                msg.type === 'result'
                  ? errType === 'KeyboardInterrupt'
                    ? 'cancelled'
                    : okFlag === false
                      ? 'failed'
                      : 'completed'
                  : 'ready',
              detail:
                msg.type === 'result'
                  ? errType === 'KeyboardInterrupt'
                    ? 'Execution cancelled'
                    : okFlag === false
                      ? 'Execution completed with errors'
                      : 'Execution completed'
                  : 'CPython 3.14 WASM Ready',
            });
          }
        }
      }
    };

    worker.onerror = (err) => {
      const message = err.message || 'Worker crashed unexpectedly.';
      this.workerReady = false;
      this.setStatus({ state: 'error', detail: message });
      if (this.readyReject) {
        this.readyReject(new Error(message));
        this.readyResolve = null;
        this.readyReject = null;
      }
      this.rejectAllPending(`Pyodide worker crashed: ${message}`);
    };

    this.worker = worker;
    worker.postMessage({
      type: 'init',
      datasets: MOUNTED_DATASETS,
      interruptBuffer: this.interruptBuffer ?? undefined,
      inputCtrlBuffer: this.inputCtrlBuffer ?? undefined,
      inputDataBuffer: this.inputDataBuffer ?? undefined,
    });
  }

  async ensureBooted(): Promise<void> {
    if (!this.worker) this.spawnWorker();
    if (this.workerReady) return;
    if (this.readyPromise) {
      await Promise.race([
        this.readyPromise,
        new Promise<void>((_, reject) =>
          setTimeout(() => reject(new Error('Pyodide boot timed out after 30s')), 30000)
        ),
      ]);
    }
  }

  warmup() {
    if (!this.worker) this.spawnWorker();
  }

  writeFile(filename: string, content: string) {
    if (!this.worker) this.spawnWorker();
    if (!this.workerReady) {
      this.pendingFiles.set(filename, content);
      return;
    }
    this.worker?.postMessage({ type: 'write-file', filename, content });
  }

  interrupt() {
    const execId = this.session.executionId;
    if (execId) {
      this.session = transitionExecutionState(this.session, {
        type: 'execution-cancelled',
        executionId: execId,
      });
    }
    this.emitInput(null);

    if (this.inputCtrlArray) {
      // Unblock Atomics.wait with SIG_CANCEL -> Python raises KeyboardInterrupt
      Atomics.store(this.inputCtrlArray, 0, SIG_CANCEL);
      Atomics.notify(this.inputCtrlArray, 0, 1);
    }
    if (this.interruptArray) {
      this.interruptArray[0] = 2;
      this.setStatus({ state: 'cancelled', detail: 'Execution cancelled.' });
      setTimeout(() => {
        if (this.interruptArray) this.interruptArray[0] = 0;
      }, 400);
    } else {
      this.resetWorker('cancelled', 'Execution cancelled — worker restarted.');
    }
  }

  resetWorker(nextState: RuntimeState = 'idle', detail = 'Worker reset. Ready to restart.') {
    this.rejectAllPending(detail);
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.workerReady = false;
    this.readyPromise = null;
    this.readyResolve = null;
    this.readyReject = null;
    this.setStatus({ state: nextState, detail });
    this.spawnWorker();
  }

  async runPython(
    code: string,
    stdinLines: string[] = [],
    enableAstRewrite = true,
    timeoutMs = DEFAULT_RUN_TIMEOUT_MS
  ): Promise<ExecutionResult> {
    await this.ensureBooted();
    if (!this.worker) throw new Error('Pyodide worker unavailable');
    if (this.interruptArray) this.interruptArray[0] = 0;
    if (this.inputCtrlArray) Atomics.store(this.inputCtrlArray, 0, 0);

    const requestId = this.reqSeq++;
    const executionId = createExecutionId(requestId);
    this.session = transitionExecutionState(this.session, {
      type: 'execution-started',
      executionId,
    });
    this.emitInput(null);

    this.inFlight += 1;
    this.setStatus({ state: 'running', detail: 'Running Python execution…' });

    const promise = new Promise<ExecutionResult>((resolve, reject) => {
      this.pending.set(requestId, {
        executionId,
        resolve: resolve as (v: unknown) => void,
        reject,
        timeoutMs,
      });
      this.armRunTimer(requestId);
    });

    this.worker.postMessage({
      type: 'run',
      requestId,
      executionId,
      code,
      stdinLines,
      enableAstRewrite,
    });

    return promise;
  }

  async buildFlowchart(code: string): Promise<FlowchartResult> {
    await this.ensureBooted();
    if (!this.worker) throw new Error('Pyodide worker unavailable');

    const requestId = this.reqSeq++;
    this.inFlight += 1;

    const promise = new Promise<FlowchartResult>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        const entry = this.pending.get(requestId);
        if (!entry) return;
        this.pending.delete(requestId);
        this.inFlight = Math.max(0, this.inFlight - 1);
        reject(new Error('Flowchart AST parse timed out.'));
      }, 8000);
      this.pending.set(requestId, {
        resolve: resolve as (v: unknown) => void,
        reject,
        timer,
      });
    });

    this.worker.postMessage({
      type: 'flowchart',
      requestId,
      code,
    });

    return promise;
  }

  async runQaSuite(
    assertions: QaTestCase[],
    functionName: string,
    wheatSource: string,
    chaffs: ExamplarMutant[]
  ): Promise<QaRunResult> {
    await this.ensureBooted();
    if (!this.worker) throw new Error('Pyodide worker unavailable');

    const requestId = this.reqSeq++;
    this.inFlight += 1;
    const promise = new Promise<QaRunResult>((resolve, reject) => {
      this.pending.set(requestId, {
        resolve: resolve as (v: unknown) => void,
        reject,
        timeoutMs: DEFAULT_RUN_TIMEOUT_MS,
      });
      this.armRunTimer(requestId);
    });

    this.worker.postMessage({
      type: 'qa',
      requestId,
      assertions,
      functionName,
      wheatSource,
      chaffs,
    });

    return promise;
  }
}

export const pyodideClient = new PyodideClient();
