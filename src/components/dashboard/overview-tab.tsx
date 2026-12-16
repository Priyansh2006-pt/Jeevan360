"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  PauseCircle,
  Scale,
  Shield,
  ShieldCheck,
  Sparkles,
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
import {
  AnimatedNumber,
  AnimatedProgress,
  MagneticButton,
} from "@/components/motion/primitives";
import { BHARAT_COPY } from "@/lib/i18n/bharat";
import { PROTECTION_PREFERENCE_META } from "@/lib/ape/decision";
import type { ProtectionPreference } from "@/lib/ape/types";
import { PERSONA_LIST, PERSONA_PROFILES } from "@/lib/ape/personas";
import { formatInr, formatShortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function OverviewTab() {
  const {
    cycle,
    plan,
    lang,
    protectionPreference,
    setProtectionPreference,
    setActiveTab,
    selectPersona,
    user,
    recordWeek,
    isRecording,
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
      {/* Compact Persona Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2DDD0] bg-[#FBF9F4] px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#071914]">
          <UserCheck className="w-4 h-4 text-[#9C7D36]" />
          <span>{lang === "hi" ? "प्रोफ़ाइल:" : "Persona:"}</span>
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
                  "rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "bg-[#071914] text-[#D6B975]"
                    : "bg-[#F5F2E9] text-[#52615B] hover:bg-[#EAE5D9] hover:text-[#071914]"
                )}
              >
                {lang === "hi" ? p.nameHi.split(" ")[0] : p.name.split(" ")[0]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Obsidian Command Center Hero (replaces 4 redundant metric cards) */}
      <div
        className="relative overflow-hidden rounded-3xl text-[#F5F2E9] p-6 sm:p-8"
        style={{
          background:
            "radial-gradient(circle at 86% 14%, rgba(214,185,117,0.16), transparent 44%), #071914",
        }}
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
          <div className="space-y-3.5 max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D6B975]/35 bg-[#D6B975]/10 px-3 py-1 text-[11px] font-semibold text-[#D6B975]">
                <Sparkles className="w-3 h-3" />
                {plan.start} / {plan.totalWeeks} weeks recorded
              </span>
              {cycle.dueDate && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/6 px-3 py-1 text-[11px] font-medium text-[#D8ECE2]">
                  <Calendar className="w-3 h-3 text-[#92E6BC]" />
                  Due {formatShortDate(cycle.dueDate)}
                  {plan.daysUntilDue !== null && (
                    <span className="font-mono text-[#D6B975]">
                      ({plan.daysUntilDue >= 0 ? `${plan.daysUntilDue}d` : "Overdue"})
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
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/18 border border-emerald-300/30 px-3 py-1 text-[11px] font-semibold text-[#92E6BC]">
                  <CheckCircle2 className="w-3 h-3" />
                  {plan.actual >= cycle.premium ? t.targetReached : t.onTrack}
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-[42px] font-semibold tracking-[-0.03em] leading-[1.06]">
              {t.greetingPrefix} {firstName}.
            </h1>
            <p className="text-sm text-[#BDD3C8] leading-relaxed">{t.heroSub}</p>
          </div>

          <ReadinessRing
            recordedPct={plan.recordedReadinessPct}
            projectedPct={plan.projectedReadinessPct}
            actual={plan.actual}
            premium={cycle.premium}
            hasGap={plan.gap > 0}
          />
        </div>

        {/* Integrated Financial Command Strip */}
        <div
          className="relative z-10 mt-7 pt-6 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-5"
          aria-live="polite"
        >
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8FB2A3] block">
              {t.upcomingPremium}
            </span>
            <strong className="font-mono text-2xl sm:text-[28px] font-bold text-[#F5F2E9] block mt-1">
              <AnimatedNumber value={cycle.premium} />
            </strong>
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8FB2A3] block">
              {t.recordedReserve}
            </span>
            <strong className="font-mono text-2xl sm:text-[28px] font-bold text-[#92E6BC] block mt-1">
              <AnimatedNumber value={plan.actual} />
            </strong>
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8FB2A3] block">
              {t.projectedReserve}
            </span>
            <strong className="font-mono text-2xl sm:text-[28px] font-bold text-[#D6B975] block mt-1">
              <AnimatedNumber value={plan.forecast} />
            </strong>
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8FB2A3] block">
              {t.projectedShortfall}
            </span>
            <strong
              className={cn(
                "font-mono text-2xl sm:text-[28px] font-bold block mt-1",
                plan.gap > 0 ? "text-amber-300" : "text-[#F5F2E9]"
              )}
            >
              <AnimatedNumber value={plan.gap} />
            </strong>
          </div>
        </div>
      </div>

      {/* APE 3.0 Protection Preference Selector */}
      <Card className="bg-white border-[#E2DDD0]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
          <div>
            <span className="font-mono text-[10px] font-bold tracking-[0.16em] uppercase text-[#9C7D36]">
              {lang === "hi"
                ? "APE 3.0 · सुरक्षा प्राथमिकता"
                : "APE 3.0 · Protection Preference"}
            </span>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#071914] mt-0.5">
              {lang === "hi"
                ? "तय करें कि आप नकदी और तैयारी में संतुलन कैसे चाहते हैं"
                : "Choose how you balance early cash liquidity vs. premium readiness"}
            </h2>
          </div>
          <span className="text-[11px] text-[#52615B]">
            {lang === "hi"
              ? `सभी मोड आपकी ${cycle.cap}% सीमा का पालन करते हैं · केवल अनुमान, वास्तविक नहीं`
              : `All modes strictly obey your ${cycle.cap}% safe cap · Projected estimates only`}
          </span>
        </div>

        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-3.5"
          role="radiogroup"
          aria-label="Protection preference mode"
        >
          {(
            [
              { key: "liquidity_first" as ProtectionPreference, Icon: Wallet },
              { key: "balanced" as ProtectionPreference, Icon: Scale },
              { key: "premium_priority" as ProtectionPreference, Icon: Shield },
            ] as const
          ).map(({ key, Icon }) => {
            const meta = PROTECTION_PREFERENCE_META[key];
            const preview = plan.modePreviews[key];
            const selected = protectionPreference === key;

            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setProtectionPreference(key)}
                className={cn(
                  "text-left rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-3",
                  selected
                    ? "bg-[#071914] text-[#F5F2E9] border-[#071914] shadow-sm"
                    : "bg-[#FBF9F4] text-[#071914] border-[#E2DDD0] hover:border-[#103D30]/40 hover:bg-white"
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={cn(
                        "h-8 w-8 rounded-xl grid place-items-center",
                        selected
                          ? "bg-[#103D30] text-[#D6B975]"
                          : "bg-[#F5F2E9] text-[#103D30] border border-[#E2DDD0]"
                      )}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    {meta.recommended && (
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider",
                          selected
                            ? "bg-[#D6B975]/20 text-[#D6B975] border border-[#D6B975]/40"
                            : "bg-[#E6F2EC] text-[#103D30] border border-[#CFE5D7]"
                        )}
                      >
                        {lang === "hi" ? "सुझाया गया" : "Default"}
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="font-display text-base font-semibold">
                      {lang === "hi" ? meta.labelHi : meta.label}
                    </div>
                    <p
                      className={cn(
                        "text-[11px] mt-0.5 leading-relaxed",
                        selected ? "text-[#BDD3C8]" : "text-[#52615B]"
                      )}
                    >
                      {lang === "hi" ? meta.tradeOffNoteHi : meta.tradeOffNote}
                    </p>
                  </div>
                </div>

                <div
                  className={cn(
                    "pt-3 border-t grid grid-cols-3 gap-2 text-[11px]",
                    selected ? "border-white/12" : "border-[#E2DDD0]"
                  )}
                >
                  <div>
                    <span
                      className={cn(
                        "block text-[9.5px] uppercase tracking-wider",
                        selected ? "text-[#8FB2A3]" : "text-[#52615B]"
                      )}
                    >
                      {lang === "hi" ? "इस सप्ताह" : "Next wk"}
                    </span>
                    <strong
                      className={cn(
                        "font-mono text-sm tabular-nums",
                        selected ? "text-[#D6B975]" : "text-[#071914]"
                      )}
                    >
                      {formatInr(preview.nextSuggested)}
                    </strong>
                  </div>
                  <div>
                    <span
                      className={cn(
                        "block text-[9.5px] uppercase tracking-wider",
                        selected ? "text-[#8FB2A3]" : "text-[#52615B]"
                      )}
                    >
                      {lang === "hi" ? "अनुमानित तैयारी" : "Proj. ready"}
                    </span>
                    <strong
                      className={cn(
                        "font-mono text-sm tabular-nums",
                        selected ? "text-[#92E6BC]" : "text-[#103D30]"
                      )}
                    >
                      {Math.round(preview.projectedReadinessPct)}%
                    </strong>
                  </div>
                  <div>
                    <span
                      className={cn(
                        "block text-[9.5px] uppercase tracking-wider",
                        selected ? "text-[#8FB2A3]" : "text-[#52615B]"
                      )}
                    >
                      {lang === "hi" ? "शुरुआती नकदी" : "W1–2 cash"}
                    </span>
                    <strong
                      className={cn(
                        "font-mono text-sm tabular-nums",
                        selected ? "text-[#F5F2E9]" : "text-[#071914]"
                      )}
                    >
                      {preview.earlyDisposableRetainedPct}%
                    </strong>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-[11px] text-[#52615B] leading-relaxed">
          {lang === "hi"
            ? "सूचना: ये आंकड़े आपकी वर्तमान अनुमानित आय पर आधारित प्रक्षेपण हैं, वास्तविक परिणाम नहीं। शून्य सिम्युलेटेड सीमा उल्लंघन वास्तविक घरेलू सामर्थ्य की गारंटी नहीं देता।"
            : "Note: Readiness and liquidity figures above are causal projections from your current assumptions, not guaranteed outcomes. Zero simulated cap violations do not prove real-world household affordability if unexpected expenses arise."}
        </p>
      </Card>

      {/* Dominant Primary Action (7 cols) + Scenario Outlook (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 flex flex-col justify-between bg-white">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold tracking-[0.16em] uppercase text-[#9C7D36]">
                This Week&apos;s Suggestion
              </span>
              {!plan.complete && (
                <Badge variant="recorded">
                  Week {plan.start + 1} of {plan.totalWeeks}
                </Badge>
              )}
            </div>

            <h2 className="font-display text-2xl font-semibold text-[#071914] mt-2">
              {lang === "hi"
                ? plan.explanation.headlineHi
                : plan.explanation.headline}
            </h2>
            <p className="text-xs sm:text-sm text-[#52615B] mt-1.5 leading-relaxed">
              {lang === "hi"
                ? plan.explanation.detailHi
                : plan.explanation.detail}
            </p>

            <div className="mt-4 rounded-xl bg-[#F5F2E9] border border-[#E2DDD0] px-3.5 py-2.5 font-mono text-[11px] text-[#071914]">
              {plan.explanation.formulaSummary}
            </div>

            {currentWeek && (
              <div className="mt-4 grid grid-cols-3 gap-3 pt-4 border-t border-[#E2DDD0] text-xs">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#52615B] block">
                    Est. Income
                  </span>
                  <strong className="font-mono text-base text-[#071914] tabular-nums">
                    {formatInr(currentWeek.income)}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#52615B] block">
                    Essentials + Buffer
                  </span>
                  <strong className="font-mono text-base text-[#52615B] tabular-nums">
                    −{formatInr(currentWeek.cost + cycle.buffer)}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#103D30] block">
                    {cycle.cap}% Safe Limit
                  </span>
                  <strong className="font-mono text-base text-[#103D30] tabular-nums">
                    {formatInr(currentWeek.capacity)}
                  </strong>
                </div>
              </div>
            )}

            {quickMsg && (
              <div
                role="status"
                className="mt-4 rounded-xl bg-[#E6F2EC] border border-[#CFE5D7] px-3.5 py-2 text-xs font-medium text-[#103D30]"
              >
                {quickMsg}
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-[#E2DDD0] flex flex-wrap items-center gap-2.5">
            {!plan.complete ? (
              <>
                <MagneticButton
                  disabled={isRecording}
                  onClick={() => void handleQuickRecord(plan.nextSuggested)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#071914] hover:bg-[#103D30] px-5 py-2.5 text-xs font-bold text-[#F5F2E9] transition-colors disabled:opacity-50"
                >
                  <span>
                    {t.quickRecord} {formatInr(plan.nextSuggested)}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#D6B975]" />
                </MagneticButton>
                <Button
                  variant="outline"
                  size="lg"
                  disabled={isRecording}
                  className="rounded-xl"
                  onClick={() => void handleQuickRecord(0)}
                >
                  <PauseCircle className="w-3.5 h-3.5" />
                  {t.pauseWeek}
                </Button>
                <Button
                  variant="ghost"
                  size="lg"
                  className="rounded-xl text-[#103D30]"
                  onClick={() => setActiveTab("planner")}
                >
                  Customize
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

        {/* Scenario Outlook (5 cols) */}
        <Card className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <CardHeader>
              <div>
                <span className="font-mono text-[10px] font-bold tracking-[0.15em] uppercase text-[#103D30]">
                  Scenario Outlook
                </span>
                <CardTitle className="mt-0.5">
                  Deterministic stress &amp; history bands
                </CardTitle>
                <CardDescription>
                  Rule-based sensitivity check (−20% / +15%). Not a trained AI
                  confidence interval.
                </CardDescription>
              </div>
            </CardHeader>

            <div className="space-y-3.5">
              {plan.forecastBands.map((band) => (
                <div key={band.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold capitalize text-[#071914]">
                      {band.label}{" "}
                      <span className="font-normal text-[#52615B]">
                        (
                        {band.sourceLabel === "history_informed"
                          ? "history-informed"
                          : band.sourceLabel === "user_assumptions"
                            ? "user assumptions"
                            : band.label === "conservative"
                              ? "−20% stress"
                              : "+15% stress"}
                        )
                      </span>
                    </span>
                    <strong className="font-mono text-sm text-[#071914] tabular-nums">
                      {formatInr(band.projectedReserve)}
                    </strong>
                  </div>
                  <AnimatedProgress
                    valuePct={band.readinessPct}
                    barColor={band.projectedGap > 0 ? "#9C7D36" : "#103D30"}
                    secondaryColor="transparent"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-3.5 border-t border-[#E2DDD0] flex items-center justify-between text-xs">
            <span className="text-[#52615B]">
              {plan.adaptiveAdvantage > 0
                ? `+${formatInr(plan.adaptiveAdvantage)} ahead of fixed`
                : "Essentials-first active"}
            </span>
            <button
              type="button"
              onClick={() => setActiveTab("recovery")}
              className="inline-flex items-center gap-1 font-semibold text-[#103D30] hover:underline cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-[#9C7D36]" />
              Recovery Lab →
            </button>
          </div>
        </Card>
      </div>

      {/* Bottom Row: Weekly Funding Rhythm + Essentials & Recovery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 bg-white">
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

        <Card className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#103D30] mb-1">
              <ShieldCheck className="w-4 h-4" />
              <span className="font-mono text-[10px] font-bold tracking-[0.15em] uppercase">
                Guardrails &amp; Recovery
              </span>
            </div>
            <CardTitle>{t.essentialsFirstTitle}</CardTitle>
            <p className="text-xs text-[#52615B] mt-2 leading-relaxed">
              {t.essentialsFirstBody}
            </p>

            {plan.recoveryOptions.length > 0 ? (
              <div className="mt-4 space-y-2.5">
                {plan.recoveryOptions.slice(0, 2).map((opt) => (
                  <div
                    key={opt.id}
                    className="rounded-xl border border-[#E6CFA0] bg-[#FCF4E3] p-3.5 text-xs text-[#8A5812]"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span>{lang === "hi" ? opt.titleHi : opt.title}</span>
                      <span className="font-mono text-[10px] uppercase">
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
              <div className="mt-4 rounded-xl border border-[#DFD2B2] bg-[#F3ECDA] p-3.5 text-xs text-[#071914]">
                <strong>Active Guardrail:</strong> Up to{" "}
                <strong className="font-mono">{cycle.cap}%</strong> of weekly
                surplus after essentials +{" "}
                <strong className="font-mono">{formatInr(cycle.buffer)}</strong>{" "}
                buffer.
              </div>
            )}
          </div>

          <p className="text-[11px] text-[#52615B] mt-4 pt-3 border-t border-[#E2DDD0]">
            Customer-owned reserve via proposed regulated banking partner. Zero
            auto-debits, loans, or coverage guarantees.
          </p>
        </Card>
      </div>
    </section>
  );
}
