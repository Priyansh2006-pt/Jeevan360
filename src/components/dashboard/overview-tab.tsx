"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  PauseCircle,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-context";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WeeklyPlanChart } from "@/components/charts/weekly-plan-chart";
import { ReadinessRing } from "./readiness-ring";
import { formatInr, formatShortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function OverviewTab() {
  const { cycle, plan, setActiveTab, user, recordWeek } = useWorkspace();
  const [quickMsg, setQuickMsg] = useState<string>("");
  const firstName = (user?.name ?? "Rahul Kumar").split(" ")[0];

  const actualPct = plan.recordedReadinessPct;
  const projectedExtraPct = Math.max(0, plan.projectedReadinessPct - actualPct);
  const currentWeek = !plan.complete ? plan.weeks[plan.start] : null;

  async function handleQuickRecord(amount: number) {
    const res = await recordWeek(amount);
    setQuickMsg(res.message);
  }

  return (
    <section aria-label="Premium readiness overview" className="space-y-5">
      {/* Premium Forest-Green Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0d2921] via-[#13392e] to-[#194e3f] text-white p-6 sm:p-8 shadow-[0_16px_40px_-20px_rgba(16,50,41,0.55)]">
        <div
          className="pointer-events-none absolute -top-24 -right-16 w-80 h-80 rounded-full opacity-25 blur-3xl"
          style={{
            background: "radial-gradient(circle, #a5e1bc, transparent)",
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#a5e1bc]">
                <Sparkles className="w-3 h-3" />
                {plan.start} of {plan.totalWeeks} weeks recorded
              </span>
              {cycle.dueDate && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-[#d8ece2]">
                  <Calendar className="w-3 h-3 text-[#a5e1bc]" />
                  Due {formatShortDate(cycle.dueDate)}
                </span>
              )}
              {plan.gap > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-300/35 px-3 py-1 text-[11px] font-semibold text-amber-200">
                  <AlertTriangle className="w-3 h-3" />
                  {formatInr(plan.gap)} shortfall alert
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 border border-emerald-300/35 px-3 py-1 text-[11px] font-semibold text-[#a5e1bc]">
                  <CheckCircle2 className="w-3 h-3" />
                  {plan.actual >= cycle.premium ? "Target reached" : "On track"}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-[38px] font-bold tracking-[-0.03em] leading-[1.1]">
              Good to see you, {firstName}.
            </h1>
            <p className="text-sm text-[#c8ded3] leading-relaxed">
              Set money aside when earnings are strong. Pause at ₹0 when weeks
              are tight. Your essentials always come first.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Button
                type="button"
                onClick={() => setActiveTab("planner")}
                className="bg-[#a5e1bc] hover:bg-[#91d8ad] text-[#0f2f26] border-0 font-bold h-10 px-4 rounded-xl shadow-xs"
              >
                {plan.complete ? "Review cycle plan" : `Plan Week ${plan.start + 1}`}
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setActiveTab("planner")}
                className="bg-white/10 hover:bg-white/15 text-white border-white/20 h-10 px-4 rounded-xl"
              >
                <Zap className="w-3.5 h-3.5 text-[#a5e1bc]" />
                Simulate income shock
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-5 self-start lg:self-center">
            <ReadinessRing
              recordedPct={plan.recordedReadinessPct}
              projectedPct={plan.projectedReadinessPct}
              actual={plan.actual}
              premium={cycle.premium}
              hasGap={plan.gap > 0}
            />
            <div className="hidden sm:block space-y-2 text-xs border-l border-white/15 pl-5">
              <div>
                <span className="text-[#9ec2b2] block text-[11px]">
                  Projected at due date
                </span>
                <strong className="font-mono text-lg text-white tabular-nums">
                  {formatInr(plan.forecast)}
                </strong>
              </div>
              <div>
                <span className="text-[#9ec2b2] block text-[11px]">
                  vs. Fixed equal plan
                </span>
                <strong className="font-mono text-sm text-[#a5e1bc] tabular-nums">
                  {plan.adaptiveAdvantage > 0
                    ? `+${formatInr(plan.adaptiveAdvantage)} ahead`
                    : "Matched"}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Elevated KPI Cards */}
      <div
        className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
        aria-live="polite"
      >
        <div className="rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-5 shadow-[0_1px_2px_rgba(16,50,41,0.04),0_8px_20px_-14px_rgba(16,50,41,0.1)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--muted)]">
              Upcoming premium
            </span>
            <span className="h-8 w-8 rounded-xl bg-[var(--light)] text-[var(--green)] grid place-items-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <strong className="block font-mono text-2xl sm:text-[28px] font-bold tracking-tight mt-2 text-[var(--ink)] tabular-nums">
            {formatInr(cycle.premium)}
          </strong>
          <span className="text-[11px] text-[var(--muted)]">
            Illustrative monthly policy
          </span>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-5 shadow-[0_1px_2px_rgba(16,50,41,0.04),0_8px_20px_-14px_rgba(16,50,41,0.1)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--muted)]">
              Recorded reserve
            </span>
            <span className="h-8 w-8 rounded-xl bg-[#e3f2ea] text-[var(--green)] grid place-items-center">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <strong className="block font-mono text-2xl sm:text-[28px] font-bold tracking-tight mt-2 text-[var(--green)] tabular-nums">
            {formatInr(plan.actual)}
          </strong>
          <span className="text-[11px] text-[var(--muted)]">
            {Math.round(actualPct)}% of target set aside
          </span>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-5 shadow-[0_1px_2px_rgba(16,50,41,0.04),0_8px_20px_-14px_rgba(16,50,41,0.1)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--muted)]">
              Projected reserve
            </span>
            <span className="h-8 w-8 rounded-xl bg-[#eef4f1] text-[var(--ink)] grid place-items-center">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <strong className="block font-mono text-2xl sm:text-[28px] font-bold tracking-tight mt-2 text-[var(--ink)] tabular-nums">
            {formatInr(plan.forecast)}
          </strong>
          <span className="text-[11px] text-[var(--muted)]">
            Includes estimated future weeks
          </span>
        </div>

        <div
          className={cn(
            "rounded-2xl border p-4 sm:p-5 shadow-[0_1px_2px_rgba(16,50,41,0.04),0_8px_20px_-14px_rgba(16,50,41,0.1)]",
            plan.gap > 0
              ? "border-[var(--amber-line)] bg-[var(--amber-bg)]"
              : "border-[var(--line)] bg-white"
          )}
        >
          <div className="flex items-center justify-between">
            <span
              className={cn(
                "text-xs font-semibold",
                plan.gap > 0 ? "text-[var(--amber)]" : "text-[var(--muted)]"
              )}
            >
              Projected shortfall
            </span>
            <span
              className={cn(
                "h-8 w-8 rounded-xl grid place-items-center",
                plan.gap > 0
                  ? "bg-amber-200/60 text-[var(--amber)]"
                  : "bg-[var(--light)] text-[var(--green)]"
              )}
            >
              {plan.gap > 0 ? (
                <AlertTriangle className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
            </span>
          </div>
          <strong
            className={cn(
              "block font-mono text-2xl sm:text-[28px] font-bold tracking-tight mt-2 tabular-nums",
              plan.gap > 0 ? "text-[var(--amber)]" : "text-[var(--ink)]"
            )}
          >
            {formatInr(plan.gap)}
          </strong>
          <span
            className={cn(
              "text-[11px]",
              plan.gap > 0 ? "text-[var(--amber)]" : "text-[var(--muted)]"
            )}
          >
            {plan.gap > 0
              ? "Early warning active"
              : "No shortfall projected"}
          </span>
        </div>
      </div>

      {/* Primary Two-Column Row: Next Contribution Spotlight + Readiness Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-5">
        {/* Next Contribution Spotlight Card */}
        <Card className="flex flex-col justify-between border-[#cbe0d3] bg-gradient-to-b from-white to-[#f6fbf8]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[1.6px] uppercase text-[var(--green)]">
                <Sparkles className="w-3.5 h-3.5" />
                Adaptive Protection Engine
              </span>
              {!plan.complete && (
                <Badge variant="recorded">Week {plan.start + 1} of {plan.totalWeeks}</Badge>
              )}
            </div>

            <CardTitle className="mt-1.5 text-xl">
              {plan.complete ? "Cycle complete" : "Recommended this week"}
            </CardTitle>

            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="font-mono text-4xl font-bold tracking-tight text-[var(--ink)] tabular-nums">
                {plan.complete
                  ? formatInr(plan.actual)
                  : formatInr(plan.nextSuggested)}
              </span>
              {!plan.complete && (
                <span className="text-xs font-medium text-[var(--muted)]">
                  within your{" "}
                  <strong className="text-[var(--ink)] font-mono">
                    {formatInr(plan.maxCurrent)}
                  </strong>{" "}
                  safe limit
                </span>
              )}
            </div>

            {/* Visual Affordability Waterfall for Current Week */}
            {currentWeek && (
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[var(--line)] bg-white p-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[var(--muted)] block">
                    Est. Income
                  </span>
                  <strong className="font-mono text-sm text-[var(--ink)] tabular-nums">
                    {formatInr(currentWeek.income)}
                  </strong>
                </div>
                <div className="border-l border-[var(--line)] pl-2.5">
                  <span className="text-[10px] uppercase tracking-wider text-[var(--muted)] block">
                    Essentials
                  </span>
                  <strong className="font-mono text-sm text-[var(--muted)] tabular-nums">
                    −{formatInr(currentWeek.cost + cycle.buffer)}
                  </strong>
                </div>
                <div className="border-l border-[var(--line)] pl-2.5">
                  <span className="text-[10px] uppercase tracking-wider text-[var(--green)] block">
                    {cycle.cap}% Cap Limit
                  </span>
                  <strong className="font-mono text-sm text-[var(--green)] tabular-nums">
                    {formatInr(currentWeek.capacity)}
                  </strong>
                </div>
              </div>
            )}

            {quickMsg && (
              <div
                role="status"
                className="mt-3 rounded-lg bg-[var(--light)] border border-[#cfe5d7] px-3 py-2 text-xs font-medium text-[var(--green)]"
              >
                {quickMsg}
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-[var(--line)] flex flex-wrap items-center gap-2">
            {!plan.complete ? (
              <>
                <Button
                  variant="default"
                  size="lg"
                  className="rounded-xl"
                  onClick={() => void handleQuickRecord(plan.nextSuggested)}
                >
                  Quick record {formatInr(plan.nextSuggested)}
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="rounded-xl"
                  onClick={() => void handleQuickRecord(0)}
                >
                  <PauseCircle className="w-3.5 h-3.5" />
                  Pause (₹0)
                </Button>
                <Button
                  variant="ghost"
                  size="lg"
                  className="rounded-xl text-[var(--green)]"
                  onClick={() => setActiveTab("planner")}
                >
                  Customize
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </>
            ) : (
              <Button
                variant="default"
                size="lg"
                className="rounded-xl"
                onClick={() => setActiveTab("activity")}
              >
                View activity &amp; export CSV
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </Card>

        {/* Readiness Progress & Shortfall Status */}
        <Card className="flex flex-col justify-between">
          <div>
            <CardHeader>
              <div>
                <CardTitle>Premium readiness</CardTitle>
                <CardDescription>
                  Funding preparation progress—not confirmation of insurance
                  coverage.
                </CardDescription>
              </div>
            </CardHeader>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[var(--muted)]">
                Recorded vs. projected funding
              </span>
              <strong className="font-mono text-xl font-bold text-[var(--ink)] tabular-nums">
                {Math.round(actualPct)}% → {Math.round(plan.projectedReadinessPct)}%
              </strong>
            </div>

            <div
              className="h-3.5 w-full rounded-full bg-[#e7eee9] overflow-hidden flex my-3"
              aria-label="Recorded and projected reserve progress"
            >
              <div
                className="h-full bg-[var(--green)] transition-all duration-300"
                style={{ width: `${actualPct}%` }}
              />
              <div
                className="h-full bg-[var(--mint-bar)] transition-all duration-300"
                style={{ width: `${projectedExtraPct}%` }}
              />
            </div>

            <div className="flex flex-wrap gap-4 text-[11px] text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-full bg-[var(--green)] inline-block" />
                Recorded ({formatInr(plan.actual)})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-full bg-[var(--mint-bar)] inline-block" />
                Projected (+{formatInr(Math.max(0, plan.forecast - plan.actual))})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-full bg-[#dce5df] inline-block" />
                Gap ({formatInr(plan.gap)})
              </span>
            </div>

            <div
              role="status"
              className={cn(
                "mt-4 rounded-xl border px-4 py-3.5 text-xs",
                plan.gap > 0
                  ? "bg-[var(--amber-bg)] border-[var(--amber-line)] text-[var(--amber)]"
                  : "bg-[var(--light)] border-[#d4e7da] text-[var(--green)]"
              )}
            >
              <div className="flex items-start gap-2.5">
                {plan.gap > 0 ? (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div>
                  <strong className="block text-[13px]">
                    {plan.gap > 0
                      ? plan.complete
                        ? "Cycle ended with a funding gap"
                        : "Early shortfall warning"
                      : plan.actual >= cycle.premium
                        ? "Demo reserve target reached"
                        : "On track under current assumptions"}
                  </strong>
                  <p className="mt-1 leading-relaxed">
                    {plan.gap > 0
                      ? `${formatInr(plan.gap)} ${
                          plan.complete ? "still needed" : "projected to be missing"
                        } by the due date. Do not override essential household expenses—review your plan or seek authorised insurer assistance.`
                      : plan.actual >= cycle.premium
                        ? "Recorded simulated reserve covers the target. Actual payment through the insurer's payment channel is still required."
                        : "Estimated future contributions cover the remaining target. APE recalculates automatically as income changes."}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--line)]">
            <span className="text-[11px] text-[var(--muted)]">
              Guardrail: <strong>{cycle.cap}%</strong> surplus cap ·{" "}
              <strong>{formatInr(cycle.buffer)}</strong> weekly buffer
            </span>
            <Button
              variant="outline"
              size="sm"
              className="rounded-lg"
              onClick={() => setActiveTab("planner")}
            >
              Open full planner
            </Button>
          </div>
        </Card>
      </div>

      {/* Bottom Row: Weekly Plan Chart + Guardrail & Shortfall Playbook */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-5">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Four-week funding rhythm</CardTitle>
              <CardDescription>
                Recorded &amp; proposed adaptive contributions compared against
                each week&apos;s safe affordability ceiling.
              </CardDescription>
            </div>
          </CardHeader>
          <WeeklyPlanChart weeks={plan.weeks} />
          <div className="flex flex-wrap gap-4 mt-3 text-[11px] text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5">
              <i className="w-2.5 h-2.5 rounded-sm bg-[var(--green)] inline-block" />
              Recorded contribution
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="w-2.5 h-2.5 rounded-sm bg-[#6bb591] inline-block" />
              Proposed adaptive
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="w-2.5 h-2.5 rounded-sm bg-[#e2ece6] inline-block" />
              Affordable limit
            </span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[var(--green)] mb-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span className="text-[10px] font-bold tracking-[1.5px] uppercase">
                Essentials-First Design
              </span>
            </div>
            <CardTitle>Protection comes after essentials.</CardTitle>
            <p className="text-xs text-[var(--muted)] mt-2 leading-relaxed">
              We change how you prepare for a premium—never the premium amount,
              due date, or insurance contract. Every recommendation respects
              household food, rent, and work costs first.
            </p>

            {plan.gap > 0 ? (
              <div className="mt-4 rounded-xl border border-[var(--amber-line)] bg-[var(--amber-bg)] p-3.5 text-xs text-[var(--amber)] space-y-1.5">
                <strong className="block">
                  Illustrative Shortfall Playbook (Non-binding)
                </strong>
                <ul className="list-disc pl-4 space-y-1">
                  <li>
                    Review upcoming week estimates in{" "}
                    <button
                      type="button"
                      onClick={() => setActiveTab("planner")}
                      className="underline font-semibold cursor-pointer"
                    >
                      Income &amp; plan
                    </button>{" "}
                    if peak-demand earnings are expected.
                  </li>
                  <li>
                    Contact authorised SBI Life servicing early to understand
                    policy grace period or payment mode options.
                  </li>
                </ul>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-[var(--line)] bg-[#f7faf8] p-3.5 text-xs text-[var(--ink)]">
                <strong>Active Guardrail:</strong> Up to{" "}
                <strong className="font-mono">{cycle.cap}%</strong> of weekly
                surplus after essentials and an extra{" "}
                <strong className="font-mono">{formatInr(cycle.buffer)}</strong>{" "}
                buffer.
              </div>
            )}
          </div>

          <p className="text-[11px] text-[var(--muted)] mt-4 pt-3 border-t border-[var(--line)] leading-relaxed">
            Funds would remain customer-owned via a proposed regulated banking
            partner. Zero auto-debits, zero micro-loans, and zero promises of
            uninterrupted coverage.
          </p>
        </Card>
      </div>
    </section>
  );
}
