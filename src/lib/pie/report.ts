import { STRATEGY_KEYS } from "./engine";
import type { PieExperimentResult } from "./types";

export function buildPieResultsCsv(result: PieExperimentResult): string {
  const header = [
    "strategy_key",
    "strategy_label",
    "funding_readiness_pct",
    "ready_count",
    "lift_vs_fixed_pp",
    "lift_vs_catchup_pp",
    "lift_vs_legacy_ape_pp",
    "diff_vs_max_affordable_pp",
    "avg_shortfall_inr",
    "avg_shortfall_unready_inr",
    "affordability_violations",
    "affordability_violation_rate_pct",
    "avg_liquidity_retained_pct",
    "early_liquidity_retained_pct",
    "avg_weekly_burden_pct",
    "shock_recovery_rate_pct",
  ].join(",");

  const rows = STRATEGY_KEYS.map((key) => {
    const s = result.strategies[key];
    return [
      s.key,
      `"${s.label}"`,
      s.fundingReadinessRatePct,
      s.readyCount,
      s.readinessLiftVsFixedPp,
      s.readinessLiftVsCatchUpPp,
      s.readinessLiftVsLegacyApePp,
      s.readinessDiffVsMaxAffordablePp,
      s.avgShortfallInr,
      s.avgShortfallAmongUnreadyInr,
      s.affordabilityViolationCount,
      s.affordabilityViolationRatePct,
      s.avgLiquidityRetainedPct,
      s.earlyLiquidityRetainedPct,
      s.avgWeeklyBurdenPct,
      s.shockRecoveryRatePct,
    ].join(",");
  });

  return [header, ...rows].join("\n");
}

export function buildMethodologyReportMarkdown(
  result: PieExperimentResult
): string {
  const {
    config,
    strategies,
    earlyWarning,
    multiSeedSensitivity,
    stressScenarios,
    failureScenarios,
  } = result;

  const lines: string[] = [
    "# Jeevan360 — APE 3.0 & Protection Impact Engine (PIE) Experiment Report",
    "",
    "> **Disclaimer**: Independent student prototype for SBI Life IdeationX 3.0. All policyholders, incomes, expenses, shocks, and metrics below are **synthetic and hypothetical**. Zero simulated cap violations do **not** prove real-world household affordability. Simulated funding readiness does **not** equal actual premium payments or proven policy persistency.",
    "",
    "## 1. Experiment Configuration",
    `- **Synthetic Population**: ${config.populationSize.toLocaleString("en-IN")} fictional policyholders`,
    `- **Primary Random Seed**: \`${config.seed}\` (Mulberry32 deterministic PRNG)`,
    `- **Occupation Filter**: \`${config.occupationFilter}\``,
    `- **Income Volatility Scale**: ${config.volatilityScale}×`,
    `- **Weekly Financial Shock Probability**: ${Math.round(config.shockProbability * 100)}%`,
    `- **Premium Multiplier**: ${config.premiumMultiplier}×`,
    `- **Customer Contribution Cap**: ${config.contributionCapPct}% of disposable surplus`,
    `- **Cycle Length**: ${config.weeksPerCycle} weeks`,
    `- **Policyholders Experiencing >= 1 Shock**: ${result.shockedCount.toLocaleString("en-IN")} (${((result.shockedCount / Math.max(1, result.totalSimulated)) * 100).toFixed(1)}%)`,
    `- **Runtime**: ${result.runtimeMs} ms`,
    "",
    "## 2. Six-Strategy Strictly Causal Benchmark Results",
    "",
    "Every strategy observes the exact same realized weekly incomes, essential expenses, buffers, deadlines, and shocks, with **zero future-data leakage** (future capacity is estimated using a 50/50 blend of baseline priors and observed averages through week $t$).",
    "",
    "| Strategy | Funding Readiness | vs. Fixed | vs. Legacy APE | Avg Shortfall | Early Liquidity (W1–2) | Shock Recovery | Cap Violations |",
    "| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |",
    ...STRATEGY_KEYS.map((key) => {
      const s = strategies[key];
      const fmtPp = (v: number) => `${v > 0 ? "+" : ""}${v} pp`;
      return `| ${s.label} | ${s.fundingReadinessRatePct}% | ${fmtPp(s.readinessLiftVsFixedPp)} | ${fmtPp(s.readinessLiftVsLegacyApePp)} | ₹${s.avgShortfallInr} | ${s.earlyLiquidityRetainedPct}% | ${s.shockRecoveryRatePct}% | ${s.affordabilityViolationRatePct}% |`;
    }),
    "",
    "## 3. Causal Early-Warning Intelligence (Model-Based & Uncalibrated)",
    "",
    `Evaluated on **${strategies[earlyWarning.strategyEvaluated].label}** using a separate causal 3-state scenario estimator. Probability estimates are **model-based and uncalibrated against real customer data**.`,
    "",
    "| Warning Threshold | Precision | Recall | False-Positive Rate | Missed Shortfall Rate | Avg Lead Time |",
    "| :---: | :---: | :---: | :---: | :---: | :---: |",
    ...earlyWarning.thresholdComparisons.map(
      (th) =>
        `| >= ${th.thresholdPct}%${th.thresholdPct === earlyWarning.activeThresholdPct ? " *(active)*" : ""} | ${th.precisionPct}% | ${th.recallPct}% | ${th.falsePositiveRatePct}% | ${th.missedShortfallRatePct}% | ${th.avgLeadTimeWeeks} wks |`
    ),
    "",
    `**Event-Level Missed Warning Attribution (at ${earlyWarning.activeThresholdPct}% threshold, ${earlyWarning.missedShortfalls} missed cases):**`,
    `- Final-week shock present: ${earlyWarning.missedAttribution.finalWeekShockCount} (${earlyWarning.missedAttribution.finalWeekShockSharePct}%)`,
    `- Mid-cycle shock present: ${earlyWarning.missedAttribution.midCycleShockCount} (${earlyWarning.missedAttribution.midCycleShockSharePct}%)`,
    `- Gradual capacity erosion (no discrete shock): ${earlyWarning.missedAttribution.gradualCapacityErosionCount} (${earlyWarning.missedAttribution.gradualCapacityErosionSharePct}%)`,
    "",
    "## 4. Multi-Seed & Stress-Regime Sensitivity",
    "",
    "| Seed / Regime | Fixed | Catch-Up | Legacy APE | Balanced (APE 3.0) | Priority (APE 3.0) | Max Affordable |",
    "| :--- | :---: | :---: | :---: | :---: | :---: | :---: |",
    ...multiSeedSensitivity.map(
      (pt) =>
        `| Seed \`${pt.seed}\` (${pt.label ?? ""}) | ${pt.fixedReadyPct}% | ${pt.catchUpReadyPct}% | ${pt.liquidityFirstReadyPct}% | **${pt.balancedReadyPct}%** | ${pt.premiumPriorityReadyPct}% | ${pt.maxAffordableReadyPct}% |`
    ),
    ...stressScenarios.map(
      (st) =>
        `| ${st.label} (\`${st.seed}\`) | ${st.fixedReadyPct}% | ${st.catchUpReadyPct}% | ${st.liquidityFirstReadyPct}% | **${st.balancedReadyPct}%** | ${st.premiumPriorityReadyPct}% | ${st.maxAffordableReadyPct}% |`
    ),
    "",
    "## 5. Failure Scenarios, Trade-Offs & Limitations",
    "",
    ...failureScenarios.flatMap((f) => [
      `### ${f.title}`,
      `- **Observation**: ${f.observation}`,
      `- **Mechanism**: ${f.whyItHappens}`,
      "",
    ]),
    "## 6. Proposed Real-World Validation Pilot (Proposal Only)",
    "",
    "No real SBI Life customer data has been used and no pilot has been executed. Before any commercial deployment, Jeevan360 should be validated through a consented Randomized Controlled Trial (RCT) comparing a **Control Group** (standard reminders) against a **Treatment Group** (voluntary APE 3.0 preference selector + early servicing nudges) measured on actual on-time premium payments, self-reported household affordability, and 13th-month persistency.",
  ];

  return lines.join("\n");
}
