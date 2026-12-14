"use client";

import React from "react";
import Link from "next/link";
import {
  Cloud,
  Laptop,
  LayoutGrid,
  ListChecks,
  LogIn,
  LogOut,
  Sparkles,
  Wallet,
} from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { useWorkspace, type WorkspaceTab } from "./workspace-context";
import { SCENARIO_PRESETS } from "@/lib/ape/scenarios";
import { formatInr } from "@/lib/format";
import { cn } from "@/lib/utils";

const NAV_ITEMS: {
  id: WorkspaceTab;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "dashboard",
    label: "Overview",
    sublabel: "Readiness & next step",
    icon: LayoutGrid,
  },
  {
    id: "planner",
    label: "Income & plan",
    sublabel: "APE & shock simulator",
    icon: Wallet,
  },
  {
    id: "activity",
    label: "Activity",
    sublabel: "Ledger, undo & CSV",
    icon: ListChecks,
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeTab,
    setActiveTab,
    mode,
    user,
    signOut,
    cycle,
    plan,
  } = useWorkspace();

  const displayName = user?.name ?? "Rahul Kumar";
  const displayRole = user?.roleLabel ?? "Fictional delivery partner";
  const initial = displayName.charAt(0).toUpperCase();
  const scenarioLabel =
    cycle.scenario in SCENARIO_PRESETS
      ? SCENARIO_PRESETS[cycle.scenario as keyof typeof SCENARIO_PRESETS].label
      : "Custom scenario";

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-[248px_minmax(0,1fr)] lg:grid-cols-[264px_minmax(0,1fr)]">
      {/* Sidebar */}
      <aside className="bg-gradient-to-b from-[#0d2921] via-[#103229] to-[#133b30] text-white px-4 py-4 md:px-5 md:py-6 flex flex-col gap-5 md:gap-7 md:sticky md:top-0 md:h-screen border-r border-white/5">
        <BrandLogo />

        {/* Navigation */}
        <div>
          <div className="hidden md:block text-[#8fb4a4] font-bold text-[10px] tracking-[1.6px] uppercase px-2.5 mb-2.5">
            Customer Workspace
          </div>
          <nav
            className="flex md:grid gap-1.5 overflow-x-auto pb-1 md:pb-0"
            aria-label="Workspace navigation"
            role="tablist"
          >
            {NAV_ITEMS.map(({ id, label, sublabel, icon: Icon }) => {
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
                      ? "bg-white/12 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                      : "text-[#bdd6c9] hover:bg-white/6 hover:text-white"
                  )}
                >
                  {selected && (
                    <span className="hidden md:block absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#a5e1bc]" />
                  )}
                  <Icon
                    className={cn(
                      "w-[18px] h-[18px] shrink-0 transition-colors",
                      selected ? "text-[#a5e1bc]" : "text-[#8fb4a4] group-hover:text-[#c8ded3]"
                    )}
                  />
                  <div className="min-w-0">
                    <span className="block text-[13px] font-semibold leading-tight">
                      {label}
                    </span>
                    <span className="hidden md:block text-[10px] text-[#8fb4a4] mt-0.5 truncate">
                      {sublabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Live Sidebar Reserve Mini-Widget (Desktop) */}
        <div className="hidden md:block rounded-xl border border-white/10 bg-white/[0.05] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#a6c7b7] font-medium">Cycle reserve</span>
            <span className="font-mono font-semibold text-[#a5e1bc] tabular-nums">
              {Math.round(plan.recordedReadinessPct)}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden flex">
            <div
              className="h-full bg-[#a5e1bc] transition-all duration-300"
              style={{ width: `${plan.recordedReadinessPct}%` }}
            />
            <div
              className="h-full bg-[#a5e1bc]/40 transition-all duration-300"
              style={{
                width: `${Math.max(0, plan.projectedReadinessPct - plan.recordedReadinessPct)}%`,
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
            <span className="text-white font-semibold">
              {formatInr(plan.actual)}
            </span>
            <span className="text-[#8fb4a4]">of {formatInr(cycle.premium)}</span>
          </div>
        </div>

        {/* Bottom Auth & IdeationX Badge */}
        <div className="hidden md:block mt-auto space-y-3 border-t border-white/10 pt-4 text-[11px] text-[#b4cfc2]">
          {!user && (
            <Link
              href="/login"
              className="flex items-center justify-between rounded-xl border border-[#a5e1bc]/25 bg-[#a5e1bc]/10 hover:bg-[#a5e1bc]/18 px-3 py-2.5 text-xs font-semibold text-[#d7f5e3] transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#a5e1bc]" />
                Sign in with Google
              </span>
              <LogIn className="w-3.5 h-3.5 text-[#a5e1bc]" />
            </Link>
          )}

          <div className="flex items-center gap-1.5 text-white font-semibold">
            {mode === "cloud" ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-[#a5e1bc]" />
                <span>Supabase Cloud Sync</span>
              </>
            ) : (
              <>
                <Laptop className="w-3.5 h-3.5 text-[#a5e1bc]" />
                <span>Interactive Demo Mode</span>
              </>
            )}
          </div>
          <p className="leading-relaxed text-[#95b8a8]">
            <strong className="text-white block mb-0.5">
              SBI Life IdeationX 3.0
            </strong>
            Independent student prototype. Not an official SBI Life product.
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-9 pb-10">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 py-4 border-b border-[var(--line)] mb-6">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-[var(--muted)]">
                  Life Insurance · Premium Readiness
                </span>
                <span className="hidden sm:inline-flex items-center rounded-full bg-[var(--light)] border border-[#cfe5d7] px-2.5 py-0.5 text-[10px] font-bold text-[var(--green)]">
                  {scenarioLabel}
                </span>
              </div>
              <div className="text-[10px] font-bold tracking-[1.5px] uppercase text-[var(--green)] mt-0.5">
                {mode === "cloud"
                  ? "Cloud synced workspace"
                  : "Interactive demonstration"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 rounded-full border border-[var(--line)] bg-white pl-1.5 pr-3.5 py-1 shadow-2xs">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#146a51] to-[#0f3e31] text-white font-bold text-xs grid place-items-center shrink-0">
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-[#eef5f0] transition-colors cursor-pointer"
                title="Sign out to Demo Mode"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--green)] hover:bg-[var(--green-hover)] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in</span>
              </Link>
            )}
          </div>
        </header>

        {children}

        <footer className="mt-8 pt-4 border-t border-[var(--line)] text-[11px] text-[var(--muted)] leading-relaxed">
          <strong className="text-[var(--ink)]">
            Concept demonstration only.
          </strong>{" "}
          No policy issuance, premium payment, automatic deduction, loan, or
          bank connection. All amounts are synthetic or entered by the
          demonstrator. Funding readiness does not establish or guarantee
          insurance coverage. Production deployment requires insurer, regulated
          banking partner, and regulatory compliance review.
        </footer>
      </main>
    </div>
  );
}
