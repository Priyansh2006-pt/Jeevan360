"use client";

import React, { useState } from "react";
import { AlertTriangle, Check, RotateCcw, SlidersHorizontal, Zap } from "lucide-react";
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
import { formatInr } from "@/lib/format";
import { cn } from "@/lib/utils";

const PRESET_ORDER: ShockPresetKey[] = [
  "earnings_drop_40",
  "medical_expense_1500",
  "zero_next_week",
  "festival_peak_30",
];

export function ShockSimulator() {
  const {
    plan,
    activeShock,
    shockedPlan,
    setActiveShock,
    applyActiveShockToCycle,
  } = useWorkspace();

  const [incomePct, setIncomePct] = useState(-30);
  const [extraCost, setExtraCost] = useState(0);
  const [scope, setScope] = useState<"next_week" | "all_remaining">("all_remaining");

  if (plan.complete) {
    return null;
  }

  function triggerCustomShock(
    nextIncomePct: number,
    nextExtraCost: number,
    nextScope: "next_week" | "all_remaining"
  ) {
    setIncomePct(nextIncomePct);
    setExtraCost(nextExtraCost);
    setScope(nextScope);
    if (nextIncomePct === 0 && nextExtraCost === 0) {
      setActiveShock(null);
      return;
    }
    setActiveShock({
      key: "custom",
      label: `Custom stress test (${nextIncomePct >= 0 ? "+" : ""}${nextIncomePct}% income, +${formatInr(nextExtraCost)} cost)`,
      description: `Applied to ${
        nextScope === "next_week" ? "the next unrecorded week" : "all remaining weeks"
      }.`,
      incomeDeltaPct: nextIncomePct,
      extraExpenseInr: nextExtraCost,
      applyTo: nextScope,
    });
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[1.5px] uppercase text-[var(--green)] mb-1">
            <Zap className="w-3.5 h-3.5" />
            Non-destructive stress test
          </div>
          <CardTitle>Income shock simulator</CardTitle>
          <CardDescription>
            Preview how sudden earnings drops or emergency expenses impact your
            remaining plan—without modifying your saved estimates until you
            apply.
          </CardDescription>
        </div>
      </CardHeader>

      {/* Preset Chips */}
      <div className="flex flex-wrap gap-2">
        {PRESET_ORDER.map((key) => {
          const preset = SHOCK_PRESETS[key];
          const isSelected = activeShock?.key === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                if (isSelected) {
                  setActiveShock(null);
                } else {
                  setIncomePct(preset.incomeDeltaPct);
                  setExtraCost(preset.extraExpenseInr);
                  setScope(preset.applyTo);
                  setActiveShock(preset);
                }
              }}
              className={cn(
                "rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer",
                isSelected
                  ? "bg-[#e3f2ea] border-[#7ab396] text-[var(--green)] shadow-2xs"
                  : "bg-white border-[var(--line)] text-[var(--ink)] hover:bg-[#f4f8f5]"
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Custom Interactive Sliders */}
      <div className="mt-4 rounded-xl border border-[var(--line)] bg-[#f8fbf9] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--green)]" />
            Custom shock controls
          </span>
          <div className="inline-flex rounded-lg border border-[var(--line)] bg-white p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => triggerCustomShock(incomePct, extraCost, "next_week")}
              className={cn(
                "px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer",
                scope === "next_week"
                  ? "bg-[var(--light)] text-[var(--green)]"
                  : "text-[var(--muted)]"
              )}
            >
              Next week only
            </button>
            <button
              type="button"
              onClick={() =>
                triggerCustomShock(incomePct, extraCost, "all_remaining")
              }
              className={cn(
                "px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer",
                scope === "all_remaining"
                  ? "bg-[var(--light)] text-[var(--green)]"
                  : "text-[var(--muted)]"
              )}
            >
              All remaining
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-xs text-[var(--muted)]">
            <div className="flex justify-between font-semibold mb-1.5">
              <span>Income change</span>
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
                triggerCustomShock(Number(e.target.value), extraCost, scope)
              }
              className="w-full"
            />
          </label>

          <label className="block text-xs text-[var(--muted)]">
            <div className="flex justify-between font-semibold mb-1.5">
              <span>Extra emergency expense</span>
              <span className="font-mono text-[var(--ink)]">
                +{formatInr(extraCost)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={3000}
              step={100}
              value={extraCost}
              onChange={(e) =>
                triggerCustomShock(incomePct, Number(e.target.value), scope)
              }
              className="w-full"
            />
          </label>
        </div>
      </div>

      {/* Live Preview Delta */}
      {activeShock && shockedPlan && (
        <div className="mt-4 rounded-xl border border-[#cde0d4] bg-white p-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div>
              <strong className="text-sm text-[var(--ink)]">
                Preview: {activeShock.label}
              </strong>
              <p className="text-xs text-[var(--muted)]">
                {activeShock.description}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="default"
                size="sm"
                className="rounded-lg"
                onClick={applyActiveShockToCycle}
              >
                <Check className="w-3.5 h-3.5" />
                Apply to plan
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg"
                onClick={() => setActiveShock(null)}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-[#f7faf8] border border-[var(--line)] p-3">
              <span className="text-[var(--muted)] block">Projected reserve</span>
              <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                <strong className="text-lg text-[var(--ink)]">
                  {formatInr(shockedPlan.forecast)}
                </strong>
                <span className="text-[11px] text-[var(--muted)]">
                  (was {formatInr(plan.forecast)})
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#f7faf8] border border-[var(--line)] p-3">
              <span className="text-[var(--muted)] block">
                Projected shortfall
              </span>
              <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                <strong
                  className={cn(
                    "text-lg",
                    shockedPlan.gap > 0
                      ? "text-[var(--amber)]"
                      : "text-[var(--green)]"
                  )}
                >
                  {formatInr(shockedPlan.gap)}
                </strong>
                <span className="text-[11px] text-[var(--muted)]">
                  (was {formatInr(plan.gap)})
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#f7faf8] border border-[var(--line)] p-3">
              <span className="text-[var(--muted)] block">
                Next week suggested
              </span>
              <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                <strong className="text-lg text-[var(--ink)]">
                  {formatInr(shockedPlan.nextSuggested)}
                </strong>
                <span className="text-[11px] text-[var(--muted)]">
                  (max {formatInr(shockedPlan.maxCurrent)})
                </span>
              </div>
            </div>
          </div>

          {shockedPlan.gap > 0 && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-[var(--amber-line)] bg-[var(--amber-bg)] px-3 py-2 text-xs text-[var(--amber)]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                APE protects essentials first and raises an early{" "}
                <strong>{formatInr(shockedPlan.gap)}</strong> shortfall alert so
                you can plan ahead without forced deductions.
              </span>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
