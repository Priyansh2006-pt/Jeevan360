"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  applyShockSimulation,
  clampInt,
  computeAdaptivePlan,
  validateContribution,
} from "@/lib/ape/engine";
import { createFreshCycle, SCENARIO_PRESETS } from "@/lib/ape/scenarios";
import type {
  ApeComputation,
  CycleState,
  ScenarioKey,
  ShockConfig,
} from "@/lib/ape/types";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const STORAGE_KEY = "jeevan360-v3-cycle";

export type WorkspaceTab = "dashboard" | "planner" | "activity";

interface AuthProfile {
  email: string;
  name: string;
  roleLabel: string;
}

interface WorkspaceContextValue {
  cycle: CycleState;
  plan: ApeComputation;
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  // Shock preview (non-destructive)
  activeShock: ShockConfig | null;
  shockedPlan: ApeComputation | null;
  setActiveShock: (shock: ShockConfig | null) => void;
  applyActiveShockToCycle: () => void;
  // Cycle mutations
  selectScenario: (scenario: Exclude<ScenarioKey, "custom">) => Promise<void>;
  updateAssumption: (
    field: "premium" | "opening" | "cap" | "buffer" | "dueDate",
    value: number | string
  ) => void;
  updateWeekRow: (weekIndex: number, col: 0 | 1, value: number) => void;
  recordWeek: (amount: number) => Promise<{ ok: boolean; message: string }>;
  undoLastWeek: () => Promise<{ ok: boolean; message: string }>;
  resetDemo: () => Promise<void>;
  // Status & auth
  mode: "demo" | "cloud";
  supabaseEnabled: boolean;
  user: AuthProfile | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
  refreshCloudCycle: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function loadValidatedLocalCycle(): CycleState {
  if (typeof window === "undefined") return createFreshCycle("variable");
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createFreshCycle("variable");
    const parsed = JSON.parse(raw) as Partial<CycleState>;
    const scenarioKey =
      parsed.scenario && parsed.scenario in SCENARIO_PRESETS
        ? (parsed.scenario as Exclude<ScenarioKey, "custom">)
        : "variable";

    if (
      !Array.isArray(parsed.rows) ||
      parsed.rows.length < 1 ||
      parsed.rows.length > 12 ||
      !Array.isArray(parsed.records) ||
      parsed.records.length > parsed.rows.length
    ) {
      return createFreshCycle("variable");
    }

    const state = createFreshCycle(scenarioKey);
    state.premium = clampInt(parsed.premium, 1);
    state.opening = clampInt(parsed.opening, 0);
    state.cap = clampInt(parsed.cap, 0, 100);
    state.buffer = clampInt(parsed.buffer, 0);
    if (typeof parsed.dueDate === "string") state.dueDate = parsed.dueDate;
    state.rows = parsed.rows.map((r) => [clampInt(r[0], 0), clampInt(r[1], 0)]);

    for (let i = 0; i < parsed.records.length; i++) {
      const rec = parsed.records[i];
      const check = validateContribution(state, rec?.contribution ?? -1);
      if (!rec || rec.week !== i + 1 || !check.valid) {
        return createFreshCycle("variable");
      }
      state.records.push({
        week: i + 1,
        income: state.rows[i][0],
        cost: state.rows[i][1],
        contribution: rec.contribution,
        recordedAt: rec.recordedAt,
      });
    }

    return state;
  } catch {
    return createFreshCycle("variable");
  }
}

function saveLocalCycle(state: CycleState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [cycle, setCycle] = useState<CycleState>(() => createFreshCycle("variable"));
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("dashboard");
  const [activeShock, setActiveShock] = useState<ShockConfig | null>(null);
  const [user, setUser] = useState<AuthProfile | null>(null);
  const [mode, setMode] = useState<"demo" | "cloud">("demo");
  const [isLoading, setIsLoading] = useState(true);

  const supabaseEnabled = isSupabaseConfigured();

  const refreshCloudCycle = useCallback(async () => {
    const res = await fetch("/api/cycles", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { cycle: CycleState };
      setCycle(json.cycle);
      setMode("cloud");
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    async function init() {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();
        if (mounted && authUser) {
          setUser({
            email: authUser.email ?? "",
            name:
              (authUser.user_metadata?.full_name as string | undefined) ||
              authUser.email?.split("@")[0] ||
              "Jeevan360 Member",
            roleLabel:
              (authUser.user_metadata?.occupation_label as string | undefined) ||
              "Cloud workspace",
          });
          await refreshCloudCycle();
          if (mounted) setIsLoading(false);
          return;
        }
      }

      if (mounted) {
        setCycle(loadValidatedLocalCycle());
        setMode("demo");
        setIsLoading(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, [refreshCloudCycle]);

  const plan = useMemo(() => computeAdaptivePlan(cycle), [cycle]);

  const shockedPlan = useMemo(() => {
    if (!activeShock) return null;
    const simulatedCycle = applyShockSimulation(cycle, activeShock);
    return computeAdaptivePlan(simulatedCycle);
  }, [cycle, activeShock]);

  const persistIfDemo = useCallback(
    (next: CycleState) => {
      if (mode === "demo") {
        saveLocalCycle(next);
      }
    },
    [mode]
  );

  const selectScenario = useCallback(
    async (scenario: Exclude<ScenarioKey, "custom">) => {
      setActiveShock(null);
      if (mode === "cloud") {
        const res = await fetch("/api/cycles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scenario }),
        });
        if (res.ok) {
          const json = (await res.json()) as { cycle: CycleState };
          setCycle(json.cycle);
          return;
        }
      }
      const next = createFreshCycle(scenario);
      setCycle(next);
      saveLocalCycle(next);
    },
    [mode]
  );

  const updateAssumption = useCallback(
    (
      field: "premium" | "opening" | "cap" | "buffer" | "dueDate",
      value: number | string
    ) => {
      setCycle((prev) => {
        if (prev.records.length > 0 && field !== "dueDate") return prev;
        let next: CycleState;
        if (field === "dueDate") {
          next = { ...prev, dueDate: String(value) };
        } else {
          const min = field === "premium" ? 1 : 0;
          const max = field === "cap" ? 100 : 1_000_000;
          next = { ...prev, [field]: clampInt(value, min, max) };
        }
        persistIfDemo(next);

        if (mode === "cloud" && prev.id) {
          void fetch(`/api/cycles/${prev.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ [field]: next[field] }),
          });
        }
        return next;
      });
    },
    [mode, persistIfDemo]
  );

  const updateWeekRow = useCallback(
    (weekIndex: number, col: 0 | 1, value: number) => {
      setCycle((prev) => {
        if (weekIndex < prev.records.length) return prev;
        const rows = prev.rows.map((r, i) =>
          i === weekIndex
            ? ([
                col === 0 ? clampInt(value, 0) : r[0],
                col === 1 ? clampInt(value, 0) : r[1],
              ] as [number, number])
            : r
        );
        const next: CycleState = { ...prev, rows };
        persistIfDemo(next);

        if (mode === "cloud" && prev.id) {
          void fetch(`/api/cycles/${prev.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rows }),
          });
        }
        return next;
      });
    },
    [mode, persistIfDemo]
  );

  const applyActiveShockToCycle = useCallback(() => {
    if (!activeShock) return;
    setCycle((prev) => {
      const next = applyShockSimulation(prev, activeShock);
      persistIfDemo(next);
      if (mode === "cloud" && prev.id) {
        void fetch(`/api/cycles/${prev.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rows: next.rows }),
        });
      }
      return next;
    });
    setActiveShock(null);
  }, [activeShock, mode, persistIfDemo]);

  const recordWeek = useCallback(
    async (amount: number): Promise<{ ok: boolean; message: string }> => {
      const check = validateContribution(cycle, amount);
      if (!check.valid) {
        return { ok: false, message: check.error };
      }

      if (mode === "cloud" && cycle.id) {
        const res = await fetch(`/api/cycles/${cycle.id}/records`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contribution: amount }),
        });
        const json = await res.json();
        if (!res.ok) {
          return { ok: false, message: json.error ?? "Failed to record week." };
        }
        setCycle(json.cycle);
        setActiveShock(null);
        return {
          ok: true,
          message: `Week ${cycle.records.length + 1} recorded: ₹${amount.toLocaleString("en-IN")} (saved to cloud).`,
        };
      }

      const weekIdx = cycle.records.length;
      const [income, cost] = cycle.rows[weekIdx];
      const next: CycleState = {
        ...cycle,
        records: [
          ...cycle.records,
          {
            week: weekIdx + 1,
            income,
            cost,
            contribution: amount,
            recordedAt: new Date().toISOString(),
          },
        ],
      };
      setCycle(next);
      saveLocalCycle(next);
      setActiveShock(null);
      return {
        ok: true,
        message: `Week ${weekIdx + 1} recorded: ₹${amount.toLocaleString("en-IN")} (simulation only).`,
      };
    },
    [cycle, mode]
  );

  const undoLastWeek = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (!cycle.records.length) {
      return { ok: false, message: "No recorded weeks to undo." };
    }

    if (mode === "cloud" && cycle.id) {
      const res = await fetch(`/api/cycles/${cycle.id}/records`, {
        method: "DELETE",
      });
      if (!res.ok) {
        return { ok: false, message: "Could not undo last record." };
      }
      await refreshCloudCycle();
      return { ok: true, message: "Last simulated record removed." };
    }

    const next: CycleState = {
      ...cycle,
      records: cycle.records.slice(0, -1),
    };
    setCycle(next);
    saveLocalCycle(next);
    return { ok: true, message: "Last simulated record removed." };
  }, [cycle, mode, refreshCloudCycle]);

  const resetDemo = useCallback(async () => {
    await selectScenario("variable");
  }, [selectScenario]);

  const signOut = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setMode("demo");
    setCycle(loadValidatedLocalCycle());
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        cycle,
        plan,
        activeTab,
        setActiveTab,
        activeShock,
        shockedPlan,
        setActiveShock,
        applyActiveShockToCycle,
        selectScenario,
        updateAssumption,
        updateWeekRow,
        recordWeek,
        undoLastWeek,
        resetDemo,
        mode,
        supabaseEnabled,
        user,
        isLoading,
        signOut,
        refreshCloudCycle,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return ctx;
}
