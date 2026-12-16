import { calculateWeeklyCapacity } from "../ape/engine";
import { generateSyntheticCohort, OCCUPATION_LIST, OCCUPATION_SPECS } from "./generator";
import type {
  BusinessImpactInputs,
  BusinessImpactOutput,
  EarlyWarningMetrics,
  FailureScenarioNote,
  OccupationBreakdownRow,
  PieExperimentResult,
  PieOccupation,
  PieSimulationConfig,
  PieStrategyKey,
  SeedSensitivityPoint,
  StrategyMetrics,
  SyntheticPolicyholderAgent,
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

interface AgentRunOutcome {
  reserve: number;
  shortfall: number;
  ready: boolean;
  violations: number;
  totalDisposable: number;
  totalContributed: number;
  earlyDisposable: number;
  earlyContributed: number;
  totalIncome: number;
  firstWarningWeek: number | null; // 1-indexed week when shortfall was first flagged causally
}

/**
 * Sequential, strictly causal decision simulation for a single policyholder.
 * At week t, NO strategy can read weeks[t+1..W-1]. Future estimates use only
 * baseline prior + realized history up to week t (zero future-data leakage).
 */
export function simulateAgentStrategy(
  agent: SyntheticPolicyholderAgent,
  strategy: PieStrategyKey
): AgentRunOutcome {
  const W = agent.weeks.length;
  let reserve = 0;
  let violations = 0;
  let totalDisposable = 0;
  let totalContributed = 0;
  let earlyDisposable = 0;
  let earlyContributed = 0;
  let totalIncome = 0;
  let firstWarningWeek: number | null = null;

  let observedIncomeSum = 0;
  let observedCostSum = 0;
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

    // Causal forecast of future weeks (t+1 .. W-1): blends initial baseline prior with observed history up to week t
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
      // Jeevan360 Adaptive Protection Engine (strictly causal)
      const totalCausalCap = capacity + causalFutureTotalCap;
      if (totalCausalCap > 0) {
        contribution = Math.min(
          capacity,
          goal,
          Math.ceil((goal * capacity) / totalCausalCap)
        );
      } else {
        contribution = 0;
      }

      // Causal early-shortfall detection at week t (before final week)
      if (
        t < W - 1 &&
        firstWarningWeek === null &&
        reserve + totalCausalCap < agent.premium
      ) {
        firstWarningWeek = t + 1;
      }
    }

    // Independent affordability audit
    if (
      contribution < 0 ||
      contribution > capacity ||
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
    firstWarningWeek,
  };
}

const STRATEGY_LABELS: Record<PieStrategyKey, string> = {
  fixed: "Fixed Weekly Savings",
  catch_up: "Reactive Catch-Up",
  max_affordable: "Maximum Affordable",
  adaptive: "Jeevan360 Adaptive (APE)",
};

const STRATEGY_KEYS: PieStrategyKey[] = [
  "fixed",
  "catch_up",
  "max_affordable",
  "adaptive",
];

function evaluatePopulation(
  agents: SyntheticPolicyholderAgent[],
  weeksPerCycle: number
): {
  strategies: Record<PieStrategyKey, StrategyMetrics>;
  earlyWarning: EarlyWarningMetrics;
  byOccupation: OccupationBreakdownRow[];
} {
  const N = Math.max(1, agents.length);
  const outcomesByStrategy: Record<PieStrategyKey, AgentRunOutcome[]> = {
    fixed: new Array(agents.length),
    catch_up: new Array(agents.length),
    max_affordable: new Array(agents.length),
    adaptive: new Array(agents.length),
  };

  for (let i = 0; i < agents.length; i++) {
    const a = agents[i];
    outcomesByStrategy.fixed[i] = simulateAgentStrategy(a, "fixed");
    outcomesByStrategy.catch_up[i] = simulateAgentStrategy(a, "catch_up");
    outcomesByStrategy.max_affordable[i] = simulateAgentStrategy(
      a,
      "max_affordable"
    );
    outcomesByStrategy.adaptive[i] = simulateAgentStrategy(a, "adaptive");
  }

  const rawReadyPct: Record<PieStrategyKey, number> = {
    fixed: 0,
    catch_up: 0,
    max_affordable: 0,
    adaptive: 0,
  };

  for (const key of STRATEGY_KEYS) {
    const readyCount = outcomesByStrategy[key].filter((o) => o.ready).length;
    rawReadyPct[key] = (readyCount / N) * 100;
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

    const buckets = [0, 0, 0, 0, 0]; // 0-24, 25-49, 50-74, 75-99, 100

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

    const readyRate = Number(((readyCount / N) * 100).toFixed(1));
    const bucketLabels = ["0–24%", "25–49%", "50–74%", "75–99%", "100% Ready"];

    strategies[key] = {
      key,
      label: STRATEGY_LABELS[key],
      fundingReadinessRatePct: readyRate,
      readyCount,
      readinessLiftVsFixedPp: Number(
        (rawReadyPct[key] - rawReadyPct.fixed).toFixed(1)
      ),
      readinessLiftVsCatchUpPp: Number(
        (rawReadyPct[key] - rawReadyPct.catch_up).toFixed(1)
      ),
      readinessDiffVsMaxAffordablePp: Number(
        (rawReadyPct[key] - rawReadyPct.max_affordable).toFixed(1)
      ),
      avgShortfallInr: Math.round(shortfallSum / N),
      avgShortfallAmongUnreadyInr:
        unreadyCount > 0 ? Math.round(shortfallSum / unreadyCount) : 0,
      affordabilityViolationCount: violationCount,
      affordabilityViolationRatePct: Number(
        ((violationCount / (N * weeksPerCycle)) * 100).toFixed(3)
      ),
      avgLiquidityRetainedPct:
        liquidityDenomCount > 0
          ? Number((liquidityPctSum / liquidityDenomCount).toFixed(1))
          : 100,
      earlyLiquidityRetainedPct:
        earlyLiquidityDenomCount > 0
          ? Number((earlyLiquidityPctSum / earlyLiquidityDenomCount).toFixed(1))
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

  // Early warning signal evaluation on Adaptive strategy
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;
  let leadSum = 0;

  for (let i = 0; i < agents.length; i++) {
    const o = outcomesByStrategy.adaptive[i];
    const warned = o.firstWarningWeek !== null;
    const actualShortfall = !o.ready;

    if (warned && actualShortfall) {
      tp++;
      leadSum += weeksPerCycle - o.firstWarningWeek!;
    } else if (warned && !actualShortfall) {
      fp++;
    } else if (!warned && actualShortfall) {
      fn++;
    } else {
      tn++;
    }
  }

  const earlyWarning: EarlyWarningMetrics = {
    truePositives: tp,
    falsePositives: fp,
    missedShortfalls: fn,
    trueNegatives: tn,
    falsePositiveRatePct:
      fp + tn > 0 ? Number(((fp / (fp + tn)) * 100).toFixed(1)) : 0,
    missedShortfallRatePct:
      tp + fn > 0 ? Number(((fn / (tp + fn)) * 100).toFixed(1)) : 0,
    avgLeadTimeWeeks: tp > 0 ? Number((leadSum / tp).toFixed(2)) : 0,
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
    const adaptiveShortfall = Math.round(
      idxs.reduce((s, idx) => s + outcomesByStrategy.adaptive[idx].shortfall, 0) /
        c
    );
    return {
      occupation: spec.key,
      label: OCCUPATION_SPECS[spec.key].label,
      count: c,
      fixedReadyPct: pctOf("fixed"),
      catchUpReadyPct: pctOf("catch_up"),
      maxAffordableReadyPct: pctOf("max_affordable"),
      adaptiveReadyPct: pctOf("adaptive"),
      adaptiveAvgShortfallInr: adaptiveShortfall,
    };
  });

  return { strategies, earlyWarning, byOccupation };
}

function deriveFailureScenarios(
  strategies: Record<PieStrategyKey, StrategyMetrics>,
  earlyWarning: EarlyWarningMetrics
): FailureScenarioNote[] {
  const notes: FailureScenarioNote[] = [];

  if (strategies.adaptive.readinessDiffVsMaxAffordablePp < 0) {
    notes.push({
      title: "Late-cycle unpredicted shocks favor Maximum Affordable front-loading",
      observation: `Maximum Affordable reached ${strategies.max_affordable.fundingReadinessRatePct}% readiness vs. ${strategies.adaptive.fundingReadinessRatePct}% for Jeevan360 Adaptive (${strategies.adaptive.readinessDiffVsMaxAffordablePp} pp).`,
      whyItHappens:
        "Because Adaptive does not peek at future shocks, it leaves more early liquidity with the customer (Week 1–2 retained surplus: " +
        `${strategies.adaptive.earlyLiquidityRetainedPct}% vs. ${strategies.max_affordable.earlyLiquidityRetainedPct}% for Max Affordable). If an unexpected shock hits in the final week, front-loading retains a readiness edge at the cost of higher early cash drain.`,
    });
  }

  if (earlyWarning.missedShortfallRatePct > 0) {
    notes.push({
      title: "Final-week shocks cannot be predicted in advance",
      observation: `${earlyWarning.missedShortfallRatePct}% of actual shortfalls (${earlyWarning.missedShortfalls} cases) occurred without a prior-week warning.`,
      whyItHappens:
        "Under strict zero-leakage causality, a sudden medical emergency, repair, or missed shift occurring in the final week cannot be known in Weeks 1–3.",
    });
  }

  notes.push({
    title: "Structural zero-surplus households cannot be solved by pacing alone",
    observation: `Even under optimal pacing, ${100 - strategies.max_affordable.fundingReadinessRatePct > 0 ? `${(100 - strategies.max_affordable.fundingReadinessRatePct).toFixed(1)}%` : "a subset"} of simulated households lack enough total disposable surplus across the entire cycle.`,
    whyItHappens:
      "When essentials + buffer leave insufficient cumulative surplus, Jeevan360 intentionally refuses to violate affordability caps and instead surfaces early servicing guidance.",
  });

  return notes;
}

/**
 * Run a full, reproducible Protection Impact Engine experiment including
 * multi-seed sensitivity checks across 3 deterministic seeds.
 */
export function runPieExperiment(
  config: PieSimulationConfig
): PieExperimentResult {
  const t0 = performance.now();
  const agents = generateSyntheticCohort(config);
  const shockedCount = agents.filter((a) => a.experiencedShock).length;

  const { strategies, earlyWarning, byOccupation } = evaluatePopulation(
    agents,
    config.weeksPerCycle
  );

  // Multi-seed sensitivity (capped at 1,500 per secondary seed so 10k main runs stay crisp)
  const sensitivitySize = Math.min(config.populationSize, 1500);
  const seeds = [config.seed, config.seed + 101, config.seed + 202];
  const multiSeedSensitivity: SeedSensitivityPoint[] = seeds.map((s, idx) => {
    if (idx === 0) {
      return {
        seed: s,
        fixedReadyPct: strategies.fixed.fundingReadinessRatePct,
        catchUpReadyPct: strategies.catch_up.fundingReadinessRatePct,
        maxAffordableReadyPct: strategies.max_affordable.fundingReadinessRatePct,
        adaptiveReadyPct: strategies.adaptive.fundingReadinessRatePct,
        adaptiveVsFixedPp: strategies.adaptive.readinessLiftVsFixedPp,
      };
    }
    const subAgents = generateSyntheticCohort({
      ...config,
      seed: s,
      populationSize: sensitivitySize,
    });
    const subEval = evaluatePopulation(subAgents, config.weeksPerCycle);
    return {
      seed: s,
      fixedReadyPct: subEval.strategies.fixed.fundingReadinessRatePct,
      catchUpReadyPct: subEval.strategies.catch_up.fundingReadinessRatePct,
      maxAffordableReadyPct:
        subEval.strategies.max_affordable.fundingReadinessRatePct,
      adaptiveReadyPct: subEval.strategies.adaptive.fundingReadinessRatePct,
      adaptiveVsFixedPp: subEval.strategies.adaptive.readinessLiftVsFixedPp,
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
    failureScenarios,
  };
}

/**
 * Transparent, conservative Insurer Business Impact Calculator.
 * Explicitly separates projected readiness from actual payment conversion
 * and never labels incremental premium collections as profit.
 */
export function calculateBusinessImpact(
  inputs: BusinessImpactInputs
): BusinessImpactOutput {
  const eligible = Math.max(0, Math.floor(inputs.eligiblePolicyholders));
  const additionalReadyPolicyholders = Math.round(
    (eligible * Math.max(0, inputs.readinessLiftPp)) / 100
  );
  const estimatedAdditionalPayingPolicies = Math.round(
    (additionalReadyPolicyholders *
      Math.max(0, Math.min(100, inputs.readinessToPaymentConversionPct))) /
      100
  );
  const illustrativeIncrementalPremiumInr =
    estimatedAdditionalPayingPolicies * Math.max(0, inputs.avgAnnualPremiumInr);
  const estimatedInterventionCount = Math.round(
    (eligible * Math.max(0, Math.min(100, inputs.interventionReachPct))) / 100
  );
  const estimatedInterventionCostInr =
    estimatedInterventionCount * Math.max(0, inputs.costPerInterventionInr);

  return {
    additionalReadyPolicyholders,
    estimatedAdditionalPayingPolicies,
    illustrativeIncrementalPremiumInr,
    estimatedInterventionCount,
    estimatedInterventionCostInr,
    netIllustrativePremiumAfterInterventionCostInr:
      illustrativeIncrementalPremiumInr - estimatedInterventionCostInr,
  };
}
