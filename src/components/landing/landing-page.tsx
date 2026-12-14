"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Play,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { Jeevan360Wordmark } from "@/components/brand/jeevan360-logo";
import { BrandIntro } from "./brand-intro";
import { AdaptiveWaveVisual } from "./adaptive-wave-visual";
import {
  AnimatedNumber,
  MagneticButton,
  StaggeredReveal,
} from "@/components/motion/primitives";
import { computeAdaptivePlan } from "@/lib/ape/engine";
import { createFreshCycle } from "@/lib/ape/scenarios";
import { PERSONA_LIST } from "@/lib/ape/personas";
import { simulateSyntheticPortfolio } from "@/lib/insurer/portfolio";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatInr } from "@/lib/format";
import { cn } from "@/lib/utils";

type PreviewScenario = "variable" | "shock" | "zero";

export function LandingPage() {
  const router = useRouter();
  const [previewKey, setPreviewKey] = useState<PreviewScenario>("variable");
  const [googleBusy, setGoogleBusy] = useState(false);

  const previewCycle = useMemo(() => {
    const c = createFreshCycle(previewKey, "rahul");
    c.dueDate = "2027-01-20";
    return c;
  }, [previewKey]);

  const previewPlan = useMemo(
    () =>
      computeAdaptivePlan(previewCycle, {
        referenceDate: new Date("2026-12-15T00:00:00Z"),
      }),
    [previewCycle]
  );

  const insurerPreview = useMemo(() => simulateSyntheticPortfolio("all", 0), []);

  async function handleGoogleDirect() {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      router.push("/login");
      return;
    }
    setGoogleBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/workspace`,
      },
    });
    if (error) {
      setGoogleBusy(false);
      router.push("/login");
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F2E9] text-[#0A2019]">
      <BrandIntro />

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#071914]/95 text-[#F5F2E9]">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" aria-label="Jeevan360 Home">
            <Jeevan360Wordmark variant="dark" size="sm" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#B8D0C4]">
            <a href="#problem" className="hover:text-[#F5F2E9] transition-colors">
              The Problem
            </a>
            <a href="#how-it-works" className="hover:text-[#F5F2E9] transition-colors">
              How APE Works
            </a>
            <a href="#personas" className="hover:text-[#F5F2E9] transition-colors">
              Personas
            </a>
            <a href="#insurer" className="hover:text-[#F5F2E9] transition-colors">
              Insurer Value
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#F5F2E9] hover:bg-white/8 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/workspace"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D6B975] hover:bg-[#c8aa63] px-4 py-2 text-xs font-bold text-[#071914] transition-colors"
            >
              <span>Explore Demo</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* 1. Full-Viewport Obsidian Hero */}
      <section
        className="relative overflow-hidden bg-[#071914] text-[#F5F2E9] pt-14 pb-20 sm:pt-20 sm:pb-28"
        style={{
          background:
            "radial-gradient(circle at 82% 18%, rgba(214,185,117,0.14), transparent 44%), radial-gradient(circle at 14% 85%, rgba(146,230,188,0.08), transparent 45%), #071914",
        }}
      >
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-12 lg:gap-14 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D6B975]/35 bg-[#D6B975]/10 px-3.5 py-1 text-[11px] font-semibold tracking-wide text-[#D6B975]">
              <Sparkles className="w-3.5 h-3.5" />
              SBI Life IdeationX 3.0 · Independent Student Prototype
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[58px] font-semibold tracking-[-0.03em] leading-[1.06] text-[#F5F2E9]">
              Life is unpredictable.
              <br />
              <span className="text-[#D6B975]">
                Your protection plan doesn&apos;t have to be.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#BDD3C8] max-w-xl leading-relaxed">
              Intelligent life insurance premium planning that adapts to the way
              you earn. Built for India&apos;s gig workers, freelancers, and
              irregular-income households—without ever altering your policy
              contract.
            </p>

            {/* Primary & Secondary Auth/Demo CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <MagneticButton
                onClick={() => router.push("/workspace")}
                className="inline-flex items-center gap-2 rounded-xl bg-[#D6B975] hover:bg-[#c8aa63] px-5 py-3 text-sm font-bold text-[#071914] transition-colors"
              >
                <span>Explore Interactive Demo</span>
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>

              <button
                type="button"
                onClick={() => void handleGoogleDirect()}
                disabled={googleBusy}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/6 hover:bg-white/12 px-4 py-3 text-sm font-semibold text-[#F5F2E9] transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                <span>{googleBusy ? "Redirecting..." : "Continue with Google"}</span>
              </button>

              <Link
                href="/login"
                className="inline-flex items-center rounded-xl border border-white/15 px-4 py-3 text-sm font-medium text-[#C5DBD0] hover:text-white hover:bg-white/6 transition-colors"
              >
                Sign in with Email
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-[#90B3A5]">
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-1.5 font-semibold text-[#92E6BC] hover:underline"
              >
                Discover How It Works ↓
              </a>
              <Link
                href="/workspace?judge=1"
                className="inline-flex items-center gap-1.5 font-semibold text-[#D6B975] hover:underline"
              >
                <Play className="w-3 h-3 fill-current" />
                Launch 2-Minute Judge Keynote
              </Link>
            </div>
          </div>

          <StaggeredReveal delay={0.12}>
            <AdaptiveWaveVisual />
          </StaggeredReveal>
        </div>
      </section>

      {/* 2. The Irregular-Income Problem */}
      <section id="problem" className="py-20 sm:py-24 border-b border-[#E2DDD0]">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <StaggeredReveal className="lg:col-span-5 space-y-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#9C7D36] font-semibold">
              01 · The Problem
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] leading-tight text-[#071914]">
              Rigid due dates collide with variable weekly earnings.
            </h2>
            <p className="text-sm sm:text-base text-[#52615B] leading-relaxed">
              Delivery partners, cab drivers, home entrepreneurs, and freelancers
              can often afford life insurance over a full month—yet a single slow
              week or unexpected repair before the due date can trigger a missed
              payment.
            </p>
          </StaggeredReveal>

          <StaggeredReveal delay={0.1} className="lg:col-span-7">
            <div className="rounded-2xl border border-[#E2DDD0] bg-[#FBF9F4] p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E2DDD0]">
                <strong className="font-display text-xl text-[#071914]">
                  Core Principle
                </strong>
                <span className="font-mono text-[11px] text-[#103D30] bg-[#E6F2EC] px-2.5 py-1 rounded-full font-semibold">
                  Zero Contract Alteration
                </span>
              </div>
              <blockquote className="font-display text-2xl sm:text-[26px] leading-snug text-[#103D30] m-0">
                &ldquo;We change how the customer prepares for a premium—never
                the premium amount, due date, or insurance contract.&rdquo;
              </blockquote>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
                {[
                  {
                    label: "Essentials First",
                    text: "Food, rent, and weekly safety buffers are deducted before any suggestion.",
                  },
                  {
                    label: "₹0 Tight-Week Pause",
                    text: "When surplus is zero, APE suggests ₹0 and recalculates remaining weeks.",
                  },
                  {
                    label: "Early Shortfall Alert",
                    text: "Flags gaps weeks ahead—never waiting for a policy lapse.",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="border-t border-[#E2DDD0] pt-3"
                  >
                    <strong className="block text-[#071914] mb-1">
                      {item.label}
                    </strong>
                    <span className="text-[#52615B] leading-relaxed">
                      {item.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </StaggeredReveal>
        </div>
      </section>

      {/* 3. Live Interactive APE & Financial Shock Preview */}
      <section
        id="how-it-works"
        className="py-20 sm:py-24 bg-[#FBF9F4] border-b border-[#E2DDD0]"
      >
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-xl space-y-2.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#9C7D36] font-semibold">
                02 · Interactive APE 2.1 Preview
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#071914]">
                Test the Adaptive Protection Engine right here.
              </h2>
              <p className="text-sm text-[#52615B]">
                Switch between Rahul&apos;s normal variable month, a mid-cycle
                income shock, and a zero-surplus crisis—powered live by our real
                deterministic TypeScript engine.
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-[#E2DDD0] bg-[#F5F2E9] p-1 gap-1">
              {(
                [
                  { id: "variable", label: "Variable Income" },
                  { id: "shock", label: "Income Shock" },
                  { id: "zero", label: "No Surplus" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPreviewKey(tab.id)}
                  className={cn(
                    "rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                    previewKey === tab.id
                      ? "bg-[#071914] text-[#D6B975]"
                      : "text-[#52615B] hover:text-[#071914]"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Live Output Metrics */}
            <div className="lg:col-span-5 rounded-2xl bg-[#071914] text-[#F5F2E9] p-6 sm:p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[#D6B975] uppercase tracking-wider">
                    Live Engine Output
                  </span>
                  <span className="font-mono text-[#92E6BC]">
                    Target ₹600 · 30% Cap
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div>
                    <span className="text-[11px] text-[#8FB2A3] block">
                      Adaptive (APE)
                    </span>
                    <strong className="font-mono text-3xl text-[#92E6BC] block mt-1">
                      <AnimatedNumber value={previewPlan.forecast} />
                    </strong>
                  </div>
                  <div className="border-l border-white/10 pl-4">
                    <span className="text-[11px] text-[#8FB2A3] block">
                      Fixed Equal Plan
                    </span>
                    <strong className="font-mono text-3xl text-[#F5F2E9]/70 block mt-1">
                      <AnimatedNumber value={previewPlan.fixedForecast} />
                    </strong>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-xs leading-relaxed text-[#CDE0D6]">
                  <strong className="text-[#D6B975] block mb-1">
                    {previewPlan.explanation.headline}
                  </strong>
                  {previewPlan.explanation.detail}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-white/10">
                <span className="text-xs text-[#90B3A5]">
                  Projected gap:{" "}
                  <strong className="font-mono text-[#F5F2E9]">
                    {formatInr(previewPlan.gap)}
                  </strong>
                </span>
                <Link
                  href="/workspace?tab=recovery"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D6B975] hover:underline"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Open full Recovery Lab →
                </Link>
              </div>
            </div>

            {/* 4-Week Breakdown Table */}
            <div className="lg:col-span-7 rounded-2xl border border-[#E2DDD0] bg-white p-6 sm:p-7 flex flex-col justify-between">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
                  <thead>
                    <tr className="border-b border-[#E2DDD0] text-[10px] uppercase tracking-wider text-[#52615B]">
                      <th className="py-2.5 pr-3">Week</th>
                      <th className="py-2.5 px-2">Net Income</th>
                      <th className="py-2.5 px-2">Essentials</th>
                      <th className="py-2.5 px-2">30% Safe Limit</th>
                      <th className="py-2.5 px-2 text-right">Fixed</th>
                      <th className="py-2.5 pl-2 text-right">Adaptive (APE)</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono tabular-nums">
                    {previewPlan.weeks.map((w) => (
                      <tr
                        key={w.week}
                        className="border-b border-[#E2DDD0] last:border-b-0"
                      >
                        <td className="py-3.5 pr-3 font-sans font-bold text-[#071914]">
                          Week {w.week}
                        </td>
                        <td className="py-3.5 px-2">{formatInr(w.income)}</td>
                        <td className="py-3.5 px-2 text-[#52615B]">
                          {formatInr(w.cost)}
                        </td>
                        <td className="py-3.5 px-2 text-[#103D30]">
                          {formatInr(w.capacity)}
                        </td>
                        <td className="py-3.5 px-2 text-right text-[#52615B]">
                          {formatInr(w.fixedContribution)}
                        </td>
                        <td className="py-3.5 pl-2 text-right font-bold text-[#103D30]">
                          {formatInr(w.adaptiveContribution)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 pt-4 border-t border-[#E2DDD0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#52615B]">
                <span>
                  Synthetic illustrative example · Deterministic rule-based math
                </span>
                <Link
                  href="/workspace"
                  className="font-semibold text-[#103D30] hover:underline"
                >
                  Customize your own numbers →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Five Customer Persona Stories */}
      <section id="personas" className="py-20 sm:py-24 border-b border-[#E2DDD0]">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 space-y-10">
          <div className="max-w-xl space-y-2.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#9C7D36] font-semibold">
              03 · Built for Real Bharat
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#071914]">
              Five realistic irregular-income journeys.
            </h2>
            <p className="text-sm text-[#52615B]">
              Select any persona to launch their pre-configured protection cycle
              with English &amp; Hindi (हिन्दी) Bharat Mode support.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {PERSONA_LIST.map((p, idx) => (
              <StaggeredReveal key={p.key} delay={idx * 0.05}>
                <Link
                  href={`/workspace?persona=${p.key}`}
                  className="group h-full flex flex-col justify-between rounded-2xl border border-[#E2DDD0] bg-[#FBF9F4] hover:border-[#103D30] hover:bg-white p-5 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="h-9 w-9 rounded-full bg-[#071914] text-[#D6B975] font-mono text-xs font-bold grid place-items-center">
                        {p.avatarInitials}
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-[#52615B] group-hover:text-[#103D30] transition-colors" />
                    </div>
                    <strong className="block font-display text-lg text-[#071914] mt-3.5">
                      {p.name}
                    </strong>
                    <span className="block text-[11px] text-[#52615B]">
                      {p.role} · {p.city}
                    </span>
                    <p className="text-xs text-[#52615B] mt-3 leading-relaxed">
                      {p.challenge}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E2DDD0] flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[#103D30] font-semibold">
                      {formatInr(p.premium)}/mo
                    </span>
                    <span className="text-[#52615B]">{p.cap}% cap</span>
                  </div>
                </Link>
              </StaggeredReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Illustrative Insurer Business Value + Guided Judge Experience */}
      <section id="insurer" className="py-20 sm:py-24 bg-[#071914] text-[#F5F2E9]">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#D6B975] font-semibold">
              <Building2 className="w-3.5 h-3.5" />
              04 · Insurer Intelligence (Synthetic)
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] leading-tight">
              Proactive lapse prevention before the grace period begins.
            </h2>
            <p className="text-sm sm:text-base text-[#B8D0C4] leading-relaxed">
              In our transparent 15-profile synthetic cohort simulation,
              Adaptive preparation reaches{" "}
              <strong className="text-[#92E6BC]">
                {insurerPreview.adaptiveReadyRatePct}% readiness
              </strong>{" "}
              versus{" "}
              <strong className="text-[#F5F2E9]">
                {insurerPreview.fixedReadyRatePct}%
              </strong>{" "}
              under fixed weekly saving—while surfacing early-warning servicing
              queues weeks ahead.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/workspace?tab=insurer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#D6B975] hover:bg-[#c8aa63] px-5 py-3 text-xs font-bold text-[#071914] transition-colors"
              >
                Open Insurer Intelligence Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/workspace?judge=1"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/6 hover:bg-white/12 px-5 py-3 text-xs font-semibold text-[#F5F2E9] transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current text-[#D6B975]" />
                Start 2-Minute Judge Walkthrough
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            {[
              {
                label: "Synthetic Adaptive Readiness",
                val: `${insurerPreview.adaptiveReadyRatePct}%`,
                sub: `${insurerPreview.adaptiveReadyCount} of ${insurerPreview.totalPolicies} profiles ready`,
                accent: "text-[#92E6BC]",
              },
              {
                label: "Simulated Lift vs. Fixed",
                val: `+${insurerPreview.simulatedLiftPp} pp`,
                sub: "Under identical affordability caps",
                accent: "text-[#D6B975]",
              },
              {
                label: "Illustrative Pilot Model",
                val: "₹36 L",
                sub: "Concept Note §08 (10k policies, +5pp)",
                accent: "text-[#F5F2E9]",
              },
              {
                label: "Zero Financial Risk",
                val: "100%",
                sub: "No auto-debits, loans, or policy changes",
                accent: "text-[#92E6BC]",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-[#0C261E] p-5"
              >
                <span className="text-[11px] text-[#8FB2A3] block">
                  {stat.label}
                </span>
                <strong
                  className={cn(
                    "font-mono text-3xl font-bold block mt-2 tabular-nums",
                    stat.accent
                  )}
                >
                  {stat.val}
                </strong>
                <span className="text-[11px] text-[#8FB2A3] mt-1 block">
                  {stat.sub}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Premium Footer */}
      <footer className="bg-[#05120E] text-[#8FB2A3] py-12 border-t border-white/8">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <Jeevan360Wordmark variant="dark" showTagline size="sm" />
            <p className="text-xs leading-relaxed pt-2">
              <strong className="text-[#F5F2E9]">
                Independent student prototype for SBI Life IdeationX 3.0.
              </strong>{" "}
              Not an official SBI Life product or endorsement. All financial,
              policy, and cohort figures are synthetic simulations. No real
              transactions, automatic deductions, micro-loans, or guaranteed
              insurance coverage are implemented.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#92E6BC]">
              <ShieldCheck className="w-4 h-4" />
              Supabase RLS + APE 2.1
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#D6B975]">
              <CheckCircle2 className="w-4 h-4" />
              Jeevan360 Signature V5
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
