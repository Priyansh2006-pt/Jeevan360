"use client";

import React, { useMemo } from "react";
import { AlertTriangle, BarChart3, ShieldCheck } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { STRATEGY_KEYS } from "@/lib/pie/engine";
import type { PieExperimentResult, PieStrategyKey } from "@/lib/pie/types";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const STRATEGY_COLORS: Record<PieStrategyKey, string> = {
  fixed: "#A8B5AF",
  catch_up: "#8CA69B",
  liquidity_first: "#D6B975",
  balanced: "#103D30",
  premium_priority: "#1F6E56",
  max_affordable: "#071914",
};

interface ImpactResultsViewProps {
  result: PieExperimentResult;
}

export const ImpactResultsView = React.memo(function ImpactResultsView({
  result,
}: ImpactResultsViewProps) {
  const strategyBarData = useMemo(
    () =>
      STRATEGY_KEYS.map((key) => ({
        key,
        name: result.strategies[key].shortLabel,
        readiness: result.strategies[key].fundingReadinessRatePct,
      })),
    [result]
  );

  const tradeOffScatterData = useMemo(
    () =>
      STRATEGY_KEYS.map((key) => ({
        key,
        name: result.strategies[key].label,
        earlyLiquidity: result.strategies[key].earlyLiquidityRetainedPct,
        readiness: result.strategies[key].fundingReadinessRatePct,
        shortfall: result.strategies[key].avgShortfallInr,
      })),
    [result]
  );

  return (
    <div className="space-y-6">
      {/* Headline KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#071914] text-[#F5F2E9] p-5 border border-white/10">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#8FB2A3]">
            Balanced Protection (APE 3.0)
          </span>
          <strong className="block font-mono text-2xl sm:text-3xl font-bold text-[#92E6BC] mt-1">
            {result.strategies.balanced.fundingReadinessRatePct}%
          </strong>
          <span className="text-[11px] text-[#BDD3C8]">
            +{result.strategies.balanced.readinessLiftVsLegacyApePp} pp vs. Legacy APE · +
            {result.strategies.balanced.readinessLiftVsFixedPp} pp vs. Fixed
          </span>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-[#E2DDD0]">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#52615B]">
            Premium Priority (APE 3.0)
          </span>
          <strong className="block font-mono text-2xl sm:text-3xl font-bold text-[#103D30] mt-1">
            {result.strategies.premium_priority.fundingReadinessRatePct}%
          </strong>
          <span className="text-[11px] text-[#52615B]">
            Avg shortfall ₹{result.strategies.premium_priority.avgShortfallInr} vs. ₹
            {result.strategies.liquidity_first.avgShortfallInr} Legacy
          </span>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-[#E2DDD0]">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#52615B]">
            Early Liquidity Retained (W1–2)
          </span>
          <strong className="block font-mono text-2xl sm:text-3xl font-bold text-[#071914] mt-1">
            {result.strategies.balanced.earlyLiquidityRetainedPct}%
          </strong>
          <span className="text-[11px] text-[#52615B]">
            Balanced vs. {result.strategies.max_affordable.earlyLiquidityRetainedPct}% Max
            Affordable
          </span>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-[#E2DDD0]">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#52615B]">
            Simulated Cap Violations
          </span>
          <strong className="block font-mono text-2xl sm:text-3xl font-bold text-[#103D30] mt-1">
            {result.strategies.balanced.affordabilityViolationRatePct}%
          </strong>
          <span className="text-[11px] text-[#52615B]">
            0 of{" "}
            {(result.totalSimulated * result.config.weeksPerCycle).toLocaleString("en-IN")}{" "}
            agent-weeks (model cap only)
          </span>
        </div>
      </div>

      {/* Charts: 6-Strategy Readiness Bar + Liquidity-Readiness Trade-Off Frontier */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white border-[#E2DDD0]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="w-4 h-4 text-[#103D30]" />
              Six-Strategy Funding Readiness Comparison
            </CardTitle>
            <CardDescription>
              Share of synthetic policyholders reaching 100% of premium target by due date
              under identical shocks and zero future-data leakage.
            </CardDescription>
          </CardHeader>
          <div className="px-4 pb-5 h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={strategyBarData}
                margin={{ top: 10, right: 12, left: -12, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE5D9" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "#52615B" }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: "#52615B" }}
                  unit="%"
                />
                <Tooltip
                  formatter={(val: number) => [`${val}%`, "Funding Readiness"]}
                />
                <Bar
                  dataKey="readiness"
                  radius={[8, 8, 0, 0]}
                  isAnimationActive={false}
                >
                  {strategyBarData.map((entry) => (
                    <Cell key={entry.key} fill={STRATEGY_COLORS[entry.key]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="bg-white border-[#E2DDD0]">
          <CardHeader>
            <CardTitle className="text-base">
              Liquidity–Readiness Trade-Off Frontier
            </CardTitle>
            <CardDescription>
              Early-cycle disposable liquidity retained (Weeks 1–2, X-axis) vs. Due-date
              funding readiness (Y-axis). Illustrates why APE 3.0 exposes preference modes.
            </CardDescription>
          </CardHeader>
          <div className="px-4 pb-5 h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 12, right: 20, left: -10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE5D9" />
                <XAxis
                  type="number"
                  dataKey="earlyLiquidity"
                  name="Early Liquidity Retained"
                  domain={["dataMin - 2", "dataMax + 2"]}
                  unit="%"
                  tick={{ fontSize: 11, fill: "#52615B" }}
                />
                <YAxis
                  type="number"
                  dataKey="readiness"
                  name="Funding Readiness"
                  domain={[0, 100]}
                  unit="%"
                  tick={{ fontSize: 11, fill: "#52615B" }}
                />
                <ZAxis range={[90, 90]} />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as {
                      name: string;
                      readiness: number;
                      earlyLiquidity: number;
                      shortfall: number;
                    };
                    return (
                      <div className="rounded-xl border border-[#E2DDD0] bg-white px-3 py-2 text-xs shadow-sm">
                        <div className="font-semibold text-[#071914]">{d.name}</div>
                        <div className="font-mono text-[#103D30] mt-1">
                          Readiness: {d.readiness}%
                        </div>
                        <div className="font-mono text-[#52615B]">
                          Early liquidity (W1–2): {d.earlyLiquidity}%
                        </div>
                        <div className="font-mono text-[#52615B]">
                          Avg shortfall: ₹{d.shortfall}
                        </div>
                      </div>
                    );
                  }}
                />
                <Scatter data={tradeOffScatterData} isAnimationActive={false}>
                  {tradeOffScatterData.map((entry) => (
                    <Cell key={entry.key} fill={STRATEGY_COLORS[entry.key]} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Complete 6-Strategy Scientific Benchmark Table */}
      <Card className="bg-white border-[#E2DDD0]">
        <CardHeader>
          <CardTitle className="text-base">
            Six-Strategy Causal Benchmark Table
          </CardTitle>
          <CardDescription>
            All six strategies share identical realized incomes, essential expenses,
            buffers, and financial shocks.
          </CardDescription>
        </CardHeader>
        <div className="px-6 pb-6 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E2DDD0] text-[10px] font-mono uppercase tracking-wider text-[#52615B]">
                <th className="py-2.5 pr-3">Strategy</th>
                <th className="py-2.5 px-2 text-right">Readiness</th>
                <th className="py-2.5 px-2 text-right">vs. Legacy APE</th>
                <th className="py-2.5 px-2 text-right">Avg Shortfall</th>
                <th className="py-2.5 px-2 text-right">Early Liq. (W1–2)</th>
                <th className="py-2.5 px-2 text-right">Shock Recovery</th>
                <th className="py-2.5 pl-2 text-right">Cap Violations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE2]">
              {STRATEGY_KEYS.map((key) => {
                const s = result.strategies[key];
                const highlight = key === "balanced";
                return (
                  <tr
                    key={key}
                    className={cn(highlight && "bg-[#F5F2E9]/85 font-semibold")}
                  >
                    <td className="py-2.5 pr-3 text-[#071914] flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: STRATEGY_COLORS[key] }}
                      />
                      <span>{s.label}</span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono text-[#071914]">
                      {s.fundingReadinessRatePct}%
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-2 text-right font-mono",
                        s.readinessLiftVsLegacyApePp > 0
                          ? "text-[#103D30]"
                          : s.readinessLiftVsLegacyApePp < 0
                          ? "text-[#9F3C28]"
                          : "text-[#52615B]"
                      )}
                    >
                      {s.readinessLiftVsLegacyApePp > 0 ? "+" : ""}
                      {s.readinessLiftVsLegacyApePp} pp
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono">
                      ₹{s.avgShortfallInr}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono">
                      {s.earlyLiquidityRetainedPct}%
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono">
                      {s.shockRecoveryRatePct}%
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono text-[#103D30]">
                      {s.affordabilityViolationRatePct}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Causal Early Warning Intelligence + Event-Level Attribution */}
      <Card className="bg-white border-[#E2DDD0]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="w-4 h-4 text-[#103D30]" />
            Causal Early-Warning Intelligence (Model-Based &amp; Uncalibrated)
          </CardTitle>
          <CardDescription>
            Evaluated on Balanced Protection using a separate causal 3-state scenario
            estimator. Probability outputs are model-based and uncalibrated against real
            customer payment data; sudden future shocks cannot be guaranteed predictable.
          </CardDescription>
        </CardHeader>
        <div className="px-6 pb-6 space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E2DDD0] text-[10px] font-mono uppercase tracking-wider text-[#52615B]">
                  <th className="py-2 pr-3">Model Risk Threshold</th>
                  <th className="py-2 px-2 text-right">Precision</th>
                  <th className="py-2 px-2 text-right">Recall</th>
                  <th className="py-2 px-2 text-right">False-Positive Rate</th>
                  <th className="py-2 px-2 text-right">Missed Shortfall Rate</th>
                  <th className="py-2 pl-2 text-right">Avg Lead Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE2]">
                {result.earlyWarning.thresholdComparisons.map((th) => {
                  const active =
                    th.thresholdPct === result.earlyWarning.activeThresholdPct;
                  return (
                    <tr
                      key={th.thresholdPct}
                      className={cn(active && "bg-[#F5F2E9]/85 font-semibold")}
                    >
                      <td className="py-2 pr-3 font-mono text-[#071914]">
                        &ge; {th.thresholdPct}%{" "}
                        {active && (
                          <span className="ml-1 text-[10px] text-[#9C7D36]">
                            (active)
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-2 text-right font-mono">
                        {th.precisionPct}%
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-[#103D30]">
                        {th.recallPct}%
                      </td>
                      <td className="py-2 px-2 text-right font-mono">
                        {th.falsePositiveRatePct}%
                      </td>
                      <td className="py-2 px-2 text-right font-mono">
                        {th.missedShortfallRatePct}%
                      </td>
                      <td className="py-2 pl-2 text-right font-mono">
                        {th.avgLeadTimeWeeks} wks
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl bg-[#FBF9F4] border border-[#E2DDD0] p-4 text-xs">
            <div className="font-semibold text-[#071914] mb-1.5">
              Event-Level Attribution of Missed Shortfalls (at &ge;
              {result.earlyWarning.activeThresholdPct}% threshold ·{" "}
              {result.earlyWarning.missedShortfalls} missed cases)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-[11px]">
              <div>
                <span className="text-[#52615B] block">Final-week shock</span>
                <strong className="text-[#071914]">
                  {result.earlyWarning.missedAttribution.finalWeekShockCount} (
                  {result.earlyWarning.missedAttribution.finalWeekShockSharePct}%)
                </strong>
              </div>
              <div>
                <span className="text-[#52615B] block">Mid-cycle shock</span>
                <strong className="text-[#071914]">
                  {result.earlyWarning.missedAttribution.midCycleShockCount} (
                  {result.earlyWarning.missedAttribution.midCycleShockSharePct}%)
                </strong>
              </div>
              <div>
                <span className="text-[#52615B] block">
                  Gradual capacity erosion
                </span>
                <strong className="text-[#071914]">
                  {result.earlyWarning.missedAttribution.gradualCapacityErosionCount} (
                  {
                    result.earlyWarning.missedAttribution
                      .gradualCapacityErosionSharePct
                  }
                  %)
                </strong>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Multi-Seed Sensitivity & Stress Regimes */}
      <Card className="bg-white border-[#E2DDD0]">
        <CardHeader>
          <CardTitle className="text-base">
            Multi-Seed Sensitivity &amp; Stress-Regime Validation
          </CardTitle>
          <CardDescription>
            Verifies stability across independent random seeds plus High-Stress (30% shock,
            1.5× volatility) and Lower-Stress (5% shock, 0.75× volatility) regimes.
          </CardDescription>
        </CardHeader>
        <div className="px-6 pb-6 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E2DDD0] text-[10px] font-mono uppercase tracking-wider text-[#52615B]">
                <th className="py-2 pr-3">Experiment / Seed</th>
                <th className="py-2 px-2 text-right">Fixed</th>
                <th className="py-2 px-2 text-right">Catch-Up</th>
                <th className="py-2 px-2 text-right">Legacy APE</th>
                <th className="py-2 px-2 text-right">Balanced</th>
                <th className="py-2 px-2 text-right">Priority</th>
                <th className="py-2 pl-2 text-right">Max Affordable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE2]">
              {result.multiSeedSensitivity.map((pt) => (
                <tr key={pt.seed}>
                  <td className="py-2 pr-3 font-medium text-[#071914]">
                    Seed <span className="font-mono">{pt.seed}</span>{" "}
                    <span className="text-[10px] text-[#52615B]">{pt.label}</span>
                  </td>
                  <td className="py-2 px-2 text-right font-mono">
                    {pt.fixedReadyPct}%
                  </td>
                  <td className="py-2 px-2 text-right font-mono">
                    {pt.catchUpReadyPct}%
                  </td>
                  <td className="py-2 px-2 text-right font-mono">
                    {pt.liquidityFirstReadyPct}%
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-semibold text-[#103D30]">
                    {pt.balancedReadyPct}%
                  </td>
                  <td className="py-2 px-2 text-right font-mono">
                    {pt.premiumPriorityReadyPct}%
                  </td>
                  <td className="py-2 pl-2 text-right font-mono">
                    {pt.maxAffordableReadyPct}%
                  </td>
                </tr>
              ))}
              {result.stressScenarios.map((st) => (
                <tr key={st.id} className="bg-[#FBF9F4]">
                  <td className="py-2 pr-3 font-medium text-[#071914]">
                    {st.label}{" "}
                    <span className="font-mono text-[10px] text-[#52615B]">
                      (seed {st.seed})
                    </span>
                  </td>
                  <td className="py-2 px-2 text-right font-mono">
                    {st.fixedReadyPct}%
                  </td>
                  <td className="py-2 px-2 text-right font-mono">
                    {st.catchUpReadyPct}%
                  </td>
                  <td className="py-2 px-2 text-right font-mono">
                    {st.liquidityFirstReadyPct}%
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-semibold text-[#103D30]">
                    {st.balancedReadyPct}%
                  </td>
                  <td className="py-2 px-2 text-right font-mono">
                    {st.premiumPriorityReadyPct}%
                  </td>
                  <td className="py-2 pl-2 text-right font-mono">
                    {st.maxAffordableReadyPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Failure Scenarios, Non-Outperformance & Limitations */}
      <Card className="bg-[#FBF9F4] border-[#E2DDD0]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="w-4 h-4 text-[#9C7D36]" />
            Failure Scenarios, Trade-Offs &amp; Non-Outperformance
          </CardTitle>
          <CardDescription>
            Transparent documentation of where APE 3.0 does not outperform Maximum
            Affordable and where pacing alone cannot resolve shortfalls.
          </CardDescription>
        </CardHeader>
        <div className="px-6 pb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {result.failureScenarios.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl bg-white border border-[#E2DDD0] p-4 space-y-2 text-xs"
            >
              <h3 className="font-semibold text-[#071914] leading-snug">
                {item.title}
              </h3>
              <p className="font-mono text-[11px] text-[#103D30] bg-[#F5F2E9] rounded-lg px-2.5 py-1.5">
                {item.observation}
              </p>
              <p className="text-[#52615B] leading-relaxed">{item.whyItHappens}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
});
