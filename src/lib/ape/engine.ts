import {
  MAX_INR,
  type ApeComputation,
  type ApeExplanation,
  type CycleState,
  type DeadlinePressure,
  type ForecastBand,
  type ReadinessStatus,
  type RecoveryOption,
  type ShockConfig,
  type WeekBreakdown,
} from "./types";

/**
 * Clamp and floor any numeric input into a valid whole-rupee integer.
 */
export function clampInt(value: unknown, min = 0, max = MAX_INR): number {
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
 * Compute days remaining until the due date (deterministic when referenceDate is supplied).
 */
export function computeDaysUntilDue(
  dueDate?: string,
  referenceDate?: Date
): number | null {
  if (!dueDate) return null;
  const due = new Date(`${dueDate}T23:59:59`);
  if (Number.isNaN(due.getTime())) return null;
  const now = referenceDate ?? new Date();
  const diffMs = due.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function runAdaptiveSpread(capacities: number[], goal: number): number[] {
  let remaining = goal;
  return capacities.map((c, idx, arr) => {
    const futureCapacity = arr.slice(idx).reduce((sum, x) => sum + x, 0);
    const amount = futureCapacity
      ? Math.min(c, remaining, Math.ceil((remaining * c) / futureCapacity))
      : 0;
    remaining -= amount;
    return amount;
  });
}

function buildExplanation(
  state: CycleState,
  start: number,
  complete: boolean,
  nextSuggested: number,
  maxCurrent: number,
  gap: number
): ApeExplanation {
  if (complete) {
    return {
      headline: gap > 0 ? "Cycle completed with a shortfall" : "Cycle completed",
      headlineHi: gap > 0 ? "चक्र कमी के साथ पूरा हुआ" : "चक्र पूरा हुआ",
      detail:
        gap > 0
          ? `All ${state.rows.length} weeks are recorded. ₹${gap.toLocaleString("en-IN")} remains unfunded—review available savings or authorised insurer servicing.`
          : `All ${state.rows.length} weeks are recorded and your simulated reserve is ready.`,
      detailHi:
        gap > 0
          ? `सभी ${state.rows.length} हफ्ते दर्ज हो गए हैं। ₹${gap.toLocaleString("en-IN")} की कमी है—अपनी बचत देखें या अधिकृत सहायता लें।`
          : `सभी ${state.rows.length} हफ्ते दर्ज हो गए हैं और आपका अनुमानित रिज़र्व तैयार है।`,
      formulaSummary: `Essentials + ₹${state.buffer.toLocaleString("en-IN")} buffer deducted first · ${state.cap}% surplus cap`,
    };
  }

  const [income, cost] = state.rows[start];
  const disposable = Math.max(0, income - cost - state.buffer);

  if (maxCurrent === 0) {
    return {
      headline: "₹0 recommended — essentials protected first",
      headlineHi: "₹0 सुझाव — पहले घर के जरूरी खर्च सुरक्षित",
      detail: `Week ${start + 1} income (₹${income.toLocaleString("en-IN")}) does not leave surplus after ₹${(cost + state.buffer).toLocaleString("en-IN")} essentials & buffer. Pausing is completely safe.`,
      detailHi: `सप्ताह ${start + 1} की आय (₹${income.toLocaleString("en-IN")}) से जरूरी खर्च (₹${(cost + state.buffer).toLocaleString("en-IN")}) के बाद बचत नहीं है। ₹0 पर रोकना पूरी तरह सुरक्षित है।`,
      formulaSummary: `max(0, ₹${income.toLocaleString("en-IN")} − ₹${cost.toLocaleString("en-IN")} − ₹${state.buffer.toLocaleString("en-IN")}) × ${state.cap}% = ₹0`,
    };
  }

  return {
    headline: `₹${nextSuggested.toLocaleString("en-IN")} suggested (safe limit ₹${maxCurrent.toLocaleString("en-IN")})`,
    headlineHi: `₹${nextSuggested.toLocaleString("en-IN")} सुझाव (सुरक्षित सीमा ₹${maxCurrent.toLocaleString("en-IN")})`,
    detail: `After deducting ₹${(cost + state.buffer).toLocaleString("en-IN")} essentials & buffer from ₹${income.toLocaleString("en-IN")}, your ${state.cap}% safe limit is ₹${maxCurrent.toLocaleString("en-IN")}. APE spreads the remaining goal proportionally across upcoming weeks.`,
    detailHi: `₹${income.toLocaleString("en-IN")} में से ₹${(cost + state.buffer).toLocaleString("en-IN")} जरूरी खर्च घटाने के बाद आपकी ${state.cap}% सुरक्षित सीमा ₹${maxCurrent.toLocaleString("en-IN")} है।`,
    formulaSummary: `floor(₹${disposable.toLocaleString("en-IN")} × ${state.cap}%) = ₹${Math.floor((disposable * state.cap) / 100).toLocaleString("en-IN")}`,
  };
}

function buildRecoveryOptions(
  state: CycleState,
  gap: number,
  remainingWeeks: number
): RecoveryOption[] {
  if (gap <= 0) return [];
  const perWeekExtraIncome =
    state.cap > 0 && remainingWeeks > 0
      ? Math.ceil((gap / remainingWeeks) / (state.cap / 100))
      : null;

  const options: RecoveryOption[] = [];

  if (perWeekExtraIncome !== null && remainingWeeks > 0) {
    options.push({
      id: "peak_shift",
      title: "Plan optional peak-hour shifts",
      titleHi: "पीक-आवर शिफ्ट की योजना बनाएं",
      detail: `Earning ~₹${perWeekExtraIncome.toLocaleString("en-IN")} more per remaining week (at your ${state.cap}% cap) would close the ₹${gap.toLocaleString("en-IN")} gap without reducing essentials.`,
      detailHi: `बाकी हफ्तों में ~₹${perWeekExtraIncome.toLocaleString("en-IN")}/सप्ताह अतिरिक्त कमाई से बिना जरूरी खर्च कम किए ₹${gap.toLocaleString("en-IN")} की कमी पूरी हो सकती है।`,
      impactLabel: `Closes ₹${gap.toLocaleString("en-IN")} gap`,
      guardrailSafe: true,
    });
  }

  if (state.buffer > 0) {
    options.push({
      id: "review_buffer",
      title: "Review optional extra buffer in next cycle",
      titleHi: "अगले चक्र में अतिरिक्त बफर की समीक्षा करें",
      detail: `Your current extra weekly buffer is ₹${state.buffer.toLocaleString("en-IN")}. Only adjust if household essentials remain fully covered.`,
      detailHi: `आपका अतिरिक्त साप्ताहिक बफर ₹${state.buffer.toLocaleString("en-IN")} है। इसे तभी बदलें जब घरेलू खर्च पूरी तरह सुरक्षित हों।`,
      impactLabel: "Customer-controlled",
      guardrailSafe: true,
    });
  }

  options.push({
    id: "authorised_assistance",
    title: "Request authorised insurer servicing early",
    titleHi: "अधिकृत बीमा सहायता से समय पर संपर्क करें",
    detail:
      "Contact SBI Life servicing before the due date to check contractual grace-period terms or eligible premium-frequency options. Never borrow or override essentials.",
    detailHi:
      "नियत तारीख से पहले अधिकृत सहायता से ग्रेस पीरियड या प्रीमियम मोड विकल्प जानें। जरूरी खर्च कभी न काटें।",
    impactLabel: "Zero contract alteration",
    guardrailSafe: true,
  });

  return options;
}

/**
 * Core Adaptive Protection Engine (APE) 2.0.
 * 100% deterministic, reproducible, transparent, and mathematically faithful to V2.
 */
export function computeAdaptivePlan(
  state: CycleState,
  options?: { referenceDate?: Date }
): ApeComputation {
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

  // Deadline awareness
  const daysUntilDue = computeDaysUntilDue(state.dueDate, options?.referenceDate);
  const remainingRows = Math.max(0, totalWeeks - start);
  const effectiveWeeksBeforeDue =
    daysUntilDue === null
      ? remainingRows
      : daysUntilDue <= 0
        ? 0
        : Math.min(remainingRows, Math.max(1, Math.ceil(daysUntilDue / 7)));

  let deadlinePressure: DeadlinePressure = "comfortable";
  if (daysUntilDue !== null) {
    if (daysUntilDue < 0 && actual < state.premium) {
      deadlinePressure = "overdue";
    } else if (daysUntilDue <= 7 && actual < state.premium) {
      deadlinePressure = "urgent";
    } else if (daysUntilDue <= 14 && actual < state.premium) {
      deadlinePressure = "tight";
    }
  }

  // 1. Adaptive proportional allocation (exact V2 math)
  const remainingCapacities = capacities.slice(start);
  const adaptive = runAdaptiveSpread(remainingCapacities, goal);

  // 2. Fixed equal-weekly savings benchmark (exact V2 math)
  let fixedRemaining = goal;
  const weeksLeft = Math.max(1, totalWeeks - start);
  const equalTarget = Math.ceil(goal / weeksLeft);
  const fixed = remainingCapacities.map((c) => {
    const amount = Math.min(c, fixedRemaining, equalTarget);
    fixedRemaining -= amount;
    return amount;
  });

  // 3. Reactive catch-up benchmark (re-divides remaining goal equally each week after any miss)
  let catchUpRemaining = goal;
  const catchUp = remainingCapacities.map((c, idx) => {
    const leftFromHere = Math.max(1, remainingCapacities.length - idx);
    const neededNow = Math.ceil(catchUpRemaining / leftFromHere);
    const amount = Math.min(c, catchUpRemaining, neededNow);
    catchUpRemaining -= amount;
    return amount;
  });

  const forecast = actual + adaptive.reduce((sum, x) => sum + x, 0);
  const fixedForecast = actual + fixed.reduce((sum, x) => sum + x, 0);
  const catchUpForecast = actual + catchUp.reduce((sum, x) => sum + x, 0);

  const gap = Math.max(0, state.premium - forecast);
  const fixedGap = Math.max(0, state.premium - fixedForecast);
  const catchUpGap = Math.max(0, state.premium - catchUpForecast);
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

  // Historical average income from recorded weeks
  const historicalAvgIncome =
    state.records.length > 0
      ? Math.round(
          state.records.reduce((sum, r) => sum + r.income, 0) /
            state.records.length
        )
      : null;

  // Deterministic 3-band forecast (Conservative -20%, Expected 0%, Optimistic +15%)
  const bandSpecs: {
    label: ForecastBand["label"];
    multiplier: number;
  }[] = [
    { label: "conservative", multiplier: 0.8 },
    { label: "expected", multiplier: 1.0 },
    { label: "optimistic", multiplier: 1.15 },
  ];

  const forecastBands: ForecastBand[] = bandSpecs.map(({ label, multiplier }) => {
    const bandCaps = state.rows.slice(start).map(([income, cost]) => {
      const projectedIncome = Math.round(income * multiplier);
      return calculateWeeklyCapacity(
        projectedIncome,
        cost,
        state.cap,
        state.buffer
      );
    });
    const bandAdaptive = runAdaptiveSpread(bandCaps, goal);
    const projectedReserve = actual + bandAdaptive.reduce((s, x) => s + x, 0);
    const projectedGap = Math.max(0, state.premium - projectedReserve);
    return {
      label,
      incomeMultiplier: multiplier,
      projectedReserve,
      projectedGap,
      readinessPct: Math.min(100, (projectedReserve / state.premium) * 100),
    };
  });

  let runningAdaptive = state.opening;
  let runningFixed = state.opening;
  let runningCatchUp = state.opening;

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
    const catchUpContribution = isRecorded
      ? state.records[i].contribution
      : catchUp[i - start] ?? 0;

    runningAdaptive += adaptiveContribution;
    runningFixed += fixedContribution;
    runningCatchUp += catchUpContribution;

    return {
      week: i + 1,
      income: weekIncome,
      cost: weekCost,
      disposableSurplus,
      capacity: capacities[i],
      status: isRecorded ? "recorded" : i === start ? "next" : "estimate",
      adaptiveContribution,
      fixedContribution,
      catchUpContribution,
      cumulativeAdaptiveReserve: runningAdaptive,
      cumulativeFixedReserve: runningFixed,
      cumulativeCatchUpReserve: runningCatchUp,
    };
  });

  const explanation = buildExplanation(
    state,
    start,
    complete,
    nextSuggested,
    maxCurrent,
    gap
  );

  const recoveryOptions = buildRecoveryOptions(state, gap, remainingRows);

  return {
    actual,
    start,
    totalWeeks,
    complete,
    capacities,
    adaptive,
    fixed,
    catchUp,
    forecast,
    fixedForecast,
    catchUpForecast,
    gap,
    fixedGap,
    catchUpGap,
    adaptiveAdvantage,
    goal,
    maxCurrent,
    nextSuggested,
    recordedReadinessPct,
    projectedReadinessPct,
    status,
    daysUntilDue,
    deadlinePressure,
    effectiveWeeksBeforeDue,
    historicalAvgIncome,
    forecastBands,
    explanation,
    recoveryOptions,
    weeks,
  };
}

/**
 * Validate whether a proposed voluntary contribution respects all APE guardrails.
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
 * Build CSV string for activity export.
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
