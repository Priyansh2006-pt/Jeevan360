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
  UserCheck,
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
import { BHARAT_COPY } from "@/lib/i18n/bharat";
import { PERSONA_LIST, PERSONA_PROFILES } from "@/lib/ape/personas";
import { formatInr, formatShortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function OverviewTab() {
  const {
    cycle,
    plan,
    lang,
    setActiveTab,
    selectPersona,
    user,
    recordWeek,
  } = useWorkspace();
  const [quickMsg, setQuickMsg] = useState<string>("");

  const t = BHARAT_COPY[lang];
  const persona =
    cycle.personaKey in PERSONA_PROFILES
      ? PERSONA_PROFILES[cycle.personaKey as keyof typeof PERSONA_PROFILES]
      : PERSONA_PROFILES.rahul;

  const firstName = user
    ? user.name.split(" ")[0]
    : (lang === "hi" ? persona.nameHi : persona.name).split(" ")[0];

  const currentWeek = !plan.complete ? plan.weeks[plan.start] : null;

  async function handleQuickRecord(amount: number) {
    const res = await recordWeek(amount);
    setQuickMsg(res.message);
  }

  return (
    <section aria-label="Premium readiness overview" className="space-y-6">
      {/* Persona Switcher Bar (5 Realistic Personas) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-white px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
          <UserCheck className="w-4 h-4 text-[var(--gold)]" />
          <span>{lang === "hi" ? "ग्राहक प्रोफ़ाइल चुनें:" : "Explore persona:"}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PERSONA_LIST.map((p) => {
            const active = cycle.personaKey === p.key;
            return (
              <button
                key={p.key}
                type="button"
                aria-pressed={active}
                onClick={() => void selectPersona(p.key)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer",
                  active
                    ? "bg-[var(--obsidian)] text-[#f4dfb0]"
                    : "bg-[var(--ivory)] text-[var(--muted)] hover:bg-[#ece8df] hover:text-[var(--ink)]"
                )}
              >
                {lang === "hi" ? p.nameHi.split(" ")[0] : p.name.split(" ")[0]} ·{" "}
                <span className="opacity-80 font-normal">
                  {lang === "hi" ? p.roleHi.split(" ")[0] : p.role.split(" ")[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Obsidian & Champagne Gold Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-[var(--obsidian)] text-white p-6 sm:p-8 shadow-[0_24px_48px_-24px_rgba(9,30,24,0.6)]">
        <div
          className="pointer-events-none absolute -top-28 -right-20 w-96 h-96 rounded-full opacity-20 blur-3xl"
          style={{
            background: "radial-gradient(circle, #d4af5e, transparent)",
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
          <div className="space-y-3.5 max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af5e]/35 bg-[#d4af5e]/12 px-3 py-1 text-[11px] font-semibold text-[#f4dfb0]">
                <Sparkles className="w-3 h-3 text-[#d4af5e]" />
                {plan.start} / {plan.totalWeeks} weeks recorded
              </span>
              {cycle.dueDate && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-[11px] font-medium text-[#d8ece2]">
                  <Calendar className="w-3 h-3 text-[#a8e4c0]" />
                  Due {formatShortDate(cycle.dueDate)}
                  {plan.daysUntilDue !== null && (
                    <span className="font-mono text-[#d4af5e]">
                      ({plan.daysUntilDue > 0 ? `${plan.daysUntilDue}d` : "Due"})
                    </span>
                  )}
                </span>
              )}
              {plan.gap > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-300/35 px-3 py-1 text-[11px] font-semibold text-amber-200">
                  <AlertTriangle className="w-3 h-3" />
                  {formatInr(plan.gap)} {t.shortfallAlert}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/18 border border-emerald-300/30 px-3 py-1 text-[11px] font-semibold text-[#a8e4c0]">
                  <CheckCircle2 className="w-3 h-3" />
                  {plan.actual >= cycle.premium ? t.targetReached : t.onTrack}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-[40px] font-bold tracking-[-0.03em] leading-[1.08]">
              {t.greetingPrefix} {firstName}.
            </h1>
            <p className="text-sm text-[#c4dbd0] leading-relaxed">{t.heroSub}</p>

            {/* Contextual Persona Insight */}
            <div className="rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-xs text-[#d6e8df]">
              <span className="text-[#d4af5e] font-semibold">
                {lang === "hi" ? "व्यक्तिगत सुझाव: " : "Persona insight: "}
              </span>
              {lang === "hi" ? persona.insightHi : persona.insight}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Button
                type="button"
                onClick={() => setActiveTab("planner")}
                className="bg-[#d4af5e] hover:bg-[#c59e4c] text-[#091e18] border-0 font-bold h-10 px-4 rounded-xl"
              >
                {plan.complete
                  ? "Review cycle plan"
                  : `Plan Week ${plan.start + 1}`}
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setActiveTab("recovery")}
                className="bg-white/8 hover:bg-white/15 text-white border-white/18 h-10 px-4 rounded-xl"
              >
                <Zap className="w-3.5 h-3.5 text-[#d4af5e]" />
                {t.navRecovery}
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-6 self-start lg:self-center">
            <ReadinessRing
              recordedPct={plan.recordedReadinessPct}
              projectedPct={plan.projectedReadinessPct}
              actual={plan.actual}
              premium={cycle.premium}
              hasGap={plan.gap > 0}
            />
            <div className="hidden sm:block space-y-3 text-xs border-l border-white/12 pl-5">
              <div>
                <span className="text-[#8fb5a6] block text-[11px]">
                  {t.projectedReserve}
                </span>
                <strong className="font-mono text-xl text-white tabular-nums">
                  {formatInr(plan.forecast)}
                </strong>
              </div>
              <div>
                <span className="text-[#8fb5a6] block text-[11px]">
                  vs. Fixed equal plan
                </span>
                <strong className="font-mono text-sm text-[#d4af5e] tabular-nums">
                  {plan.adaptiveAdvantage > 0
                    ? `+${formatInr(plan.adaptiveAdvantage)} ahead`
                    : "Matched"}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Asymmetric 4-Metric Strip */}
      <div
        className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
        aria-live="polite"
      >
        <div className="rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--muted)]">
              {t.upcomingPremium}
            </span>
            <ShieldCheck className="w-4 h-4 text-[var(--green)]" />
          </div>
          <strong className="block font-mono text-2xl sm:text-[28px] font-bold tracking-tight mt-2 text-[var(--ink)] tabular-nums">
            {formatInr(cycle.premium)}
          </strong>
          <span className="text-[11px] text-[var(--muted)]">
            {cycle.title ?? "Illustrative life policy"}
          </span>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--muted)]">
              {t.recordedReserve}
            </span>
            <Wallet className="w-4 h-4 text-[var(--green)]" />
          </div>
          <strong className="block font-mono text-2xl sm:text-[28px] font-bold tracking-tight mt-2 text-[var(--green)] tabular-nums">
            {formatInr(plan.actual)}
          </strong>
          <span className="text-[11px] text-[var(--muted)]">
            {Math.round(plan.recordedReadinessPct)}% ready so far
          </span>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--muted)]">
              {t.projectedReserve}
            </span>
            <TrendingUp className="w-4 h-4 text-[var(--gold)]" />
          </div>
          <strong className="block font-mono text-2xl sm:text-[28px] font-bold tracking-tight mt-2 text-[var(--ink)] tabular-nums">
            {formatInr(plan.forecast)}
          </strong>
          <span className="text-[11px] text-[var(--muted)]">
            Expected APE trajectory
          </span>
        </div>

        <div
          className={cn(
            "rounded-2xl border p-4 sm:p-5",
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
              {t.projectedShortfall}
            </span>
            {plan.gap > 0 ? (
              <AlertTriangle className="w-4 h-4 text-[var(--amber)]" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[var(--green)]" />
            )}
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
            {plan.gap > 0 ? "Recovery options available" : "Fully covered"}
          </span>
        </div>
      </div>

      {/* Bento Row 1: Explainable APE 2.0 Spotlight + 3-Band Forecast */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-5">
        <Card className="flex flex-col justify-between border-[#d8d3c5]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold tracking-[1.6px] uppercase text-[var(--gold)]">
                APE Intelligence 2.0 · Explainable Decision
              </span>
              {!plan.complete && (
                <Badge variant="recorded">
                  Week {plan.start + 1} of {plan.totalWeeks}
                </Badge>
              )}
            </div>

            <CardTitle className="mt-1.5 text-xl">
              {lang === "hi"
                ? plan.explanation.headlineHi
                : plan.explanation.headline}
            </CardTitle>
            <p className="text-xs text-[var(--muted)] mt-1.5 leading-relaxed">
              {lang === "hi"
                ? plan.explanation.detailHi
                : plan.explanation.detail}
            </p>

            {/* Formula Transparency Pill */}
            <div className="mt-3 rounded-xl bg-[var(--ivory)] border border-[var(--line)] px-3.5 py-2 font-mono text-[11px] text-[var(--ink)]">
              {plan.explanation.formulaSummary}
            </div>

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
                    Essentials + Buffer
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
                className="mt-3 rounded-xl bg-[var(--light)] border border-[#cfe5d7] px-3 py-2 text-xs font-medium text-[var(--green)]"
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
                  {t.quickRecord} {formatInr(plan.nextSuggested)}
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="rounded-xl"
                  onClick={() => void handleQuickRecord(0)}
                >
                  <PauseCircle className="w-3.5 h-3.5" />
                  {t.pauseWeek}
                </Button>
                <Button
                  variant="ghost"
                  size="lg"
                  className="rounded-xl text-[var(--green)]"
                  onClick={() => setActiveTab("planner")}
                >
                  Edit amounts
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
                View ledger &amp; export CSV
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </Card>

        {/* 3-Band Deterministic Forecast (Conservative / Expected / Optimistic) */}
        <Card className="flex flex-col justify-between">
          <div>
            <CardHeader>
              <div>
                <span className="text-[10px] font-bold tracking-[1.5px] uppercase text-[var(--green)]">
                  Deterministic Scenario Bands
                </span>
                <CardTitle className="mt-0.5">
                  Conservative to optimistic outlook
                </CardTitle>
                <CardDescription>
                  Rule-based sensitivity check (−20% downside to +15% upside).
                  Not a black-box AI prediction.
                </CardDescription>
              </div>
            </CardHeader>

            <div className="space-y-3 mt-2">
              {plan.forecastBands.map((band) => (
                <div
                  key={band.label}
                  className="rounded-xl border border-[var(--line)] bg-[var(--ivory)] p-3.5"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold capitalize text-[var(--ink)]">
                      {band.label}{" "}
                      <span className="font-normal text-[var(--muted)]">
                        (
                        {band.sourceLabel === "history_informed"
                          ? "history-informed"
                          : band.sourceLabel === "user_assumptions"
                            ? "user assumptions"
                            : band.label === "conservative"
                              ? "−20% deterministic stress"
                              : "+15% deterministic stress"}
                        )
                      </span>
                    </span>
                    <strong className="font-mono text-sm text-[var(--ink)] tabular-nums">
                      {formatInr(band.projectedReserve)}
                    </strong>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#e6e2d8] overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        band.projectedGap > 0
                          ? "bg-[var(--gold)]"
                          : "bg-[var(--green)]"
                      )}
                      style={{ width: `${band.readinessPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-[var(--muted)] mt-1">
                    <span>{Math.round(band.readinessPct)}% of target</span>
                    <span>
                      {band.projectedGap > 0
                        ? `${formatInr(band.projectedGap)} gap`
                        : "Fully funded"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--line)] flex items-center justify-between text-[11px] text-[var(--muted)]">
            <span>
              {plan.historicalAvgIncome
                ? `Recorded avg income: ${formatInr(plan.historicalAvgIncome)}/wk`
                : "Record Week 1 to unlock historical baseline"}
            </span>
            <button
              type="button"
              onClick={() => setActiveTab("recovery")}
              className="font-semibold text-[var(--green)] hover:underline cursor-pointer"
            >
              Stress-test →
            </button>
          </div>
        </Card>
      </div>

      {/* Bento Row 2: Weekly Funding Rhythm + Essentials-First Recovery Playbook */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-5">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Four-week funding rhythm</CardTitle>
              <CardDescription>
                Recorded &amp; proposed adaptive contributions vs. weekly safe
                affordability ceiling.
              </CardDescription>
            </div>
          </CardHeader>
          <WeeklyPlanChart weeks={plan.weeks} />
        </Card>

        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[var(--green)] mb-1">
              <ShieldCheck className="w-4 h-4" />
              <span className="text-[10px] font-bold tracking-[1.5px] uppercase">
                Ethical Guardrails
              </span>
            </div>
            <CardTitle>{t.essentialsFirstTitle}</CardTitle>
            <p className="text-xs text-[var(--muted)] mt-2 leading-relaxed">
              {t.essentialsFirstBody}
            </p>

            {plan.recoveryOptions.length > 0 ? (
              <div className="mt-4 space-y-2">
                {plan.recoveryOptions.slice(0, 2).map((opt) => (
                  <div
                    key={opt.id}
                    className="rounded-xl border border-[var(--amber-line)] bg-[var(--amber-bg)] p-3 text-xs text-[var(--amber)]"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span>{lang === "hi" ? opt.titleHi : opt.title}</span>
                      <span className="text-[10px] uppercase tracking-wider">
                        {opt.impactLabel}
                      </span>
                    </div>
                    <p className="mt-1 leading-relaxed">
                      {lang === "hi" ? opt.detailHi : opt.detail}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-[var(--gold-line)] bg-[var(--gold-soft)] p-3.5 text-xs text-[var(--ink)]">
                <strong>Active Guardrail:</strong> Up to{" "}
                <strong className="font-mono">{cycle.cap}%</strong> of weekly
                surplus after essentials +{" "}
                <strong className="font-mono">{formatInr(cycle.buffer)}</strong>{" "}
                buffer.
              </div>
            )}
          </div>

          <p className="text-[11px] text-[var(--muted)] mt-4 pt-3 border-t border-[var(--line)]">
            Customer-owned reserve via proposed regulated banking partner. Zero
            auto-debits, loans, or coverage guarantees.
          </p>
        </Card>
      </div>
    </section>
  );
}
