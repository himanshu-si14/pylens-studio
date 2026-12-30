import { MOUNTED_DATASETS } from '../data/datasets';
import type {
  ExamplarMutant,
  ExecutionResult,
  FlowchartResult,
  QaRunResult,
  QaTestCase,
} from '../types/schema';

export type RuntimeState =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'running'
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

type StatusListener = (status: RuntimeStatus) => void;

const DEFAULT_RUN_TIMEOUT_MS = 15_000;

class PyodideClient {
  private worker: Worker | null = null;
  private status: RuntimeStatus = {
    state: 'idle',
    detail: 'Click Run or open Workbench to boot Pyodide 314',
    crossOriginIsolated: typeof self !== 'undefined' && Boolean(self.crossOriginIsolated),
  };
  private listeners = new Set<StatusListener>();
  private reqSeq = 1;
  private inFlight = 0;
  private pending = new Map<
    number,
    { resolve: (val: unknown) => void; reject: (err: Error) => void; timer?: number }
  >();
  private pendingFiles = new Map<string, string>();
  private interruptArray: Uint8Array | null = null;
  private interruptBuffer: SharedArrayBuffer | null = null;
  private readyPromise: Promise<void> | null = null;
  private readyResolve: (() => void) | null = null;
  private readyReject: ((err: Error) => void) | null = null;
  private workerReady = false;

  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => this.listeners.delete(listener);
  }

  getStatus(): RuntimeStatus {
    return this.status;
  }

  private setStatus(partial: Partial<RuntimeStatus>) {
    this.status = { ...this.status, ...partial };
    for (const l of this.listeners) l(this.status);
  }

  private rejectAllPending(reason: string) {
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
    } else {
      this.interruptBuffer = null;
      this.interruptArray = null;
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
        this.setStatus({
          state: msg.state,
          detail: msg.detail,
          pythonVersion: msg.pythonVersion ?? this.status.pythonVersion,
        });
        if (msg.state === 'ready') {
          this.workerReady = true;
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

      if (msg.type === 'result' || msg.type === 'qa-result' || msg.type === 'flowchart-result') {
        const entry = this.pending.get(msg.requestId);
        if (!entry) return;
        if (entry.timer) clearTimeout(entry.timer);
        this.pending.delete(msg.requestId);
        this.inFlight = Math.max(0, this.inFlight - 1);

        if (msg.error) {
          entry.reject(new Error(msg.error));
          if (this.inFlight === 0) {
            this.setStatus({ state: 'failed', detail: msg.error });
          }
        } else {
          entry.resolve(msg.payload);
          if (this.inFlight === 0) {
            const okFlag = (msg.payload as { ok?: boolean } | null)?.ok;
            this.setStatus({
              state: msg.type === 'result' ? (okFlag === false ? 'failed' : 'completed') : 'ready',
              detail:
                msg.type === 'result'
                  ? okFlag === false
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
    if (this.interruptArray) {
      // SIGINT = 2 fires KeyboardInterrupt inside Pyodide immediately
      this.interruptArray[0] = 2;
      this.setStatus({ state: 'cancelled', detail: 'Interrupt signal sent (SIGINT).' });
      setTimeout(() => {
        if (this.interruptArray) this.interruptArray[0] = 0;
      }, 400);
    } else {
      // Tier 2 fallback: terminate worker and swap in fresh standby worker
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

    const requestId = this.reqSeq++;
    this.inFlight += 1;
    this.setStatus({ state: 'running', detail: 'Tracing Python execution…' });

    const promise = new Promise<ExecutionResult>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        if (!this.pending.has(requestId)) return;
        this.resetWorker('timed_out', `Execution timed out after ${Math.round(timeoutMs / 1000)}s.`);
      }, timeoutMs);
      this.pending.set(requestId, {
        resolve: resolve as (v: unknown) => void,
        reject,
        timer,
      });
    });

    this.worker.postMessage({
      type: 'run',
      requestId,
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
      const timer = window.setTimeout(() => {
        if (!this.pending.has(requestId)) return;
        this.resetWorker('timed_out', 'QA suite execution timed out.');
      }, DEFAULT_RUN_TIMEOUT_MS);
      this.pending.set(requestId, {
        resolve: resolve as (v: unknown) => void,
        reject,
        timer,
      });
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
