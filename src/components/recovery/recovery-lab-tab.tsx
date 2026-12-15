"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Zap,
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
import { SHOCK_PRESETS } from "@/lib/ape/scenarios";
import type { ShockPresetKey } from "@/lib/ape/types";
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

const ALL_SHOCK_KEYS: ShockPresetKey[] = [
  "earnings_drop_40",
  "medical_expense_1500",
  "vehicle_repair_1200",
  "zero_next_week",
  "seasonal_dip_25",
  "festival_peak_30",
];

export function RecoveryLabTab() {
  const {
    plan,
    lang,
    activeShock,
    shockedPlan,
    setActiveShock,
    applyActiveShockToCycle,
    canRestorePreShock,
    restorePreShockRows,
    undoLastWeek,
    resetDemo,
  } = useWorkspace();

  const [incomePct, setIncomePct] = useState(-40);
  const [extraCost, setExtraCost] = useState(0);
  const [scope, setScope] = useState<"next_week" | "all_remaining">(
    "all_remaining"
  );
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);

  function triggerCustom(
    nextPct: number,
    nextCost: number,
    nextScope: "next_week" | "all_remaining"
  ) {
    setIncomePct(nextPct);
    setExtraCost(nextCost);
    setScope(nextScope);
    setAppliedNotice(null);
    if (nextPct === 0 && nextCost === 0) {
      setActiveShock(null);
      return;
    }
    setActiveShock({
      key: "custom",
      label: `Custom shock (${nextPct >= 0 ? "+" : ""}${nextPct}% income, +${formatInr(nextCost)} cost)`,
      description: `Applied to ${
        nextScope === "next_week" ? "next unrecorded week" : "all remaining weeks"
      }.`,
      incomeDeltaPct: nextPct,
      extraExpenseInr: nextCost,
      applyTo: nextScope,
    });
  }

  const effectivePlan = shockedPlan ?? plan;

  return (
    <section aria-label="Protection Recovery Lab" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-[10px] font-bold tracking-[1.6px] uppercase text-[var(--gold)]">
            Stress Testing &amp; Resilience
          </div>
          <h1 className="text-3xl sm:text-[36px] font-bold tracking-[-0.03em] leading-tight text-[var(--ink)] mt-1">
            {lang === "hi" ? "प्रोटेक्शन रिकवरी लैब" : "Protection Recovery Lab"}
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1 max-w-2xl">
            Explore real-world irregular-income shocks—medical bills, vehicle
            repairs, rain slowdowns, or missed work weeks—and inspect how APE
            protects essentials and builds a safe recovery plan.
          </p>
        </div>
        <Badge variant="pill">Non-destructive simulation</Badge>
      </div>

      {plan.complete ? (
        <Card className="p-8 text-center">
          <CheckCircle2 className="w-8 h-8 text-[var(--green)] mx-auto mb-2" />
          <CardTitle>All weeks in this cycle are already recorded</CardTitle>
          <p className="text-xs text-[var(--muted)] mt-1">
            Undo a recorded week or reset the cycle to stress-test upcoming
            weeks.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            <Button
              variant="outline"
              size="sm"
              className="rounded-lg"
              onClick={() => void undoLastWeek()}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Undo last week
            </Button>
            <Button
              variant="default"
              size="sm"
              className="rounded-lg"
              onClick={() => void resetDemo()}
            >
              Reset cycle
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {/* 6 Real-World Shock Presets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ALL_SHOCK_KEYS.map((key) => {
              const preset = SHOCK_PRESETS[key];
              const selected = activeShock?.key === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setAppliedNotice(null);
                    if (selected) {
                      setActiveShock(null);
                    } else {
                      setIncomePct(preset.incomeDeltaPct);
                      setExtraCost(preset.extraExpenseInr);
                      setScope(preset.applyTo);
                      setActiveShock(preset);
                    }
                  }}
                  className={cn(
                    "text-left rounded-2xl border p-4 transition-all cursor-pointer",
                    selected
                      ? "border-[var(--obsidian)] bg-[var(--obsidian)] text-white shadow-md"
                      : "border-[var(--line)] bg-white hover:border-[#bfb9aa]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm">
                      {lang === "hi" && preset.labelHi
                        ? preset.labelHi
                        : preset.label}
                    </strong>
                    <Zap
                      className={cn(
                        "w-4 h-4 shrink-0",
                        selected ? "text-[#d4af5e]" : "text-[var(--gold)]"
                      )}
                    />
                  </div>
                  <p
                    className={cn(
                      "text-xs mt-1.5 leading-relaxed",
                      selected ? "text-[#c4dbd0]" : "text-[var(--muted)]"
                    )}
                  >
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Custom Financial Shock Controls */}
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[var(--green)]" />
                <strong className="text-sm text-[var(--ink)]">
                  Custom financial shock sliders
                </strong>
              </div>
              <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--ivory)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => triggerCustom(incomePct, extraCost, "next_week")}
                  className={cn(
                    "px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer",
                    scope === "next_week"
                      ? "bg-white text-[var(--ink)] shadow-2xs"
                      : "text-[var(--muted)]"
                  )}
                >
                  Next week only
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerCustom(incomePct, extraCost, "all_remaining")
                  }
                  className={cn(
                    "px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer",
                    scope === "all_remaining"
                      ? "bg-white text-[var(--ink)] shadow-2xs"
                      : "text-[var(--muted)]"
                  )}
                >
                  All remaining weeks
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <label className="block text-xs text-[var(--muted)]">
                <div className="flex justify-between font-semibold mb-2">
                  <span>Income change (%)</span>
                  <span className="font-mono text-[var(--ink)]">
                    {incomePct >= 0 ? `+${incomePct}%` : `${incomePct}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={-100}
                  max={50}
                  step={5}
                  value={incomePct}
                  onChange={(e) =>
                    triggerCustom(Number(e.target.value), extraCost, scope)
                  }
                  className="w-full"
                />
              </label>

              <label className="block text-xs text-[var(--muted)]">
                <div className="flex justify-between font-semibold mb-2">
                  <span>Unexpected medical / repair cost (₹)</span>
                  <span className="font-mono text-[var(--ink)]">
                    +{formatInr(extraCost)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4000}
                  step={100}
                  value={extraCost}
                  onChange={(e) =>
                    triggerCustom(incomePct, Number(e.target.value), scope)
                  }
                  className="w-full"
                />
              </label>
            </div>
          </Card>

          {/* Before vs. After Comparison + Recovery Plan */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-5">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Before vs. after shock forecast</CardTitle>
                  <CardDescription>
                    {activeShock
                      ? `Active preview: ${activeShock.label}`
                      : "Select any shock above to compare against your baseline plan."}
                  </CardDescription>
                </div>
                {activeShock ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="default"
                      size="sm"
                      className="rounded-lg"
                      onClick={async () => {
                        const label = activeShock.label;
                        await applyActiveShockToCycle();
                        setAppliedNotice(
                          `Applied "${label}" to unrecorded weeks. Baseline and Revised now reflect your updated cycle.`
                        );
                      }}
                    >
                      <Check className="w-3.5 h-3.5" />
                      Apply to plan
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-lg"
                      onClick={() => {
                        setActiveShock(null);
                        setAppliedNotice(null);
                      }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Clear preview
                    </Button>
                  </div>
                ) : (
                  canRestorePreShock && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-lg"
                      onClick={async () => {
                        await restorePreShockRows();
                        setAppliedNotice(null);
                      }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restore original baseline
                    </Button>
                  )
                )}
              </CardHeader>

              {(appliedNotice || canRestorePreShock) && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#cfe5d7] bg-[var(--light)] px-3.5 py-2.5 text-xs text-[var(--green)]">
                  <span>
                    {appliedNotice ??
                      "An applied shock is currently active in your baseline cycle."}
                  </span>
                  {canRestorePreShock && (
                    <button
                      type="button"
                      onClick={async () => {
                        await restorePreShockRows();
                        setAppliedNotice(null);
                      }}
                      className="font-semibold underline underline-offset-2 hover:opacity-80 cursor-pointer shrink-0"
                    >
                      Restore original baseline
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 mb-4 text-xs">
                <div className="rounded-xl bg-[var(--ivory)] border border-[var(--line)] p-3">
                  <span className="text-[var(--muted)] block">
                    Projected reserve
                  </span>
                  <strong className="font-mono text-lg text-[var(--ink)] block mt-1 tabular-nums">
                    {formatInr(effectivePlan.forecast)}
                  </strong>
                  <span className="text-[11px] text-[var(--muted)] font-mono">
                    Baseline: {formatInr(plan.forecast)}
                  </span>
                </div>

                <div className="rounded-xl bg-[var(--ivory)] border border-[var(--line)] p-3">
                  <span className="text-[var(--muted)] block">
                    Remaining shortfall
                  </span>
                  <strong
                    className={cn(
                      "font-mono text-lg block mt-1 tabular-nums",
                      effectivePlan.gap > 0
                        ? "text-[var(--amber)]"
                        : "text-[var(--green)]"
                    )}
                  >
                    {formatInr(effectivePlan.gap)}
                  </strong>
                  <span className="text-[11px] text-[var(--muted)] font-mono">
                    Baseline: {formatInr(plan.gap)}
                  </span>
                </div>

                <div className="rounded-xl bg-[var(--ivory)] border border-[var(--line)] p-3">
                  <span className="text-[var(--muted)] block">
                    Next safe contribution
                  </span>
                  <strong className="font-mono text-lg text-[var(--green)] block mt-1 tabular-nums">
                    {formatInr(effectivePlan.nextSuggested)}
                  </strong>
                  <span className="text-[11px] text-[var(--muted)] font-mono">
                    Max: {formatInr(effectivePlan.maxCurrent)}
                  </span>
                </div>
              </div>

              <div className="w-full h-[210px] mb-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={effectivePlan.weeks.map((w, idx) => ({
                      name: `W${w.week}`,
                      Baseline: plan.weeks[idx].adaptiveContribution,
                      Revised: w.adaptiveContribution,
                    }))}
                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#e2ddd0"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#52615b", fontSize: 12 }}
                      axisLine={{ stroke: "#e2ddd0" }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#52615b", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      domain={[0, (dataMax: number) => Math.max(dataMax, 100)]}
                      tickFormatter={(v) => `₹${v}`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#ffffff",
                        border: "1px solid #e2ddd0",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                      formatter={(val: number) => [formatInr(val), ""]}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Bar
                      dataKey="Baseline"
                      fill="#c8c2b2"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={30}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="Revised"
                      fill={activeShock && effectivePlan.gap > 0 ? "#b88c32" : "#103d30"}
                      radius={[5, 5, 0, 0]}
                      maxBarSize={30}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-[10px] uppercase tracking-wider text-[var(--muted)]">
                      <th className="py-2 pr-3">Week</th>
                      <th className="py-2 px-2">Baseline APE</th>
                      <th className="py-2 px-2">Revised safe limit</th>
                      <th className="py-2 pl-2">Revised APE</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono tabular-nums">
                    {effectivePlan.weeks.map((w, idx) => (
                      <tr
                        key={w.week}
                        className="border-b border-[var(--line)] last:border-b-0"
                      >
                        <td className="py-2.5 pr-3 font-sans font-semibold text-[var(--ink)]">
                          Week {w.week}
                        </td>
                        <td className="py-2.5 px-2 text-[var(--muted)]">
                          {formatInr(plan.weeks[idx].adaptiveContribution)}
                        </td>
                        <td className="py-2.5 px-2 text-[var(--ink)]">
                          {formatInr(w.capacity)}
                        </td>
                        <td className="py-2.5 pl-2 font-bold text-[var(--green)]">
                          {formatInr(w.adaptiveContribution)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Guardrail-Safe Dynamic Recovery Options */}
            <Card className="flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-[var(--green)] mb-1">
                  <ShieldCheck className="w-4 h-4" />
                  <span className="text-[10px] font-bold tracking-[1.5px] uppercase">
                    Dynamic Recovery Plan
                  </span>
                </div>
                <CardTitle>Essentials-safe recovery options</CardTitle>
                <CardDescription>
                  APE never recommends unaffordable contributions or modifies
                  your insurance contract.
                </CardDescription>

                <div className="mt-4 space-y-3">
                  {effectivePlan.recoveryOptions.length > 0 ? (
                    effectivePlan.recoveryOptions.map((opt) => (
                      <div
                        key={opt.id}
                        className="rounded-xl border border-[var(--amber-line)] bg-[var(--amber-bg)] p-3.5 text-xs text-[var(--amber)]"
                      >
                        <div className="flex items-center justify-between gap-2 font-bold">
                          <span className="inline-flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            {lang === "hi" ? opt.titleHi : opt.title}
                          </span>
                          <span className="text-[10px] uppercase tracking-wider shrink-0">
                            {opt.impactLabel}
                          </span>
                        </div>
                        <p className="mt-1.5 leading-relaxed">
                          {lang === "hi" ? opt.detailHi : opt.detail}
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-xl border border-[#cfe5d7] bg-[var(--light)] p-4 text-xs text-[var(--green)]">
                      <strong>Resilient cycle:</strong> Even under this
                      scenario, your remaining weeks cover the full premium
                      target without touching essential expenses.
                    </div>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-[var(--muted)] mt-4 pt-3 border-t border-[var(--line)]">
                Simulation only. Actual grace-period or payment-mode changes
                must be confirmed through authorised SBI Life channels.
              </p>
            </Card>
          </div>
        </>
      )}
    </section>
  );
}
