import type { PieExperimentResult } from "./types";

export function buildPieResultsCsv(result: PieExperimentResult): string {
  const header = [
    "strategy",
    "population",
    "seed",
    "funding_readiness_rate_pct",
    "lift_vs_fixed_pp",
    "lift_vs_catch_up_pp",
    "diff_vs_max_affordable_pp",
    "avg_shortfall_inr",
    "affordability_violation_rate_pct",
    "avg_liquidity_retained_pct",
    "early_liquidity_retained_pct",
    "avg_weekly_burden_pct",
    "shock_recovery_rate_pct",
  ].join(",");

  const keys = ["fixed", "catch_up", "max_affordable", "adaptive"] as const;
  const rows = keys.map((k) => {
    const s = result.strategies[k];
    return [
      `"${s.label}"`,
      result.totalSimulated,
      result.config.seed,
      s.fundingReadinessRatePct,
      s.readinessLiftVsFixedPp,
      s.readinessLiftVsCatchUpPp,
      s.readinessDiffVsMaxAffordablePp,
      s.avgShortfallInr,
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
  const { config, strategies, earlyWarning, multiSeedSensitivity, failureScenarios } =
    result;

  return `# Jeevan360 — Protection Impact Engine (PIE) Experiment Report

> **Independent Student Prototype · Synthetic Simulation Only**
> Generated deterministically from seed \`${config.seed}\` across \`${result.totalSimulated.toLocaleString("en-IN")}\` fictional policyholders. Not empirical SBI Life data or proven policy persistency.

## 1. Experiment Configuration & Assumptions
- **Synthetic Population**: ${result.totalSimulated.toLocaleString("en-IN")} fictional policyholders (${result.shockedCount.toLocaleString("en-IN")} experienced ≥1 shock)
- **Occupation Scope**: ${config.occupationFilter}
- **Random Seed**: \`${config.seed}\` (Mulberry32 PRNG)
- **Volatility Scale**: ${config.volatilityScale}× baseline occupation CV
- **Weekly Shock Probability**: ${Math.round(config.shockProbability * 100)}% (medical emergency, vehicle repair, or missed work week)
- **Premium Scale**: ${config.premiumMultiplier}× occupation baseline
- **Voluntary Contribution Cap**: ${config.contributionCapPct}% of disposable surplus after essentials & emergency buffer

## 2. Fair Benchmarking & Zero-Leakage Protocol
All four strategies receive identical realized weekly incomes, essential expenses, deadlines, and shocks. At week \`t\`, each strategy accesses **only** realized history up to week \`t\` and baseline priors—never peeking at future realized earnings or shocks:
1. **Fixed Weekly Savings**: Equal weekly target (\`ceil(premium / W)\`), capped by weekly affordable capacity.
2. **Reactive Catch-Up**: Divides remaining goal equally across remaining weeks, capped by affordability.
3. **Maximum Affordable**: Front-loads 100% of weekly affordable capacity until funded (maximum readiness ceiling, lowest early liquidity).
4. **Jeevan360 Adaptive (APE)**: Spreads remaining goal proportionally across current realized capacity and causally estimated future capacity.

## 3. Core Results

| Strategy | Readiness Rate | vs. Fixed | Avg Shortfall | Violations | Early Liquidity Retained | Shock Recovery |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Fixed Weekly | ${strategies.fixed.fundingReadinessRatePct}% | 0.0 pp | ₹${strategies.fixed.avgShortfallInr} | ${strategies.fixed.affordabilityViolationRatePct}% | ${strategies.fixed.earlyLiquidityRetainedPct}% | ${strategies.fixed.shockRecoveryRatePct}% |
| Reactive Catch-Up | ${strategies.catch_up.fundingReadinessRatePct}% | ${strategies.catch_up.readinessLiftVsFixedPp} pp | ₹${strategies.catch_up.avgShortfallInr} | ${strategies.catch_up.affordabilityViolationRatePct}% | ${strategies.catch_up.earlyLiquidityRetainedPct}% | ${strategies.catch_up.shockRecoveryRatePct}% |
| Maximum Affordable | ${strategies.max_affordable.fundingReadinessRatePct}% | ${strategies.max_affordable.readinessLiftVsFixedPp} pp | ₹${strategies.max_affordable.avgShortfallInr} | ${strategies.max_affordable.affordabilityViolationRatePct}% | ${strategies.max_affordable.earlyLiquidityRetainedPct}% | ${strategies.max_affordable.shockRecoveryRatePct}% |
| **Jeevan360 Adaptive** | **${strategies.adaptive.fundingReadinessRatePct}%** | **${strategies.adaptive.readinessLiftVsFixedPp} pp** | **₹${strategies.adaptive.avgShortfallInr}** | **${strategies.adaptive.affordabilityViolationRatePct}%** | **${strategies.adaptive.earlyLiquidityRetainedPct}%** | **${strategies.adaptive.shockRecoveryRatePct}%** |

## 4. Early-Warning Signal Diagnostics (Adaptive)
- **Average Warning Lead Time**: ${earlyWarning.avgLeadTimeWeeks} weeks before due date
- **True Positives**: ${earlyWarning.truePositives} | **False-Positive Rate**: ${earlyWarning.falsePositiveRatePct}% | **Missed Shortfall Rate**: ${earlyWarning.missedShortfallRatePct}%

## 5. Multi-Seed Sensitivity
${multiSeedSensitivity
  .map(
    (s) =>
      `- Seed \`${s.seed}\`: Fixed ${s.fixedReadyPct}% | Catch-Up ${s.catchUpReadyPct}% | Max Affordable ${s.maxAffordableReadyPct}% | Adaptive **${s.adaptiveReadyPct}%** (${s.adaptiveVsFixedPp >= 0 ? "+" : ""}${s.adaptiveVsFixedPp} pp vs Fixed)`
  )
  .join("\n")}

## 6. Failure Scenarios & Limitations
${failureScenarios
  .map((f) => `- **${f.title}**: ${f.observation} *Why:* ${f.whyItHappens}`)
  .join("\n")}
- Projected funding readiness does **not** guarantee actual premium payment or policy persistency.
- Synthetic income distributions are illustrative approximations, not empirical policyholder data.

## 7. Proposed Real-World Validation Pilot (SBI Life)
- **Design**: Randomized Controlled Trial (RCT) splitting consenting irregular-income policyholders into Control (existing reminders) vs. Treatment (Jeevan360 readiness planning + existing servicing).
- **Governance**: Explicit informed consent, data minimization, zero forced deductions, and no alteration of policy contracts.
- **Primary Outcomes**: Actual on-time premium payment rate, customer affordability/essential-expense stress survey, and 13th-month policy persistency.
`;
}
