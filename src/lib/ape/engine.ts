import { MAX_INR, type ApeComputation, type CycleState, type ReadinessStatus, type ShockConfig, type WeekBreakdown } from "./types";

/**
 * Clamp and floor any numeric input into a valid whole-rupee integer.
 */
export function clampInt(
  value: unknown,
  min = 0,
  max = MAX_INR
): number {
  const numeric = Number(value);
  const safe = Number.isFinite(numeric) ? numeric : min;
  return Math.min(max, Math.max(min, Math.floor(safe)));
}

/**
 * Calculate weekly affordable contribution capacity:
 * floor(max(0, income - essentials - buffer) * cap / 100)
 */
export function calculateWeeklyCapacity(
  income: number,
  cost: number,
  cap: number,
  buffer: number
): number {
  const disposable = Math.max(0, income - cost - buffer);
  return Math.floor((disposable * cap) / 100);
}

/**
 * Core Adaptive Protection Engine (APE).
 * 100% deterministic, zero side effects, mathematically faithful to Jeevan360 Prototype V2.
 */
export function computeAdaptivePlan(state: CycleState): ApeComputation {
  const totalWeeks = state.rows.length;
  const actual =
    state.opening +
    state.records.reduce((sum, rec) => sum + rec.contribution, 0);
  const start = state.records.length;
  const complete = start >= totalWeeks;

  const capacities = state.rows.map(([income, cost]) =>
    calculateWeeklyCapacity(income, cost, state.cap, state.buffer)
  );

  const goal = Math.max(0, state.premium - actual);

  // Adaptive proportional allocation across remaining affordable capacity
  let remaining = goal;
  const adaptive = capacities.slice(start).map((c, idx, arr) => {
    const futureCapacity = arr.slice(idx).reduce((sum, x) => sum + x, 0);
    const amount = futureCapacity
      ? Math.min(c, remaining, Math.ceil((remaining * c) / futureCapacity))
      : 0;
    remaining -= amount;
    return amount;
  });

  // Fixed equal-weekly savings benchmark (no catch-up, still bounded by affordability)
  let fixedRemaining = goal;
  const weeksLeft = Math.max(1, totalWeeks - start);
  const equalTarget = Math.ceil(goal / weeksLeft);
  const fixed = capacities.slice(start).map((c) => {
    const amount = Math.min(c, fixedRemaining, equalTarget);
    fixedRemaining -= amount;
    return amount;
  });

  const forecast = actual + adaptive.reduce((sum, x) => sum + x, 0);
  const fixedForecast = actual + fixed.reduce((sum, x) => sum + x, 0);
  const gap = Math.max(0, state.premium - forecast);
  const fixedGap = Math.max(0, state.premium - fixedForecast);
  const adaptiveAdvantage = forecast - fixedForecast;
  const maxCurrent = start < totalWeeks ? Math.min(goal, capacities[start] || 0) : 0;
  const nextSuggested = adaptive[0] ?? 0;

  const recordedReadinessPct = Math.min(100, (actual / state.premium) * 100);
  const projectedReadinessPct = Math.min(100, (forecast / state.premium) * 100);

  let status: ReadinessStatus = "on_track";
  if (gap > 0) {
    status = "shortfall_risk";
  } else if (actual >= state.premium) {
    status = "target_reached";
  }

  let runningAdaptive = state.opening;
  let runningFixed = state.opening;

  const weeks: WeekBreakdown[] = state.rows.map(([income, cost], i) => {
    const isRecorded = i < start;
    const weekIncome = isRecorded ? state.records[i].income : income;
    const weekCost = isRecorded ? state.records[i].cost : cost;
    const disposableSurplus = Math.max(0, weekIncome - weekCost - state.buffer);
    const adaptiveContribution = isRecorded
      ? state.records[i].contribution
      : adaptive[i - start] ?? 0;
    const fixedContribution = isRecorded
      ? state.records[i].contribution
      : fixed[i - start] ?? 0;

    runningAdaptive += adaptiveContribution;
    runningFixed += fixedContribution;

    return {
      week: i + 1,
      income: weekIncome,
      cost: weekCost,
      disposableSurplus,
      capacity: capacities[i],
      status: isRecorded ? "recorded" : i === start ? "next" : "estimate",
      adaptiveContribution,
      fixedContribution,
      cumulativeAdaptiveReserve: runningAdaptive,
      cumulativeFixedReserve: runningFixed,
    };
  });

  return {
    actual,
    start,
    totalWeeks,
    complete,
    capacities,
    adaptive,
    fixed,
    forecast,
    fixedForecast,
    gap,
    fixedGap,
    adaptiveAdvantage,
    goal,
    maxCurrent,
    nextSuggested,
    recordedReadinessPct,
    projectedReadinessPct,
    status,
    weeks,
  };
}

/**
 * Validate whether a proposed voluntary contribution for the current week respects all APE guardrails.
 */
export function validateContribution(
  state: CycleState,
  amount: number
): { valid: true } | { valid: false; error: string; maxAllowed: number } {
  const plan = computeAdaptivePlan(state);
  if (plan.complete) {
    return {
      valid: false,
      error: "All weeks in this cycle have already been recorded.",
      maxAllowed: 0,
    };
  }
  if (!Number.isInteger(amount) || amount < 0 || amount > plan.maxCurrent) {
    return {
      valid: false,
      error: `Enter a whole-rupee amount from ₹0 to ₹${plan.maxCurrent.toLocaleString("en-IN")}.`,
      maxAllowed: plan.maxCurrent,
    };
  }
  return { valid: true };
}

/**
 * Apply a non-destructive shock simulation to unrecorded weeks of a cycle.
 * Recorded weeks are never altered.
 */
export function applyShockSimulation(
  state: CycleState,
  shock: ShockConfig
): CycleState {
  const start = state.records.length;
  const nextRows: [number, number][] = state.rows.map(([income, cost], i) => {
    if (i < start) return [income, cost];
    if (shock.applyTo === "next_week" && i !== start) return [income, cost];

    const adjustedIncome = clampInt(
      Math.round(income * (1 + shock.incomeDeltaPct / 100)),
      0,
      MAX_INR
    );
    const adjustedCost = clampInt(cost + shock.extraExpenseInr, 0, MAX_INR);
    return [adjustedIncome, adjustedCost];
  });

  return {
    ...state,
    rows: nextRows,
  };
}

/**
 * Build CSV string for activity export (matches V2 headers + clean formatting).
 */
export function buildActivityCsv(state: CycleState): string {
  let running = state.opening;
  const header =
    "week,net_income_inr,essential_expenses_inr,simulated_contribution_inr,simulated_reserve_inr";
  const lines = state.records.map((r) => {
    running += r.contribution;
    return [r.week, r.income, r.cost, r.contribution, running].join(",");
  });
  return [header, ...lines].join("\n");
}
