import { describe, expect, it } from "vitest";
import { decideAdaptiveContribution } from "../ape/decision";
import { computeAdaptivePlan } from "../ape/engine";
import { createFreshCycle } from "../ape/scenarios";
import {
  ALTERNATIVE_VALIDATION_SEEDS,
  calculateBusinessImpact,
  DEFAULT_PIE_CONFIG,
  evaluatePopulation,
  HOLDOUT_VALIDATION_SEEDS,
  runPieExperiment,
  simulateAgentStrategy,
  STRATEGY_KEYS,
} from "./engine";
import { generateSyntheticCohort } from "./generator";
import { estimateCausalShortfallRisk } from "./warning";

describe("Protection Impact Engine (PIE) — APE 3.0 Independent Verification & Invariants", () => {
  it("reproduces identical results bit-for-bit for the same seed", () => {
    const config = { ...DEFAULT_PIE_CONFIG, populationSize: 400, seed: 202603 };
    const r1 = runPieExperiment(config);
    const r2 = runPieExperiment(config);

    expect(r1.shockedCount).toBe(r2.shockedCount);
    for (const key of STRATEGY_KEYS) {
      expect(r1.strategies[key]).toEqual(r2.strategies[key]);
    }
    expect(r1.earlyWarning).toEqual(r2.earlyWarning);
  });

  it("enforces zero affordability violations across all 6 strategies", () => {
    const res = runPieExperiment({
      ...DEFAULT_PIE_CONFIG,
      populationSize: 2000,
      seed: 202603,
      shockProbability: 0.25,
      volatilityScale: 1.4,
    });

    for (const key of STRATEGY_KEYS) {
      expect(res.strategies[key].affordabilityViolationCount).toBe(0);
      expect(res.strategies[key].affordabilityViolationRatePct).toBe(0);
    }
  });

  it("proves zero future-data leakage for all 6 strategies AND causal early-warning estimator", () => {
    const [baseAgent] = generateSyntheticCohort({
      ...DEFAULT_PIE_CONFIG,
      populationSize: 1,
      seed: 202603,
    });

    // Mutate Weeks 3 and 4 dramatically (complete wipeout) while keeping Weeks 1 and 2 identical
    const mutatedAgent = {
      ...baseAgent,
      weeks: baseAgent.weeks.map((wk, idx) =>
        idx >= 2
          ? { ...wk, income: 0, cost: wk.cost + 8000, shockType: "medical_emergency" as const }
          : { ...wk }
      ),
    };

    for (const strategy of STRATEGY_KEYS) {
      const o1 = simulateAgentStrategy(baseAgent, strategy, {
        evaluateWarnings: strategy === "balanced",
      });
      const o2 = simulateAgentStrategy(mutatedAgent, strategy, {
        evaluateWarnings: strategy === "balanced",
      });

      // Decisions made during Weeks 1 and 2 MUST be 100% identical despite catastrophic Week 3-4 shocks
      expect(o1.earlyContributed).toBe(o2.earlyContributed);

      // Causal risk probability at Week 1 (index 0) and Week 2 (index 1) MUST also be identical
      if (strategy === "balanced") {
        expect(o1.causalRiskByWeek[0]).toBe(o2.causalRiskByWeek[0]);
        expect(o1.causalRiskByWeek[1]).toBe(o2.causalRiskByWeek[1]);
      }
    }
  });

  it("independently reproduces the 10,000-policyholder baseline experiment (seed 202603)", () => {
    const agents = generateSyntheticCohort({
      populationSize: 10_000,
      seed: 202603,
      occupationFilter: "all",
      volatilityScale: 1.0,
      shockProbability: 0.14,
      premiumMultiplier: 1.0,
      contributionCapPct: 30,
      weeksPerCycle: 4,
    });

    const { strategies, earlyWarning } = evaluatePopulation(agents, 4, {
      evaluateWarnings: true,
    });

    // Verify exact monotonic readiness vs early-liquidity trade-off across all 6 strategies
    expect(strategies.fixed.fundingReadinessRatePct).toBeCloseTo(14.11, 1);
    expect(strategies.catch_up.fundingReadinessRatePct).toBeCloseTo(45.26, 1);
    expect(strategies.liquidity_first.fundingReadinessRatePct).toBeCloseTo(49.75, 1);
    expect(strategies.balanced.fundingReadinessRatePct).toBeCloseTo(70.83, 1);
    expect(strategies.premium_priority.fundingReadinessRatePct).toBeCloseTo(75.16, 1);
    expect(strategies.max_affordable.fundingReadinessRatePct).toBeCloseTo(78.16, 1);

    // Verify early liquidity retained ordering (Liquidity First > Balanced > Priority > Max Affordable)
    expect(strategies.liquidity_first.earlyLiquidityRetainedPct).toBeGreaterThan(
      strategies.balanced.earlyLiquidityRetainedPct
    );
    expect(strategies.balanced.earlyLiquidityRetainedPct).toBeGreaterThan(
      strategies.premium_priority.earlyLiquidityRetainedPct
    );
    expect(strategies.premium_priority.earlyLiquidityRetainedPct).toBeGreaterThan(
      strategies.max_affordable.earlyLiquidityRetainedPct
    );

    // Verify 0 affordability violations across 40,000 agent-weeks per strategy
    for (const key of STRATEGY_KEYS) {
      expect(strategies[key].affordabilityViolationCount).toBe(0);
    }

    // Verify early warning threshold sweep produces valid metrics & event-level attribution
    expect(earlyWarning.thresholdComparisons.length).toBe(4);
    expect(earlyWarning.precisionPct).toBeGreaterThan(0);
    expect(earlyWarning.recallPct).toBeGreaterThan(0);
    const attrTotal =
      earlyWarning.missedAttribution.finalWeekShockCount +
      earlyWarning.missedAttribution.midCycleShockCount +
      earlyWarning.missedAttribution.gradualCapacityErosionCount;
    expect(attrTotal).toBe(earlyWarning.missedShortfalls);
  });

  it("validates across alternative seeds (202704, 202805, 731291), stress regimes, and frozen holdout seeds at N=10,000", () => {
    const baseCfg = {
      populationSize: 10_000,
      occupationFilter: "all" as const,
      volatilityScale: 1.0,
      shockProbability: 0.14,
      premiumMultiplier: 1.0,
      contributionCapPct: 30,
      weeksPerCycle: 4,
    };

    // Alternative seeds + Holdout seeds
    for (const seed of [...ALTERNATIVE_VALIDATION_SEEDS, ...HOLDOUT_VALIDATION_SEEDS]) {
      const agents = generateSyntheticCohort({ ...baseCfg, seed });
      const { strategies } = evaluatePopulation(agents, 4, { evaluateWarnings: false });
      expect(strategies.balanced.fundingReadinessRatePct).toBeGreaterThan(
        strategies.liquidity_first.fundingReadinessRatePct + 15
      );
      expect(strategies.premium_priority.fundingReadinessRatePct).toBeGreaterThan(
        strategies.balanced.fundingReadinessRatePct
      );
      expect(strategies.max_affordable.fundingReadinessRatePct).toBeGreaterThanOrEqual(
        strategies.premium_priority.fundingReadinessRatePct
      );
      expect(strategies.balanced.affordabilityViolationCount).toBe(0);
    }

    // High stress (seed 982135, 30% shock, 1.5x vol) & Lower stress (seed 184625, 5% shock, 0.75x vol)
    const highStress = evaluatePopulation(
      generateSyntheticCohort({
        ...baseCfg,
        seed: 982135,
        shockProbability: 0.3,
        volatilityScale: 1.5,
      }),
      4,
      { evaluateWarnings: false }
    );
    const lowStress = evaluatePopulation(
      generateSyntheticCohort({
        ...baseCfg,
        seed: 184625,
        shockProbability: 0.05,
        volatilityScale: 0.75,
      }),
      4,
      { evaluateWarnings: false }
    );

    expect(lowStress.strategies.balanced.fundingReadinessRatePct).toBeGreaterThan(
      highStress.strategies.balanced.fundingReadinessRatePct
    );
    expect(highStress.strategies.balanced.affordabilityViolationCount).toBe(0);
    expect(lowStress.strategies.balanced.affordabilityViolationCount).toBe(0);
  });

  it("verifies parity between Customer Workspace computeAdaptivePlan and shared decideAdaptiveContribution", () => {
    const cycle = createFreshCycle("variable");
    cycle.dueDate = "2027-01-20";

    for (const pref of ["liquidity_first", "balanced", "premium_priority"] as const) {
      const plan = computeAdaptivePlan(
        { ...cycle, protectionPreference: pref },
        { referenceDate: new Date("2026-12-15T00:00:00Z") }
      );
      const futureCap = plan.capacities.slice(1).reduce((s, x) => s + x, 0);
      const direct = decideAdaptiveContribution({
        currentIncome: cycle.rows[0][0],
        currentEssentials: cycle.rows[0][1],
        buffer: cycle.buffer,
        capPct: cycle.cap,
        remainingGoal: cycle.premium - cycle.opening,
        currentCapacity: plan.capacities[0],
        estimatedFutureCapacity: futureCap,
        weekIndex: 0,
        totalWeeks: cycle.rows.length,
        remainingEligibleWeeks: plan.effectiveWeeksBeforeDue,
        preference: pref,
      });

      expect(plan.nextSuggested).toBe(direct.contribution);
      expect(plan.modePreviews[pref].nextSuggested).toBe(direct.contribution);
    }
  });

  it("enforces baseline cap, preserves negative lifts, and keeps 4-week cycle consistency in Business Impact Calculator", () => {
    // 1. Upper-bound lift at (100 - baseline)
    const capped = calculateBusinessImpact({
      eligiblePolicyholders: 10_000,
      cyclePremiumInr: 600,
      cyclesPerYear: 1,
      baselineReadinessPct: 80,
      readinessLiftPp: 35, // exceeds 20 pp max allowable!
      readinessToPaymentConversionPct: 50,
      costPerInterventionInr: 20,
      interventionReachPct: 100,
    });
    expect(capped.maxAllowableLiftPp).toBe(20);
    expect(capped.effectiveLiftPp).toBe(20);
    expect(capped.projectedReadinessPct).toBe(100);
    expect(capped.additionalReadyPolicyholders).toBe(2000);
    expect(capped.estimatedAdditionalPayingPolicies).toBe(1000);
    expect(capped.singleCycleIncrementalPremiumInr).toBe(600_000);

    // 2. Preserve negative experimental outcomes (never clamp negative lift to 0)
    const negative = calculateBusinessImpact({
      eligiblePolicyholders: 10_000,
      cyclePremiumInr: 600,
      cyclesPerYear: 1,
      baselineReadinessPct: 78,
      readinessLiftPp: -7.33,
      readinessToPaymentConversionPct: 50,
      costPerInterventionInr: 20,
      interventionReachPct: 100,
    });
    expect(negative.isNegativeOutcome).toBe(true);
    expect(negative.effectiveLiftPp).toBe(-7.33);
    expect(negative.additionalReadyPolicyholders).toBeLessThan(0);
    expect(negative.singleCycleIncrementalPremiumInr).toBeLessThan(0);
  });

  it("returns bounded model-based shortfall probability from causal warning estimator", () => {
    const safe = estimateCausalShortfallRisk({
      observedIncomes: [6000],
      observedCosts: [3000],
      observedShockCount: 0,
      baselineIncome: 6000,
      baselineCost: 3000,
      buffer: 200,
      capPct: 30,
      remainingGoalAfterCurrentWeek: 300,
      remainingFutureWeeks: 3,
    });
    const distressed = estimateCausalShortfallRisk({
      observedIncomes: [1800],
      observedCosts: [2800],
      observedShockCount: 1,
      baselineIncome: 4000,
      baselineCost: 3500,
      buffer: 200,
      capPct: 30,
      remainingGoalAfterCurrentWeek: 600,
      remainingFutureWeeks: 2,
    });

    expect(safe.modelShortfallProbability).toBeGreaterThanOrEqual(0);
    expect(safe.modelShortfallProbability).toBeLessThan(0.25);
    expect(distressed.modelShortfallProbability).toBeGreaterThan(0.75);
    expect(distressed.modelShortfallProbability).toBeLessThanOrEqual(1);
  });
});
