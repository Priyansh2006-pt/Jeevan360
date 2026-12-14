"use client";

import React from "react";
import Link from "next/link";
import {
  Bell,
  Building2,
  Cloud,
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
import { BrandLogo } from "./brand-logo";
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

  const displayName = user?.name ?? (lang === "hi" ? persona.nameHi : persona.name);
  const displayRole =
    user?.roleLabel ?? (lang === "hi" ? persona.roleHi : `${persona.role} · ${persona.city}`);
  const initial = displayName.charAt(0).toUpperCase();

  const nudgeCount = (plan.gap > 0 ? 1 : 0) + (!plan.complete ? 2 : 1);

  const navItems: {
    id: WorkspaceTab;
    label: string;
    sublabel: string;
    icon: React.ComponentType<{ className?: string }>;
    section: "customer" | "enterprise";
  }[] = [
    {
      id: "dashboard",
      label: t.navOverview,
      sublabel: t.navOverviewSub,
      icon: LayoutGrid,
      section: "customer",
    },
    {
      id: "planner",
      label: t.navPlanner,
      sublabel: t.navPlannerSub,
      icon: Wallet,
      section: "customer",
    },
    {
      id: "recovery",
      label: t.navRecovery,
      sublabel: t.navRecoverySub,
      icon: ShieldAlert,
      section: "customer",
    },
    {
      id: "activity",
      label: t.navActivity,
      sublabel: t.navActivitySub,
      icon: ListChecks,
      section: "customer",
    },
    {
      id: "insurer",
      label: t.navInsurer,
      sublabel: t.navInsurerSub,
      icon: Building2,
      section: "enterprise",
    },
  ];

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-[256px_minmax(0,1fr)] lg:grid-cols-[272px_minmax(0,1fr)] bg-[var(--ivory)]">
      {/* Obsidian Green Sidebar */}
      <aside className="bg-[var(--obsidian)] text-white px-4 py-4 md:px-5 md:py-6 flex flex-col gap-5 md:gap-6 md:sticky md:top-0 md:h-screen border-r border-white/5">
        <BrandLogo />

        {/* Navigation */}
        <div className="space-y-4">
          <div>
            <div className="hidden md:block text-[#7ea596] font-bold text-[10px] tracking-[1.7px] uppercase px-2.5 mb-2">
              Customer Workspace
            </div>
            <nav
              className="flex md:grid gap-1 overflow-x-auto pb-1 md:pb-0"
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
                        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all whitespace-nowrap cursor-pointer",
                        selected
                          ? "bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                          : "text-[#b6cfc3] hover:bg-white/5 hover:text-white"
                      )}
                    >
                      {selected && (
                        <span className="hidden md:block absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[#d4af5e]" />
                      )}
                      <Icon
                        className={cn(
                          "w-[17px] h-[17px] shrink-0 transition-colors",
                          selected
                            ? "text-[#d4af5e]"
                            : "text-[#7ea596] group-hover:text-[#c8ded3]"
                        )}
                      />
                      <div className="min-w-0">
                        <span className="block text-[13px] font-semibold leading-tight">
                          {label}
                        </span>
                        <span className="hidden md:block text-[10px] text-[#7ea596] mt-0.5 truncate">
                          {sublabel}
                        </span>
                      </div>
                    </button>
                  );
                })}
            </nav>
          </div>

          {/* Enterprise / Insurer View */}
          <div className="hidden md:block pt-2 border-t border-white/8">
            <div className="text-[#7ea596] font-bold text-[10px] tracking-[1.7px] uppercase px-2.5 mb-2">
              Enterprise View
            </div>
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
                      "w-full group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all cursor-pointer",
                      selected
                        ? "bg-white/10 text-white"
                        : "text-[#b6cfc3] hover:bg-white/5 hover:text-white"
                    )}
                  >
                    {selected && (
                      <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[#d4af5e]" />
                    )}
                    <Icon
                      className={cn(
                        "w-[17px] h-[17px] shrink-0",
                        selected ? "text-[#d4af5e]" : "text-[#7ea596]"
                      )}
                    />
                    <div className="min-w-0">
                      <span className="block text-[13px] font-semibold leading-tight">
                        {label}
                      </span>
                      <span className="block text-[10px] text-[#7ea596] mt-0.5 truncate">
                        {sublabel}
                      </span>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>

        {/* Live Sidebar Reserve Mini-Meter */}
        <div className="hidden md:block rounded-xl border border-white/10 bg-white/[0.04] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#9ec0b1] font-medium">Cycle reserve</span>
            <span className="font-mono font-semibold text-[#d4af5e] tabular-nums">
              {Math.round(plan.recordedReadinessPct)}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden flex">
            <div
              className="h-full bg-[#d4af5e] transition-all duration-300"
              style={{ width: `${plan.recordedReadinessPct}%` }}
            />
            <div
              className="h-full bg-[#a8e4c0]/45 transition-all duration-300"
              style={{
                width: `${Math.max(
                  0,
                  plan.projectedReadinessPct - plan.recordedReadinessPct
                )}%`,
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
            <span className="text-white font-semibold">
              {formatInr(plan.actual)}
            </span>
            <span className="text-[#7ea596]">of {formatInr(cycle.premium)}</span>
          </div>
        </div>

        {/* 2-Min Judge Mode CTA + Status */}
        <div className="hidden md:block mt-auto space-y-3 border-t border-white/10 pt-4 text-[11px] text-[#9ebfb0]">
          <button
            type="button"
            onClick={() => setJudgeModeOpen(true)}
            className="w-full flex items-center justify-between rounded-xl border border-[#d4af5e]/35 bg-[#d4af5e]/12 hover:bg-[#d4af5e]/20 px-3 py-2.5 text-xs font-semibold text-[#f4dfb0] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Play className="w-3.5 h-3.5 fill-current text-[#d4af5e]" />
              {t.judgeModeBtn}
            </span>
            <Sparkles className="w-3.5 h-3.5 text-[#d4af5e]" />
          </button>

          <div className="flex items-center gap-1.5 text-white font-semibold">
            {mode === "cloud" ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-[#a8e4c0]" />
                <span>Supabase Cloud Sync</span>
              </>
            ) : (
              <>
                <Laptop className="w-3.5 h-3.5 text-[#a8e4c0]" />
                <span>Interactive Demo Mode</span>
              </>
            )}
          </div>
          <p className="leading-relaxed text-[10px] text-[#7ea596]">
            {t.disclaimerLead}
          </p>
        </div>
      </aside>

      {/* Main Editorial Ivory Workspace */}
      <main className="min-w-0 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-10">
        {/* Top Navigation Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 py-4 border-b border-[var(--line)] mb-6">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-semibold tracking-wide text-[var(--muted)]">
              SBI Life IdeationX 3.0
            </span>
            <span className="text-[var(--line)]">·</span>
            <button
              type="button"
              onClick={() => setActiveTab("insurer")}
              className="md:hidden text-[11px] font-semibold text-[var(--green)] underline cursor-pointer"
            >
              {t.navInsurer}
            </button>
            {syncStatus === "error" && syncError && (
              <button
                type="button"
                onClick={() => void retryCloudSync()}
                className="inline-flex items-center gap-1 rounded-full bg-[#fdf2ef] border border-[#f2cfc6] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--danger)] cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Sync error · Retry
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Bharat Mode EN / HI Switcher */}
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-white hover:bg-[#f3f0e8] px-3 py-2 text-xs font-semibold text-[var(--ink)] transition-colors cursor-pointer"
              title="Switch Bharat Mode language (English / Hindi)"
            >
              <Languages className="w-3.5 h-3.5 text-[var(--green)]" />
              <span>{lang === "en" ? "हिन्दी" : "English"}</span>
            </button>

            {/* Mobile Judge Mode button */}
            <button
              type="button"
              onClick={() => setJudgeModeOpen(true)}
              className="md:hidden inline-flex items-center gap-1.5 rounded-xl border border-[var(--gold-line)] bg-[var(--gold-soft)] px-2.5 py-2 text-xs font-semibold text-[var(--amber)] cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              Demo
            </button>

            {/* Smart Nudge Bell */}
            <button
              type="button"
              onClick={() => setNudgeOpen(true)}
              aria-label="Open Smart Nudge Centre"
              className="relative inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--line)] bg-white hover:bg-[#f3f0e8] text-[var(--ink)] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 h-4 min-w-[16px] rounded-full bg-[var(--gold)] text-white font-mono text-[10px] font-bold grid place-items-center px-1">
                {nudgeCount}
              </span>
            </button>

            {/* User / Persona Pill */}
            <div className="hidden sm:flex items-center gap-2.5 rounded-full border border-[var(--line)] bg-white pl-1.5 pr-3.5 py-1">
              <div className="h-7 w-7 rounded-full bg-[var(--obsidian)] text-[#d4af5e] font-bold text-xs grid place-items-center shrink-0">
                {initial}
              </div>
              <div className="leading-tight">
                <strong className="block text-xs text-[var(--ink)]">
                  {displayName}
                </strong>
                <small className="block text-[10px] text-[var(--muted)]">
                  {displayRole}
                </small>
              </div>
            </div>

            {user ? (
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-[#f3f0e8] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--obsidian)] hover:bg-[var(--obsidian-soft)] px-3.5 py-2 text-xs font-semibold text-white transition-colors"
              >
                <LogIn className="w-3.5 h-3.5 text-[#d4af5e]" />
                <span>Sign in</span>
              </Link>
            )}
          </div>
        </header>

        {children}

        <footer className="mt-10 pt-4 border-t border-[var(--line)] text-[11px] text-[var(--muted)] leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="m-0">
            <strong className="text-[var(--ink)]">{t.disclaimerLead}</strong>{" "}
            {t.disclaimerBody}
          </p>
          <span className="font-mono text-[10px] text-[var(--muted)] shrink-0">
            Jeevan360 V4.0 · APE Intelligence 2.0
          </span>
        </footer>
      </main>
    </div>
  );
}
