import { decideAdaptiveContribution } from "../ape/decision";
import { calculateWeeklyCapacity } from "../ape/engine";
import { generateSyntheticCohort, OCCUPATION_LIST, OCCUPATION_SPECS } from "./generator";
import { estimateCausalShortfallRisk } from "./warning";
import type {
  BusinessImpactInputs,
  BusinessImpactOutput,
  EarlyWarningMetrics,
  FailureScenarioNote,
  MissedWarningAttribution,
  OccupationBreakdownRow,
  PieExperimentResult,
  PieOccupation,
  PieSimulationConfig,
  PieStrategyKey,
  SeedSensitivityPoint,
  StrategyMetrics,
  StressScenarioPoint,
  SyntheticPolicyholderAgent,
  WarningThresholdComparison,
} from "./types";

export const DEFAULT_PIE_CONFIG: PieSimulationConfig = {
  populationSize: 2500,
  seed: 202603,
  occupationFilter: "all",
  volatilityScale: 1.0,
  shockProbability: 0.14,
  premiumMultiplier: 1.0,
  contributionCapPct: 30,
  weeksPerCycle: 4,
};

export const ALTERNATIVE_VALIDATION_SEEDS = [202704, 202805, 731291] as const;

/**
 * Pre-specified holdout seeds reserved for final out-of-sample evaluation
 * after APE 3.0 strategy parameters are frozen.
 */
export const HOLDOUT_VALIDATION_SEEDS = [410209, 519823, 624711] as const;

export const WARNING_THRESHOLDS_PCT = [30, 50, 70, 85] as const;
export const DEFAULT_WARNING_THRESHOLD_PCT = 70;

export const STRATEGY_LABELS: Record<PieStrategyKey, string> = {
  fixed: "Fixed Weekly Savings",
  catch_up: "Reactive Catch-Up",
  liquidity_first: "Legacy APE / Liquidity First",
  balanced: "APE 3.0 Balanced Protection",
  premium_priority: "APE 3.0 Premium Priority",
  max_affordable: "Maximum Affordable",
};

export const STRATEGY_SHORT_LABELS: Record<PieStrategyKey, string> = {
  fixed: "Fixed",
  catch_up: "Catch-Up",
  liquidity_first: "Legacy / Liquidity",
  balanced: "Balanced (APE 3.0)",
  premium_priority: "Priority (APE 3.0)",
  max_affordable: "Max Affordable",
};

export const STRATEGY_KEYS: PieStrategyKey[] = [
  "fixed",
  "catch_up",
  "liquidity_first",
  "balanced",
  "premium_priority",
  "max_affordable",
];

export interface AgentRunOutcome {
  reserve: number;
  shortfall: number;
  ready: boolean;
  violations: number;
  totalDisposable: number;
  totalContributed: number;
  earlyDisposable: number;
  earlyContributed: number;
  totalIncome: number;
  /** Model-based shortfall probabilities evaluated causally after weeks 1..W-1 */
  causalRiskByWeek: number[];
}

/**
 * Sequential, strictly causal decision simulation for a single policyholder.
 * At week t, NO strategy or warning estimator can read weeks[t+1..W-1].
 * Future estimates use only baseline priors + realized history up to week t.
 */
export function simulateAgentStrategy(
  agent: SyntheticPolicyholderAgent,
  strategy: PieStrategyKey,
  options?: { evaluateWarnings?: boolean }
): AgentRunOutcome {
  const W = agent.weeks.length;
  let reserve = 0;
  let violations = 0;
  let totalDisposable = 0;
  let totalContributed = 0;
  let earlyDisposable = 0;
  let earlyContributed = 0;
  let totalIncome = 0;
  const causalRiskByWeek: number[] = [];

  let observedIncomeSum = 0;
  let observedCostSum = 0;
  let observedShockCount = 0;
  const observedIncomes: number[] = [];
  const observedCosts: number[] = [];
  const earlyCutoff = Math.ceil(W / 2);

  for (let t = 0; t < W; t++) {
    const wk = agent.weeks[t];
    const remainingWeeksIncludingCurrent = W - t;
    const goal = Math.max(0, agent.premium - reserve);

    const disposable = Math.max(0, wk.income - wk.cost - agent.buffer);
    const capacity = calculateWeeklyCapacity(
      wk.income,
      wk.cost,
      agent.capPct,
      agent.buffer
    );

    observedIncomeSum += wk.income;
    observedCostSum += wk.cost;
    if (wk.shockType !== "none") observedShockCount += 1;
    if (options?.evaluateWarnings) {
      observedIncomes.push(wk.income);
      observedCosts.push(wk.cost);
    }

    // Causal forecast of future weeks (t+1 .. W-1): 50/50 blend of baseline priors with observed averages through week t
    const futureWeeksCount = W - t - 1;
    const avgObsIncome = observedIncomeSum / (t + 1);
    const avgObsCost = observedCostSum / (t + 1);
    const causalFutureIncome = Math.round(
      0.5 * agent.baselineIncome + 0.5 * avgObsIncome
    );
    const causalFutureCost = Math.round(
      0.5 * agent.baselineCost + 0.5 * avgObsCost
    );
    const causalFutureWeeklyCap = calculateWeeklyCapacity(
      causalFutureIncome,
      causalFutureCost,
      agent.capPct,
      agent.buffer
    );
    const causalFutureTotalCap = causalFutureWeeklyCap * futureWeeksCount;

    let contribution = 0;

    if (strategy === "fixed") {
      const equalTarget = Math.ceil(agent.premium / W);
      contribution = Math.min(capacity, goal, equalTarget);
    } else if (strategy === "catch_up") {
      const reactiveTarget = Math.ceil(goal / remainingWeeksIncludingCurrent);
      contribution = Math.min(capacity, goal, reactiveTarget);
    } else if (strategy === "max_affordable") {
      contribution = Math.min(capacity, goal);
    } else {
      // Shared APE 3.0 causal decision function (identical to Customer Workspace)
      const decision = decideAdaptiveContribution({
        currentIncome: wk.income,
        currentEssentials: wk.cost,
        buffer: agent.buffer,
        capPct: agent.capPct,
        remainingGoal: goal,
        currentCapacity: capacity,
        estimatedFutureCapacity: causalFutureTotalCap,
        weekIndex: t,
        totalWeeks: W,
        remainingEligibleWeeks: remainingWeeksIncludingCurrent,
        preference: strategy,
      });
      contribution = decision.contribution;
    }

    // Independent affordability audit
    if (
      contribution < 0 ||
      contribution > capacity ||
      contribution > goal ||
      (disposable === 0 && contribution > 0)
    ) {
      violations += 1;
    }

    reserve += contribution;
    totalDisposable += disposable;
    totalContributed += contribution;
    totalIncome += wk.income;
    if (t < earlyCutoff) {
      earlyDisposable += disposable;
      earlyContributed += contribution;
    }

    // Separate causal shortfall-risk estimator evaluated before the final week
    if (options?.evaluateWarnings && t < W - 1) {
      const risk = estimateCausalShortfallRisk({
        observedIncomes,
        observedCosts,
        observedShockCount,
        baselineIncome: agent.baselineIncome,
        baselineCost: agent.baselineCost,
        buffer: agent.buffer,
        capPct: agent.capPct,
        remainingGoalAfterCurrentWeek: Math.max(0, agent.premium - reserve),
        remainingFutureWeeks: W - t - 1,
      });
      causalRiskByWeek.push(risk.modelShortfallProbability);
    }
  }

  const shortfall = Math.max(0, agent.premium - reserve);
  return {
    reserve,
    shortfall,
    ready: shortfall === 0,
    violations,
    totalDisposable,
    totalContributed,
    earlyDisposable,
    earlyContributed,
    totalIncome,
    causalRiskByWeek,
  };
}

function evaluateWarningThreshold(
  agents: SyntheticPolicyholderAgent[],
  outcomes: AgentRunOutcome[],
  weeksPerCycle: number,
  thresholdPct: number
): {
  summary: WarningThresholdComparison;
  missedAttribution: MissedWarningAttribution;
} {
  const threshold = thresholdPct / 100;
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;
  let leadSum = 0;

  let finalWeekShockCount = 0;
  let midCycleShockCount = 0;
  let gradualCapacityErosionCount = 0;

  for (let i = 0; i < agents.length; i++) {
    const o = outcomes[i];
    const a = agents[i];
    let firstWarnWeek: number | null = null;

    for (let wIdx = 0; wIdx < o.causalRiskByWeek.length; wIdx++) {
      if (o.causalRiskByWeek[wIdx] >= threshold) {
        firstWarnWeek = wIdx + 1;
        break;
      }
    }

    const warned = firstWarnWeek !== null;
    const actualShortfall = !o.ready;

    if (warned && actualShortfall) {
      tp++;
      leadSum += weeksPerCycle - firstWarnWeek!;
    } else if (warned && !actualShortfall) {
      fp++;
    } else if (!warned && actualShortfall) {
      fn++;
      // Post-hoc event-level attribution for missed warnings
      const lastWeekShock = a.weeks[a.weeks.length - 1]?.shockType !== "none";
      const midShock = a.weeks
        .slice(1, -1)
        .some((wk) => wk.shockType !== "none");
      if (lastWeekShock) {
        finalWeekShockCount++;
      } else if (midShock) {
        midCycleShockCount++;
      } else {
        gradualCapacityErosionCount++;
      }
    } else {
      tn++;
    }
  }

  const precisionPct =
    tp + fp > 0 ? Number(((tp / (tp + fp)) * 100).toFixed(1)) : 0;
  const recallPct =
    tp + fn > 0 ? Number(((tp / (tp + fn)) * 100).toFixed(1)) : 0;
  const falsePositiveRatePct =
    fp + tn > 0 ? Number(((fp / (fp + tn)) * 100).toFixed(1)) : 0;
  const missedShortfallRatePct =
    tp + fn > 0 ? Number(((fn / (tp + fn)) * 100).toFixed(1)) : 0;
  const avgLeadTimeWeeks = tp > 0 ? Number((leadSum / tp).toFixed(2)) : 0;

  const fnDenom = Math.max(1, fn);
  return {
    summary: {
      thresholdPct,
      truePositives: tp,
      falsePositives: fp,
      missedShortfalls: fn,
      trueNegatives: tn,
      precisionPct,
      recallPct,
      falsePositiveRatePct,
      missedShortfallRatePct,
      avgLeadTimeWeeks,
    },
    missedAttribution: {
      finalWeekShockCount,
      finalWeekShockSharePct:
        fn > 0 ? Number(((finalWeekShockCount / fnDenom) * 100).toFixed(1)) : 0,
      midCycleShockCount,
      midCycleShockSharePct:
        fn > 0 ? Number(((midCycleShockCount / fnDenom) * 100).toFixed(1)) : 0,
      gradualCapacityErosionCount,
      gradualCapacityErosionSharePct:
        fn > 0
          ? Number(((gradualCapacityErosionCount / fnDenom) * 100).toFixed(1))
          : 0,
    },
  };
}

export function evaluatePopulation(
  agents: SyntheticPolicyholderAgent[],
  weeksPerCycle: number,
  options?: { evaluateWarnings?: boolean }
): {
  strategies: Record<PieStrategyKey, StrategyMetrics>;
  earlyWarning: EarlyWarningMetrics;
  byOccupation: OccupationBreakdownRow[];
} {
  const N = Math.max(1, agents.length);
  const evaluateWarnings = options?.evaluateWarnings ?? true;

  const outcomesByStrategy: Record<PieStrategyKey, AgentRunOutcome[]> = {
    fixed: new Array(agents.length),
    catch_up: new Array(agents.length),
    liquidity_first: new Array(agents.length),
    balanced: new Array(agents.length),
    premium_priority: new Array(agents.length),
    max_affordable: new Array(agents.length),
  };

  for (let i = 0; i < agents.length; i++) {
    const a = agents[i];
    outcomesByStrategy.fixed[i] = simulateAgentStrategy(a, "fixed");
    outcomesByStrategy.catch_up[i] = simulateAgentStrategy(a, "catch_up");
    outcomesByStrategy.liquidity_first[i] = simulateAgentStrategy(
      a,
      "liquidity_first"
    );
    outcomesByStrategy.balanced[i] = simulateAgentStrategy(a, "balanced", {
      evaluateWarnings,
    });
    outcomesByStrategy.premium_priority[i] = simulateAgentStrategy(
      a,
      "premium_priority"
    );
    outcomesByStrategy.max_affordable[i] = simulateAgentStrategy(
      a,
      "max_affordable"
    );
  }

  const rawReadyPct: Record<PieStrategyKey, number> = {
    fixed: 0,
    catch_up: 0,
    liquidity_first: 0,
    balanced: 0,
    premium_priority: 0,
    max_affordable: 0,
  };

  for (const key of STRATEGY_KEYS) {
    let rCount = 0;
    const arr = outcomesByStrategy[key];
    for (let i = 0; i < arr.length; i++) {
      if (arr[i].ready) rCount++;
    }
    rawReadyPct[key] = (rCount / N) * 100;
  }

  const strategies = {} as Record<PieStrategyKey, StrategyMetrics>;

  for (const key of STRATEGY_KEYS) {
    const outs = outcomesByStrategy[key];
    let readyCount = 0;
    let shortfallSum = 0;
    let unreadyCount = 0;
    let violationCount = 0;
    let liquidityPctSum = 0;
    let liquidityDenomCount = 0;
    let earlyLiquidityPctSum = 0;
    let earlyLiquidityDenomCount = 0;
    let burdenPctSum = 0;
    let shockedTotal = 0;
    let shockedReady = 0;

    const buckets = [0, 0, 0, 0, 0];

    for (let i = 0; i < agents.length; i++) {
      const o = outs[i];
      const a = agents[i];
      if (o.ready) {
        readyCount++;
      } else {
        unreadyCount++;
        shortfallSum += o.shortfall;
      }
      violationCount += o.violations;

      if (o.totalDisposable > 0) {
        liquidityPctSum +=
          ((o.totalDisposable - o.totalContributed) / o.totalDisposable) * 100;
        liquidityDenomCount++;
      }
      if (o.earlyDisposable > 0) {
        earlyLiquidityPctSum +=
          ((o.earlyDisposable - o.earlyContributed) / o.earlyDisposable) * 100;
        earlyLiquidityDenomCount++;
      }
      if (o.totalIncome > 0) {
        burdenPctSum += (o.totalContributed / o.totalIncome) * 100;
      }
      if (a.experiencedShock) {
        shockedTotal++;
        if (o.ready) shockedReady++;
      }

      const pct = Math.min(100, (o.reserve / a.premium) * 100);
      if (pct >= 100) buckets[4]++;
      else if (pct >= 75) buckets[3]++;
      else if (pct >= 50) buckets[2]++;
      else if (pct >= 25) buckets[1]++;
      else buckets[0]++;
    }

    const readyRate = Number(((readyCount / N) * 100).toFixed(2));
    const bucketLabels = ["0–24%", "25–49%", "50–74%", "75–99%", "100% Ready"];

    strategies[key] = {
      key,
      label: STRATEGY_LABELS[key],
      shortLabel: STRATEGY_SHORT_LABELS[key],
      fundingReadinessRatePct: readyRate,
      readyCount,
      readinessLiftVsFixedPp: Number(
        (rawReadyPct[key] - rawReadyPct.fixed).toFixed(2)
      ),
      readinessLiftVsCatchUpPp: Number(
        (rawReadyPct[key] - rawReadyPct.catch_up).toFixed(2)
      ),
      readinessLiftVsLegacyApePp: Number(
        (rawReadyPct[key] - rawReadyPct.liquidity_first).toFixed(2)
      ),
      readinessDiffVsMaxAffordablePp: Number(
        (rawReadyPct[key] - rawReadyPct.max_affordable).toFixed(2)
      ),
      avgShortfallInr: Number((shortfallSum / N).toFixed(1)),
      avgShortfallAmongUnreadyInr:
        unreadyCount > 0 ? Math.round(shortfallSum / unreadyCount) : 0,
      affordabilityViolationCount: violationCount,
      affordabilityViolationRatePct: Number(
        ((violationCount / (N * weeksPerCycle)) * 100).toFixed(3)
      ),
      avgLiquidityRetainedPct:
        liquidityDenomCount > 0
          ? Number((liquidityPctSum / liquidityDenomCount).toFixed(2))
          : 100,
      earlyLiquidityRetainedPct:
        earlyLiquidityDenomCount > 0
          ? Number((earlyLiquidityPctSum / earlyLiquidityDenomCount).toFixed(2))
          : 100,
      avgWeeklyBurdenPct: Number((burdenPctSum / N).toFixed(2)),
      shockRecoveryRatePct:
        shockedTotal > 0
          ? Number(((shockedReady / shockedTotal) * 100).toFixed(1))
          : 100,
      readinessDistribution: bucketLabels.map((bucket, idx) => ({
        bucket,
        count: buckets[idx],
        pct: Number(((buckets[idx] / N) * 100).toFixed(1)),
      })),
    };
  }

  // Evaluate separate causal early-warning estimator on default Balanced Protection strategy
  const thresholdResults = WARNING_THRESHOLDS_PCT.map((th) =>
    evaluateWarningThreshold(
      agents,
      outcomesByStrategy.balanced,
      weeksPerCycle,
      th
    )
  );
  const defaultIdx = WARNING_THRESHOLDS_PCT.indexOf(
    DEFAULT_WARNING_THRESHOLD_PCT
  );
  const activeRes = thresholdResults[defaultIdx >= 0 ? defaultIdx : 1];

  const earlyWarning: EarlyWarningMetrics = {
    strategyEvaluated: "balanced",
    activeThresholdPct: activeRes.summary.thresholdPct,
    truePositives: activeRes.summary.truePositives,
    falsePositives: activeRes.summary.falsePositives,
    missedShortfalls: activeRes.summary.missedShortfalls,
    trueNegatives: activeRes.summary.trueNegatives,
    precisionPct: activeRes.summary.precisionPct,
    recallPct: activeRes.summary.recallPct,
    falsePositiveRatePct: activeRes.summary.falsePositiveRatePct,
    missedShortfallRatePct: activeRes.summary.missedShortfallRatePct,
    avgLeadTimeWeeks: activeRes.summary.avgLeadTimeWeeks,
    missedAttribution: activeRes.missedAttribution,
    thresholdComparisons: thresholdResults.map((r) => r.summary),
  };

  // Occupation breakdown
  const occMap = new Map<PieOccupation, number[]>();
  for (let i = 0; i < agents.length; i++) {
    const occ = agents[i].occupation;
    const list = occMap.get(occ) ?? [];
    list.push(i);
    occMap.set(occ, list);
  }

  const byOccupation: OccupationBreakdownRow[] = OCCUPATION_LIST.filter((o) =>
    occMap.has(o.key)
  ).map((spec) => {
    const idxs = occMap.get(spec.key)!;
    const c = idxs.length;
    const pctOf = (k: PieStrategyKey) =>
      Number(
        (
          (idxs.filter((idx) => outcomesByStrategy[k][idx].ready).length / c) *
          100
        ).toFixed(1)
      );
    const balancedShortfall = Number(
      (
        idxs.reduce(
          (s, idx) => s + outcomesByStrategy.balanced[idx].shortfall,
          0
        ) / c
      ).toFixed(1)
    );
    return {
      occupation: spec.key,
      label: OCCUPATION_SPECS[spec.key].label,
      count: c,
      fixedReadyPct: pctOf("fixed"),
      catchUpReadyPct: pctOf("catch_up"),
      liquidityFirstReadyPct: pctOf("liquidity_first"),
      balancedReadyPct: pctOf("balanced"),
      premiumPriorityReadyPct: pctOf("premium_priority"),
      maxAffordableReadyPct: pctOf("max_affordable"),
      balancedAvgShortfallInr: balancedShortfall,
    };
  });

  return { strategies, earlyWarning, byOccupation };
}

function deriveFailureScenarios(
  strategies: Record<PieStrategyKey, StrategyMetrics>,
  earlyWarning: EarlyWarningMetrics
): FailureScenarioNote[] {
  const notes: FailureScenarioNote[] = [];

  notes.push({
    title:
      "Maximum Affordable retains a pure readiness edge over all APE 3.0 modes",
    observation: `Maximum Affordable reached ${strategies.max_affordable.fundingReadinessRatePct}% readiness vs. ${strategies.balanced.fundingReadinessRatePct}% for Balanced Protection (${strategies.balanced.readinessDiffVsMaxAffordablePp} pp) and ${strategies.premium_priority.fundingReadinessRatePct}% for Premium Priority (${strategies.premium_priority.readinessDiffVsMaxAffordablePp} pp).`,
    whyItHappens:
      `When weekly caps are fixed and contributions are fully followed, front-loading 100% of affordable capacity always minimizes exposure to later shocks, at the expense of early-cycle household liquidity (${strategies.max_affordable.earlyLiquidityRetainedPct}% vs. ${strategies.balanced.earlyLiquidityRetainedPct}% for Balanced and ${strategies.liquidity_first.earlyLiquidityRetainedPct}% for Liquidity First). APE 3.0 intentionally exposes this trade-off as a customer preference rather than forcing maximum cash extraction.`,
  });

  if (earlyWarning.missedShortfalls > 0) {
    const attr = earlyWarning.missedAttribution;
    notes.push({
      title:
        "Event-level early-warning misses include both sudden shocks and gradual erosion",
      observation: `${earlyWarning.missedShortfallRatePct}% of actual shortfalls (${earlyWarning.missedShortfalls} cases at ${earlyWarning.activeThresholdPct}% threshold) were missed prior to Week ${earlyWarning.thresholdComparisons.length > 0 ? "4" : "final"}. Attribution: ${attr.finalWeekShockSharePct}% had a final-week shock, ${attr.midCycleShockSharePct}% had a mid-cycle shock, and ${attr.gradualCapacityErosionSharePct}% experienced gradual capacity erosion without a discrete shock.`,
      whyItHappens:
        "Under strict zero-leakage causality, sudden shocks cannot be guaranteed predictable in advance, and lowering the warning threshold trades higher recall for higher false-positive alert fatigue (see threshold table).",
    });
  }

  notes.push({
    title: "Structural zero-surplus households cannot be solved by pacing alone",
    observation: `${(100 - strategies.max_affordable.fundingReadinessRatePct).toFixed(2)}% of simulated households could not reach 100% readiness even under Maximum Affordable.`,
    whyItHappens:
      "When essentials + emergency buffer leave insufficient cumulative surplus across the cycle, Jeevan360 refuses to violate contribution caps. Furthermore, 0% simulated cap violations do not prove real-world household affordability if unmodeled obligations exist.",
  });

  return notes;
}

/**
 * Run a full, reproducible Protection Impact Engine experiment across all 6 strategies,
 * multi-seed validation, and stress scenarios.
 */
export function runPieExperiment(
  config: PieSimulationConfig
): PieExperimentResult {
  const t0 = performance.now();
  const agents = generateSyntheticCohort(config);
  const shockedCount = agents.filter((a) => a.experiencedShock).length;

  const { strategies, earlyWarning, byOccupation } = evaluatePopulation(
    agents,
    config.weeksPerCycle,
    { evaluateWarnings: true }
  );

  // Multi-seed sensitivity: use standard alternative seeds when primary seed is 202603
  const sensitivitySize = Math.min(config.populationSize, 2000);
  const altSeeds =
    config.seed === 202603
      ? [...ALTERNATIVE_VALIDATION_SEEDS]
      : [config.seed + 101, config.seed + 202, config.seed + 303];

  const multiSeedSensitivity: SeedSensitivityPoint[] = [
    {
      seed: config.seed,
      label: `Primary (N=${config.populationSize.toLocaleString("en-IN")})`,
      fixedReadyPct: strategies.fixed.fundingReadinessRatePct,
      catchUpReadyPct: strategies.catch_up.fundingReadinessRatePct,
      liquidityFirstReadyPct: strategies.liquidity_first.fundingReadinessRatePct,
      balancedReadyPct: strategies.balanced.fundingReadinessRatePct,
      premiumPriorityReadyPct:
        strategies.premium_priority.fundingReadinessRatePct,
      maxAffordableReadyPct: strategies.max_affordable.fundingReadinessRatePct,
      balancedVsFixedPp: strategies.balanced.readinessLiftVsFixedPp,
      balancedVsLegacyPp: strategies.balanced.readinessLiftVsLegacyApePp,
    },
    ...altSeeds.map((s) => {
      const subAgents = generateSyntheticCohort({
        ...config,
        seed: s,
        populationSize: sensitivitySize,
      });
      const subEval = evaluatePopulation(subAgents, config.weeksPerCycle, {
        evaluateWarnings: false,
      });
      return {
        seed: s,
        label: `Alt seed (N=${sensitivitySize.toLocaleString("en-IN")})`,
        fixedReadyPct: subEval.strategies.fixed.fundingReadinessRatePct,
        catchUpReadyPct: subEval.strategies.catch_up.fundingReadinessRatePct,
        liquidityFirstReadyPct:
          subEval.strategies.liquidity_first.fundingReadinessRatePct,
        balancedReadyPct: subEval.strategies.balanced.fundingReadinessRatePct,
        premiumPriorityReadyPct:
          subEval.strategies.premium_priority.fundingReadinessRatePct,
        maxAffordableReadyPct:
          subEval.strategies.max_affordable.fundingReadinessRatePct,
        balancedVsFixedPp: subEval.strategies.balanced.readinessLiftVsFixedPp,
        balancedVsLegacyPp:
          subEval.strategies.balanced.readinessLiftVsLegacyApePp,
      };
    }),
  ];

  // High-stress & lower-stress regime checks
  const stressSize = Math.min(config.populationSize, 2000);
  const stressDefs: {
    id: "high_stress" | "lower_stress";
    label: string;
    seed: number;
    shockProbability: number;
    volatilityScale: number;
  }[] = [
    {
      id: "high_stress",
      label: "High Stress (30% shock · 1.5× vol)",
      seed: 982135,
      shockProbability: 0.3,
      volatilityScale: 1.5,
    },
    {
      id: "lower_stress",
      label: "Lower Stress (5% shock · 0.75× vol)",
      seed: 184625,
      shockProbability: 0.05,
      volatilityScale: 0.75,
    },
  ];

  const stressScenarios: StressScenarioPoint[] = stressDefs.map((def) => {
    const subAgents = generateSyntheticCohort({
      ...config,
      populationSize: stressSize,
      seed: def.seed,
      shockProbability: def.shockProbability,
      volatilityScale: def.volatilityScale,
    });
    const subEval = evaluatePopulation(subAgents, config.weeksPerCycle, {
      evaluateWarnings: false,
    });
    return {
      id: def.id,
      label: def.label,
      seed: def.seed,
      shockProbability: def.shockProbability,
      volatilityScale: def.volatilityScale,
      populationSize: stressSize,
      fixedReadyPct: subEval.strategies.fixed.fundingReadinessRatePct,
      catchUpReadyPct: subEval.strategies.catch_up.fundingReadinessRatePct,
      liquidityFirstReadyPct:
        subEval.strategies.liquidity_first.fundingReadinessRatePct,
      balancedReadyPct: subEval.strategies.balanced.fundingReadinessRatePct,
      premiumPriorityReadyPct:
        subEval.strategies.premium_priority.fundingReadinessRatePct,
      maxAffordableReadyPct:
        subEval.strategies.max_affordable.fundingReadinessRatePct,
      balancedEarlyLiquidityPct:
        subEval.strategies.balanced.earlyLiquidityRetainedPct,
      balancedAvgShortfallInr: subEval.strategies.balanced.avgShortfallInr,
    };
  });

  const failureScenarios = deriveFailureScenarios(strategies, earlyWarning);
  const runtimeMs = Math.max(1, Math.round(performance.now() - t0));

  return {
    config,
    runtimeMs,
    totalSimulated: agents.length,
    shockedCount,
    strategies,
    earlyWarning,
    byOccupation,
    multiSeedSensitivity,
    stressScenarios,
    failureScenarios,
  };
}

/**
 * Transparent, conservative Insurer Business Impact Calculator.
 *
 * Scientific & accounting safeguards:
 *  - Upper-bounds readiness lift at (100 - baselineReadinessPct) so readiness cannot exceed 100%.
 *  - Preserves negative experimental lifts instead of silently clamping them to 0.
 *  - Uses single 4-week cycle premium by default; multi-cycle totals require explicit cyclesPerYear > 1.
 *  - Never labels incremental premium collections as profit.
 */
export function calculateBusinessImpact(
  inputs: BusinessImpactInputs
): BusinessImpactOutput {
  const eligible = Math.max(0, Math.floor(inputs.eligiblePolicyholders));
  const baseline = Math.min(100, Math.max(0, inputs.baselineReadinessPct));
  const maxAllowableLiftPp = Number((100 - baseline).toFixed(2));
  const minAllowableLiftPp = Number((-baseline).toFixed(2));

  // Clamp strictly to valid probability bounds [ -baseline, 100 - baseline ] while preserving negative outcomes
  const effectiveLiftPp = Number(
    Math.min(
      maxAllowableLiftPp,
      Math.max(minAllowableLiftPp, inputs.readinessLiftPp)
    ).toFixed(2)
  );
  const projectedReadinessPct = Number(
    (baseline + effectiveLiftPp).toFixed(2)
  );
  const isNegativeOutcome = effectiveLiftPp < 0;

  const additionalReadyPolicyholders = Math.round(
    (eligible * effectiveLiftPp) / 100
  );
  const conversionRate =
    Math.max(0, Math.min(100, inputs.readinessToPaymentConversionPct)) / 100;
  const estimatedAdditionalPayingPolicies = Math.round(
    additionalReadyPolicyholders * conversionRate
  );

  const cyclePremium = Math.max(0, inputs.cyclePremiumInr);
  const cycles = Math.max(1, Math.min(12, Math.floor(inputs.cyclesPerYear)));

  const singleCycleIncrementalPremiumInr =
    estimatedAdditionalPayingPolicies * cyclePremium;
  const illustrativeMultiCyclePremiumInr =
    singleCycleIncrementalPremiumInr * cycles;

  const estimatedInterventionCount = Math.round(
    (eligible * Math.max(0, Math.min(100, inputs.interventionReachPct))) / 100
  );
  const estimatedInterventionCostInr =
    estimatedInterventionCount * Math.max(0, inputs.costPerInterventionInr);

  return {
    effectiveLiftPp,
    maxAllowableLiftPp,
    projectedReadinessPct,
    isNegativeOutcome,
    additionalReadyPolicyholders,
    estimatedAdditionalPayingPolicies,
    singleCycleIncrementalPremiumInr,
    illustrativeMultiCyclePremiumInr,
    estimatedInterventionCount,
    estimatedInterventionCostInr,
    netSingleCyclePremiumAfterInterventionCostInr:
      singleCycleIncrementalPremiumInr - estimatedInterventionCostInr,
    netMultiCyclePremiumAfterInterventionCostInr:
      illustrativeMultiCyclePremiumInr - estimatedInterventionCostInr * cycles,
  };
}
