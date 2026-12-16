"use client";

import React, { useEffect, useState } from "react";
import { Lock, PauseCircle, RotateCcw, Sparkles, Undo2 } from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { SCENARIO_LIST } from "@/lib/ape/scenarios";
import type { ScenarioKey } from "@/lib/ape/types";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AdaptiveVsFixedChart } from "@/components/charts/adaptive-vs-fixed-chart";
import { PreviewModeBanner } from "@/components/dashboard/persona-selector";
import { ShockSimulator } from "./shock-simulator";
import { formatInr } from "@/lib/format";
import { cn } from "@/lib/utils";

export function PlannerTab() {
  const {
    cycle,
    plan,
    lang,
    isPersonaPreview,
    previewKind,
    isApplyingPreview,
    selectScenario,
    selectPersona,
    returnToMyWorkspace,
    applyPreviewToMyWorkspace,
    updateAssumption,
    updateWeekRow,
    recordWeek,
    undoLastWeek,
    resetDemo,
  } = useWorkspace();
  const hi = lang === "hi";

  const [chosenStr, setChosenStr] = useState(String(plan.nextSuggested));
  const [recordMsg, setRecordMsg] = useState<string>("");
  const [recordError, setRecordError] = useState<boolean>(false);

  useEffect(() => {
    setChosenStr(String(plan.nextSuggested));
  }, [plan.nextSuggested, plan.start, cycle.scenario]);

  const assumptionsLocked = cycle.records.length > 0;

  function handleScenarioClick(key: Exclude<ScenarioKey, "custom">) {
    if (cycle.scenario === key && cycle.records.length === 0) {
      return;
    }
    if (
      !isPersonaPreview &&
      cycle.records.length > 0 &&
      !window.confirm("Switch to this scenario preview?")
    ) {
      return;
    }
    selectScenario(key);
    setRecordError(false);
    setRecordMsg("Scenario preview loaded instantly.");
  }

  async function handleRecord(amount: number) {
    const res = await recordWeek(amount);
    setRecordError(!res.ok);
    setRecordMsg(res.message);
  }

  return (
    <section aria-label="Income and contribution plan" className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-[10px] font-bold tracking-[1.6px] uppercase text-[var(--green)]">
            {hi ? "बचत योजना कार्यक्षेत्र" : "Funding workspace"}
          </div>
          <h1 className="text-3xl sm:text-[34px] font-bold tracking-[-0.03em] leading-tight text-[var(--ink)] mt-1">
            {hi ? "आय और योगदान योजना" : "Income & contribution plan"}
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            {hi
              ? "परिदृश्य बदलें, अपनी बचत सीमा तय करें, और साप्ताहिक योगदान दर्ज करें।"
              : "Switch scenarios, tune affordability guardrails, simulate shocks, and record weekly contributions."}
          </p>
        </div>
        <Badge variant="pill">
          {hi ? "सभी डेटा सिम्युलेटेड है" : "All data is synthetic"}
        </Badge>
      </div>

      {/* Explicit Preview Mode Banner for Authenticated Cloud Users */}
      {isPersonaPreview && (
        <PreviewModeBanner
          personaKey={cycle.personaKey}
          previewKind={previewKind}
          lang={lang}
          isApplying={isApplyingPreview}
          onReturnToMyWorkspace={returnToMyWorkspace}
          onApplyToCloud={applyPreviewToMyWorkspace}
        />
      )}

      {/* Scenario Selector Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {SCENARIO_LIST.map((preset) => {
          const active = cycle.scenario === preset.key;
          return (
            <button
              key={preset.key}
              type="button"
              aria-pressed={active}
              onClick={() => handleScenarioClick(preset.key)}
              className={cn(
                "text-left rounded-2xl border p-4 transition-all cursor-pointer",
                active
                  ? "border-[var(--green)] bg-[var(--light)]/70 shadow-[0_0_0_1px_var(--green)]"
                  : "border-[var(--line)] bg-white hover:border-[#b7cfc1] hover:bg-[#fafcfa]"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm text-[var(--ink)]">
                  {hi ? preset.labelHi : preset.label}
                </strong>
                {active && (
                  <span className="h-2 w-2 rounded-full bg-[var(--green)]" />
                )}
              </div>
              <p className="text-[11px] text-[var(--muted)] mt-1 leading-relaxed">
                {preset.shortDescription}
              </p>
            </button>
          );
        })}
      </div>

      {/* Row 1: Assumptions + Record This Week */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-5">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Policy &amp; guardrail assumptions</CardTitle>
              <CardDescription>
                Define your premium target, surplus cap, and weekly safety
                buffer.
              </CardDescription>
            </div>
            {assumptionsLocked && (
              <Badge variant="forecast" className="gap-1">
                <Lock className="w-3 h-3" />
                Locked
              </Badge>
            )}
          </CardHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="text-xs font-semibold text-[var(--muted)] block">
              Premium target (₹)
              <Input
                type="number"
                min={1}
                max={1000000}
                step={1}
                value={cycle.premium}
                disabled={assumptionsLocked}
                onChange={(e) =>
                  updateAssumption("premium", Number(e.target.value))
                }
                className="mt-1.5 font-mono h-10 rounded-xl"
              />
            </label>

            <label className="text-xs font-semibold text-[var(--muted)] block">
              Opening demo reserve (₹)
              <Input
                type="number"
                min={0}
                max={1000000}
                step={1}
                value={cycle.opening}
                disabled={assumptionsLocked}
                onChange={(e) =>
                  updateAssumption("opening", Number(e.target.value))
                }
                className="mt-1.5 font-mono h-10 rounded-xl"
              />
            </label>

            <label className="text-xs font-semibold text-[var(--muted)] block">
              Maximum share of surplus (%)
              <Input
                type="number"
                min={0}
                max={100}
                step={1}
                value={cycle.cap}
                disabled={assumptionsLocked}
                onChange={(e) =>
                  updateAssumption("cap", Number(e.target.value))
                }
                className="mt-1.5 font-mono h-10 rounded-xl"
              />
            </label>

            <label className="text-xs font-semibold text-[var(--muted)] block">
              Extra weekly cash buffer (₹)
              <Input
                type="number"
                min={0}
                max={1000000}
                step={1}
                value={cycle.buffer}
                disabled={assumptionsLocked}
                onChange={(e) =>
                  updateAssumption("buffer", Number(e.target.value))
                }
                className="mt-1.5 font-mono h-10 rounded-xl"
              />
            </label>
          </div>

          <div className="mt-3.5">
            <label className="text-xs font-semibold text-[var(--muted)] block sm:w-1/2 sm:pr-1.5">
              Target premium due date
              <Input
                type="date"
                value={cycle.dueDate ?? ""}
                onChange={(e) => updateAssumption("dueDate", e.target.value)}
                className="mt-1.5 h-10 rounded-xl"
              />
            </label>
          </div>

          <p className="text-[11px] text-[var(--muted)] mt-3.5">
            Assumptions lock after the first record to keep an auditable cycle.
            Undo records or switch scenarios to modify them.
          </p>
        </Card>

        {/* Record This Week */}
        <Card className="flex flex-col justify-between border-[#cbe0d3] bg-gradient-to-b from-white to-[#f6fbf8]">
          <div>
            <CardHeader>
              <div>
                <div className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[1.5px] uppercase text-[var(--green)] mb-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Voluntary Action
                </div>
                <CardTitle>
                  {plan.complete
                    ? "All weeks recorded"
                    : `Record week ${plan.start + 1}`}
                </CardTitle>
                <CardDescription>
                  {plan.complete
                    ? "Undo the last record in Activity or switch scenarios to test again."
                    : "Confirm this week's actual net income and essentials, then record any safe amount."}
                </CardDescription>
              </div>
            </CardHeader>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-4">
              <label className="text-xs font-semibold text-[var(--muted)] block">
                APE suggested (₹)
                <Input
                  type="text"
                  readOnly
                  value={plan.nextSuggested}
                  className="mt-1.5 h-10 rounded-xl bg-[#eef5f0] font-mono font-bold text-[var(--green)]"
                />
              </label>

              <label className="text-xs font-semibold text-[var(--muted)] block">
                Your voluntary amount (₹)
                <Input
                  type="number"
                  min={0}
                  max={plan.maxCurrent}
                  step={1}
                  disabled={plan.complete}
                  value={chosenStr}
                  onChange={(e) => setChosenStr(e.target.value)}
                  className="mt-1.5 h-10 rounded-xl font-mono font-semibold"
                />
              </label>
            </div>

            <p className="text-xs text-[var(--muted)]">
              {plan.complete
                ? "Cycle complete."
                : `Safe range: ₹0–${plan.maxCurrent.toLocaleString(
                    "en-IN"
                  )}. Pausing at ₹0 is always allowed.`}
            </p>

            <div className="flex flex-wrap gap-2 mt-4">
              <Button
                variant="default"
                size="lg"
                className="rounded-xl"
                disabled={plan.complete}
                onClick={() => {
                  const trimmed = chosenStr.trim();
                  void handleRecord(
                    trimmed === "" ? Number.NaN : Number(trimmed)
                  );
                }}
              >
                Record simulated week
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="rounded-xl"
                disabled={plan.complete}
                onClick={() => void handleRecord(0)}
              >
                <PauseCircle className="w-3.5 h-3.5" />
                Record ₹0
              </Button>
            </div>

            <div
              role="status"
              className={cn(
                "min-h-[20px] text-xs mt-3 font-medium",
                recordError ? "text-[var(--danger)]" : "text-[var(--green)]"
              )}
            >
              {recordMsg}
            </div>
          </div>

          <p className="text-[11px] text-[var(--muted)] mt-3 pt-3 border-t border-[var(--line)]">
            Recording advances the cycle by one week. No bank, UPI, or insurer
            is connected.
          </p>
        </Card>
      </div>

      {/* Row 2: Weekly Income Tracker Table */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Weekly income &amp; essentials tracker</CardTitle>
            <CardDescription>
              {cycle.records.length > 0
                ? `${cycle.records.length} of ${cycle.rows.length} week(s) recorded and locked. Undo or reset to edit locked weeks.`
                : "Edit unrecorded weeks to see live affordability limits and adaptive recalculations."}
            </CardDescription>
          </div>
          {cycle.records.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg"
                onClick={async () => {
                  const res = await undoLastWeek();
                  setRecordError(!res.ok);
                  setRecordMsg(res.message);
                }}
              >
                <Undo2 className="w-3.5 h-3.5" />
                Undo last week
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg"
                onClick={async () => {
                  if (cycle.personaKey !== "custom") {
                    await selectPersona(cycle.personaKey);
                  } else {
                    await resetDemo();
                  }
                  setRecordError(false);
                  setRecordMsg("Cycle reset — all weeks are editable again.");
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset cycle
              </Button>
            </div>
          )}
        </CardHeader>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px] whitespace-nowrap">
            <thead>
              <tr className="border-b border-[#e8eeea] text-[10px] uppercase tracking-[0.7px] text-[var(--muted)]">
                <th className="py-3 pr-3 font-bold">Week</th>
                <th className="py-3 px-2 font-bold">Net income (₹)</th>
                <th className="py-3 px-2 font-bold">Essentials (₹)</th>
                <th className="py-3 px-2 font-bold">Surplus</th>
                <th className="py-3 px-2 font-bold">Safe limit ({cycle.cap}%)</th>
                <th className="py-3 px-2 font-bold">APE plan</th>
                <th className="py-3 pl-2 font-bold">Status</th>
              </tr>
            </thead>
            <tbody>
              {plan.weeks.map((w, idx) => {
                const locked = w.status === "recorded";
                return (
                  <tr
                    key={w.week}
                    className={cn(
                      "border-b border-[#e8eeea] last:border-b-0 transition-colors",
                      w.status === "next" && "bg-[#f6fbf8]"
                    )}
                  >
                    <td className="py-3 pr-3 font-bold text-[var(--ink)]">
                      Week {w.week}
                    </td>
                    <td className="py-2.5 px-2">
                      <Input
                        type="number"
                        min={0}
                        max={1000000}
                        step={1}
                        disabled={locked}
                        aria-label={`Week ${w.week} net income`}
                        value={cycle.rows[idx][0]}
                        onChange={(e) =>
                          updateWeekRow(idx, 0, Number(e.target.value))
                        }
                        className="w-[112px] h-8 font-mono rounded-lg"
                      />
                    </td>
                    <td className="py-2.5 px-2">
                      <Input
                        type="number"
                        min={0}
                        max={1000000}
                        step={1}
                        disabled={locked}
                        aria-label={`Week ${w.week} essentials`}
                        value={cycle.rows[idx][1]}
                        onChange={(e) =>
                          updateWeekRow(idx, 1, Number(e.target.value))
                        }
                        className="w-[112px] h-8 font-mono rounded-lg"
                      />
                    </td>
                    <td className="py-3 px-2 font-mono tabular-nums text-[var(--muted)]">
                      {formatInr(w.disposableSurplus)}
                    </td>
                    <td className="py-3 px-2 font-mono tabular-nums text-[var(--ink)]">
                      {formatInr(w.capacity)}
                    </td>
                    <td className="py-3 px-2 font-mono tabular-nums font-bold text-[var(--green)]">
                      {formatInr(w.adaptiveContribution)}
                    </td>
                    <td className="py-3 pl-2">
                      <Badge
                        variant={
                          w.status === "recorded" ? "recorded" : "forecast"
                        }
                      >
                        {w.status === "recorded"
                          ? "Recorded"
                          : w.status === "next"
                            ? "Next record"
                            : "Estimate"}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Row 3: Non-Destructive Income Shock Simulator */}
      <ShockSimulator />

      {/* Row 4: Adaptive vs. Fixed Comparison + Engine Logic */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-5">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Adaptive vs. Fixed comparison</CardTitle>
              <CardDescription>
                Same recorded reserve and affordability constraints—proving why
                capacity-aware planning prevents lapses.
              </CardDescription>
            </div>
            {plan.adaptiveAdvantage > 0 && (
              <Badge variant="recorded" className="px-2.5 py-1 text-[11px]">
                +{formatInr(plan.adaptiveAdvantage)} advantage
              </Badge>
            )}
          </CardHeader>

          <AdaptiveVsFixedChart
            weeks={plan.weeks}
            opening={cycle.opening}
            premium={cycle.premium}
          />

          <div className="overflow-x-auto mt-4">
            <table className="w-full border-collapse text-[13px] whitespace-nowrap">
              <thead>
                <tr className="border-b border-[#e8eeea] text-[10px] uppercase tracking-[0.7px] text-[var(--muted)]">
                  <th className="py-2.5 text-left font-bold">
                    Projected outcome
                  </th>
                  <th className="py-2.5 text-right font-bold">Fixed</th>
                  <th className="py-2.5 text-right font-bold">Catch-up</th>
                  <th className="py-2.5 text-right font-bold">Adaptive</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                <tr className="border-b border-[#e8eeea]">
                  <td className="py-2.5 font-sans text-[var(--ink)]">
                    Projected reserve
                  </td>
                  <td className="py-2.5 text-right text-[var(--muted)]">
                    {formatInr(plan.fixedForecast)}
                  </td>
                  <td className="py-2.5 text-right text-[var(--muted)]">
                    {formatInr(plan.catchUpForecast)}
                  </td>
                  <td className="py-2.5 text-right font-bold text-[var(--ink)]">
                    {formatInr(plan.forecast)}
                  </td>
                </tr>
                <tr className="border-b border-[#e8eeea]">
                  <td className="py-2.5 font-sans text-[var(--ink)]">
                    Projected gap
                  </td>
                  <td className="py-2.5 text-right text-[var(--muted)]">
                    {formatInr(plan.fixedGap)}
                  </td>
                  <td className="py-2.5 text-right text-[var(--muted)]">
                    {formatInr(plan.catchUpGap)}
                  </td>
                  <td
                    className={cn(
                      "py-2.5 text-right font-bold",
                      plan.gap > 0
                        ? "text-[var(--amber)]"
                        : "text-[var(--green)]"
                    )}
                  >
                    {formatInr(plan.gap)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 font-sans text-[var(--ink)]">
                    Extra funds vs. fixed
                  </td>
                  <td className="py-2.5 text-right text-[var(--muted)]">—</td>
                  <td className="py-2.5 text-right text-[var(--muted)]">
                    {formatInr(plan.catchUpForecast - plan.fixedForecast)}
                  </td>
                  <td className="py-2.5 text-right font-bold text-[var(--green)]">
                    {plan.adaptiveAdvantage > 0
                      ? `+${formatInr(plan.adaptiveAdvantage)}`
                      : formatInr(plan.adaptiveAdvantage)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>How the engine decides</CardTitle>
              <CardDescription>
                Transparent, rule-based affordability math with zero black-box
                deductions.
              </CardDescription>
            </div>
          </CardHeader>

          <div className="space-y-3 text-xs text-[var(--muted)] leading-relaxed">
            <div className="rounded-xl bg-[#f7faf8] border border-[var(--line)] p-3.5 text-[var(--ink)]">
              <strong>1. Weekly affordable limit</strong>
              <p className="mt-1 font-mono text-[11px] text-[var(--green)]">
                floor(max(0, income − essentials − buffer) × cap%)
              </p>
            </div>

            <div className="rounded-xl bg-[#f7faf8] border border-[var(--line)] p-3.5 text-[var(--ink)]">
              <strong>2. Proportional adaptive spread</strong>
              <p className="mt-1 text-[var(--muted)]">
                Remaining premium is allocated proportionally across remaining
                affordable capacity. High-earning weeks carry more; tight weeks
                drop safely to ₹0.
              </p>
            </div>

            <div className="rounded-xl bg-[#f7faf8] border border-[var(--line)] p-3.5 text-[var(--ink)]">
              <strong>3. Early shortfall detection</strong>
              <p className="mt-1 text-[var(--muted)]">
                After each recorded week, APE recalculates remaining capacity
                and alerts you early if a gap is likely—never altering the
                insurance contract.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}
