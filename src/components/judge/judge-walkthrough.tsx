"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles, X } from "lucide-react";
import { useWorkspace, type WorkspaceTab } from "@/components/workspace/workspace-context";
import { SHOCK_PRESETS } from "@/lib/ape/scenarios";
import { Button } from "@/components/ui/button";

interface JudgeStep {
  number: number;
  title: string;
  duration: string;
  tab: WorkspaceTab;
  narration: string;
  keyTakeaway: string;
  action?: "reset_rahul" | "trigger_shock" | "clear_shock";
}

const JUDGE_STEPS: JudgeStep[] = [
  {
    number: 1,
    title: "The Irregular-Income Problem",
    duration: "0:00 – 0:20",
    tab: "dashboard",
    action: "reset_rahul",
    narration:
      "Meet Rahul, a Pune delivery partner with a ₹600 illustrative monthly life policy. He can afford coverage overall, but rain or slow weeks make a sudden lump-sum due date hard to meet.",
    keyTakeaway:
      "Core Principle: We change how the customer prepares—never the premium amount, due date, or contract.",
  },
  {
    number: 2,
    title: "Adaptive Protection Engine 2.0",
    duration: "0:20 – 0:45",
    tab: "planner",
    action: "clear_shock",
    narration:
      "APE deducts essential household expenses and weekly buffer first, then caps voluntary set-asides at 30% of surplus. Strong weeks carry more; tight weeks drop gracefully.",
    keyTakeaway:
      "In Rahul's variable cycle, Adaptive reaches ₹600 (100% ready) while Fixed stalls at ₹420 (+₹180 advantage).",
  },
  {
    number: 3,
    title: "Unexpected Income Shock",
    duration: "0:45 – 1:10",
    tab: "recovery",
    action: "trigger_shock",
    narration:
      "Now watch what happens if a 40% monsoon slowdown hits mid-cycle. APE immediately lowers recommendations to protect food & rent and raises an early shortfall alert.",
    keyTakeaway:
      "Zero forced deductions. Zero micro-loans. Zero coercion—essentials always come first.",
  },
  {
    number: 4,
    title: "Affordable Recovery Options",
    duration: "1:10 – 1:30",
    tab: "recovery",
    narration:
      "Instead of letting a lapse happen silently, the Recovery Lab calculates transparent, guardrail-safe options—like optional peak shifts or early authorised SBI Life servicing.",
    keyTakeaway:
      "Actionable early warning before the due date instead of reactive post-lapse reminders.",
  },
  {
    number: 5,
    title: "Bharat Mode & Smart Nudges",
    duration: "1:30 – 1:45",
    tab: "dashboard",
    action: "clear_shock",
    narration:
      "Built for real India: instant English/Hindi Bharat Mode, 5 realistic gig & small-business personas, and simulated WhatsApp-style weekly nudges.",
    keyTakeaway:
      "Accessible, zero-jargon UX designed for mobile-first irregular earners.",
  },
  {
    number: 6,
    title: "Insurer Intelligence & Business Value",
    duration: "1:45 – 2:00",
    tab: "insurer",
    narration:
      "For SBI Life stakeholders, aggregated readiness signals enable proactive servicing and illustrate how adaptive preparation can lift synthetic cohort readiness vs. conventional fixed saving.",
    keyTakeaway:
      "100% reproducible synthetic simulation—ready for a controlled SBI Life pilot.",
  },
];

export function JudgeWalkthrough() {
  const {
    judgeModeOpen,
    setJudgeModeOpen,
    setActiveTab,
    selectPersona,
    setActiveShock,
  } = useWorkspace();
  const [stepIdx, setStepIdx] = useState(0);

  const step = JUDGE_STEPS[stepIdx];

  useEffect(() => {
    if (!judgeModeOpen) return;
    setActiveTab(step.tab);
    if (step.action === "reset_rahul") {
      void selectPersona("rahul");
    } else if (step.action === "trigger_shock") {
      setActiveShock(SHOCK_PRESETS.earnings_drop_40);
    } else if (step.action === "clear_shock") {
      setActiveShock(null);
    }
  }, [judgeModeOpen, step, setActiveTab, selectPersona, setActiveShock]);

  if (!judgeModeOpen) return null;

  return (
    <div
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl rounded-2xl border border-[#d4af5e]/45 bg-[var(--obsidian)] text-white p-5 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.65)]"
      role="region"
      aria-label="2-Minute Hackathon Judge Walkthrough"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[1.5px] text-[#d4af5e]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            Judge Demo · Step {step.number} of {JUDGE_STEPS.length} ({step.duration})
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setActiveShock(null);
            setJudgeModeOpen(false);
          }}
          className="h-7 w-7 rounded-lg hover:bg-white/10 grid place-items-center text-white cursor-pointer"
          aria-label="Exit Judge Demo"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <h3 className="text-lg font-bold mt-1.5">{step.title}</h3>
      <p className="text-xs sm:text-sm text-[#c8ded3] mt-1 leading-relaxed">
        {step.narration}
      </p>

      <div className="mt-3 rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2 text-xs text-[#f4dfb0] flex items-start gap-2">
        <CheckCircle2 className="w-4 h-4 text-[#d4af5e] shrink-0 mt-0.5" />
        <span>{step.keyTakeaway}</span>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {JUDGE_STEPS.map((s, idx) => (
            <button
              key={s.number}
              type="button"
              onClick={() => setStepIdx(idx)}
              aria-label={`Go to step ${s.number}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === stepIdx ? "w-7 bg-[#d4af5e]" : "w-2 bg-white/25"
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="bg-white/10 hover:bg-white/15 text-white border-white/20 rounded-lg"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </Button>
          {stepIdx < JUDGE_STEPS.length - 1 ? (
            <Button
              type="button"
              size="sm"
              onClick={() => setStepIdx((i) => i + 1)}
              className="bg-[#d4af5e] hover:bg-[#c59e4c] text-[#091e18] border-0 font-bold rounded-lg"
            >
              Next
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setActiveShock(null);
                setJudgeModeOpen(false);
              }}
              className="bg-[#a8e4c0] hover:bg-[#90d8ad] text-[#091e18] border-0 font-bold rounded-lg"
            >
              Finish Demo
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
