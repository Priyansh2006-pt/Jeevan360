"use client";

import React, { Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/workspace/app-shell";
import {
  useWorkspace,
  type WorkspaceTab,
} from "@/components/workspace/workspace-context";
import { OverviewTab } from "@/components/dashboard/overview-tab";
import { PlannerTab } from "@/components/planner/planner-tab";
import { RecoveryLabTab } from "@/components/recovery/recovery-lab-tab";
import { ActivityTab } from "@/components/activity/activity-tab";
import { InsurerDashboardTab } from "@/components/insurer/insurer-dashboard-tab";
import { ImpactLabTab } from "@/components/impact/impact-lab-tab";
import { SmartNudgeDrawer } from "@/components/nudges/nudge-drawer";
import { JudgeWalkthrough } from "@/components/judge/judge-walkthrough";
import { PageTransition } from "@/components/motion/primitives";
import { PERSONA_PROFILES } from "@/lib/ape/personas";
import type { PersonaKey } from "@/lib/ape/types";

const VALID_TABS: WorkspaceTab[] = [
  "dashboard",
  "planner",
  "recovery",
  "activity",
  "insurer",
  "impact",
];

function WorkspaceContent() {
  const searchParams = useSearchParams();
  const { activeTab, setActiveTab, selectPersona, setJudgeModeOpen } =
    useWorkspace();
  const appliedParamsRef = useRef(false);

  useEffect(() => {
    if (appliedParamsRef.current) return;
    appliedParamsRef.current = true;

    const tabParam = searchParams.get("tab") as WorkspaceTab | null;
    if (tabParam && VALID_TABS.includes(tabParam)) {
      setActiveTab(tabParam);
    }

    const personaParam = searchParams.get("persona");
    if (personaParam && personaParam in PERSONA_PROFILES) {
      void selectPersona(personaParam as Exclude<PersonaKey, "custom">);
    }

    if (searchParams.get("judge") === "1") {
      setJudgeModeOpen(true);
    }
  }, [searchParams, setActiveTab, selectPersona, setJudgeModeOpen]);

  return (
    <AppShell>
      <PageTransition transitionKey={activeTab}>
        {activeTab === "dashboard" && <OverviewTab />}
        {activeTab === "planner" && <PlannerTab />}
        {activeTab === "recovery" && <RecoveryLabTab />}
        {activeTab === "activity" && <ActivityTab />}
        {activeTab === "insurer" && <InsurerDashboardTab />}
        {activeTab === "impact" && <ImpactLabTab />}
      </PageTransition>
      <SmartNudgeDrawer />
      <JudgeWalkthrough />
    </AppShell>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F2E9]" />}>
      <WorkspaceContent />
    </Suspense>
  );
}
