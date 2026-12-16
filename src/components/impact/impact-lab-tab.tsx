"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  FlaskConical,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sliders,
} from "lucide-react";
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
import {
  calculateBusinessImpact,
  DEFAULT_PIE_CONFIG,
  runPieExperiment,
  STRATEGY_KEYS,
} from "@/lib/pie/engine";
import { OCCUPATION_LIST } from "@/lib/pie/generator";
import {
  buildMethodologyReportMarkdown,
  buildPieResultsCsv,
} from "@/lib/pie/report";
import type {
  PieExperimentResult,
  PieOccupationFilter,
  PieSimulationConfig,
  PieStrategyKey,
} from "@/lib/pie/types";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/lib/format";
import { cn } from "@/lib/utils";

const STRATEGY_COLORS: Record<PieStrategyKey, string> = {
  fixed: "#A8B5AF",
  catch_up: "#8CA69B",
  liquidity_first: "#D6B975",
  balanced: "#103D30",
  premium_priority: "#1F6E56",
  max_affordable: "#071914",
};

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ImpactLabTab() {
  const [config, setConfig] = useState<PieSimulationConfig>(DEFAULT_PIE_CONFIG);
  const [result, setResult] = useState<PieExperimentResult | null>(null);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef<number>(0);

  // Conservative Insurer Business Impact Calculator state (4-week cycle consistent by default)
  const [eligiblePolicyholders, setEligiblePolicyholders] = useState(10_000);
  const [cyclePremiumInr, setCyclePremiumInr] = useState(600);
  const [cyclesPerYear, setCyclesPerYear] = useState(1);
  const [baselineReadinessPct, setBaselineReadinessPct] = useState(15);
  const [useSimulatedLift, setUseSimulatedLift] = useState(true);
  const [compareBaselineKey, setCompareBaselineKey] = useState<
    "fixed" | "liquidity_first" | "max_affordable"
  >("fixed");
  const [manualLiftPp, setManualLiftPp] = useState(20);
  const [conversionPct, setConversionPct] = useState(55);
  const [interventionCostInr, setInterventionCostInr] = useState(18);
  const [interventionReachPct, setInterventionReachPct] = useState(40);

  useEffect(() => {
    try {
      const worker = new Worker(
        new URL("@/workers/pie.worker.ts", import.meta.url),
        { type: "module" }
      );
      workerRef.current = worker;
      worker.onmessage = (
        event: MessageEvent<{ id: number; result: PieExperimentResult }>
      ) => {
        if (event.data.id === runIdRef.current) {
          setResult(event.data.result);
          setIsRunning(false);
        }
      };
      worker.onerror = () => {
        workerRef.current = null;
      };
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
    const id = ++runIdRef.current;
    setIsRunning(true);
    const timer = setTimeout(() => {
      if (workerRef.current) {
        workerRef.current.postMessage({ id, config });
      } else {
        const res = runPieExperiment(config);
        if (id === runIdRef.current) {
          setResult(res);
          setIsRunning(false);
        }
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [config]);

  const simulatedLiftPp = useMemo(() => {
    if (!result) return 20;
    const bal = result.strategies.balanced;
    if (compareBaselineKey === "fixed") return bal.readinessLiftVsFixedPp;
    if (compareBaselineKey === "liquidity_first")
      return bal.readinessLiftVsLegacyApePp;
    return bal.readinessDiffVsMaxAffordablePp;
  }, [result, compareBaselineKey]);

  const activeLiftPp = useSimulatedLift ? simulatedLiftPp : manualLiftPp;

  const businessImpact = useMemo(
    () =>
      calculateBusinessImpact({
        eligiblePolicyholders,
        cyclePremiumInr,
        cyclesPerYear,
        baselineReadinessPct,
        readinessLiftPp: activeLiftPp,
        readinessToPaymentConversionPct: conversionPct,
        costPerInterventionInr: interventionCostInr,
        interventionReachPct,
      }),
    [
      eligiblePolicyholders,
      cyclePremiumInr,
      cyclesPerYear,
      baselineReadinessPct,
      activeLiftPp,
      conversionPct,
      interventionCostInr,
      interventionReachPct,
    ]
  );

  const strategyBarData = useMemo(() => {
    if (!result) return [];
    return STRATEGY_KEYS.map((key) => ({
      key,
      name: result.strategies[key].shortLabel,
      readiness: result.strategies[key].fundingReadinessRatePct,
      earlyLiquidity: result.strategies[key].earlyLiquidityRetainedPct,
      shortfall: result.strategies[key].avgShortfallInr,
    }));
  }, [result]);

  const tradeOffScatterData = useMemo(() => {
    if (!result) return [];
    return STRATEGY_KEYS.map((key) => ({
      key,
      name: result.strategies[key].label,
      shortLabel: result.strategies[key].shortLabel,
      earlyLiquidity: result.strategies[key].earlyLiquidityRetainedPct,
      readiness: result.strategies[key].fundingReadinessRatePct,
      shortfall: result.strategies[key].avgShortfallInr,
    }));
  }, [result]);

  function handleExportCsv() {
    if (!result) return;
    triggerDownload(
      `jeevan360-ape3-pie-seed-${result.config.seed}-n${result.totalSimulated}.csv`,
      buildPieResultsCsv(result),
      "text/csv;charset=utf-8"
    );
  }

  function handleExportReport() {
    if (!result) return;
    triggerDownload(
      `jeevan360-ape3-methodology-seed-${result.config.seed}.md`,
      buildMethodologyReportMarkdown(result),
      "text/markdown;charset=utf-8"
    );
  }

  return (
    <section
      aria-label="Protection Impact Lab"
      className="space-y-6 pb-8"
    >
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#071914] text-[#F5F2E9] p-6 sm:p-8 border border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D6B975]/35 bg-[#D6B975]/12 px-3 py-1 text-[11px] font-mono font-semibold text-[#D6B975] uppercase tracking-wider">
              <FlaskConical className="w-3.5 h-3.5" />
              APE 3.0 · Protection Impact Lab · 6-Strategy Causal Engine
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
              Reproducible Synthetic Evidence for Risk-Aware Adaptive Protection
            </h1>
            <p className="text-xs sm:text-sm text-[#BDD3C8] leading-relaxed">
              Evaluates up to <strong>10,000</strong> fictional policyholders off the main
              thread using identical realized incomes, expenses, deadlines, and shocks with{" "}
              <strong>zero future-data leakage</strong>. Compares Legacy APE against APE 3.0
              Balanced Protection, Premium Priority, Fixed, Catch-Up, and Maximum Affordable.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={handleExportCsv}
              disabled={!result}
              className="border-white/20 bg-white/8 text-[#F5F2E9] hover:bg-white/15"
            >
              <Download className="w-3.5 h-3.5 mr-1.5 text-[#D6B975]" />
              Export CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleExportReport}
              disabled={!result}
              className="border-[#D6B975]/40 bg-[#D6B975]/15 text-[#F4DFB0] hover:bg-[#D6B975]/25"
            >
              <FileText className="w-3.5 h-3.5 mr-1.5 text-[#D6B975]" />
              Methodology Report (.md)
            </Button>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#9EC0B1]">
          <span>
            <strong>Research Integrity:</strong> Synthetic data only. Zero simulated cap
            violations do not prove real-world affordability. Readiness is not proven policy
            persistency.
          </span>
          <span className="font-mono text-[#D6B975]">
            {isRunning ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Simulating in Web Worker…
              </span>
            ) : result ? (
              `N = ${result.totalSimulated.toLocaleString("en-IN")} · Seed ${result.config.seed} · ${result.runtimeMs} ms`
            ) : null}
          </span>
        </div>
      </div>

      {/* Experiment Controls */}
      <Card className="bg-white border-[#E2DDD0]">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sliders className="w-4 h-4 text-[#103D30]" />
                Experiment Controls
              </CardTitle>
              <CardDescription>
                Adjust population, random seed, volatility, shock probability, premium scale, or
                cap. Preset button runs the exact 10,000-agent verification benchmark.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setConfig({
                    populationSize: 10_000,
                    seed: 202603,
                    occupationFilter: "all",
                    volatilityScale: 1.0,
                    shockProbability: 0.14,
                    premiumMultiplier: 1.0,
                    contributionCapPct: 30,
                    weeksPerCycle: 4,
                  })
                }
              >
                10,000 Baseline Benchmark
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setConfig({
                    populationSize: 10_000,
                    seed: 982135,
                    occupationFilter: "all",
                    volatilityScale: 1.5,
                    shockProbability: 0.3,
                    premiumMultiplier: 1.0,
                    contributionCapPct: 30,
                    weeksPerCycle: 4,
                  })
                }
              >
                High-Stress (30% Shock)
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setConfig(DEFAULT_PIE_CONFIG)}
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Reset
              </Button>
            </div>
          </div>
        </CardHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 px-6 pb-6 text-xs">
          <label className="space-y-1.5">
            <div className="flex justify-between font-medium text-[#071914]">
              <span>Population Size</span>
              <span className="font-mono text-[#103D30]">
                {config.populationSize.toLocaleString("en-IN")}
              </span>
            </div>
            <input
              type="range"
              min={500}
              max={10000}
              step={500}
              value={config.populationSize}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  populationSize: Number(e.target.value),
                }))
              }
              className="w-full accent-[#103D30]"
            />
          </label>

          <label className="space-y-1.5">
            <div className="flex justify-between font-medium text-[#071914]">
              <span>Volatility Scale</span>
              <span className="font-mono text-[#103D30]">
                {config.volatilityScale.toFixed(2)}×
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.05}
              value={config.volatilityScale}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  volatilityScale: Number(e.target.value),
                }))
              }
              className="w-full accent-[#103D30]"
            />
          </label>

          <label className="space-y-1.5">
            <div className="flex justify-between font-medium text-[#071914]">
              <span>Weekly Shock Probability</span>
              <span className="font-mono text-[#103D30]">
                {Math.round(config.shockProbability * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={0.45}
              step={0.01}
              value={config.shockProbability}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  shockProbability: Number(e.target.value),
                }))
              }
              className="w-full accent-[#103D30]"
            />
          </label>

          <label className="space-y-1.5">
            <div className="flex justify-between font-medium text-[#071914]">
              <span>Contribution Cap</span>
              <span className="font-mono text-[#103D30]">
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
              className="w-full accent-[#103D30]"
            />
          </label>

          <label className="space-y-1.5">
            <div className="flex justify-between font-medium text-[#071914]">
              <span>Premium Multiplier</span>
              <span className="font-mono text-[#103D30]">
                {config.premiumMultiplier.toFixed(2)}×
              </span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1.8}
              step={0.1}
              value={config.premiumMultiplier}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  premiumMultiplier: Number(e.target.value),
                }))
              }
              className="w-full accent-[#103D30]"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block font-medium text-[#071914]">
              Occupation Cohort
            </span>
            <select
              value={config.occupationFilter}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  occupationFilter: e.target.value as PieOccupationFilter,
                }))
              }
              className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-1.5 text-xs font-medium text-[#071914]"
            >
              <option value="all">All 5 Occupations</option>
              {OCCUPATION_LIST.map((occ) => (
                <option key={occ.key} value={occ.key}>
                  {occ.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="block font-medium text-[#071914]">
              Random Seed (Reproducible)
            </span>
            <input
              type="number"
              value={config.seed}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  seed: Math.max(1, Math.floor(Number(e.target.value) || 202603)),
                }))
              }
              className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-1.5 font-mono text-xs text-[#071914]"
            />
          </label>

          <div className="rounded-xl bg-[#F5F2E9] border border-[#E2DDD0] px-3 py-2 flex flex-col justify-center">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#52615B]">
              Shocked Policyholders
            </span>
            <strong className="font-mono text-sm text-[#071914] mt-0.5">
              {result
                ? `${result.shockedCount.toLocaleString("en-IN")} (${((result.shockedCount / Math.max(1, result.totalSimulated)) * 100).toFixed(1)}%)`
                : "—"}
            </strong>
          </div>
        </div>
      </Card>

      {result && (
        <>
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
                0 of {(result.totalSimulated * result.config.weeksPerCycle).toLocaleString("en-IN")}{" "}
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
                        <Cell
                          key={entry.key}
                          fill={STRATEGY_COLORS[entry.key]}
                        />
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
                    <Scatter
                      data={tradeOffScatterData}
                      isAnimationActive={false}
                    >
                      {tradeOffScatterData.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={STRATEGY_COLORS[entry.key]}
                        />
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
                        className={cn(
                          highlight && "bg-[#F5F2E9]/85 font-semibold"
                        )}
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
                      {
                        result.earlyWarning.missedAttribution
                          .gradualCapacityErosionCount
                      }{" "}
                      (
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
                        <span className="text-[10px] text-[#52615B]">
                          {pt.label}
                        </span>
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
                  <p className="text-[#52615B] leading-relaxed">
                    {item.whyItHappens}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      {/* Corrected Conservative Insurer Business Impact Calculator */}
      <Card className="bg-white border-[#E2DDD0]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Calculator className="w-4 h-4 text-[#103D30]" />
            Illustrative Insurer Business Impact Calculator (Cycle-Consistent)
          </CardTitle>
          <CardDescription>
            Bounds maximum readiness lift at{" "}
            <span className="font-mono">100% − baseline</span>, preserves negative experimental
            outcomes, models single 4-week cycles by default, and{" "}
            <strong>never labels premium collections as profit</strong>.
          </CardDescription>
        </CardHeader>

        <div className="px-6 pb-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-medium text-[#071914]">
                Eligible Policyholders
              </span>
              <input
                type="number"
                min={100}
                max={1_000_000}
                value={eligiblePolicyholders}
                onChange={(e) =>
                  setEligiblePolicyholders(Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-2 font-mono"
              />
            </label>

            <label className="space-y-1">
              <span className="font-medium text-[#071914]">
                4-Week Cycle Premium (₹)
              </span>
              <input
                type="number"
                min={50}
                max={100_000}
                value={cyclePremiumInr}
                onChange={(e) =>
                  setCyclePremiumInr(Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-2 font-mono"
              />
            </label>

            <label className="space-y-1">
              <div className="flex justify-between">
                <span className="font-medium text-[#071914]">
                  Baseline Readiness (%)
                </span>
                <span className="font-mono text-[#103D30]">
                  Max lift +{businessImpact.maxAllowableLiftPp} pp
                </span>
              </div>
              <input
                type="number"
                min={0}
                max={100}
                value={baselineReadinessPct}
                onChange={(e) =>
                  setBaselineReadinessPct(
                    Math.min(100, Math.max(0, Number(e.target.value) || 0))
                  )
                }
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-2 font-mono"
              />
            </label>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-medium text-[#071914]">
                  Readiness Delta (pp)
                </span>
                <label className="inline-flex items-center gap-1 text-[10px] text-[#52615B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useSimulatedLift}
                    onChange={(e) => setUseSimulatedLift(e.target.checked)}
                    className="accent-[#103D30]"
                  />
                  Use PIE output
                </label>
              </div>
              {useSimulatedLift ? (
                <select
                  value={compareBaselineKey}
                  onChange={(e) =>
                    setCompareBaselineKey(
                      e.target.value as
                        | "fixed"
                        | "liquidity_first"
                        | "max_affordable"
                    )
                  }
                  className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-2 font-mono text-xs"
                >
                  <option value="fixed">
                    Balanced vs. Fixed ({result ? `${result.strategies.balanced.readinessLiftVsFixedPp} pp` : "…"})
                  </option>
                  <option value="liquidity_first">
                    Balanced vs. Legacy APE ({result ? `${result.strategies.balanced.readinessLiftVsLegacyApePp} pp` : "…"})
                  </option>
                  <option value="max_affordable">
                    Balanced vs. Max Affordable ({result ? `${result.strategies.balanced.readinessDiffVsMaxAffordablePp} pp` : "…"})
                  </option>
                </select>
              ) : (
                <input
                  type="number"
                  min={-100}
                  max={100}
                  step={0.5}
                  value={manualLiftPp}
                  onChange={(e) => setManualLiftPp(Number(e.target.value) || 0)}
                  className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-2 font-mono"
                />
              )}
            </div>

            <label className="space-y-1">
              <div className="flex justify-between">
                <span className="font-medium text-[#071914]">
                  Readiness → Payment Conversion
                </span>
                <span className="font-mono text-[#103D30]">{conversionPct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={95}
                step={5}
                value={conversionPct}
                onChange={(e) => setConversionPct(Number(e.target.value))}
                className="w-full accent-[#103D30]"
              />
            </label>

            <label className="space-y-1">
              <div className="flex justify-between">
                <span className="font-medium text-[#071914]">
                  Cycles Modelled (1 = 4-wk only)
                </span>
                <span className="font-mono text-[#103D30]">
                  {cyclesPerYear} {cyclesPerYear === 1 ? "cycle" : "cycles"}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                step={1}
                value={cyclesPerYear}
                onChange={(e) => setCyclesPerYear(Number(e.target.value))}
                className="w-full accent-[#103D30]"
              />
            </label>

            <label className="space-y-1">
              <span className="font-medium text-[#071914]">
                Servicing / Nudge Cost per Contact (₹)
              </span>
              <input
                type="number"
                min={0}
                max={500}
                value={interventionCostInr}
                onChange={(e) =>
                  setInterventionCostInr(Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-2 font-mono"
              />
            </label>

            <label className="space-y-1">
              <div className="flex justify-between">
                <span className="font-medium text-[#071914]">
                  Intervention Reach (%)
                </span>
                <span className="font-mono text-[#103D30]">
                  {interventionReachPct}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={interventionReachPct}
                onChange={(e) => setInterventionReachPct(Number(e.target.value))}
                className="w-full accent-[#103D30]"
              />
            </label>
          </div>

          <div
            className={cn(
              "lg:col-span-5 rounded-2xl p-5 flex flex-col justify-between space-y-4 border",
              businessImpact.isNegativeOutcome
                ? "bg-[#FDF2EF] border-[#F2CFC6] text-[#5C1F14]"
                : "bg-[#071914] border-white/10 text-[#F5F2E9]"
            )}
          >
            <div className="space-y-3">
              <div className="text-[10px] font-mono uppercase tracking-wider opacity-80">
                Illustrative {cyclesPerYear === 1 ? "Single 4-Week Cycle" : `${cyclesPerYear}-Cycle Extrapolated`} Output
              </div>

              <div className="flex justify-between items-baseline text-xs border-b border-current/15 pb-2">
                <span>Effective readiness delta (capped)</span>
                <strong className="font-mono text-base">
                  {businessImpact.effectiveLiftPp > 0 ? "+" : ""}
                  {businessImpact.effectiveLiftPp} pp →{" "}
                  {businessImpact.projectedReadinessPct}%
                </strong>
              </div>

              <div className="flex justify-between items-baseline text-xs border-b border-current/15 pb-2">
                <span>Incremental ready policies</span>
                <strong className="font-mono text-sm">
                  {businessImpact.additionalReadyPolicyholders.toLocaleString("en-IN")}
                </strong>
              </div>

              <div className="flex justify-between items-baseline text-xs border-b border-current/15 pb-2">
                <span>Est. additional paying policies</span>
                <strong className="font-mono text-sm">
                  {businessImpact.estimatedAdditionalPayingPolicies.toLocaleString("en-IN")}
                </strong>
              </div>

              <div className="flex justify-between items-baseline text-xs border-b border-current/15 pb-2">
                <span>
                  Incremental premium collected ({cyclesPerYear === 1 ? "4-wk" : `${cyclesPerYear} cycles`})
                </span>
                <strong className="font-mono text-base">
                  {formatInr(businessImpact.illustrativeMultiCyclePremiumInr)}
                </strong>
              </div>

              <div className="flex justify-between items-baseline text-xs border-b border-current/15 pb-2">
                <span>Est. intervention cost ({cyclesPerYear === 1 ? "1 cycle" : `${cyclesPerYear} cycles`})</span>
                <strong className="font-mono text-sm">
                  −{formatInr(businessImpact.estimatedInterventionCostInr * cyclesPerYear)}
                </strong>
              </div>

              <div className="flex justify-between items-baseline text-xs pt-1">
                <span className="font-semibold">
                  Net incremental premium after servicing cost
                </span>
                <strong className="font-mono text-lg">
                  {formatInr(businessImpact.netMultiCyclePremiumAfterInterventionCostInr)}
                </strong>
              </div>
            </div>

            <p className="text-[10.5px] opacity-80 leading-relaxed">
              <strong>Not profit:</strong> Figures represent illustrative gross premium
              collections minus estimated nudge/servicing costs only (excluding claims,
              reserves, commissions, and acquisition expenses).{" "}
              {cyclesPerYear > 1 &&
                `Multi-cycle total (${cyclesPerYear} cycles) assumes identical conversion persists across every cycle without decay.`}
            </p>
          </div>
        </div>
      </Card>

      {/* Proposed Real-World Validation Pilot (Proposal Only) */}
      <Card className="bg-white border-[#E2DDD0]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardList className="w-4 h-4 text-[#103D30]" />
            Proposed Real-World Validation Pilot (SBI Life RCT Blueprint)
          </CardTitle>
          <CardDescription>
            Proposal only — no actual SBI Life customer data has been used and no real-world
            pilot has taken place.
          </CardDescription>
        </CardHeader>
        <div className="px-6 pb-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#52615B]">
          <div className="rounded-2xl bg-[#FBF9F4] border border-[#E2DDD0] p-4 space-y-1.5">
            <div className="font-semibold text-[#071914] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#103D30]" />
              1. Randomized Control vs. Treatment
            </div>
            <p className="leading-relaxed">
              Enroll consented irregular-income policyholders into a Control group (existing
              SBI Life reminders) and a Treatment group (voluntary APE 3.0 preference selector
              + early-warning servicing nudges) alongside existing policy terms.
            </p>
          </div>
          <div className="rounded-2xl bg-[#FBF9F4] border border-[#E2DDD0] p-4 space-y-1.5">
            <div className="font-semibold text-[#071914] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#103D30]" />
              2. Consent &amp; Data Minimization
            </div>
            <p className="leading-relaxed">
              Collect only customer-volunteered weekly income/expense bands with explicit
              opt-in, zero auto-debit mandates, zero credit scoring, and instant opt-out at
              any point without affecting policy status.
            </p>
          </div>
          <div className="rounded-2xl bg-[#FBF9F4] border border-[#E2DDD0] p-4 space-y-1.5">
            <div className="font-semibold text-[#071914] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#103D30]" />
              3. Empirical Outcomes &amp; Calibration
            </div>
            <p className="leading-relaxed">
              Measure actual on-time premium payment rate, self-reported household
              affordability stress, calibration of model-based shortfall warnings against real
              missed payments, and 13th-month policy persistency.
            </p>
          </div>
        </div>
      </Card>
    </section>
  );
}
