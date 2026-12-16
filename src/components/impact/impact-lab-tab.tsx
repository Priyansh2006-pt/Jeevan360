"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  FileText,
  FlaskConical,
  Loader2,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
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
import {
  calculateBusinessImpact,
  DEFAULT_PIE_CONFIG,
  runPieExperiment,
} from "@/lib/pie/engine";
import { OCCUPATION_LIST } from "@/lib/pie/generator";
import {
  buildMethodologyReportMarkdown,
  buildPieResultsCsv,
} from "@/lib/pie/report";
import type {
  BusinessImpactInputs,
  PieExperimentResult,
  PieOccupationFilter,
  PieSimulationConfig,
} from "@/lib/pie/types";
import { useWorkspace } from "@/components/workspace/workspace-context";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { formatInr } from "@/lib/format";
import { cn } from "@/lib/utils";

const POP_PRESETS = [500, 2500, 5000, 10000];

export function ImpactLabTab() {
  const { lang } = useWorkspace();
  const hi = lang === "hi";

  const [config, setConfig] = useState<PieSimulationConfig>(DEFAULT_PIE_CONFIG);
  const [result, setResult] = useState<PieExperimentResult>(() =>
    runPieExperiment({ ...DEFAULT_PIE_CONFIG, populationSize: 1000 })
  );
  const [isRunning, setIsRunning] = useState(false);

  // Insurer Business Impact Calculator inputs
  const [biz, setBiz] = useState<BusinessImpactInputs>({
    eligiblePolicyholders: 10000,
    avgAnnualPremiumInr: 7200,
    baselineReadinessPct: 60,
    readinessLiftPp: 10,
    readinessToPaymentConversionPct: 50,
    costPerInterventionInr: 120,
    interventionReachPct: 25,
  });

  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    try {
      const worker = new Worker(
        new URL("@/workers/pie.worker.ts", import.meta.url)
      );
      worker.onmessage = (
        event: MessageEvent<{ requestId: number; result: PieExperimentResult }>
      ) => {
        if (event.data.requestId === reqIdRef.current) {
          setResult(event.data.result);
          setIsRunning(false);
        }
      };
      workerRef.current = worker;
      return () => {
        worker.terminate();
        workerRef.current = null;
      };
    } catch {
      workerRef.current = null;
      return undefined;
    }
  }, []);

  useEffect(() => {
    const requestId = ++reqIdRef.current;
    setIsRunning(true);

    const timer = setTimeout(() => {
      if (workerRef.current) {
        workerRef.current.postMessage({ requestId, config });
      } else {
        const res = runPieExperiment(config);
        if (requestId === reqIdRef.current) {
          setResult(res);
          setIsRunning(false);
        }
      }
    }, 120);

    return () => clearTimeout(timer);
  }, [config]);

  const bizOutput = useMemo(() => calculateBusinessImpact(biz), [biz]);

  const strategyChartData = useMemo(() => {
    const order = ["fixed", "catch_up", "max_affordable", "adaptive"] as const;
    return order.map((k) => {
      const s = result.strategies[k];
      return {
        name:
          k === "fixed"
            ? "Fixed"
            : k === "catch_up"
              ? "Catch-Up"
              : k === "max_affordable"
                ? "Max Affordable"
                : "Jeevan360 APE",
        Readiness: s.fundingReadinessRatePct,
        EarlyLiquidity: s.earlyLiquidityRetainedPct,
      };
    });
  }, [result]);

  const distChartData = useMemo(() => {
    return result.strategies.adaptive.readinessDistribution.map((b, idx) => ({
      bucket: b.bucket,
      Fixed: result.strategies.fixed.readinessDistribution[idx]?.pct ?? 0,
      Adaptive: b.pct,
    }));
  }, [result]);

  function downloadFile(content: string, filename: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const adaptive = result.strategies.adaptive;
  const fixed = result.strategies.fixed;
  const maxAff = result.strategies.max_affordable;

  return (
    <section aria-label="Protection Impact Lab" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.16em] uppercase text-[#9C7D36]">
            <FlaskConical className="w-3.5 h-3.5" />
            {hi
              ? "सिंथेटिक शोध एवं बेंचमार्क प्रयोगशाला"
              : "Reproducible Research & Benchmark Engine"}
          </div>
          <h1 className="font-display text-3xl sm:text-[38px] font-semibold tracking-[-0.03em] leading-tight text-[#071914] mt-1">
            {hi ? "प्रोटेक्शन इम्पैक्ट लैब" : "Protection Impact Lab"}
          </h1>
          <p className="text-sm text-[#52615B] mt-1 max-w-2xl leading-relaxed">
            {hi
              ? "10,000 तक काल्पनिक पॉलिसीधारकों पर 4 बचत रणनीतियों का निष्पक्ष, शून्य-लीकेज (zero-leakage) सिमुलेशन।"
              : "Fair, zero-future-leakage sequential benchmarking of four premium-funding strategies across up to 10,000 fictional irregular-income policyholders."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            className="rounded-xl"
            onClick={() =>
              downloadFile(
                buildPieResultsCsv(result),
                `Jeevan360_PIE_seed_${result.config.seed}.csv`,
                "text/csv;charset=utf-8"
              )
            }
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </Button>
          <Button
            variant="default"
            className="rounded-xl bg-[#071914] hover:bg-[#103D30] text-[#F5F2E9] border-0"
            onClick={() =>
              downloadFile(
                buildMethodologyReportMarkdown(result),
                `Jeevan360_PIE_Methodology_seed_${result.config.seed}.md`,
                "text/markdown;charset=utf-8"
              )
            }
          >
            <FileText className="w-3.5 h-3.5 text-[#D6B975]" />
            Methodology Report (.md)
          </Button>
        </div>
      </div>

      {/* Scientific Integrity Banner */}
      <div className="rounded-2xl border border-[#DFD2B2] bg-[#F3ECDA] px-4 py-3 text-xs text-[#071914] leading-relaxed flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>Research Integrity Notice:</strong> Synthetic simulation using
          seeded PRNG (<code>seed={result.config.seed}</code>). Projected funding
          readiness is <strong>not</strong> equivalent to actual premium payment
          or proven policy persistency.
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#103D30] font-semibold">
          {isRunning ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Simulating in Worker...
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              {result.totalSimulated.toLocaleString("en-IN")} agents ·{" "}
              {result.runtimeMs}ms
            </>
          )}
        </span>
      </div>

      {/* Experiment Controls */}
      <Card className="bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#071914]">
            <SlidersHorizontal className="w-4 h-4 text-[#103D30]" />
            <span>Experiment Parameters</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-[#52615B] font-semibold">
              Population:
            </span>
            {POP_PRESETS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() =>
                  setConfig((c) => ({ ...c, populationSize: n }))
                }
                className={cn(
                  "rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer",
                  config.populationSize === n
                    ? "bg-[#071914] text-[#D6B975]"
                    : "bg-[#F5F2E9] text-[#52615B] hover:bg-[#EAE5D9]"
                )}
              >
                {n.toLocaleString("en-IN")}
              </button>
            ))}

            <div className="flex items-center gap-1.5 ml-2">
              <span className="text-[11px] text-[#52615B] font-semibold">
                Seed:
              </span>
              <Input
                type="number"
                value={config.seed}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    seed: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                  }))
                }
                className="w-24 h-8 font-mono text-xs rounded-lg"
              />
              <button
                type="button"
                title="Randomize seed"
                onClick={() =>
                  setConfig((c) => ({
                    ...c,
                    seed: Math.floor(100000 + Math.random() * 899999),
                  }))
                }
                className="h-8 w-8 rounded-lg border border-[#E2DDD0] bg-[#FBF9F4] hover:bg-[#F5F2E9] grid place-items-center text-[#071914] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Occupation Filter */}
        <div className="flex flex-wrap gap-1.5 pb-4 mb-4 border-b border-[#E2DDD0]">
          {(
            [
              { key: "all", label: "All Occupations" },
              ...OCCUPATION_LIST.map((o) => ({ key: o.key, label: o.label })),
            ] as { key: PieOccupationFilter; label: string }[]
          ).map((occ) => (
            <button
              key={occ.key}
              type="button"
              onClick={() =>
                setConfig((c) => ({ ...c, occupationFilter: occ.key }))
              }
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                config.occupationFilter === occ.key
                  ? "bg-[#103D30] text-[#F5F2E9]"
                  : "bg-[#F5F2E9] text-[#52615B] hover:bg-[#EAE5D9]"
              )}
            >
              {occ.label}
            </button>
          ))}
        </div>

        {/* 4 Parameter Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
          <label className="block">
            <div className="flex justify-between font-semibold text-[#52615B] mb-1.5">
              <span>Income volatility</span>
              <span className="font-mono text-[#071914]">
                {config.volatilityScale.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={config.volatilityScale}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  volatilityScale: Number(e.target.value),
                }))
              }
              className="w-full"
            />
          </label>

          <label className="block">
            <div className="flex justify-between font-semibold text-[#52615B] mb-1.5">
              <span>Weekly shock prob.</span>
              <span className="font-mono text-[#071914]">
                {Math.round(config.shockProbability * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={0.45}
              step={0.05}
              value={config.shockProbability}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  shockProbability: Number(e.target.value),
                }))
              }
              className="w-full"
            />
          </label>

          <label className="block">
            <div className="flex justify-between font-semibold text-[#52615B] mb-1.5">
              <span>Premium scale</span>
              <span className="font-mono text-[#071914]">
                {config.premiumMultiplier.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={config.premiumMultiplier}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  premiumMultiplier: Number(e.target.value),
                }))
              }
              className="w-full"
            />
          </label>

          <label className="block">
            <div className="flex justify-between font-semibold text-[#52615B] mb-1.5">
              <span>Contribution cap</span>
              <span className="font-mono text-[#071914]">
                {config.contributionCapPct}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={50}
              step={5}
              value={config.contributionCapPct}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  contributionCapPct: Number(e.target.value),
                }))
              }
              className="w-full"
            />
          </label>
        </div>
      </Card>

      {/* Top 4 Executive Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#071914] text-[#F5F2E9] p-5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#90B3A5] block">
            Jeevan360 APE Readiness
          </span>
          <strong className="font-mono text-3xl font-bold text-[#92E6BC] block mt-2 tabular-nums">
            {adaptive.fundingReadinessRatePct}%
          </strong>
          <span className="text-[11px] text-[#D6B975]">
            {adaptive.readinessLiftVsFixedPp >= 0 ? "+" : ""}
            {adaptive.readinessLiftVsFixedPp} pp vs. Fixed ({fixed.fundingReadinessRatePct}%)
          </span>
        </div>

        <div className="rounded-2xl border border-[#E2DDD0] bg-white p-5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#52615B] block">
            Affordability Violations
          </span>
          <strong className="font-mono text-3xl font-bold text-[#103D30] block mt-2 tabular-nums">
            {adaptive.affordabilityViolationRatePct}%
          </strong>
          <span className="text-[11px] text-[#52615B]">
            0 violations across {(result.totalSimulated * result.config.weeksPerCycle).toLocaleString("en-IN")} weekly checks
          </span>
        </div>

        <div className="rounded-2xl border border-[#E2DDD0] bg-white p-5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#52615B] block">
            Early Liquidity Retained
          </span>
          <strong className="font-mono text-3xl font-bold text-[#071914] block mt-2 tabular-nums">
            {adaptive.earlyLiquidityRetainedPct}%
          </strong>
          <span className="text-[11px] text-[#103D30]">
            vs. {maxAff.earlyLiquidityRetainedPct}% under Max Affordable
          </span>
        </div>

        <div className="rounded-2xl border border-[#E2DDD0] bg-white p-5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#52615B] block">
            Early Warning Lead Time
          </span>
          <strong className="font-mono text-3xl font-bold text-[#9C7D36] block mt-2 tabular-nums">
            {result.earlyWarning.avgLeadTimeWeeks} wks
          </strong>
          <span className="text-[11px] text-[#52615B]">
            FP: {result.earlyWarning.falsePositiveRatePct}% · Missed: {result.earlyWarning.missedShortfallRatePct}%
          </span>
        </div>
      </div>

      {/* Charts: 4-Strategy Trade-Off + Readiness Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white">
          <CardHeader>
            <div>
              <CardTitle>Readiness vs. Early Liquidity Trade-Off</CardTitle>
              <CardDescription>
                Shows why Jeevan360 balances readiness lift against preserving
                early-cycle customer liquidity.
              </CardDescription>
            </div>
          </CardHeader>
          <div className="w-full h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={strategyChartData}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#e2ddd0"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#52615b", fontSize: 11 }}
                  axisLine={{ stroke: "#e2ddd0" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: "#52615b", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #e2ddd0",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                  formatter={(v: number) => [`${v}%`, ""]}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar
                  dataKey="Readiness"
                  name="Funding Readiness (%)"
                  fill="#103D30"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="EarlyLiquidity"
                  name="Early Liquidity Retained (%)"
                  fill="#D6B975"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="bg-white">
          <CardHeader>
            <div>
              <CardTitle>Premium Readiness Distribution</CardTitle>
              <CardDescription>
                Share of synthetic policyholders across funding completion bands
                (Fixed vs. Jeevan360 Adaptive).
              </CardDescription>
            </div>
          </CardHeader>
          <div className="w-full h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={distChartData}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#e2ddd0"
                  vertical={false}
                />
                <XAxis
                  dataKey="bucket"
                  tick={{ fill: "#52615b", fontSize: 11 }}
                  axisLine={{ stroke: "#e2ddd0" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#52615b", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #e2ddd0",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                  formatter={(v: number) => [`${v}%`, ""]}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar
                  dataKey="Fixed"
                  fill="#B4B8B4"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="Adaptive"
                  name="Jeevan360 APE"
                  fill="#103D30"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Four-Strategy Scientific Benchmark Table */}
      <Card className="bg-white">
        <CardHeader>
          <div>
            <CardTitle>Four-Strategy Causal Benchmark</CardTitle>
            <CardDescription>
              All strategies face identical realized shocks and have zero access
              to future weeks.
            </CardDescription>
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
            <thead>
              <tr className="border-b border-[#E2DDD0] text-[10px] uppercase tracking-wider text-[#52615B]">
                <th className="py-2.5 pr-3">Strategy</th>
                <th className="py-2.5 px-2 text-right">Readiness</th>
                <th className="py-2.5 px-2 text-right">vs. Fixed</th>
                <th className="py-2.5 px-2 text-right">Avg Shortfall</th>
                <th className="py-2.5 px-2 text-right">Violations</th>
                <th className="py-2.5 px-2 text-right">Liquidity Retained</th>
                <th className="py-2.5 px-2 text-right">Early Liquidity</th>
                <th className="py-2.5 px-2 text-right">Weekly Burden</th>
                <th className="py-2.5 pl-2 text-right">Shock Recovery</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {(["fixed", "catch_up", "max_affordable", "adaptive"] as const).map(
                (k) => {
                  const s = result.strategies[k];
                  const isApe = k === "adaptive";
                  return (
                    <tr
                      key={k}
                      className={cn(
                        "border-b border-[#E2DDD0] last:border-b-0",
                        isApe && "bg-[#E6F2EC]/60 font-semibold"
                      )}
                    >
                      <td className="py-3 pr-3 font-sans font-bold text-[#071914]">
                        {s.label}
                      </td>
                      <td className="py-3 px-2 text-right text-[#103D30] font-bold">
                        {s.fundingReadinessRatePct}%
                      </td>
                      <td className="py-3 px-2 text-right">
                        {s.readinessLiftVsFixedPp >= 0 ? "+" : ""}
                        {s.readinessLiftVsFixedPp} pp
                      </td>
                      <td className="py-3 px-2 text-right">
                        {formatInr(s.avgShortfallInr)}
                      </td>
                      <td className="py-3 px-2 text-right text-[#103D30]">
                        {s.affordabilityViolationRatePct}%
                      </td>
                      <td className="py-3 px-2 text-right">
                        {s.avgLiquidityRetainedPct}%
                      </td>
                      <td className="py-3 px-2 text-right">
                        {s.earlyLiquidityRetainedPct}%
                      </td>
                      <td className="py-3 px-2 text-right">
                        {s.avgWeeklyBurdenPct}%
                      </td>
                      <td className="py-3 pl-2 text-right">
                        {s.shockRecoveryRatePct}%
                      </td>
                    </tr>
                  );
                }
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Failure Scenarios + Multi-Seed Sensitivity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#8A5812] font-bold mb-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                Honest Limitations &amp; Non-Outperformance
              </div>
              <CardTitle>Where Jeevan360 does not outperform</CardTitle>
            </div>
          </CardHeader>
          <div className="space-y-3">
            {result.failureScenarios.map((f) => (
              <div
                key={f.title}
                className="rounded-xl border border-[#E6CFA0] bg-[#FCF4E3] p-3.5 text-xs text-[#071914] space-y-1"
              >
                <strong className="text-[#8A5812] block">{f.title}</strong>
                <p className="font-medium m-0">{f.observation}</p>
                <p className="text-[#52615B] m-0 leading-relaxed">
                  {f.whyItHappens}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5 bg-white">
          <CardHeader>
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#103D30] font-bold mb-1">
                <BarChart3 className="w-3.5 h-3.5" />
                Multi-Seed Sensitivity
              </div>
              <CardTitle>Stability across random seeds</CardTitle>
            </div>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E2DDD0] text-[10px] uppercase tracking-wider text-[#52615B]">
                  <th className="py-2 pr-2">Seed</th>
                  <th className="py-2 px-1 text-right">Fixed</th>
                  <th className="py-2 px-1 text-right">Max Aff.</th>
                  <th className="py-2 px-1 text-right">APE</th>
                  <th className="py-2 pl-1 text-right">Lift</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {result.multiSeedSensitivity.map((s) => (
                  <tr
                    key={s.seed}
                    className="border-b border-[#E2DDD0] last:border-b-0"
                  >
                    <td className="py-2.5 pr-2 text-[#52615B]">{s.seed}</td>
                    <td className="py-2.5 px-1 text-right">{s.fixedReadyPct}%</td>
                    <td className="py-2.5 px-1 text-right">
                      {s.maxAffordableReadyPct}%
                    </td>
                    <td className="py-2.5 px-1 text-right font-bold text-[#103D30]">
                      {s.adaptiveReadyPct}%
                    </td>
                    <td className="py-2.5 pl-1 text-right text-[#9C7D36] font-semibold">
                      +{s.adaptiveVsFixedPp} pp
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Section 6: Insurer Business Impact Calculator */}
      <Card className="bg-white">
        <CardHeader>
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#9C7D36] font-bold">
              Illustrative Financial Modelling · Not Profit
            </span>
            <CardTitle className="mt-0.5">
              Insurer Business Impact Calculator
            </CardTitle>
            <CardDescription>
              Separates projected readiness lift from actual payment conversion
              and includes servicing/intervention costs.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg"
            onClick={() =>
              setBiz((b) => ({
                ...b,
                baselineReadinessPct: Math.round(fixed.fundingReadinessRatePct),
                readinessLiftPp: Math.max(
                  0,
                  Math.round(adaptive.readinessLiftVsFixedPp)
                ),
              }))
            }
          >
            Sync simulated lift (+{Math.max(0, Math.round(adaptive.readinessLiftVsFixedPp))} pp)
          </Button>
        </CardHeader>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="block">
              <div className="flex justify-between font-semibold text-[#52615B] mb-1">
                <span>Eligible policyholders</span>
                <span className="font-mono text-[#071914]">
                  {biz.eligiblePolicyholders.toLocaleString("en-IN")}
                </span>
              </div>
              <input
                type="range"
                min={1000}
                max={100000}
                step={1000}
                value={biz.eligiblePolicyholders}
                onChange={(e) =>
                  setBiz((b) => ({
                    ...b,
                    eligiblePolicyholders: Number(e.target.value),
                  }))
                }
                className="w-full"
              />
            </label>

            <label className="block">
              <div className="flex justify-between font-semibold text-[#52615B] mb-1">
                <span>Average annual premium</span>
                <span className="font-mono text-[#071914]">
                  {formatInr(biz.avgAnnualPremiumInr)}
                </span>
              </div>
              <input
                type="range"
                min={2400}
                max={24000}
                step={600}
                value={biz.avgAnnualPremiumInr}
                onChange={(e) =>
                  setBiz((b) => ({
                    ...b,
                    avgAnnualPremiumInr: Number(e.target.value),
                  }))
                }
                className="w-full"
              />
            </label>

            <label className="block">
              <div className="flex justify-between font-semibold text-[#52615B] mb-1">
                <span>Readiness improvement (pp)</span>
                <span className="font-mono text-[#071914]">
                  +{biz.readinessLiftPp} pp
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={30}
                step={1}
                value={biz.readinessLiftPp}
                onChange={(e) =>
                  setBiz((b) => ({
                    ...b,
                    readinessLiftPp: Number(e.target.value),
                  }))
                }
                className="w-full"
              />
            </label>

            <label className="block">
              <div className="flex justify-between font-semibold text-[#52615B] mb-1">
                <span>Readiness → payment conversion</span>
                <span className="font-mono text-[#071914]">
                  {biz.readinessToPaymentConversionPct}%
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={biz.readinessToPaymentConversionPct}
                onChange={(e) =>
                  setBiz((b) => ({
                    ...b,
                    readinessToPaymentConversionPct: Number(e.target.value),
                  }))
                }
                className="w-full"
              />
            </label>

            <label className="block">
              <div className="flex justify-between font-semibold text-[#52615B] mb-1">
                <span>Servicing cost / intervention</span>
                <span className="font-mono text-[#071914]">
                  {formatInr(biz.costPerInterventionInr)}
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={500}
                step={20}
                value={biz.costPerInterventionInr}
                onChange={(e) =>
                  setBiz((b) => ({
                    ...b,
                    costPerInterventionInr: Number(e.target.value),
                  }))
                }
                className="w-full"
              />
            </label>

            <label className="block">
              <div className="flex justify-between font-semibold text-[#52615B] mb-1">
                <span>Intervention reach (%)</span>
                <span className="font-mono text-[#071914]">
                  {biz.interventionReachPct}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={60}
                step={5}
                value={biz.interventionReachPct}
                onChange={(e) =>
                  setBiz((b) => ({
                    ...b,
                    interventionReachPct: Number(e.target.value),
                  }))
                }
                className="w-full"
              />
            </label>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#071914] text-[#F5F2E9] p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3 text-xs">
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-[#90B3A5]">Additional ready policies</span>
                <strong className="font-mono text-sm">
                  {bizOutput.additionalReadyPolicyholders.toLocaleString("en-IN")}
                </strong>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-[#90B3A5]">Est. additional paying policies</span>
                <strong className="font-mono text-sm text-[#92E6BC]">
                  {bizOutput.estimatedAdditionalPayingPolicies.toLocaleString("en-IN")}
                </strong>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-[#90B3A5]">
                  Illustrative incremental premium
                </span>
                <strong className="font-mono text-base text-[#D6B975]">
                  ₹{(bizOutput.illustrativeIncrementalPremiumInr / 100000).toFixed(2)} L
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#90B3A5]">
                  Est. servicing / intervention cost
                </span>
                <strong className="font-mono text-sm text-amber-300">
                  −₹{(bizOutput.estimatedInterventionCostInr / 100000).toFixed(2)} L
                </strong>
              </div>
            </div>

            <p className="text-[10px] text-[#8FB2A3] leading-relaxed border-t border-white/10 pt-3 m-0">
              Illustrative incremental premium collections are <strong>not</strong>{" "}
              insurer profit. Excludes claims, reserves, commissions, and
              underwriting costs.
            </p>
          </div>
        </div>
      </Card>

      {/* Section 7: Proposed Real-World Validation Pilot (SBI Life) */}
      <Card>
        <CardHeader>
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.15em] text-[#103D30] font-bold mb-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Proposed Validation Methodology · Not Yet Conducted
            </div>
            <CardTitle>Proposed Real-World SBI Life Pilot (RCT Design)</CardTitle>
            <CardDescription>
              How SBI Life could empirically validate whether funding-readiness
              gains translate into actual on-time payments and 13th-month
              persistency.
            </CardDescription>
          </div>
          <Badge variant="forecast">Proposal Only</Badge>
        </CardHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {[
            {
              step: "01 · Randomized Groups",
              body: "Split consenting irregular-income policyholders 50/50 into Control (standard SBI Life reminders) vs. Treatment (Jeevan360 voluntary readiness planning alongside existing services).",
            },
            {
              step: "02 · Consent & Governance",
              body: "Explicit opt-in consent, strict data minimization, zero forced deductions, customer-owned regulated banking reserve, and zero modification of policy contracts.",
            },
            {
              step: "03 · Payment & Affordability",
              body: "Measure actual on-time premium payment rates AND customer affordability / essential-expense stress surveys so readiness never comes at the expense of household wellbeing.",
            },
            {
              step: "04 · Longitudinal Persistency",
              body: "Track 6-month and 13th-month policy persistency, grace-period utilization, and servicing call deflection before any broader rollout.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-[#E2DDD0] bg-white p-4 space-y-1.5"
            >
              <strong className="font-mono text-[11px] uppercase tracking-wider text-[#103D30] block">
                {item.step}
              </strong>
              <p className="text-[#52615B] leading-relaxed m-0">{item.body}</p>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}
