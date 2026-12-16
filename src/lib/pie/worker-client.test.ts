import { describe, expect, it, vi } from "vitest";
import { DEFAULT_PIE_CONFIG, runPieExperiment } from "./engine";
import { PieWorkerController, type PieWorkerLike } from "./worker-client";
import {
  buildPieCacheKey,
  PIE_ALGORITHM_VERSION,
  PieResultCache,
  type PieWorkerRequest,
  type PieWorkerResponse,
} from "./worker-protocol";

class MockPieWorker implements PieWorkerLike {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  terminated = false;
  posted: PieWorkerRequest[] = [];

  postMessage(message: PieWorkerRequest): void {
    this.posted.push(message);
  }

  emit(response: PieWorkerResponse): void {
    this.onmessage?.({ data: response } as MessageEvent);
  }

  emitError(message: string): void {
    this.onerror?.({ message } as ErrorEvent);
  }

  terminate(): void {
    this.terminated = true;
  }
}

describe("PIE Web Worker Protocol, Cache & Lifecycle Controller", () => {
  it("delivers typed requestId-matched results and caches by full config + algorithm version", () => {
    const cache = new PieResultCache(4);
    const worker = new MockPieWorker();
    const controller = new PieWorkerController({
      createWorker: () => worker,
      cache,
    });

    const cfg = { ...DEFAULT_PIE_CONFIG, populationSize: 200, seed: 202603 };
    const expected = runPieExperiment(cfg);

    const onProgress = vi.fn();
    const onSuccess = vi.fn();
    const onError = vi.fn();

    controller.run(cfg, { onProgress, onSuccess, onError });
    expect(worker.posted).toHaveLength(1);
    const req = worker.posted[0];
    expect(req.type).toBe("RUN_EXPERIMENT");
    expect(req.requestId).toBe(1);
    expect(req.algorithmVersion).toBe(PIE_ALGORITHM_VERSION);

    worker.emit({
      type: "PROGRESS",
      requestId: 1,
      phase: "Simulating…",
      progressPct: 40,
    });
    expect(onProgress).toHaveBeenCalledWith("Simulating…", 40);

    worker.emit({
      type: "SUCCESS",
      requestId: 1,
      result: expected,
      algorithmVersion: PIE_ALGORITHM_VERSION,
    });
    expect(onSuccess).toHaveBeenCalledWith(expected, false);
    expect(onError).not.toHaveBeenCalled();

    // Second run with identical config hits cache synchronously (0 worker dispatches)
    const onSuccess2 = vi.fn();
    controller.run(cfg, { onSuccess: onSuccess2, onError });
    expect(worker.posted).toHaveLength(1);
    expect(onSuccess2).toHaveBeenCalledWith(expected, true);
    expect(buildPieCacheKey(cfg)).toContain(PIE_ALGORITHM_VERSION);
  });

  it("terminates obsolete in-flight jobs and rejects stale responses", () => {
    const cache = new PieResultCache(4);
    const workers: MockPieWorker[] = [];
    const controller = new PieWorkerController({
      createWorker: () => {
        const w = new MockPieWorker();
        workers.push(w);
        return w;
      },
      cache,
    });

    const cfg1 = { ...DEFAULT_PIE_CONFIG, populationSize: 200, seed: 101 };
    const cfg2 = { ...DEFAULT_PIE_CONFIG, populationSize: 200, seed: 202 };

    const onSuccess1 = vi.fn();
    const onSuccess2 = vi.fn();
    const onError = vi.fn();

    controller.run(cfg1, { onSuccess: onSuccess1, onError });
    expect(workers).toHaveLength(1);

    // Start second job while first is still running -> first worker MUST be terminated
    controller.run(cfg2, { onSuccess: onSuccess2, onError });
    expect(workers[0].terminated).toBe(true);
    expect(workers).toHaveLength(2);

    // A stale response with requestId 1 on worker 2 MUST be ignored
    const res2 = runPieExperiment(cfg2);
    workers[1].emit({
      type: "SUCCESS",
      requestId: 1,
      result: res2,
      algorithmVersion: PIE_ALGORITHM_VERSION,
    });
    expect(onSuccess2).not.toHaveBeenCalled();

    // Matching requestId 2 succeeds
    workers[1].emit({
      type: "SUCCESS",
      requestId: 2,
      result: res2,
      algorithmVersion: PIE_ALGORITHM_VERSION,
    });
    expect(onSuccess2).toHaveBeenCalledWith(res2, false);
    expect(onSuccess1).not.toHaveBeenCalled();
  });

  it("reports explicit worker initialization failure without running on main thread", () => {
    const cache = new PieResultCache(4);
    const controller = new PieWorkerController({
      createWorker: () => {
        throw new Error("Worker blocked by CSP");
      },
      cache,
    });

    const onSuccess = vi.fn();
    const onError = vi.fn();

    controller.run(
      { ...DEFAULT_PIE_CONFIG, populationSize: 10_000 },
      { onSuccess, onError }
    );

    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0]).toContain("Worker blocked by CSP");
  });

  it("enforces timeout protection and terminates hung workers", () => {
    vi.useFakeTimers();
    try {
      const cache = new PieResultCache(4);
      const worker = new MockPieWorker();
      const controller = new PieWorkerController({
        createWorker: () => worker,
        cache,
        timeoutMs: 2000,
      });

      const onSuccess = vi.fn();
      const onError = vi.fn();

      controller.run(
        { ...DEFAULT_PIE_CONFIG, populationSize: 500 },
        { onSuccess, onError }
      );

      vi.advanceTimersByTime(2100);
      expect(worker.terminated).toBe(true);
      expect(onSuccess).not.toHaveBeenCalled();
      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0][0]).toContain("timed out");
    } finally {
      vi.useRealTimers();
    }
  });
});
