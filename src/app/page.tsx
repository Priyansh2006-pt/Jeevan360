"use client";

import React from "react";
import { AppShell } from "@/components/workspace/app-shell";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { OverviewTab } from "@/components/dashboard/overview-tab";
import { PlannerTab } from "@/components/planner/planner-tab";
import { ActivityTab } from "@/components/activity/activity-tab";

export default function HomePage() {
  const { activeTab } = useWorkspace();

  return (
    <AppShell>
      {activeTab === "dashboard" && <OverviewTab />}
      {activeTab === "planner" && <PlannerTab />}
      {activeTab === "activity" && <ActivityTab />}
    </AppShell>
  );
}
