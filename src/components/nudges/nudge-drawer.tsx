"use client";

import React from "react";
import {
  AlertTriangle,
  Bell,
  Calendar,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  useWorkspace,
  useWorkspaceUi,
} from "@/components/workspace/workspace-context";
import { BHARAT_COPY } from "@/lib/i18n/bharat";
import { PERSONA_PROFILES } from "@/lib/ape/personas";
import { formatInr, formatShortDate } from "@/lib/format";

export function SmartNudgeDrawer() {
  const { nudgeOpen, setNudgeOpen, lang, setActiveTab } = useWorkspaceUi();
  const { cycle, plan, activeShock } = useWorkspace();

  if (!nudgeOpen) return null;

  const t = BHARAT_COPY[lang];
  const persona =
    cycle.personaKey in PERSONA_PROFILES
      ? PERSONA_PROFILES[cycle.personaKey as keyof typeof PERSONA_PROFILES]
      : PERSONA_PROFILES.rahul;

  const firstName = (lang === "hi" ? persona.nameHi : persona.name).split(" ")[0];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label="Smart Nudge Centre"
    >
      <div className="w-full max-w-md bg-[var(--ivory)] h-full shadow-2xl border-l border-[var(--line)] flex flex-col">
        {/* Drawer Header */}
        <div className="bg-[var(--obsidian)] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-[#d4af5e]" />
            <div>
              <strong className="block text-sm">{t.nudgesTitle}</strong>
              <span className="text-[10px] text-[#9ec0b1]">
                Simulated previews only · No real messages sent
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNudgeOpen(false)}
            className="h-8 w-8 rounded-lg hover:bg-white/10 grid place-items-center text-white cursor-pointer"
            aria-label="Close Smart Nudge Centre"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nudges Feed */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* WhatsApp Preview Card */}
          <div className="rounded-2xl border border-[#c6decb] bg-[#e9f4ec] p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#0f5c45]">
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" />
                WhatsApp Nudge Preview (Simulated)
              </span>
              <span className="font-mono text-[10px] opacity-75">Just now</span>
            </div>
            <div className="rounded-xl bg-white p-3.5 text-xs text-[var(--ink)] shadow-2xs space-y-1.5 leading-relaxed">
              <strong className="text-[#0f5c45] block">Jeevan360 Assistant</strong>
              {lang === "hi" ? (
                <p>
                  नमस्ते {firstName}! इस सप्ताह (सप्ताह {Math.min(plan.start + 1, plan.totalWeeks)})
                  के लिए आपका सुरक्षित बचत सुझाव{" "}
                  <strong>{formatInr(plan.nextSuggested)}</strong> है। घर के जरूरी
                  खर्च पहले सुरक्षित हैं—आप कभी भी ₹0 पर रोक सकते हैं।
                </p>
              ) : (
                <p>
                  Hi {firstName}! For Week{" "}
                  {Math.min(plan.start + 1, plan.totalWeeks)}, your essentials-safe
                  suggested set-aside is{" "}
                  <strong>{formatInr(plan.nextSuggested)}</strong> (limit{" "}
                  {formatInr(plan.maxCurrent)}). Pause at ₹0 anytime if money is
                  tight.
                </p>
              )}
              <span className="block text-[10px] text-[var(--muted)]">
                Reply 1 to record · Reply 0 to pause · Voluntary simulation
              </span>
            </div>
          </div>

          {/* Shortfall Warning Nudge */}
          {plan.gap > 0 && (
            <div className="rounded-2xl border border-[var(--amber-line)] bg-[var(--amber-bg)] p-4 text-xs text-[var(--amber)] space-y-1.5">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Early Shortfall Warning</span>
              </div>
              <p className="leading-relaxed">
                Projected gap of <strong>{formatInr(plan.gap)}</strong> before{" "}
                {formatShortDate(cycle.dueDate)}. Open the Recovery Lab to explore
                essentials-safe adjustments or authorised insurer servicing.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("recovery");
                  setNudgeOpen(false);
                }}
                className="font-bold underline cursor-pointer"
              >
                Open Recovery Lab →
              </button>
            </div>
          )}

          {/* Active Shock Alert */}
          {activeShock && (
            <div className="rounded-2xl border border-[var(--gold-line)] bg-[var(--gold-soft)] p-4 text-xs text-[var(--ink)] space-y-1">
              <div className="flex items-center gap-2 font-bold text-[var(--amber)]">
                <Sparkles className="w-4 h-4" />
                <span>Income Shock Simulation Active</span>
              </div>
              <p className="text-[var(--muted)]">{activeShock.label}</p>
            </div>
          )}

          {/* Deadline Reminder */}
          <div className="rounded-2xl border border-[var(--line)] bg-white p-4 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-[var(--ink)]">
              <Calendar className="w-4 h-4 text-[var(--green)]" />
              <span>Premium Deadline Reminder</span>
            </div>
            <p className="text-[var(--muted)] leading-relaxed">
              Target due date: <strong>{formatShortDate(cycle.dueDate)}</strong>
              {plan.daysUntilDue !== null
                ? ` (${plan.daysUntilDue} days remaining)`
                : ""}
              . Current simulated reserve: <strong>{formatInr(plan.actual)}</strong>{" "}
              of <strong>{formatInr(cycle.premium)}</strong>.
            </p>
          </div>

          {/* Weekly Suggestion */}
          <div className="rounded-2xl border border-[var(--line)] bg-white p-4 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-[var(--ink)]">
              <ShieldCheck className="w-4 h-4 text-[var(--green)]" />
              <span>Guardrail-Protected Weekly Suggestion</span>
            </div>
            <p className="text-[var(--muted)] leading-relaxed">
              {lang === "hi" ? plan.explanation.detailHi : plan.explanation.detail}
            </p>
          </div>
        </div>

        <div className="p-4 border-t border-[var(--line)] bg-white text-[11px] text-[var(--muted)]">
          Simulated notification centre for SBI Life IdeationX 3.0. No SMS, push,
          or WhatsApp APIs are connected.
        </div>
      </div>
    </div>
  );
}
