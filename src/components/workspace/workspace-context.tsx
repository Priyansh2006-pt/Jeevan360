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
import { createCycleFromPersona, PERSONA_PROFILES } from "@/lib/ape/personas";
import type {
  ApeComputation,
  CycleState,
  PersonaKey,
  ScenarioKey,
  ShockConfig,
} from "@/lib/ape/types";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { BharatLang } from "@/lib/i18n/bharat";

const DEMO_STORAGE_KEY = "jeevan360-v4-demo-cycle";
const LANG_STORAGE_KEY = "jeevan360-v4-lang";

export type WorkspaceTab =
  | "dashboard"
  | "planner"
  | "recovery"
  | "activity"
  | "insurer";

export type SyncStatus = "idle" | "syncing" | "saved" | "error";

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
  lang: BharatLang;
  setLang: (lang: BharatLang) => void;
  nudgeOpen: boolean;
  setNudgeOpen: (open: boolean) => void;
  judgeModeOpen: boolean;
  setJudgeModeOpen: (open: boolean) => void;
  // Shock preview (non-destructive)
  activeShock: ShockConfig | null;
  shockedPlan: ApeComputation | null;
  setActiveShock: (shock: ShockConfig | null) => void;
  applyActiveShockToCycle: () => Promise<void>;
  // Cycle & persona mutations
  selectPersona: (personaKey: Exclude<PersonaKey, "custom">) => Promise<void>;
  selectScenario: (scenario: Exclude<ScenarioKey, "custom">) => Promise<void>;
  updateAssumption: (
    field: "premium" | "opening" | "cap" | "buffer" | "dueDate",
    value: number | string
  ) => void;
  updateWeekRow: (weekIndex: number, col: 0 | 1, value: number) => void;
  recordWeek: (amount: number) => Promise<{ ok: boolean; message: string }>;
  undoLastWeek: () => Promise<{ ok: boolean; message: string }>;
  resetDemo: () => Promise<void>;
  // Cloud sync & auth
  mode: "demo" | "cloud";
  syncStatus: SyncStatus;
  syncError: string | null;
  retryCloudSync: () => Promise<void>;
  supabaseEnabled: boolean;
  user: AuthProfile | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function loadValidatedDemoCycle(): CycleState {
  if (typeof window === "undefined") return createCycleFromPersona("rahul");
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return createCycleFromPersona("rahul");
    const parsed = JSON.parse(raw) as Partial<CycleState>;
    const scenarioKey =
      parsed.scenario && parsed.scenario in SCENARIO_PRESETS
        ? (parsed.scenario as Exclude<ScenarioKey, "custom">)
        : "variable";
    const personaKey =
      parsed.personaKey && parsed.personaKey in PERSONA_PROFILES
        ? (parsed.personaKey as Exclude<PersonaKey, "custom">)
        : "rahul";

    if (
      !Array.isArray(parsed.rows) ||
      parsed.rows.length < 1 ||
      parsed.rows.length > 12 ||
      !Array.isArray(parsed.records) ||
      parsed.records.length > parsed.rows.length
    ) {
      return createCycleFromPersona("rahul");
    }

    const state = createFreshCycle(scenarioKey, personaKey);
    state.premium = clampInt(parsed.premium, 1);
    state.opening = clampInt(parsed.opening, 0);
    state.cap = clampInt(parsed.cap, 0, 100);
    state.buffer = clampInt(parsed.buffer, 0);
    if (typeof parsed.dueDate === "string") state.dueDate = parsed.dueDate;
    if (typeof parsed.title === "string") state.title = parsed.title;
    state.rows = parsed.rows.map((r) => [clampInt(r[0], 0), clampInt(r[1], 0)]);

    for (let i = 0; i < parsed.records.length; i++) {
      const rec = parsed.records[i];
      const check = validateContribution(state, rec?.contribution ?? -1);
      if (!rec || rec.week !== i + 1 || !check.valid) {
        return createCycleFromPersona("rahul");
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
    return createCycleFromPersona("rahul");
  }
}

function saveDemoCycle(state: CycleState) {
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Graceful degradation in private browsing
  }
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [cycle, setCycle] = useState<CycleState>(() =>
    createCycleFromPersona("rahul")
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("dashboard");
  const [lang, setLangState] = useState<BharatLang>("en");
  const [nudgeOpen, setNudgeOpen] = useState(false);
  const [judgeModeOpen, setJudgeModeOpen] = useState(false);
  const [activeShock, setActiveShock] = useState<ShockConfig | null>(null);
  const [user, setUser] = useState<AuthProfile | null>(null);
  const [mode, setMode] = useState<"demo" | "cloud">("demo");
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const supabaseEnabled = isSupabaseConfigured();

  const setLang = useCallback((nextLang: BharatLang) => {
    setLangState(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // ignore
    }
  }, []);

  const refreshCloudCycle = useCallback(async () => {
    setSyncStatus("syncing");
    setSyncError(null);
    try {
      const res = await fetch("/api/cycles", { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Unable to sync cloud workspace.");
      }
      const json = (await res.json()) as { cycle: CycleState };
      setCycle(json.cycle);
      setMode("cloud");
      setSyncStatus("saved");
    } catch (e) {
      setSyncStatus("error");
      setSyncError(e instanceof Error ? e.message : "Cloud sync failed.");
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    try {
      const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (savedLang === "en" || savedLang === "hi") {
        setLangState(savedLang);
      }
    } catch {
      // ignore
    }

    async function init() {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();
        if (mounted && authUser) {
          // Strict isolation: authenticated users NEVER read guest localStorage
          setUser({
            email: authUser.email ?? "",
            name:
              (authUser.user_metadata?.full_name as string | undefined) ||
              (authUser.user_metadata?.name as string | undefined) ||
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
        setCycle(loadValidatedDemoCycle());
        setMode("demo");
        setIsLoading(false);
      }
    }
    void init();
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

  const syncPatchWithRollback = useCallback(
    async (
      cycleId: string,
      payload: Record<string, unknown>,
      previous: CycleState
    ) => {
      setSyncStatus("syncing");
      setSyncError(null);
      try {
        const res = await fetch(`/api/cycles/${cycleId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const json = await res.json().catch(() => ({}));
          throw new Error(json.error || "Cloud save failed.");
        }
        setSyncStatus("saved");
      } catch (e) {
        // Rollback optimistic update on failure
        setCycle(previous);
        setSyncStatus("error");
        setSyncError(e instanceof Error ? e.message : "Cloud save failed.");
      }
    },
    []
  );

  const selectPersona = useCallback(
    async (personaKey: Exclude<PersonaKey, "custom">) => {
      setActiveShock(null);
      if (mode === "cloud") {
        setSyncStatus("syncing");
        setSyncError(null);
        try {
          const res = await fetch("/api/cycles", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ personaKey }),
          });
          if (!res.ok) throw new Error("Failed to switch cloud persona.");
          const json = (await res.json()) as { cycle: CycleState };
          setCycle(json.cycle);
          setSyncStatus("saved");
          return;
        } catch (e) {
          setSyncStatus("error");
          setSyncError(
            e instanceof Error ? e.message : "Failed to switch persona."
          );
          return;
        }
      }
      const next = createCycleFromPersona(personaKey);
      setCycle(next);
      saveDemoCycle(next);
    },
    [mode]
  );

  const selectScenario = useCallback(
    async (scenario: Exclude<ScenarioKey, "custom">) => {
      setActiveShock(null);
      if (mode === "cloud") {
        setSyncStatus("syncing");
        setSyncError(null);
        try {
          const res = await fetch("/api/cycles", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ scenario }),
          });
          if (!res.ok) throw new Error("Failed to switch cloud scenario.");
          const json = (await res.json()) as { cycle: CycleState };
          setCycle(json.cycle);
          setSyncStatus("saved");
          return;
        } catch (e) {
          setSyncStatus("error");
          setSyncError(
            e instanceof Error ? e.message : "Failed to switch scenario."
          );
          return;
        }
      }
      const next = createFreshCycle(scenario, cycle.personaKey);
      setCycle(next);
      saveDemoCycle(next);
    },
    [mode, cycle.personaKey]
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

        if (mode === "demo") {
          saveDemoCycle(next);
        } else if (prev.id) {
          void syncPatchWithRollback(prev.id, { [field]: next[field] }, prev);
        }
        return next;
      });
    },
    [mode, syncPatchWithRollback]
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
        if (mode === "demo") {
          saveDemoCycle(next);
        } else if (prev.id) {
          void syncPatchWithRollback(prev.id, { rows }, prev);
        }
        return next;
      });
    },
    [mode, syncPatchWithRollback]
  );

  const applyActiveShockToCycle = useCallback(async () => {
    if (!activeShock) return;
    const previous = cycle;
    const next = applyShockSimulation(cycle, activeShock);
    setCycle(next);
    setActiveShock(null);
    if (mode === "demo") {
      saveDemoCycle(next);
    } else if (cycle.id) {
      await syncPatchWithRollback(cycle.id, { rows: next.rows }, previous);
    }
  }, [activeShock, cycle, mode, syncPatchWithRollback]);

  const recordWeek = useCallback(
    async (amount: number): Promise<{ ok: boolean; message: string }> => {
      const check = validateContribution(cycle, amount);
      if (!check.valid) {
        return { ok: false, message: check.error };
      }

      if (mode === "cloud" && cycle.id) {
        setSyncStatus("syncing");
        setSyncError(null);
        try {
          const res = await fetch(`/api/cycles/${cycle.id}/records`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contribution: amount }),
          });
          const json = await res.json();
          if (!res.ok) {
            setSyncStatus("error");
            setSyncError(json.error ?? "Failed to record week.");
            return {
              ok: false,
              message: json.error ?? "Failed to record week.",
            };
          }
          setCycle(json.cycle);
          setActiveShock(null);
          setSyncStatus("saved");
          return {
            ok: true,
            message: `Week ${cycle.records.length + 1} recorded: ₹${amount.toLocaleString("en-IN")} (saved to Supabase).`,
          };
        } catch {
          setSyncStatus("error");
          setSyncError("Network error while recording week.");
          return { ok: false, message: "Network error while recording week." };
        }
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
      saveDemoCycle(next);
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
      setSyncStatus("syncing");
      try {
        const res = await fetch(`/api/cycles/${cycle.id}/records`, {
          method: "DELETE",
        });
        if (!res.ok) {
          setSyncStatus("error");
          return { ok: false, message: "Could not undo last record." };
        }
        await refreshCloudCycle();
        return { ok: true, message: "Last simulated record removed." };
      } catch {
        setSyncStatus("error");
        return { ok: false, message: "Network error during undo." };
      }
    }

    const next: CycleState = {
      ...cycle,
      records: cycle.records.slice(0, -1),
    };
    setCycle(next);
    saveDemoCycle(next);
    return { ok: true, message: "Last simulated record removed." };
  }, [cycle, mode, refreshCloudCycle]);

  const resetDemo = useCallback(async () => {
    await selectPersona("rahul");
  }, [selectPersona]);

  const signOut = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setMode("demo");
    setSyncStatus("idle");
    setSyncError(null);
    // Clean separation: load isolated guest demo cycle on sign out
    setCycle(loadValidatedDemoCycle());
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        cycle,
        plan,
        activeTab,
        setActiveTab,
        lang,
        setLang,
        nudgeOpen,
        setNudgeOpen,
        judgeModeOpen,
        setJudgeModeOpen,
        activeShock,
        shockedPlan,
        setActiveShock,
        applyActiveShockToCycle,
        selectPersona,
        selectScenario,
        updateAssumption,
        updateWeekRow,
        recordWeek,
        undoLastWeek,
        resetDemo,
        mode,
        syncStatus,
        syncError,
        retryCloudSync: refreshCloudCycle,
        supabaseEnabled,
        user,
        isLoading,
        signOut,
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
