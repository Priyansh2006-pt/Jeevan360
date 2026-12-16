import type { PieExperimentResult, PieSimulationConfig } from "./types";

export const PIE_ALGORITHM_VERSION = "APE_3_0_PIE_V1";

export interface PieWorkerRunRequest {
  type: "RUN_EXPERIMENT";
  requestId: number;
  config: PieSimulationConfig;
  algorithmVersion: string;
}

export type PieWorkerRequest = PieWorkerRunRequest;

export interface PieWorkerProgressResponse {
  type: "PROGRESS";
  requestId: number;
  phase: string;
  progressPct: number;
}

export interface PieWorkerSuccessResponse {
  type: "SUCCESS";
  requestId: number;
  result: PieExperimentResult;
  algorithmVersion: string;
}

export interface PieWorkerErrorResponse {
  type: "ERROR";
  requestId: number;
  error: string;
}

export type PieWorkerResponse =
  | PieWorkerProgressResponse
  | PieWorkerSuccessResponse
  | PieWorkerErrorResponse;

/**
 * Deterministic cache key covering the full simulation configuration and
 * algorithm version so cached results are never reused across mismatched inputs.
 */
export function buildPieCacheKey(
  config: PieSimulationConfig,
  algorithmVersion = PIE_ALGORITHM_VERSION
): string {
  return [
    algorithmVersion,
    config.populationSize,
    config.seed,
    config.occupationFilter,
    config.volatilityScale.toFixed(3),
    config.shockProbability.toFixed(4),
    config.premiumMultiplier.toFixed(3),
    config.contributionCapPct,
    config.weeksPerCycle,
  ].join("|");
}

export function isPieWorkerResponse(value: unknown): value is PieWorkerResponse {
  if (!value || typeof value !== "object") return false;
  const candidate = value as { type?: unknown; requestId?: unknown };
  if (typeof candidate.requestId !== "number") return false;
  return (
    candidate.type === "PROGRESS" ||
    candidate.type === "SUCCESS" ||
    candidate.type === "ERROR"
  );
}

/**
 * Lightweight in-memory LRU cache for completed PIE experiments.
 * Persists across tab switches within the same browser session.
 */
export class PieResultCache {
  private readonly maxEntries: number;
  private readonly map = new Map<string, PieExperimentResult>();

  constructor(maxEntries = 16) {
    this.maxEntries = maxEntries;
  }

  get(config: PieSimulationConfig): PieExperimentResult | undefined {
    const key = buildPieCacheKey(config);
    const hit = this.map.get(key);
    if (hit) {
      // Refresh recency
      this.map.delete(key);
      this.map.set(key, hit);
    }
    return hit;
  }

  set(config: PieSimulationConfig, result: PieExperimentResult): void {
    const key = buildPieCacheKey(config);
    if (this.map.has(key)) {
      this.map.delete(key);
    } else if (this.map.size >= this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey !== undefined) {
        this.map.delete(oldestKey);
      }
    }
    this.map.set(key, result);
  }

  has(config: PieSimulationConfig): boolean {
    return this.map.has(buildPieCacheKey(config));
  }

  clear(): void {
    this.map.clear();
  }

  get size(): number {
    return this.map.size;
  }
}

export const sharedPieResultCache = new PieResultCache(16);
