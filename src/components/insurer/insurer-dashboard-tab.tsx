"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Download,
  SlidersHorizontal,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useWorkspace } from "@/components/workspace/workspace-context";
import {
  buildPortfolioReportCsv,
  simulateSyntheticPortfolio,
  type CohortSegment,
} from "@/lib/insurer/portfolio";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatInr } from "@/lib/format";
import { cn } from "@/lib/utils";

const SEGMENTS: { key: CohortSegment; label: string; labelHi: string }[] = [
  { key: "all", label: "All segments (15)", labelHi: "सभी वर्ग (15)" },
  { key: "delivery", label: "Delivery", labelHi: "डिलीवरी" },
  { key: "cab_driver", label: "Cab drivers", labelHi: "कैब ड्राइवर" },
  { key: "home_entrepreneur", label: "Home entrepreneurs", labelHi: "गृह उद्यमी" },
  { key: "freelancer", label: "Freelancers", labelHi: "फ्रीलांसर" },
  { key: "small_business", label: "Small business", labelHi: "छोटे व्यापारी" },
];

export function InsurerDashboardTab() {
  const { lang } = useWorkspace();
  const hi = lang === "hi";
  const [segment, setSegment] = useState<CohortSegment>("all");
  const [macroShockPct, setMacroShockPct] = useState(0);

  // Concept Note §08 illustrative pilot modeller
  const [pilotSize, setPilotSize] = useState(10000);
  const [assumedLiftPp, setAssumedLiftPp] = useState(5);
  const [annualPremium, setAnnualPremium] = useState(7200);

  const summary = useMemo(
    () => simulateSyntheticPortfolio(segment, macroShockPct),
    [segment, macroShockPct]
  );

  const additionalRetained = Math.round((pilotSize * assumedLiftPp) / 100);
  const illustrativeRetainedInr = additionalRetained * annualPremium;

  const comparisonChartData = [
    {
      name: "Policies Ready (%)",
      Fixed: summary.fixedReadyRatePct,
      CatchUp: summary.catchUpReadyRatePct,
      Adaptive: summary.adaptiveReadyRatePct,
    },
    {
      name: "Premium Covered (%)",
      Fixed: summary.totalMonthlyPremiumAtStake
        ? Math.round(
            (summary.fixedCoveredPremium / summary.totalMonthlyPremiumAtStake) *
              100
          )
        : 0,
      CatchUp: summary.totalMonthlyPremiumAtStake
        ? Math.round(
            (summary.catchUpCoveredPremium /
              summary.totalMonthlyPremiumAtStake) *
              100
          )
        : 0,
      Adaptive: summary.totalMonthlyPremiumAtStake
        ? Math.round(
            (summary.adaptiveCoveredPremium /
              summary.totalMonthlyPremiumAtStake) *
              100
          )
        : 0,
    },
  ];

  function handleExportReport() {
    const csv = buildPortfolioReportCsv(summary);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Jeevan360_synthetic_insurer_report_${segment}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section aria-label="Insurer Intelligence Dashboard" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[1.6px] uppercase text-[var(--gold)]">
            <Building2 className="w-3.5 h-3.5" />
            {hi ? "एंटरप्राइज़ डेमो व्यू" : "Enterprise Demonstration View"}
          </div>
          <h1 className="text-3xl sm:text-[36px] font-bold tracking-[-0.03em] leading-tight text-[var(--ink)] mt-1">
            {hi ? "बीमा इंटेलिजेंस डैशबोर्ड" : "Insurer Intelligence Dashboard"}
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1 max-w-2xl">
            {hi
              ? "अनियमित आय वाले ग्राहकों के लिए समेकित तैयारी संकेत, प्रारंभिक जोखिम स्तर और पुनरुत्पादनीय सिंथेटिक प्रभाव मॉडलिंग।"
              : "Aggregated readiness signals, early-warning risk tiers, and reproducible synthetic business-impact modelling for irregular-income cohorts."}
          </p>
        </div>
        <Button
          variant="default"
          className="rounded-xl shrink-0"
          onClick={handleExportReport}
        >
          <Download className="w-4 h-4" />
          {hi ? "सिमुलेशन CSV डाउनलोड करें" : "Download Simulation CSV"}
        </Button>
      </div>

      {/* Explicit Transparency Banner */}
      <div className="rounded-2xl border border-[var(--gold-line)] bg-[var(--gold-soft)] px-4 py-3 text-xs text-[var(--ink)] leading-relaxed">
        <strong>{hi ? "सिंथेटिक सिमुलेशन सूचना:" : "Synthetic Simulation Notice:"}</strong>{" "}
        {hi
          ? "नीचे दिए गए सभी आंकड़े Adaptive Protection Engine द्वारा 15 काल्पनिक प्रोफ़ाइल से गणना किए गए हैं। ये वास्तविक SBI Life डेटा नहीं हैं।"
          : "All figures below are computed deterministically from 15 synthetic irregular-income profiles using the Adaptive Protection Engine. They do not represent actual SBI Life customer data or claim proven persistency gains."}
      </div>

      {/* Cohort Filters + Macro Shock Control */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5">
            {SEGMENTS.map((s) => (
              <button
                key={s.key}
                type="button"
                aria-pressed={segment === s.key}
                onClick={() => setSegment(s.key)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                  segment === s.key
                    ? "bg-[var(--obsidian)] text-[#f4dfb0]"
                    : "bg-[var(--ivory)] text-[var(--muted)] hover:bg-[#ece8df]"
                )}
              >
                {hi ? s.labelHi : s.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 min-w-[260px]">
            <SlidersHorizontal className="w-4 h-4 text-[var(--green)] shrink-0" />
            <label className="flex-1 text-xs text-[var(--muted)]">
              <div className="flex justify-between font-semibold mb-1">
                <span>{hi ? "व्यापक आय झटका" : "Macro income shock"}</span>
                <span className="font-mono text-[var(--ink)]">
                  {macroShockPct >= 0 ? `+${macroShockPct}%` : `${macroShockPct}%`}
                </span>
              </div>
              <input
                type="range"
                min={-40}
                max={20}
                step={5}
                value={macroShockPct}
                onChange={(e) => setMacroShockPct(Number(e.target.value))}
                className="w-full"
              />
            </label>
          </div>
        </div>
      </Card>

      {/* 4 Enterprise KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-[var(--obsidian)] bg-[var(--obsidian)] text-white p-5">
          <div className="flex items-center justify-between text-xs text-[#9ec0b1]">
            <span>{hi ? "अडैप्टिव तैयारी" : "Adaptive readiness"}</span>
            <CheckCircle2 className="w-4 h-4 text-[#a8e4c0]" />
          </div>
          <strong className="block font-mono text-3xl font-bold mt-2 tabular-nums">
            {summary.adaptiveReadyRatePct}%
          </strong>
          <span className="text-[11px] text-[#9ec0b1]">
            {hi
              ? `${summary.totalPolicies} में से ${summary.adaptiveReadyCount} सिंथेटिक पॉलिसी तैयार`
              : `${summary.adaptiveReadyCount} of ${summary.totalPolicies} synthetic policies`}
          </span>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>{hi ? "पारंपरिक फिक्स्ड प्लान" : "Conventional fixed"}</span>
            <Users className="w-4 h-4 text-[var(--muted)]" />
          </div>
          <strong className="block font-mono text-3xl font-bold mt-2 text-[var(--ink)] tabular-nums">
            {summary.fixedReadyRatePct}%
          </strong>
          <span className="text-[11px] text-[var(--muted)]">
            {hi
              ? `${summary.totalPolicies} में से ${summary.fixedReadyCount} फिक्स्ड प्लान पर तैयार`
              : `${summary.fixedReadyCount} of ${summary.totalPolicies} ready on equal weekly plan`}
          </span>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>{hi ? "अनुमानित APE बढ़त" : "Simulated APE lift"}</span>
            <TrendingUp className="w-4 h-4 text-[var(--gold)]" />
          </div>
          <strong className="block font-mono text-3xl font-bold mt-2 text-[var(--green)] tabular-nums">
            +{summary.simulatedLiftPp} pp
          </strong>
          <span className="text-[11px] text-[var(--muted)]">
            +{formatInr(summary.adaptiveCoveredPremium - summary.fixedCoveredPremium)}/mo{" "}
            {hi ? "अतिरिक्त फंडिंग" : "funded"}
          </span>
        </div>

        <div className="rounded-2xl border border-[var(--amber-line)] bg-[var(--amber-bg)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--amber)]">
            <span>{hi ? "प्रारंभिक चेतावनी कतार" : "Early-warning queue"}</span>
            <AlertTriangle className="w-4 h-4 text-[var(--amber)]" />
          </div>
          <strong className="block font-mono text-3xl font-bold mt-2 text-[var(--amber)] tabular-nums">
            {summary.earlyWarningCount}
          </strong>
          <span className="text-[11px] text-[var(--amber)]">
            {summary.tierDistribution.watch} {hi ? "निगरानी" : "watch"} ·{" "}
            {summary.tierDistribution.at_risk} {hi ? "जोखिम में" : "at risk"}
          </span>
        </div>
      </div>

      {/* Chart + Illustrative Pilot Business Case Modeller */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-5">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Adaptive vs. Conventional cohort readiness</CardTitle>
              <CardDescription>
                Synthetic portfolio comparison under identical affordability
                guardrails.
              </CardDescription>
            </div>
          </CardHeader>
          <div className="w-full h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparisonChartData}
                margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#e5e1d8"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#556660", fontSize: 12 }}
                  axisLine={{ stroke: "#e5e1d8" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: "#556660", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #e5e1d8",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                  formatter={(val: number) => [`${val}%`, ""]}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="Fixed"
                  fill="#a6b3ad"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="CatchUp"
                  name="Reactive Catch-Up"
                  fill="#c49a45"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="Adaptive"
                  fill="#0f5c45"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Illustrative Pilot Modeller (Concept Note §08) */}
        <Card className="flex flex-col justify-between">
          <div>
            <CardHeader>
              <div>
                <span className="text-[10px] font-bold tracking-[1.5px] uppercase text-[var(--gold)]">
                  Concept Note §08 · Illustrative Pilot Model
                </span>
                <CardTitle className="mt-0.5">
                  Scenario business-impact calculator
                </CardTitle>
                <CardDescription>
                  Scenario assumptions only—excludes operational costs, claims,
                  and commissions.
                </CardDescription>
              </div>
            </CardHeader>

            <div className="space-y-3.5 text-xs">
              <label className="block">
                <div className="flex justify-between font-semibold text-[var(--muted)] mb-1">
                  <span>Eligible policyholders in pilot</span>
                  <span className="font-mono text-[var(--ink)]">
                    {pilotSize.toLocaleString("en-IN")}
                  </span>
                </div>
                <input
                  type="range"
                  min={1000}
                  max={50000}
                  step={1000}
                  value={pilotSize}
                  onChange={(e) => setPilotSize(Number(e.target.value))}
                  className="w-full"
                />
              </label>

              <label className="block">
                <div className="flex justify-between font-semibold text-[var(--muted)] mb-1">
                  <span>Assumed persistency lift (pp)</span>
                  <span className="font-mono text-[var(--ink)]">
                    +{assumedLiftPp} pp
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={12}
                  step={1}
                  value={assumedLiftPp}
                  onChange={(e) => setAssumedLiftPp(Number(e.target.value))}
                  className="w-full"
                />
              </label>

              <label className="block">
                <div className="flex justify-between font-semibold text-[var(--muted)] mb-1">
                  <span>Assumed annual premium / policy</span>
                  <span className="font-mono text-[var(--ink)]">
                    {formatInr(annualPremium)}
                  </span>
                </div>
                <input
                  type="range"
                  min={3600}
                  max={24000}
                  step={600}
                  value={annualPremium}
                  onChange={(e) => setAnnualPremium(Number(e.target.value))}
                  className="w-full"
                />
              </label>
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-[var(--obsidian)] text-white p-4 grid grid-cols-2 gap-3">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-[#9ec0b1] block">
                Additional retained policies
              </span>
              <strong className="font-mono text-2xl text-[#a8e4c0] tabular-nums">
                {additionalRetained.toLocaleString("en-IN")}
              </strong>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-[#9ec0b1] block">
                Illustrative annual premium
              </span>
              <strong className="font-mono text-2xl text-[#d4af5e] tabular-nums">
                ₹{(illustrativeRetainedInr / 100000).toFixed(1)} L
              </strong>
            </div>
          </div>
        </Card>
      </div>

      {/* Synthetic Policyholder Risk Segmentation Table */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Synthetic cohort readiness &amp; intervention queue</CardTitle>
            <CardDescription>
              Proactive, non-coercive servicing opportunities identified before
              premium due dates.
            </CardDescription>
          </div>
        </CardHeader>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs whitespace-nowrap">
            <thead>
              <tr className="border-b border-[var(--line)] text-[10px] uppercase tracking-wider text-[var(--muted)]">
                <th className="py-2.5 pr-3">ID</th>
                <th className="py-2.5 px-2">Policyholder</th>
                <th className="py-2.5 px-2">Segment</th>
                <th className="py-2.5 px-2 text-right">Premium</th>
                <th className="py-2.5 px-2 text-right">Fixed</th>
                <th className="py-2.5 px-2 text-right">Adaptive</th>
                <th className="py-2.5 px-2">Risk Tier</th>
                <th className="py-2.5 pl-2">Simulated Intervention</th>
              </tr>
            </thead>
            <tbody>
              {summary.policies.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-[var(--line)] last:border-b-0"
                >
                  <td className="py-3 pr-3 font-mono text-[var(--muted)]">
                    {p.id}
                  </td>
                  <td className="py-3 px-2 font-semibold text-[var(--ink)]">
                    {p.name}{" "}
                    <span className="font-normal text-[var(--muted)]">
                      · {p.city}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-[var(--muted)]">
                    {p.segmentLabel}
                  </td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums">
                    {formatInr(p.monthlyPremium)}
                  </td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums text-[var(--muted)]">
                    {formatInr(p.fixedForecast)}
                  </td>
                  <td className="py-3 px-2 text-right font-mono tabular-nums font-bold text-[var(--green)]">
                    {formatInr(p.adaptiveForecast)}
                  </td>
                  <td className="py-3 px-2">
                    <Badge
                      variant={
                        p.riskTier === "ready"
                          ? "recorded"
                          : p.riskTier === "watch"
                            ? "warning"
                            : "warning"
                      }
                      className={
                        p.riskTier === "at_risk"
                          ? "bg-[#fdf2ef] text-[var(--danger)] border-[#f2cfc6]"
                          : ""
                      }
                    >
                      {p.riskTier === "ready"
                        ? "Ready"
                        : p.riskTier === "watch"
                          ? "Watch"
                          : "At Risk"}
                    </Badge>
                  </td>
                  <td className="py-3 pl-2 text-[var(--muted)]">
                    {p.recommendedAction}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}
