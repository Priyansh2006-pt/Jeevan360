"use client";

import React from "react";
import Link from "next/link";
import {
  Bell,
  Building2,
  Cloud,
  FlaskConical,
  Languages,
  Laptop,
  LayoutGrid,
  ListChecks,
  LogIn,
  LogOut,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Jeevan360Wordmark } from "@/components/brand/jeevan360-logo";
import { useWorkspace, type WorkspaceTab } from "./workspace-context";
import { BHARAT_COPY } from "@/lib/i18n/bharat";
import { PERSONA_PROFILES } from "@/lib/ape/personas";
import { formatInr } from "@/lib/format";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeTab,
    setActiveTab,
    lang,
    setLang,
    setNudgeOpen,
    setJudgeModeOpen,
    mode,
    syncStatus,
    syncError,
    retryCloudSync,
    user,
    signOut,
    cycle,
    plan,
  } = useWorkspace();

  const t = BHARAT_COPY[lang];
  const persona =
    cycle.personaKey in PERSONA_PROFILES
      ? PERSONA_PROFILES[cycle.personaKey as keyof typeof PERSONA_PROFILES]
      : PERSONA_PROFILES.rahul;

  const displayName =
    user?.name ?? (lang === "hi" ? persona.nameHi : persona.name);
  const displayRole =
    user?.roleLabel ??
    (lang === "hi" ? persona.roleHi : `${persona.role} · ${persona.city}`);
  const initial = displayName.charAt(0).toUpperCase();
  const nudgeCount = (plan.gap > 0 ? 1 : 0) + (!plan.complete ? 2 : 1);

  const navItems: {
    id: WorkspaceTab;
    label: string;
    shortLabel: string;
    sublabel: string;
    icon: React.ComponentType<{ className?: string }>;
    section: "customer" | "enterprise";
  }[] = [
    {
      id: "dashboard",
      label: t.navOverview,
      shortLabel: lang === "hi" ? "सारांश" : "Overview",
      sublabel: t.navOverviewSub,
      icon: LayoutGrid,
      section: "customer",
    },
    {
      id: "planner",
      label: t.navPlanner,
      shortLabel: lang === "hi" ? "योजना" : "Plan",
      sublabel: t.navPlannerSub,
      icon: Wallet,
      section: "customer",
    },
    {
      id: "recovery",
      label: t.navRecovery,
      shortLabel: lang === "hi" ? "लैब" : "Recovery",
      sublabel: t.navRecoverySub,
      icon: ShieldAlert,
      section: "customer",
    },
    {
      id: "activity",
      label: t.navActivity,
      shortLabel: lang === "hi" ? "इतिहास" : "Activity",
      sublabel: t.navActivitySub,
      icon: ListChecks,
      section: "customer",
    },
    {
      id: "insurer",
      label: t.navInsurer,
      shortLabel: lang === "hi" ? "बीमा" : "Insurer",
      sublabel: t.navInsurerSub,
      icon: Building2,
      section: "enterprise",
    },
    {
      id: "impact",
      label: t.navImpact,
      shortLabel: lang === "hi" ? "प्रभाव" : "Impact",
      sublabel: t.navImpactSub,
      icon: FlaskConical,
      section: "enterprise",
    },
  ];

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-[256px_minmax(0,1fr)] lg:grid-cols-[272px_minmax(0,1fr)] bg-[#F5F2E9]">
      {/* Desktop Obsidian Sidebar */}
      <aside className="hidden md:flex bg-[#071914] text-[#F5F2E9] px-5 py-6 flex-col gap-6 sticky top-0 h-screen border-r border-white/8">
        <Link href="/" aria-label="Jeevan360 Landing Page">
          <Jeevan360Wordmark variant="dark" showTagline size="md" />
        </Link>

        {/* Navigation */}
        <div className="space-y-5">
          <div>
            <div className="text-[#7EA596] font-mono font-semibold text-[10px] tracking-[0.16em] uppercase px-2.5 mb-2">
              Customer Workspace
            </div>
            <nav
              className="grid gap-1"
              aria-label="Workspace navigation"
              role="tablist"
            >
              {navItems
                .filter((n) => n.section === "customer")
                .map(({ id, label, sublabel, icon: Icon }) => {
                  const selected = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveTab(id)}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer",
                        selected
                          ? "bg-[#103D30] text-[#F5F2E9]"
                          : "text-[#B6CFC3] hover:bg-white/5 hover:text-white"
                      )}
                    >
                      {selected && (
                        <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[#D6B975]" />
                      )}
                      <Icon
                        className={cn(
                          "w-[17px] h-[17px] shrink-0",
                          selected ? "text-[#D6B975]" : "text-[#7EA596]"
                        )}
                      />
                      <div className="min-w-0">
                        <span className="block text-[13px] font-semibold leading-tight">
                          {label}
                        </span>
                        <span className="block text-[10px] text-[#7EA596] mt-0.5 truncate">
                          {sublabel}
                        </span>
                      </div>
                    </button>
                  );
                })}
            </nav>
          </div>

          <div className="pt-3 border-t border-white/8">
            <div className="text-[#7EA596] font-mono font-semibold text-[10px] tracking-[0.16em] uppercase px-2.5 mb-2">
              Enterprise View
            </div>
            <div className="grid gap-1">
            {navItems
              .filter((n) => n.section === "enterprise")
              .map(({ id, label, sublabel, icon: Icon }) => {
                const selected = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(id)}
                    className={cn(
                      "w-full group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer",
                      selected
                        ? "bg-[#103D30] text-[#F5F2E9]"
                        : "text-[#B6CFC3] hover:bg-white/5 hover:text-white"
                    )}
                  >
                    {selected && (
                      <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[#D6B975]" />
                    )}
                    <Icon
                      className={cn(
                        "w-[17px] h-[17px] shrink-0",
                        selected ? "text-[#D6B975]" : "text-[#7EA596]"
                      )}
                    />
                    <div className="min-w-0">
                      <span className="block text-[13px] font-semibold leading-tight">
                        {label}
                      </span>
                      <span className="block text-[10px] text-[#7EA596] mt-0.5 truncate">
                        {sublabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Sidebar Reserve Mini-Meter */}
        <div className="rounded-xl border border-white/10 bg-[#0C261E] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#9EC0B1] font-medium">Cycle reserve</span>
            <span className="font-mono font-semibold text-[#D6B975] tabular-nums">
              {Math.round(plan.recordedReadinessPct)}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden flex">
            <div
              className="h-full bg-[#D6B975] transition-all duration-300"
              style={{ width: `${plan.recordedReadinessPct}%` }}
            />
            <div
              className="h-full bg-[#92E6BC]/45 transition-all duration-300"
              style={{
                width: `${Math.max(
                  0,
                  plan.projectedReadinessPct - plan.recordedReadinessPct
                )}%`,
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
            <span className="text-[#F5F2E9] font-semibold">
              {formatInr(plan.actual)}
            </span>
            <span className="text-[#7EA596]">of {formatInr(cycle.premium)}</span>
          </div>
        </div>

        {/* Keynote Judge Mode CTA + Status */}
        <div className="mt-auto space-y-3 border-t border-white/10 pt-4 text-[11px] text-[#9EBFB0]">
          <button
            type="button"
            onClick={() => setJudgeModeOpen(true)}
            className="w-full flex items-center justify-between rounded-xl border border-[#D6B975]/35 bg-[#D6B975]/12 hover:bg-[#D6B975]/20 px-3 py-2.5 text-xs font-semibold text-[#F4DFB0] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Play className="w-3.5 h-3.5 fill-current text-[#D6B975]" />
              {t.judgeModeBtn}
            </span>
            <Sparkles className="w-3.5 h-3.5 text-[#D6B975]" />
          </button>

          <div className="flex items-center gap-1.5 text-[#F5F2E9] font-semibold">
            {mode === "cloud" ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-[#92E6BC]" />
                <span>Supabase Cloud Sync</span>
              </>
            ) : (
              <>
                <Laptop className="w-3.5 h-3.5 text-[#92E6BC]" />
                <span>Interactive Demo Mode</span>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <div className="md:hidden sticky top-0 z-30 bg-[#071914] text-[#F5F2E9] px-4 h-14 flex items-center justify-between border-b border-white/10">
          <Link href="/" aria-label="Jeevan360 Home">
            <Jeevan360Wordmark variant="dark" size="sm" />
          </Link>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
              className="rounded-lg border border-white/15 bg-white/6 px-2.5 py-1.5 text-[11px] font-semibold text-[#F5F2E9] cursor-pointer"
            >
              {lang === "en" ? "हिन्दी" : "EN"}
            </button>
            <button
              type="button"
              onClick={() => setJudgeModeOpen(true)}
              aria-label="Launch Judge Keynote"
              className="h-8 w-8 rounded-lg border border-[#D6B975]/35 bg-[#D6B975]/15 grid place-items-center text-[#D6B975] cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
            </button>
            <button
              type="button"
              onClick={() => setNudgeOpen(true)}
              aria-label="Open Smart Nudge Centre"
              className="relative h-8 w-8 rounded-lg border border-white/15 bg-white/6 grid place-items-center text-[#F5F2E9] cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span className="absolute -top-1 -right-1 h-4 min-w-[16px] rounded-full bg-[#D6B975] text-[#071914] font-mono text-[9px] font-bold grid place-items-center px-1">
                {nudgeCount}
              </span>
            </button>
          </div>
        </div>

        <main className="min-w-0 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 pb-24 md:pb-10">
          {/* Desktop Top Header */}
          <header className="hidden md:flex items-center justify-between gap-3 py-4 border-b border-[#E2DDD0] mb-6">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#52615B]">
                SBI Life IdeationX 3.0
              </span>
              {syncStatus === "error" && syncError && (
                <button
                  type="button"
                  onClick={() => void retryCloudSync()}
                  className="inline-flex items-center gap-1 rounded-full bg-[#FDF2EF] border border-[#F2CFC6] px-2.5 py-0.5 text-[11px] font-semibold text-[#9F3C28] cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Sync error · Retry
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setLang(lang === "en" ? "hi" : "en")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] hover:bg-white px-3 py-2 text-xs font-semibold text-[#071914] transition-colors cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5 text-[#103D30]" />
                <span>{lang === "en" ? "हिन्दी" : "English"}</span>
              </button>

              <button
                type="button"
                onClick={() => setNudgeOpen(true)}
                aria-label="Open Smart Nudge Centre"
                className="relative inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] hover:bg-white text-[#071914] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] rounded-full bg-[#D6B975] text-[#071914] font-mono text-[10px] font-bold grid place-items-center px-1">
                  {nudgeCount}
                </span>
              </button>

              <div className="flex items-center gap-2.5 rounded-full border border-[#E2DDD0] bg-[#FBF9F4] pl-1.5 pr-3.5 py-1">
                <div className="h-7 w-7 rounded-full bg-[#071914] text-[#D6B975] font-mono font-bold text-xs grid place-items-center shrink-0">
                  {initial}
                </div>
                <div className="leading-tight">
                  <strong className="block text-xs text-[#071914]">
                    {displayName}
                  </strong>
                  <small className="block text-[10px] text-[#52615B]">
                    {displayRole}
                  </small>
                </div>
              </div>

              {user ? (
                <button
                  type="button"
                  onClick={signOut}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-2 text-xs font-semibold text-[#071914] hover:bg-white cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#071914] hover:bg-[#103D30] px-3.5 py-2 text-xs font-semibold text-[#F5F2E9] transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#D6B975]" />
                  <span>Sign in</span>
                </Link>
              )}
            </div>
          </header>

          <div className="pt-4 md:pt-0">{children}</div>

          <footer className="mt-10 pt-4 border-t border-[#E2DDD0] text-[11px] text-[#52615B] leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="m-0">
              <strong className="text-[#071914]">{t.disclaimerLead}</strong>{" "}
              {t.disclaimerBody}
            </p>
            <span className="font-mono text-[10px] shrink-0">
              Jeevan360 · SBI Life IdeationX 3.0
            </span>
          </footer>
        </main>
      </div>

      {/* Dedicated Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#071914]/98 border-t border-white/10 px-1.5 pt-2 pb-safe grid grid-cols-6 gap-0.5"
      >
        {navItems.map(({ id, shortLabel, icon: Icon }) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={selected ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 px-0.5 text-[9.5px] font-semibold transition-colors cursor-pointer",
                selected ? "text-[#D6B975] bg-[#103D30]" : "text-[#90B3A5]"
              )}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full">{shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
