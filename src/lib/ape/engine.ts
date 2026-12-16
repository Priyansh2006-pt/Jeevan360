import {
  decideAdaptiveContribution,
  PROTECTION_PREFERENCE_META,
} from "./decision";
import {
  MAX_INR,
  type ApeComputation,
  type ApeExplanation,
  type CycleState,
  type DeadlinePressure,
  type ForecastBand,
  type ProtectionModePreview,
  type ProtectionPreference,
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
 * Compute whole calendar days until due date using UTC calendar dates for determinism.
 * Returns:
 *   < 0 : overdue
 *   === 0 : due today (same-day deadline)
 *   > 0 : days remaining
 */
export function computeDaysUntilDue(
  dueDate?: string,
  referenceDate?: Date
): number | null {
  if (!dueDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dueDate.trim());
  if (!match) return null;
  const dueUtc = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );
  const ref = referenceDate ?? new Date();
  const refUtc = Date.UTC(
    ref.getUTCFullYear(),
    ref.getUTCMonth(),
    ref.getUTCDate()
  );
  return Math.round((dueUtc - refUtc) / (1000 * 60 * 60 * 24));
}

function runAdaptiveSchedule(
  rows: [number, number][],
  capacities: number[],
  start: number,
  effectiveWeeksBeforeDue: number,
  goal: number,
  cap: number,
  buffer: number,
  preference: ProtectionPreference
): { amounts: number[]; completedEarlyWeek: number | null } {
  const totalWeeks = rows.length;
  let remaining = goal;
  let completedEarlyWeek: number | null = null;
  const eligibleCapacities = capacities.slice(
    start,
    start + effectiveWeeksBeforeDue
  );

  const amounts = eligibleCapacities.map((c, offset) => {
    const weekIndex = start + offset;
    const [income, cost] = rows[weekIndex];
    const estimatedFutureCapacity = eligibleCapacities
      .slice(offset + 1)
      .reduce((sum, x) => sum + x, 0);

    const decision = decideAdaptiveContribution({
      currentIncome: income,
      currentEssentials: cost,
      buffer,
      capPct: cap,
      remainingGoal: remaining,
      currentCapacity: c,
      estimatedFutureCapacity,
      weekIndex,
      totalWeeks,
      remainingEligibleWeeks: effectiveWeeksBeforeDue - offset,
      preference,
    });

    if (decision.completedEarly && completedEarlyWeek === null) {
      completedEarlyWeek = weekIndex + 1;
    }

    remaining -= decision.contribution;
    return decision.contribution;
  });

  return { amounts, completedEarlyWeek };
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
  effectiveWeeksBeforeDue: number,
  daysUntilDue: number | null,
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
          : `All ${state.rows.length} weeks are recorded and your simulated reserve covers the target.`,
      detailHi:
        gap > 0
          ? `सभी ${state.rows.length} हफ्ते दर्ज हो गए हैं। ₹${gap.toLocaleString("en-IN")} की कमी है—अपनी बचत देखें या अधिकृत सहायता लें।`
          : `सभी ${state.rows.length} हफ्ते दर्ज हो गए हैं और आपका अनुमानित रिज़र्व लक्ष्य पूरा करता है।`,
      formulaSummary: `Essentials + ₹${state.buffer.toLocaleString("en-IN")} buffer deducted first · ${state.cap}% surplus cap`,
    };
  }

  if (effectiveWeeksBeforeDue === 0 && daysUntilDue !== null && daysUntilDue < 0) {
    return {
      headline: "Premium due date has passed — post-deadline weeks excluded",
      headlineHi: "प्रीमियम की नियत तारीख बीत चुकी है",
      detail: `Your due date (${state.dueDate}) is ${Math.abs(daysUntilDue)} day(s) overdue. Unrecorded future weeks cannot count toward on-time readiness. Review available funds or contact authorised insurer servicing regarding grace-period terms.`,
      detailHi: `आपकी नियत तारीख (${state.dueDate}) ${Math.abs(daysUntilDue)} दिन पहले बीत चुकी है। समय पर तैयारी के लिए भविष्य के हफ्ते नहीं जोड़े जा सकते। ग्रेस पीरियड हेतु अधिकृत सहायता से संपर्क करें।`,
      formulaSummary: `Overdue (${daysUntilDue}d) · 0 weeks remaining before due date`,
    };
  }

  const [income, cost] = state.rows[start];
  const disposable = Math.max(0, income - cost - state.buffer);

  if (maxCurrent === 0) {
    return {
      headline: "₹0 recommended — essentials protected first",
      headlineHi: "₹0 सुझाव — पहले घर के जरूरी खर्च सुरक्षित",
      detail: `Week ${start + 1} income (₹${income.toLocaleString("en-IN")}) leaves no surplus after ₹${(cost + state.buffer).toLocaleString("en-IN")} essentials & buffer. Pausing protects essential household expenses, though it may increase your projected premium shortfall.`,
      detailHi: `सप्ताह ${start + 1} की आय (₹${income.toLocaleString("en-IN")}) से जरूरी खर्च (₹${(cost + state.buffer).toLocaleString("en-IN")}) के बाद बचत नहीं है। ₹0 पर रोकना जरूरी खर्चों की रक्षा करता है, हालांकि इससे प्रीमियम में कमी बढ़ सकती है।`,
      formulaSummary: `max(0, ₹${income.toLocaleString("en-IN")} − ₹${cost.toLocaleString("en-IN")} − ₹${state.buffer.toLocaleString("en-IN")}) × ${state.cap}% = ₹0`,
    };
  }

  const activePref: ProtectionPreference =
    state.protectionPreference ?? "balanced";
  const prefMeta = PROTECTION_PREFERENCE_META[activePref];

  return {
    headline: `₹${nextSuggested.toLocaleString("en-IN")} suggested · ${prefMeta.label}`,
    headlineHi: `₹${nextSuggested.toLocaleString("en-IN")} सुझाव · ${prefMeta.labelHi}`,
    detail: `After deducting ₹${(cost + state.buffer).toLocaleString("en-IN")} essentials & buffer from ₹${income.toLocaleString("en-IN")}, your ${state.cap}% safe limit is ₹${maxCurrent.toLocaleString("en-IN")}. Using ${prefMeta.label} across ${effectiveWeeksBeforeDue} eligible week(s) before due date. Contributions remain strictly voluntary.`,
    detailHi: `₹${income.toLocaleString("en-IN")} में से ₹${(cost + state.buffer).toLocaleString("en-IN")} जरूरी खर्च घटाने के बाद आपकी ${state.cap}% सुरक्षित सीमा ₹${maxCurrent.toLocaleString("en-IN")} है। ${prefMeta.labelHi} मोड का उपयोग हो रहा है।`,
    formulaSummary: `floor(₹${disposable.toLocaleString("en-IN")} × ${state.cap}%) = ₹${Math.floor((disposable * state.cap) / 100).toLocaleString("en-IN")} · ${prefMeta.shortLabel} · ${effectiveWeeksBeforeDue} wk(s) before due`,
  };
}

/**
 * Verified recovery math: accounts for existing weekly income deficits, essentials,
 * buffer, surplus cap, and eligible weeks before the due date—then recomputes the
 * resulting plan to verify whether the shortfall actually closes.
 */
function buildVerifiedRecoveryOptions(
  state: CycleState,
  actual: number,
  start: number,
  effectiveWeeksBeforeDue: number,
  gap: number
): RecoveryOption[] {
  if (gap <= 0) return [];

  const options: RecoveryOption[] = [];
  const eligibleRows = state.rows.slice(start, start + effectiveWeeksBeforeDue);
  const goal = Math.max(0, state.premium - actual);

  if (eligibleRows.length === 0 || state.cap <= 0) {
    options.push({
      id: "unresolvable_before_due",
      title: "Shortfall cannot be resolved affordably before due date",
      titleHi: "नियत तारीख से पहले कमी पूरी करना संभव नहीं",
      detail:
        eligibleRows.length === 0
          ? `There are 0 unrecorded weeks remaining before the due date to close the ₹${gap.toLocaleString("en-IN")} shortfall through weekly savings alone.`
          : `With your surplus contribution cap set to 0%, weekly contributions remain ₹0 to protect essentials.`,
      detailHi:
        eligibleRows.length === 0
          ? `नियत तारीख से पहले ₹${gap.toLocaleString("en-IN")} की कमी को साप्ताहिक बचत से पूरा करने के लिए कोई सप्ताह शेष नहीं है।`
          : `0% बचत सीमा के साथ जरूरी खर्च सुरक्षित रखने हेतु योगदान ₹0 रहता है।`,
      impactLabel: "Needs external funds or servicing",
      verifiedResolvesGap: false,
      guardrailSafe: true,
    });
  } else {
    // Compute exact extra income needed per eligible week accounting for deficits
    const extraCapPerWeek = Math.ceil(gap / eligibleRows.length);
    const extraIncomesNeeded = eligibleRows.map(([income, cost]) => {
      const currentCap = calculateWeeklyCapacity(
        income,
        cost,
        state.cap,
        state.buffer
      );
      const targetCap = currentCap + extraCapPerWeek;
      const requiredDisposable = Math.ceil((targetCap * 100) / state.cap);
      const requiredIncome = cost + state.buffer + requiredDisposable;
      return Math.max(0, requiredIncome - income);
    });

    const maxExtraPerWeek = Math.max(...extraIncomesNeeded);
    const totalExtraIncomeNeeded = extraIncomesNeeded.reduce(
      (sum, x) => sum + x,
      0
    );

    // Recompute resulting plan to mathematically verify gap closure
    const verifiedCaps = eligibleRows.map(([income, cost], idx) =>
      calculateWeeklyCapacity(
        income + extraIncomesNeeded[idx],
        cost,
        state.cap,
        state.buffer
      )
    );
    const verifiedSpread = runAdaptiveSpread(verifiedCaps, goal);
    const verifiedForecast = actual + verifiedSpread.reduce((s, x) => s + x, 0);
    const verifiedResolvesGap = verifiedForecast >= state.premium;

    if (verifiedResolvesGap && maxExtraPerWeek <= MAX_INR) {
      const avgExtra = Math.ceil(totalExtraIncomeNeeded / eligibleRows.length);
      options.push({
        id: "verified_extra_income",
        title: "Verified extra-income recovery path",
        titleHi: "सत्यापित अतिरिक्त आय रिकवरी योजना",
        detail: `Accounting for existing weekly deficits, essentials, and your ${state.cap}% cap, earning an additional ₹${totalExtraIncomeNeeded.toLocaleString("en-IN")} total (~₹${avgExtra.toLocaleString("en-IN")}/wk across ${eligibleRows.length} eligible week${eligibleRows.length > 1 ? "s" : ""}) is verified to close the ₹${gap.toLocaleString("en-IN")} gap without reducing essentials.`,
        detailHi: `मौजूदा साप्ताहिक घाटे और ${state.cap}% सीमा को ध्यान में रखते हुए, शेष ${eligibleRows.length} हफ्तों में कुल ₹${totalExtraIncomeNeeded.toLocaleString("en-IN")} (~₹${avgExtra.toLocaleString("en-IN")}/सप्ताह) अतिरिक्त कमाई से ₹${gap.toLocaleString("en-IN")} की कमी पूरी हो सकती है।`,
        impactLabel: `Verified · closes ₹${gap.toLocaleString("en-IN")} gap`,
        verifiedResolvesGap: true,
        guardrailSafe: true,
      });
    } else {
      options.push({
        id: "unresolvable_within_cap",
        title: "Shortfall exceeds affordable weekly recovery",
        titleHi: "कमी साप्ताहिक बचत सीमा से अधिक है",
        detail: `Closing the ₹${gap.toLocaleString("en-IN")} shortfall before the due date cannot be achieved affordably under current constraints.`,
        detailHi: `नियत तारीख से पहले ₹${gap.toLocaleString("en-IN")} की कमी वर्तमान सीमाओं में पूरी नहीं हो सकती।`,
        impactLabel: "Seek authorised servicing",
        verifiedResolvesGap: false,
        guardrailSafe: true,
      });
    }
  }

  if (state.buffer > 0) {
    options.push({
      id: "review_buffer",
      title: "Review optional extra buffer in next cycle",
      titleHi: "अगले चक्र में अतिरिक्त बफर की समीक्षा करें",
      detail: `Your extra weekly buffer is ₹${state.buffer.toLocaleString("en-IN")}. Only adjust in a new cycle if all essential household needs remain fully covered.`,
      detailHi: `आपका अतिरिक्त साप्ताहिक बफर ₹${state.buffer.toLocaleString("en-IN")} है। इसे तभी बदलें जब घरेलू खर्च पूरी तरह सुरक्षित हों।`,
      impactLabel: "Customer-controlled",
      verifiedResolvesGap: false,
      guardrailSafe: true,
    });
  }

  options.push({
    id: "authorised_assistance",
    title: "Contact authorised insurer servicing early",
    titleHi: "अधिकृत बीमा सहायता से समय पर संपर्क करें",
    detail:
      "Reach out to authorised SBI Life servicing before the due date to check contractual grace-period terms or eligible payment-mode options. Never borrow or cut essential expenses.",
    detailHi:
      "नियत तारीख से पहले अधिकृत SBI Life सहायता से ग्रेस पीरियड या प्रीमियम मोड विकल्प जानें। जरूरी खर्च कभी न काटें।",
    impactLabel: "Zero contract alteration",
    verifiedResolvesGap: false,
    guardrailSafe: true,
  });

  return options;
}

/**
 * Core Adaptive Protection Engine (APE) 2.1.
 * Deadline-constrained, deterministic, reproducible, and mathematically faithful to V2.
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

  // Strict deadline awareness
  const daysUntilDue = computeDaysUntilDue(state.dueDate, options?.referenceDate);
  const remainingRows = Math.max(0, totalWeeks - start);

  let effectiveWeeksBeforeDue = remainingRows;
  if (daysUntilDue !== null) {
    if (daysUntilDue < 0) {
      effectiveWeeksBeforeDue = 0; // Overdue: no unrecorded weeks count toward due-date readiness
    } else if (daysUntilDue === 0) {
      effectiveWeeksBeforeDue = Math.min(remainingRows, 1); // Same-day deadline: current week only
    } else {
      effectiveWeeksBeforeDue = Math.min(
        remainingRows,
        Math.ceil(daysUntilDue / 7)
      );
    }
  }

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

  // Only weeks strictly before/on the deadline can fund due-date readiness
  const eligibleCapacities = capacities.slice(
    start,
    start + effectiveWeeksBeforeDue
  );
  const postDeadlineCount = Math.max(0, remainingRows - effectiveWeeksBeforeDue);
  const zeroTail = Array<number>(postDeadlineCount).fill(0);

  const protectionPreference: ProtectionPreference =
    state.protectionPreference ?? "balanced";

  // 1. Compute APE 3.0 schedules for all 3 preferences using the shared causal decision function
  const allPrefs: ProtectionPreference[] = [
    "liquidity_first",
    "balanced",
    "premium_priority",
  ];
  const schedulesByPref = {} as Record<
    ProtectionPreference,
    { amounts: number[]; completedEarlyWeek: number | null }
  >;
  const modePreviews = {} as Record<ProtectionPreference, ProtectionModePreview>;
  const earlyCutoff = Math.ceil(totalWeeks / 2);

  for (const pref of allPrefs) {
    const sched = runAdaptiveSchedule(
      state.rows,
      capacities,
      start,
      effectiveWeeksBeforeDue,
      goal,
      state.cap,
      state.buffer,
      pref
    );
    schedulesByPref[pref] = sched;
    const prefFull = [...sched.amounts, ...zeroTail];
    const prefForecast = actual + sched.amounts.reduce((s, x) => s + x, 0);
    const prefGap = Math.max(0, state.premium - prefForecast);

    let earlyDisposable = 0;
    let earlyContributed = 0;
    for (let i = 0; i < Math.min(earlyCutoff, totalWeeks); i++) {
      const isRec = i < start;
      const wkInc = isRec ? state.records[i].income : state.rows[i][0];
      const wkCost = isRec ? state.records[i].cost : state.rows[i][1];
      const disp = Math.max(0, wkInc - wkCost - state.buffer);
      const contrib = isRec ? state.records[i].contribution : (prefFull[i - start] ?? 0);
      earlyDisposable += disp;
      earlyContributed += contrib;
    }

    const earlyRetainedInr = Math.max(0, earlyDisposable - earlyContributed);
    const earlyRetainedPct =
      earlyDisposable > 0
        ? Number(((earlyRetainedInr / earlyDisposable) * 100).toFixed(1))
        : 100;

    modePreviews[pref] = {
      preference: pref,
      nextSuggested: prefFull[0] ?? 0,
      projectedReserve: prefForecast,
      projectedReadinessPct: Math.min(100, (prefForecast / state.premium) * 100),
      projectedGap: prefGap,
      earlyDisposableRetainedInr: earlyRetainedInr,
      earlyDisposableRetainedPct: earlyRetainedPct,
      completedEarlyWeek: sched.completedEarlyWeek,
    };
  }

  const adaptiveEligible = schedulesByPref[protectionPreference].amounts;
  const adaptive = [...adaptiveEligible, ...zeroTail];

  // 2. Fixed equal-weekly savings benchmark constrained to eligible weeks
  let fixedRemaining = goal;
  const weeksLeft = Math.max(1, effectiveWeeksBeforeDue);
  const equalTarget =
    effectiveWeeksBeforeDue > 0 ? Math.ceil(goal / weeksLeft) : 0;
  const fixedEligible = eligibleCapacities.map((c) => {
    const amount = Math.min(c, fixedRemaining, equalTarget);
    fixedRemaining -= amount;
    return amount;
  });
  const fixed = [...fixedEligible, ...zeroTail];

  // 3. Reactive catch-up benchmark constrained to eligible weeks
  let catchUpRemaining = goal;
  const catchUpEligible = eligibleCapacities.map((c, idx) => {
    const leftFromHere = Math.max(1, eligibleCapacities.length - idx);
    const neededNow = Math.ceil(catchUpRemaining / leftFromHere);
    const amount = Math.min(c, catchUpRemaining, neededNow);
    catchUpRemaining -= amount;
    return amount;
  });
  const catchUp = [...catchUpEligible, ...zeroTail];

  const forecast = actual + adaptiveEligible.reduce((sum, x) => sum + x, 0);
  const fixedForecast = actual + fixedEligible.reduce((sum, x) => sum + x, 0);
  const catchUpForecast =
    actual + catchUpEligible.reduce((sum, x) => sum + x, 0);

  const gap = Math.max(0, state.premium - forecast);
  const fixedGap = Math.max(0, state.premium - fixedForecast);
  const catchUpGap = Math.max(0, state.premium - catchUpForecast);
  const adaptiveAdvantage = forecast - fixedForecast;

  const maxCurrent =
    start < totalWeeks && effectiveWeeksBeforeDue > 0
      ? Math.min(goal, capacities[start] || 0)
      : 0;
  const nextSuggested = adaptive[0] ?? 0;

  const recordedReadinessPct = Math.min(100, (actual / state.premium) * 100);
  const projectedReadinessPct = Math.min(100, (forecast / state.premium) * 100);

  let status: ReadinessStatus = "on_track";
  if (gap > 0) {
    status = "shortfall_risk";
  } else if (actual >= state.premium) {
    status = "target_reached";
  }

  // History-informed forecast when >= 2 recorded weeks exist
  const historicalAvgIncome =
    state.records.length > 0
      ? Math.round(
          state.records.reduce((sum, r) => sum + r.income, 0) /
            state.records.length
        )
      : null;

  let historyInformedForecastReserve: number | null = null;
  if (state.records.length >= 2 && historicalAvgIncome !== null) {
    const histCaps = state.rows
      .slice(start, start + effectiveWeeksBeforeDue)
      .map(([, cost]) =>
        calculateWeeklyCapacity(
          historicalAvgIncome,
          cost,
          state.cap,
          state.buffer
        )
      );
    const histSpread = runAdaptiveSpread(histCaps, goal);
    historyInformedForecastReserve =
      actual + histSpread.reduce((s, x) => s + x, 0);
  }

  // Deterministic stress scenarios constrained strictly to eligible weeks before deadline
  const eligibleRows = state.rows.slice(start, start + effectiveWeeksBeforeDue);
  const bandSpecs: {
    label: ForecastBand["label"];
    sourceLabel: ForecastBand["sourceLabel"];
    multiplier: number;
  }[] = [
    {
      label: "conservative",
      sourceLabel: "deterministic_stress",
      multiplier: 0.8,
    },
    {
      label: "expected",
      sourceLabel:
        state.records.length >= 2 ? "history_informed" : "user_assumptions",
      multiplier: 1.0,
    },
    {
      label: "optimistic",
      sourceLabel: "deterministic_stress",
      multiplier: 1.15,
    },
  ];

  const forecastBands: ForecastBand[] = bandSpecs.map(
    ({ label, sourceLabel, multiplier }) => {
      const bandCaps = eligibleRows.map(([income, cost]) => {
        const baseIncome =
          label === "expected" &&
          state.records.length >= 2 &&
          historicalAvgIncome !== null
            ? Math.round((income + historicalAvgIncome) / 2)
            : income;
        const projectedIncome = Math.round(baseIncome * multiplier);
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
        sourceLabel,
        incomeMultiplier: multiplier,
        projectedReserve,
        projectedGap,
        readinessPct: Math.min(100, (projectedReserve / state.premium) * 100),
      };
    }
  );

  let runningAdaptive = state.opening;
  let runningFixed = state.opening;
  let runningCatchUp = state.opening;

  const weeks: WeekBreakdown[] = state.rows.map(([income, cost], i) => {
    const isRecorded = i < start;
    const afterDeadline = !isRecorded && i >= start + effectiveWeeksBeforeDue;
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
      afterDeadline,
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
    effectiveWeeksBeforeDue,
    daysUntilDue,
    nextSuggested,
    maxCurrent,
    gap
  );

  const recoveryOptions = buildVerifiedRecoveryOptions(
    state,
    actual,
    start,
    effectiveWeeksBeforeDue,
    gap
  );

  return {
    actual,
    start,
    totalWeeks,
    complete,
    protectionPreference,
    modePreviews,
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
    historyInformedForecastReserve,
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
  amount: number,
  options?: { referenceDate?: Date }
): { valid: true } | { valid: false; error: string; maxAllowed: number } {
  const plan = computeAdaptivePlan(state, options);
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
