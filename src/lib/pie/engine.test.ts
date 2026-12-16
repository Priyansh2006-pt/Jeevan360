import { describe, expect, it } from "vitest";
import {
  calculateBusinessImpact,
  DEFAULT_PIE_CONFIG,
  runPieExperiment,
  simulateAgentStrategy,
} from "./engine";
import { buildMethodologyReportMarkdown, buildPieResultsCsv } from "./report";
import type { SyntheticPolicyholderAgent } from "./types";

describe("Protection Impact Engine (PIE) — Reproducibility, Causality & Guardrails", () => {
  it("produces bit-for-bit reproducible results for the same random seed", () => {
    const cfg = { ...DEFAULT_PIE_CONFIG, populationSize: 600, seed: 424242 };
    const runA = runPieExperiment(cfg);
    const runB = runPieExperiment(cfg);

    expect(runA.strategies).toEqual(runB.strategies);
    expect(runA.earlyWarning).toEqual(runB.earlyWarning);
    expect(runA.byOccupation).toEqual(runB.byOccupation);
    expect(runA.multiSeedSensitivity).toEqual(runB.multiSeedSensitivity);
  });

  it("enforces zero affordability violations across all four strategies", () => {
    const res = runPieExperiment({
      ...DEFAULT_PIE_CONFIG,
      populationSize: 1500,
      shockProbability: 0.3,
      volatilityScale: 1.5,
      seed: 9901,
    });

    for (const key of ["fixed", "catch_up", "max_affordable", "adaptive"] as const) {
      expect(res.strategies[key].affordabilityViolationCount).toBe(0);
      expect(res.strategies[key].affordabilityViolationRatePct).toBe(0);
    }
  });

  it("proves zero future-data leakage: changing Week 3–4 shocks cannot alter Week 1–2 decisions", () => {
    const baseAgent: SyntheticPolicyholderAgent = {
      id: 1,
      occupation: "delivery",
      baselineIncome: 4500,
      baselineCost: 3200,
      premium: 600,
      buffer: 100,
      capPct: 30,
      seasonalFactor: 1.0,
      experiencedShock: false,
      weeks: [
        { week: 1, income: 5000, cost: 3200, shockType: "none", shockAmountInr: 0 },
        { week: 2, income: 4200, cost: 3200, shockType: "none", shockAmountInr: 0 },
        { week: 3, income: 5200, cost: 3200, shockType: "none", shockAmountInr: 0 },
        { week: 4, income: 4800, cost: 3200, shockType: "none", shockAmountInr: 0 },
      ],
    };

    const lateShockAgent: SyntheticPolicyholderAgent = {
      ...baseAgent,
      experiencedShock: true,
      weeks: [
        baseAgent.weeks[0],
        baseAgent.weeks[1],
        { week: 3, income: 0, cost: 4800, shockType: "missed_work_week", shockAmountInr: 5200 },
        { week: 4, income: 0, cost: 5000, shockType: "medical_emergency", shockAmountInr: 1800 },
      ],
    };

    const outBase = simulateAgentStrategy(baseAgent, "adaptive");
    const outShock = simulateAgentStrategy(lateShockAgent, "adaptive");

    // First-half (Weeks 1–2) contributions must be 100% identical despite catastrophic Week 3–4 shock
    expect(outBase.earlyContributed).toBe(outShock.earlyContributed);
    expect(outBase.earlyDisposable).toBe(outShock.earlyDisposable);
  });

  it("demonstrates honest readiness-vs-liquidity trade-off and supports 10,000 synthetic policyholders", () => {
    const res = runPieExperiment({
      ...DEFAULT_PIE_CONFIG,
      populationSize: 10_000,
      seed: 202603,
    });

    expect(res.totalSimulated).toBe(10_000);
    // Adaptive outperforms Fixed on readiness while retaining more early liquidity than Max Affordable
    expect(res.strategies.adaptive.fundingReadinessRatePct).toBeGreaterThanOrEqual(
      res.strategies.fixed.fundingReadinessRatePct
    );
    expect(res.strategies.max_affordable.fundingReadinessRatePct).toBeGreaterThanOrEqual(
      res.strategies.adaptive.fundingReadinessRatePct
    );
    expect(res.strategies.adaptive.earlyLiquidityRetainedPct).toBeGreaterThanOrEqual(
      res.strategies.max_affordable.earlyLiquidityRetainedPct
    );
    expect(res.failureScenarios.length).toBeGreaterThan(0);

    const csv = buildPieResultsCsv(res);
    expect(csv).toContain("Jeevan360 Adaptive (APE)");
    const report = buildMethodologyReportMarkdown(res);
    expect(report).toContain("Proposed Real-World Validation Pilot");
    expect(report).toContain("Failure Scenarios & Limitations");
  });

  it("calculates conservative business impact without conflating readiness with profit", () => {
    const out = calculateBusinessImpact({
      eligiblePolicyholders: 10_000,
      avgAnnualPremiumInr: 7200,
      baselineReadinessPct: 60,
      readinessLiftPp: 10,
      readinessToPaymentConversionPct: 50,
      costPerInterventionInr: 120,
      interventionReachPct: 25,
    });

    // 10% of 10,000 = 1,000 additional ready -> 50% conversion = 500 paying policies -> ₹36,00,000
    expect(out.additionalReadyPolicyholders).toBe(1000);
    expect(out.estimatedAdditionalPayingPolicies).toBe(500);
    expect(out.illustrativeIncrementalPremiumInr).toBe(3_600_000);
    expect(out.estimatedInterventionCount).toBe(2500);
    expect(out.estimatedInterventionCostInr).toBe(300_000);
    expect(out.netIllustrativePremiumAfterInterventionCostInr).toBe(3_300_000);
  });
});
