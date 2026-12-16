"use client";

import React, { Suspense, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/workspace/app-shell";
import {
  useWorkspace,
  useWorkspaceUi,
  type WorkspaceTab,
} from "@/components/workspace/workspace-context";
import { OverviewTab } from "@/components/dashboard/overview-tab";
import { PERSONA_PROFILES } from "@/lib/ape/personas";
import type { PersonaKey } from "@/lib/ape/types";

function TabSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading workspace view">
      <div className="h-36 rounded-3xl bg-[#EAE5D9]/80 border border-[#E2DDD0] animate-pulse" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="h-64 rounded-2xl bg-[#EAE5D9]/70 border border-[#E2DDD0] animate-pulse" />
        <div className="h-64 rounded-2xl bg-[#EAE5D9]/70 border border-[#E2DDD0] animate-pulse" />
      </div>
    </div>
  );
}

const PlannerTab = dynamic(
  () => import("@/components/planner/planner-tab").then((m) => m.PlannerTab),
  { ssr: false, loading: TabSkeleton }
);

const RecoveryLabTab = dynamic(
  () =>
    import("@/components/recovery/recovery-lab-tab").then(
      (m) => m.RecoveryLabTab
    ),
  { ssr: false, loading: TabSkeleton }
);

const ActivityTab = dynamic(
  () => import("@/components/activity/activity-tab").then((m) => m.ActivityTab),
  { ssr: false, loading: TabSkeleton }
);

const InsurerDashboardTab = dynamic(
  () =>
    import("@/components/insurer/insurer-dashboard-tab").then(
      (m) => m.InsurerDashboardTab
    ),
  { ssr: false, loading: TabSkeleton }
);

const ImpactLabTab = dynamic(
  () => import("@/components/impact/impact-lab-tab").then((m) => m.ImpactLabTab),
  { ssr: false, loading: TabSkeleton }
);

const SmartNudgeDrawer = dynamic(
  () =>
    import("@/components/nudges/nudge-drawer").then((m) => m.SmartNudgeDrawer),
  { ssr: false }
);

const JudgeWalkthrough = dynamic(
  () =>
    import("@/components/judge/judge-walkthrough").then(
      (m) => m.JudgeWalkthrough
    ),
  { ssr: false }
);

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
  const { activeTab, setActiveTab, nudgeOpen, judgeModeOpen, setJudgeModeOpen } =
    useWorkspaceUi();
  const { selectPersona } = useWorkspace();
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

  // Desktop-only idle prefetch of common customer tabs (never preloads heavy labs on mobile)
  useEffect(() => {
    if (typeof window === "undefined" || window.innerWidth < 1024) return;
    const prefetch = () => {
      void import("@/components/planner/planner-tab");
      void import("@/components/recovery/recovery-lab-tab");
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(prefetch, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(prefetch, 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AppShell>
      <div>
        {activeTab === "dashboard" && <OverviewTab />}
        {activeTab === "planner" && <PlannerTab />}
        {activeTab === "recovery" && <RecoveryLabTab />}
        {activeTab === "activity" && <ActivityTab />}
        {activeTab === "insurer" && <InsurerDashboardTab />}
        {activeTab === "impact" && <ImpactLabTab />}
      </div>
      {nudgeOpen && <SmartNudgeDrawer />}
      {judgeModeOpen && <JudgeWalkthrough />}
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
