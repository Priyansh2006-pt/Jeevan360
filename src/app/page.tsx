"use client";

import React from "react";
import { AppShell } from "@/components/workspace/app-shell";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { OverviewTab } from "@/components/dashboard/overview-tab";
import { PlannerTab } from "@/components/planner/planner-tab";
import { RecoveryLabTab } from "@/components/recovery/recovery-lab-tab";
import { ActivityTab } from "@/components/activity/activity-tab";
import { InsurerDashboardTab } from "@/components/insurer/insurer-dashboard-tab";
import { SmartNudgeDrawer } from "@/components/nudges/nudge-drawer";
import { JudgeWalkthrough } from "@/components/judge/judge-walkthrough";

export default function HomePage() {
  const { activeTab } = useWorkspace();

  return (
    <AppShell>
      {activeTab === "dashboard" && <OverviewTab />}
      {activeTab === "planner" && <PlannerTab />}
      {activeTab === "recovery" && <RecoveryLabTab />}
      {activeTab === "activity" && <ActivityTab />}
      {activeTab === "insurer" && <InsurerDashboardTab />}
      <SmartNudgeDrawer />
      <JudgeWalkthrough />
    </AppShell>
  );
}
