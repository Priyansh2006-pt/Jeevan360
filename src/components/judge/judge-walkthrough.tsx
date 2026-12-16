"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import {
  useWorkspace,
  useWorkspaceUi,
  type WorkspaceTab,
} from "@/components/workspace/workspace-context";
import { SHOCK_PRESETS } from "@/lib/ape/scenarios";
import { Button } from "@/components/ui/button";

interface JudgeStep {
  chapter: string;
  title: string;
  duration: string;
  tab: WorkspaceTab;
  narration: string;
  keyTakeaway: string;
  action?: "reset_rahul" | "trigger_shock" | "clear_shock";
}

const JUDGE_STEPS: JudgeStep[] = [
  {
    chapter: "01",
    title: "The Irregular-Income Problem",
    duration: "0:00 – 0:20",
    tab: "dashboard",
    action: "reset_rahul",
    narration:
      "Meet Rahul, a Pune delivery partner with an illustrative ₹600 monthly life policy. He can afford coverage overall, yet slow weeks before the due date put protection at risk.",
    keyTakeaway:
      "We change how the customer prepares for a premium—never the premium amount, due date, or insurance contract.",
  },
  {
    chapter: "02",
    title: "Adaptive Protection Engine",
    duration: "0:20 – 0:45",
    tab: "planner",
    action: "clear_shock",
    narration:
      "APE deducts essentials and weekly buffer first, caps voluntary set-asides at 30% of surplus, and spreads funding proportionally across eligible weeks before the due date.",
    keyTakeaway:
      "Adaptive reaches ₹600 (100% ready) vs. ₹420 on a Fixed plan (+₹180 adaptive advantage).",
  },
  {
    chapter: "03",
    title: "Unexpected Income Shock",
    duration: "0:45 – 1:10",
    tab: "recovery",
    action: "trigger_shock",
    narration:
      "Now a 40% monsoon slowdown hits mid-cycle. Watch the before-versus-after chart immediately adjust to protect essentials and flag an early shortfall warning.",
    keyTakeaway:
      "Zero forced deductions. Zero micro-loans. Zero coercion—essentials always come first.",
  },
  {
    chapter: "04",
    title: "Verified Recovery Plan",
    duration: "1:10 – 1:35",
    tab: "recovery",
    narration:
      "Recovery Lab accounts for existing weekly deficits, caps, and remaining deadline weeks—verifying every recovery recommendation mathematically or advising early authorised servicing.",
    keyTakeaway:
      "Proactive pre-due-date recovery instead of reactive post-lapse reminders.",
  },
  {
    chapter: "05",
    title: "Insurer Intelligence & Pilot Value",
    duration: "1:35 – 2:00",
    tab: "insurer",
    action: "clear_shock",
    narration:
      "For life insurance executives, aggregated readiness signals reveal early-warning cohorts and illustrate Adaptive vs. Catch-Up vs. Fixed funding lift using reproducible synthetic simulations.",
    keyTakeaway:
      "Isolated synthetic sandbox—your authenticated cloud data is never modified during this keynote.",
  },
];

export function JudgeWalkthrough() {
  const { judgeModeOpen, setJudgeModeOpen, setActiveTab } = useWorkspaceUi();
  const { selectPersona, setActiveShock } = useWorkspace();
  const [stepIdx, setStepIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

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

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore if browser blocks fullscreen
    }
  }

  if (!judgeModeOpen) return null;

  return (
    <div
      className="fixed bottom-16 md:bottom-5 left-3 right-3 z-50 mx-auto max-w-3xl rounded-2xl border border-[#D6B975]/45 bg-[#071914] text-[#F5F2E9] p-5 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.7)]"
      role="region"
      aria-label="Keynote Judge Presentation Mode"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-2xl font-bold text-[#D6B975] leading-none">
            {step.chapter}
          </span>
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-[#92E6BC]">
              <Sparkles className="w-3 h-3" />
              <span>
                Keynote Demo · {step.duration} · Isolated Sandbox
              </span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-semibold text-[#F5F2E9] mt-0.5">
              {step.title}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setStepIdx(0)}
            title="Restart walkthrough"
            aria-label="Restart walkthrough"
            className="h-8 w-8 rounded-lg hover:bg-white/10 grid place-items-center text-[#B8D0C4] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            title="Toggle fullscreen"
            aria-label="Toggle fullscreen"
            className="h-8 w-8 rounded-lg hover:bg-white/10 grid place-items-center text-[#B8D0C4] cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setJudgeModeOpen(false)}
            title="Exit Judge Mode"
            aria-label="Exit Judge Mode"
            className="h-8 w-8 rounded-lg hover:bg-white/10 grid place-items-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <p className="text-xs sm:text-sm text-[#C8DED3] mt-2.5 leading-relaxed">
        {step.narration}
      </p>

      <div className="mt-3 rounded-xl bg-white/[0.05] border border-white/10 px-3.5 py-2 text-xs text-[#F4DFB0] flex items-start gap-2">
        <CheckCircle2 className="w-4 h-4 text-[#D6B975] shrink-0 mt-0.5" />
        <span>{step.keyTakeaway}</span>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {JUDGE_STEPS.map((s, idx) => (
            <button
              key={s.chapter}
              type="button"
              onClick={() => setStepIdx(idx)}
              aria-label={`Chapter ${s.chapter}: ${s.title}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === stepIdx ? "w-8 bg-[#D6B975]" : "w-2 bg-white/25"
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
            className="bg-white/8 hover:bg-white/15 text-white border-white/15 rounded-lg"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Prev
          </Button>
          {stepIdx < JUDGE_STEPS.length - 1 ? (
            <Button
              type="button"
              size="sm"
              onClick={() => setStepIdx((i) => i + 1)}
              className="bg-[#D6B975] hover:bg-[#c8aa63] text-[#071914] border-0 font-bold rounded-lg"
            >
              Next
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() => setJudgeModeOpen(false)}
              className="bg-[#92E6BC] hover:bg-[#7bdba9] text-[#071914] border-0 font-bold rounded-lg"
            >
              Finish Keynote
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
