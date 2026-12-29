import { MOUNTED_DATASETS } from '../data/datasets';
import type { ExecutionResult, QaRunResult, QaTestCase, ExamplarMutant } from '../types/schema';

export type RuntimeState = 'idle' | 'loading' | 'ready' | 'running' | 'error';

export interface RuntimeStatus {
  state: RuntimeState;
  detail: string;
  pythonVersion?: string;
  crossOriginIsolated: boolean;
}

type StatusListener = (status: RuntimeStatus) => void;

class PyodideClient {
  private worker: Worker | null = null;
  private status: RuntimeStatus = {
    state: 'idle',
    detail: 'Click Run or open Workbench to boot Pyodide 314',
    crossOriginIsolated: typeof self !== 'undefined' && Boolean(self.crossOriginIsolated),
  };
  private listeners = new Set<StatusListener>();
  private reqSeq = 1;
  private pending = new Map<
    number,
    { resolve: (val: unknown) => void; reject: (err: Error) => void }
  >();
  private interruptArray: Uint8Array | null = null;
  private interruptBuffer: SharedArrayBuffer | null = null;
  private readyPromise: Promise<void> | null = null;
  private readyResolve: (() => void) | null = null;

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

  private spawnWorker() {
    if (this.worker) return;
    if (typeof SharedArrayBuffer !== 'undefined' && self.crossOriginIsolated) {
      this.interruptBuffer = new SharedArrayBuffer(1);
      this.interruptArray = new Uint8Array(this.interruptBuffer);
    } else {
      this.interruptBuffer = null;
      this.interruptArray = null;
    }

    this.readyPromise = new Promise<void>((res) => {
      this.readyResolve = res;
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
        if (msg.state === 'ready' && this.readyResolve) {
          this.readyResolve();
          this.readyResolve = null;
        }
        return;
      }

      if (msg.type === 'result' || msg.type === 'qa-result') {
        const entry = this.pending.get(msg.requestId);
        if (!entry) return;
        this.pending.delete(msg.requestId);
        if (msg.error) {
          entry.reject(new Error(msg.error));
        } else {
          entry.resolve(msg.payload);
        }
        if (this.status.state === 'running') {
          this.setStatus({ state: 'ready', detail: 'CPython 3.14 WASM Ready' });
        }
      }
    };

    worker.onerror = (err) => {
      this.setStatus({ state: 'error', detail: err.message || 'Worker crashed' });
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
    if (this.status.state === 'ready') return;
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
    this.worker?.postMessage({ type: 'write-file', filename, content });
  }

  interrupt() {
    if (this.interruptArray) {
      // SIGINT = 2 fires KeyboardInterrupt inside Pyodide immediately
      this.interruptArray[0] = 2;
      setTimeout(() => {
        if (this.interruptArray) this.interruptArray[0] = 0;
      }, 400);
    } else {
      // Tier 2 fallback: terminate worker and swap in fresh standby worker
      this.resetWorker();
    }
  }

  resetWorker() {
    for (const [, p] of this.pending) {
      p.reject(new Error('Execution interrupted — workspace worker reset.'));
    }
    this.pending.clear();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.readyPromise = null;
    this.readyResolve = null;
    this.setStatus({ state: 'idle', detail: 'Worker reset. Ready to restart.' });
    this.spawnWorker();
  }

  async runPython(
    code: string,
    stdinLines: string[] = [],
    enableAstRewrite = true
  ): Promise<ExecutionResult> {
    await this.ensureBooted();
    if (!this.worker) throw new Error('Pyodide worker unavailable');
    if (this.interruptArray) this.interruptArray[0] = 0;

    const requestId = this.reqSeq++;
    this.setStatus({ state: 'running', detail: 'Tracing Python execution…' });

    const promise = new Promise<ExecutionResult>((resolve, reject) => {
      this.pending.set(requestId, {
        resolve: resolve as (v: unknown) => void,
        reject,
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

  async runQaSuite(
    assertions: QaTestCase[],
    functionName: string,
    wheatSource: string,
    chaffs: ExamplarMutant[]
  ): Promise<QaRunResult> {
    await this.ensureBooted();
    if (!this.worker) throw new Error('Pyodide worker unavailable');

    const requestId = this.reqSeq++;
    const promise = new Promise<QaRunResult>((resolve, reject) => {
      this.pending.set(requestId, {
        resolve: resolve as (v: unknown) => void,
        reject,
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
