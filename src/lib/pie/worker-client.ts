import type { PieExperimentResult, PieSimulationConfig } from "./types";
import {
  isPieWorkerResponse,
  PIE_ALGORITHM_VERSION,
  type PieResultCache,
  type PieWorkerRequest,
  sharedPieResultCache,
} from "./worker-protocol";

export interface PieWorkerCallbacks {
  onProgress?: (phase: string, progressPct: number) => void;
  onSuccess: (result: PieExperimentResult, fromCache: boolean) => void;
  onError: (message: string) => void;
}

export interface PieWorkerLike {
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage: (message: PieWorkerRequest) => void;
  terminate: () => void;
}

export interface PieWorkerControllerOptions {
  createWorker?: () => PieWorkerLike;
  cache?: PieResultCache;
  timeoutMs?: number;
}

/**
 * Manages the PIE Web Worker lifecycle with strict single-active-job semantics,
 * stale-response rejection, timeout protection, and explicit error reporting.
 * Never falls back to executing heavy simulations on the main thread.
 */
export class PieWorkerController {
  private worker: PieWorkerLike | null = null;
  private activeRequestId = 0;
  private isBusy = false;
  private timeoutHandle: ReturnType<typeof setTimeout> | null = null;
  private readonly createWorkerFn: () => PieWorkerLike;
  private readonly cache: PieResultCache;
  private readonly timeoutMs: number;

  constructor(options?: PieWorkerControllerOptions) {
    this.createWorkerFn =
      options?.createWorker ??
      (() =>
        new Worker(new URL("@/workers/pie.worker.ts", import.meta.url), {
          type: "module",
        }));
    this.cache = options?.cache ?? sharedPieResultCache;
    this.timeoutMs = options?.timeoutMs ?? 15_000;
  }

  private clearTimer() {
    if (this.timeoutHandle !== null) {
      clearTimeout(this.timeoutHandle);
      this.timeoutHandle = null;
    }
  }

  private terminateWorker() {
    this.clearTimer();
    if (this.worker) {
      this.worker.onmessage = null;
      this.worker.onerror = null;
      this.worker.terminate();
      this.worker = null;
    }
    this.isBusy = false;
  }

  /**
   * Cancel any in-flight simulation without throwing an error.
   */
  cancel(): void {
    this.activeRequestId += 1;
    this.terminateWorker();
  }

  /**
   * Run a simulation off the main thread. Returns cached results synchronously
   * when an exact config + algorithmVersion match exists.
   */
  run(
    config: PieSimulationConfig,
    callbacks: PieWorkerCallbacks,
    options?: { bypassCache?: boolean }
  ): void {
    if (!options?.bypassCache) {
      const cached = this.cache.get(config);
      if (cached) {
        this.activeRequestId += 1;
        this.clearTimer();
        callbacks.onSuccess(cached, true);
        return;
      }
    }

    // Cancel any obsolete in-flight job so at most 1 active job runs at a time
    if (this.isBusy) {
      this.terminateWorker();
    }

    const requestId = ++this.activeRequestId;

    if (!this.worker) {
      try {
        this.worker = this.createWorkerFn();
      } catch (err) {
        this.isBusy = false;
        callbacks.onError(
          err instanceof Error
            ? `Simulation worker could not be initialized: ${err.message}`
            : "Simulation worker is unavailable in this browser."
        );
        return;
      }
    }

    const activeWorker = this.worker;
    this.isBusy = true;

    activeWorker.onmessage = (event: MessageEvent) => {
      if (!isPieWorkerResponse(event.data)) return;
      // Strict stale-response rejection
      if (event.data.requestId !== this.activeRequestId) return;

      if (event.data.type === "PROGRESS") {
        callbacks.onProgress?.(event.data.phase, event.data.progressPct);
        return;
      }

      this.clearTimer();
      this.isBusy = false;

      if (event.data.type === "SUCCESS") {
        this.cache.set(config, event.data.result);
        callbacks.onSuccess(event.data.result, false);
      } else if (event.data.type === "ERROR") {
        callbacks.onError(event.data.error);
      }
    };

    activeWorker.onerror = (event: ErrorEvent) => {
      if (requestId !== this.activeRequestId) return;
      this.terminateWorker();
      callbacks.onError(
        event.message ||
          "The background simulation worker encountered an unexpected error. Please retry."
      );
    };

    this.clearTimer();
    this.timeoutHandle = setTimeout(() => {
      if (requestId !== this.activeRequestId) return;
      this.terminateWorker();
      callbacks.onError(
        `Simulation timed out after ${Math.round(this.timeoutMs / 1000)}s. Try reducing population size or retrying.`
      );
    }, this.timeoutMs);

    const payload: PieWorkerRequest = {
      type: "RUN_EXPERIMENT",
      requestId,
      config,
      algorithmVersion: PIE_ALGORITHM_VERSION,
    };

    try {
      activeWorker.postMessage(payload);
    } catch (err) {
      this.terminateWorker();
      callbacks.onError(
        err instanceof Error
          ? `Failed to dispatch simulation job: ${err.message}`
          : "Failed to dispatch simulation job to worker."
      );
    }
  }

  dispose(): void {
    this.cancel();
  }
}
