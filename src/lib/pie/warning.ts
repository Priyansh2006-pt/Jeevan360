import { calculateWeeklyCapacity } from "../ape/engine";

export interface CausalWarningInput {
  observedIncomes: number[]; // realized incomes for weeks 0..t ONLY
  observedCosts: number[]; // realized costs for weeks 0..t ONLY
  observedShockCount: number; // shocks observed in weeks 0..t ONLY
  baselineIncome: number;
  baselineCost: number;
  buffer: number;
  capPct: number;
  remainingGoalAfterCurrentWeek: number;
  remainingFutureWeeks: number; // W - t - 1 (must be >= 1)
}

export interface CausalWarningEstimate {
  /** Model-based shortfall probability in [0, 1]; uncalibrated against real customer data. */
  modelShortfallProbability: number;
  conservativeFutureCapacity: number;
  expectedFutureCapacity: number;
  observedVolatilityRatio: number;
}

/**
 * Deterministic, strictly causal shortfall-risk estimator.
 *
 * Uses ONLY information available at decision time (weeks 0..t + baseline priors).
 * Evaluates a discrete 3-state scenario tree over remaining future weeks
 * (normal, volatility dip, hypothetical shock) to produce a model-based
 * probability of ending the cycle with a funding shortfall.
 *
 * Note: Probability outputs are model-based and uncalibrated against real
 * policyholder payment data.
 */
export function estimateCausalShortfallRisk(
  input: CausalWarningInput
): CausalWarningEstimate {
  const G = Math.max(0, Math.floor(input.remainingGoalAfterCurrentWeek));
  const futureWeeks = Math.max(0, Math.floor(input.remainingFutureWeeks));

  if (G <= 0) {
    return {
      modelShortfallProbability: 0,
      conservativeFutureCapacity: 0,
      expectedFutureCapacity: 0,
      observedVolatilityRatio: 0,
    };
  }

  const n = Math.max(1, input.observedIncomes.length);
  const avgObsIncome =
    input.observedIncomes.reduce((s, x) => s + x, 0) / n;
  const avgObsCost =
    input.observedCosts.reduce((s, x) => s + x, 0) / n;

  // Causal 50/50 blend of baseline priors and observed averages
  const blendedIncome = Math.round(0.5 * input.baselineIncome + 0.5 * avgObsIncome);
  const blendedCost = Math.round(0.5 * input.baselineCost + 0.5 * avgObsCost);

  // Observed income volatility relative to baseline (strictly causal)
  let absDevSum = 0;
  for (let i = 0; i < input.observedIncomes.length; i++) {
    absDevSum += Math.abs(input.observedIncomes[i] - input.baselineIncome);
  }
  const observedVolatilityRatio =
    input.baselineIncome > 0
      ? Math.min(0.65, absDevSum / (n * input.baselineIncome))
      : 0.25;

  // Conservative income trend adjustment if observed income is trailing baseline
  const trendRatio =
    input.baselineIncome > 0
      ? Math.min(1.1, Math.max(0.65, avgObsIncome / input.baselineIncome))
      : 1.0;

  const expectedWeeklyCap = calculateWeeklyCapacity(
    blendedIncome,
    blendedCost,
    input.capPct,
    input.buffer
  );

  // Downside dip week: reflects observed volatility & adverse trend
  const dipFactor = Math.max(0.55, 0.82 - 0.35 * observedVolatilityRatio) * Math.min(1, trendRatio);
  const dipWeeklyCap = calculateWeeklyCapacity(
    Math.round(blendedIncome * dipFactor),
    Math.round(blendedCost * 1.06),
    input.capPct,
    input.buffer
  );

  // Hypothetical shock week (medical/repair/missed work): severe capacity compression
  const shockWeeklyCap = calculateWeeklyCapacity(
    Math.round(blendedIncome * 0.45),
    Math.round(blendedCost * 1.25),
    input.capPct,
    input.buffer
  );

  if (futureWeeks === 0) {
    return {
      modelShortfallProbability: G > 0 ? 1 : 0,
      conservativeFutureCapacity: 0,
      expectedFutureCapacity: 0,
      observedVolatilityRatio,
    };
  }

  // Causal Bayesian-style shrinkage for weekly shock probability (prior 0.14)
  const pShock = Math.min(
    0.4,
    Math.max(0.08, (0.14 * 4 + input.observedShockCount) / (4 + n))
  );
  const pDip = Math.min(0.35, 0.18 + 0.35 * observedVolatilityRatio);
  const pNormal = Math.max(0.1, 1 - pShock - pDip);
  const norm = pNormal + pDip + pShock;

  const states: { cap: number; prob: number }[] = [
    { cap: expectedWeeklyCap, prob: pNormal / norm },
    { cap: dipWeeklyCap, prob: pDip / norm },
    { cap: shockWeeklyCap, prob: pShock / norm },
  ];

  // Exact discrete distribution over sum of remaining weeks (capped at 4 weeks depth for speed)
  const depth = Math.min(futureWeeks, 4);
  const extraWeeks = futureWeeks - depth;
  const extraExpectedCap = extraWeeks * expectedWeeklyCap;

  let dist = new Map<number, number>();
  dist.set(extraExpectedCap, 1);

  for (let w = 0; w < depth; w++) {
    const next = new Map<number, number>();
    for (const [capSum, prob] of dist.entries()) {
      for (const st of states) {
        const key = capSum + st.cap;
        next.set(key, (next.get(key) ?? 0) + prob * st.prob);
      }
    }
    dist = next;
  }

  let shortfallProb = 0;
  for (const [totalCap, prob] of dist.entries()) {
    if (totalCap < G) {
      shortfallProb += prob;
    }
  }

  return {
    modelShortfallProbability: Number(
      Math.min(1, Math.max(0, shortfallProb)).toFixed(4)
    ),
    conservativeFutureCapacity: dipWeeklyCap * futureWeeks,
    expectedFutureCapacity: expectedWeeklyCap * futureWeeks,
    observedVolatilityRatio: Number(observedVolatilityRatio.toFixed(3)),
  };
}
