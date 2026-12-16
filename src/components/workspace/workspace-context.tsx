"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
  ProtectionPreference,
  ScenarioKey,
  ShockConfig,
} from "@/lib/ape/types";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { BharatLang } from "@/lib/i18n/bharat";

const DEMO_STORAGE_KEY = "jeevan360-v4-demo-cycle";
const LANG_STORAGE_KEY = "jeevan360-v4-lang";
const PREF_STORAGE_KEY = "jeevan360-v4-protection-pref";

export type WorkspaceTab =
  | "dashboard"
  | "planner"
  | "recovery"
  | "activity"
  | "insurer"
  | "impact";

export type SyncStatus = "idle" | "syncing" | "saved" | "error";

interface AuthProfile {
  email: string;
  name: string;
  roleLabel: string;
}

export interface WorkspaceUiContextValue {
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  lang: BharatLang;
  setLang: (lang: BharatLang) => void;
  nudgeOpen: boolean;
  setNudgeOpen: (open: boolean) => void;
  judgeModeOpen: boolean;
  setJudgeModeOpen: (open: boolean) => void;
  isSandboxActive: boolean;
}

interface WorkspaceContextValue {
  cycle: CycleState;
  plan: ApeComputation;
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  lang: BharatLang;
  setLang: (lang: BharatLang) => void;
  setNudgeOpen: (open: boolean) => void;
  setJudgeModeOpen: (open: boolean) => void;
  isSandboxActive: boolean;
  // Shock preview (non-destructive)
  activeShock: ShockConfig | null;
  shockedPlan: ApeComputation | null;
  setActiveShock: (shock: ShockConfig | null) => void;
  applyActiveShockToCycle: () => Promise<void>;
  canRestorePreShock: boolean;
  restorePreShockRows: () => Promise<void>;
  // Cycle & persona mutations
  protectionPreference: ProtectionPreference;
  setProtectionPreference: (pref: ProtectionPreference) => void;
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
  isRecording: boolean;
  retryCloudSync: () => Promise<void>;
  supabaseEnabled: boolean;
  user: AuthProfile | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);
const WorkspaceUiContext = createContext<WorkspaceUiContextValue | null>(null);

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

let demoSaveTimer: ReturnType<typeof setTimeout> | null = null;
function saveDemoCycle(state: CycleState) {
  if (demoSaveTimer) clearTimeout(demoSaveTimer);
  demoSaveTimer = setTimeout(() => {
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Graceful degradation in private browsing
    }
  }, 180);
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [cycle, setCycle] = useState<CycleState>(() =>
    createCycleFromPersona("rahul")
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("dashboard");
  const [lang, setLangState] = useState<BharatLang>("en");
  const [protectionPreference, setProtectionPreferenceState] =
    useState<ProtectionPreference>("balanced");
  const [nudgeOpen, setNudgeOpen] = useState(false);
  const [judgeModeOpen, setJudgeModeOpenState] = useState(false);
  const [activeShock, setActiveShock] = useState<ShockConfig | null>(null);
  const [preShockRows, setPreShockRows] = useState<[number, number][] | null>(
    null
  );
  const [user, setUser] = useState<AuthProfile | null>(null);
  const [mode, setMode] = useState<"demo" | "cloud">("demo");
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Concurrency & isolation refs
  const mutationSeqRef = useRef(0);
  const patchQueueRef = useRef<Promise<void>>(Promise.resolve());
  const isRecordingRef = useRef(false);
  const sandboxSnapshotRef = useRef<{
    cycle: CycleState;
    shock: ShockConfig | null;
  } | null>(null);

  const supabaseEnabled = isSupabaseConfigured();
  const isSandboxActive = judgeModeOpen;

  const setJudgeModeOpen = useCallback(
    (open: boolean) => {
      if (open && !judgeModeOpen) {
        // Snapshot real user/demo state so Judge Mode runs in an isolated sandbox
        sandboxSnapshotRef.current = {
          cycle,
          shock: activeShock,
        };
        setJudgeModeOpenState(true);
      } else if (!open && judgeModeOpen) {
        if (sandboxSnapshotRef.current) {
          setCycle(sandboxSnapshotRef.current.cycle);
          setActiveShock(sandboxSnapshotRef.current.shock);
          sandboxSnapshotRef.current = null;
        }
        setJudgeModeOpenState(false);
      }
    },
    [judgeModeOpen, cycle, activeShock]
  );

  const setLang = useCallback((nextLang: BharatLang) => {
    setLangState(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // ignore
    }
  }, []);

  const setProtectionPreference = useCallback((pref: ProtectionPreference) => {
    setProtectionPreferenceState(pref);
    setCycle((prev) => ({ ...prev, protectionPreference: pref }));
    try {
      window.localStorage.setItem(PREF_STORAGE_KEY, pref);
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
        throw new Error(err.error || "Unable to load your saved cloud workspace.");
      }
      const json = (await res.json()) as { cycle: CycleState };
      setCycle(json.cycle);
      setMode("cloud");
      setSyncStatus("saved");
    } catch (e) {
      // Stay in cloud mode with explicit error—never silently enter guest demo
      setMode("cloud");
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
      const savedPref = window.localStorage.getItem(PREF_STORAGE_KEY);
      if (
        savedPref === "liquidity_first" ||
        savedPref === "balanced" ||
        savedPref === "premium_priority"
      ) {
        setProtectionPreferenceState(savedPref);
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
          setMode("cloud");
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

  const effectiveCycle = useMemo<CycleState>(
    () => ({
      ...cycle,
      protectionPreference,
    }),
    [cycle, protectionPreference]
  );

  const plan = useMemo(
    () => computeAdaptivePlan(effectiveCycle),
    [effectiveCycle]
  );

  const shockedPlan = useMemo(() => {
    if (!activeShock) return null;
    const simulatedCycle = applyShockSimulation(effectiveCycle, activeShock);
    return computeAdaptivePlan(simulatedCycle);
  }, [effectiveCycle, activeShock]);

  /**
   * Serialized cloud PATCH queue with monotonic sequence guard so overlapping
   * mutations never apply stale responses or roll back newer edits.
   */
  const enqueueCloudPatch = useCallback(
    (cycleId: string, payload: Record<string, unknown>) => {
      const seq = ++mutationSeqRef.current;
      setSyncStatus("syncing");
      setSyncError(null);

      patchQueueRef.current = patchQueueRef.current.then(async () => {
        try {
          const res = await fetch(`/api/cycles/${cycleId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(json.error || "Cloud save failed.");
          }
          // Only apply authoritative response if this is still the latest mutation
          if (seq === mutationSeqRef.current) {
            if (json.cycle) setCycle(json.cycle as CycleState);
            setSyncStatus("saved");
          }
        } catch (e) {
          if (seq === mutationSeqRef.current) {
            setSyncStatus("error");
            setSyncError(e instanceof Error ? e.message : "Cloud save failed.");
            // Re-fetch authoritative state from DB rather than rolling back to stale snapshot
            await refreshCloudCycle();
          }
        }
      });

      return patchQueueRef.current;
    },
    [refreshCloudCycle]
  );

  const selectPersona = useCallback(
    async (personaKey: Exclude<PersonaKey, "custom">) => {
      setActiveShock(null);
      setPreShockRows(null);
      if (isSandboxActive) {
        setCycle(createCycleFromPersona(personaKey));
        return;
      }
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
    [mode, isSandboxActive]
  );

  const selectScenario = useCallback(
    async (scenario: Exclude<ScenarioKey, "custom">) => {
      setActiveShock(null);
      setPreShockRows(null);
      if (isSandboxActive) {
        setCycle(createFreshCycle(scenario, cycle.personaKey));
        return;
      }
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
    [mode, isSandboxActive, cycle.personaKey]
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

        if (isSandboxActive) {
          return next;
        }
        if (mode === "demo") {
          saveDemoCycle(next);
        } else if (prev.id) {
          void enqueueCloudPatch(prev.id, { [field]: next[field] });
        }
        return next;
      });
    },
    [mode, isSandboxActive, enqueueCloudPatch]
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
        if (isSandboxActive) {
          return next;
        }
        if (mode === "demo") {
          saveDemoCycle(next);
        } else if (prev.id) {
          void enqueueCloudPatch(prev.id, { rows });
        }
        return next;
      });
    },
    [mode, isSandboxActive, enqueueCloudPatch]
  );

  const applyActiveShockToCycle = useCallback(async () => {
    if (!activeShock) return;
    setPreShockRows((prev) => prev ?? cycle.rows.map(([i, c]) => [i, c]));
    const next = applyShockSimulation(cycle, activeShock);
    setCycle(next);
    setActiveShock(null);
    if (isSandboxActive) return;
    if (mode === "demo") {
      saveDemoCycle(next);
    } else if (cycle.id) {
      await enqueueCloudPatch(cycle.id, { rows: next.rows });
    }
  }, [activeShock, cycle, mode, isSandboxActive, enqueueCloudPatch]);

  const restorePreShockRows = useCallback(async () => {
    if (!preShockRows) return;
    const restoredRows = preShockRows.map(
      ([i, c]) => [i, c] as [number, number]
    );
    const next: CycleState = { ...cycle, rows: restoredRows };
    setCycle(next);
    setPreShockRows(null);
    setActiveShock(null);
    if (isSandboxActive) return;
    if (mode === "demo") {
      saveDemoCycle(next);
    } else if (cycle.id) {
      await enqueueCloudPatch(cycle.id, { rows: restoredRows });
    }
  }, [preShockRows, cycle, mode, isSandboxActive, enqueueCloudPatch]);

  const recordWeek = useCallback(
    async (amount: number): Promise<{ ok: boolean; message: string }> => {
      if (isRecordingRef.current) {
        return { ok: false, message: "Recording in progress..." };
      }

      const check = validateContribution(cycle, amount);
      if (!check.valid) {
        return { ok: false, message: check.error };
      }

      isRecordingRef.current = true;
      setIsRecording(true);
      try {
        if (!isSandboxActive && mode === "cloud" && cycle.id) {
          // Wait for any pending week-estimate PATCH to land before recording
          await patchQueueRef.current;
          setSyncStatus("syncing");
          setSyncError(null);
          const res = await fetch(`/api/cycles/${cycle.id}/records`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contribution: amount }),
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            setSyncStatus("error");
            setSyncError(json.error ?? "Failed to record week.");
            return {
              ok: false,
              message: json.error ?? "Failed to record week.",
            };
          }
          setCycle(json.cycle as CycleState);
          setActiveShock(null);
          setSyncStatus("saved");
          return {
            ok: true,
            message: `Week ${cycle.records.length + 1} recorded: ₹${amount.toLocaleString("en-IN")} (saved to Supabase).`,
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
        if (!isSandboxActive) saveDemoCycle(next);
        setActiveShock(null);
        return {
          ok: true,
          message: `Week ${weekIdx + 1} recorded: ₹${amount.toLocaleString("en-IN")} (simulation only).`,
        };
      } catch {
        setSyncStatus("error");
        setSyncError("Network error while recording week.");
        return { ok: false, message: "Network error while recording week." };
      } finally {
        isRecordingRef.current = false;
        setIsRecording(false);
      }
    },
    [cycle, mode, isSandboxActive]
  );

  const undoLastWeek = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (!cycle.records.length) {
      return { ok: false, message: "No recorded weeks to undo." };
    }

    if (!isSandboxActive && mode === "cloud" && cycle.id) {
      await patchQueueRef.current;
      setSyncStatus("syncing");
      try {
        const res = await fetch(`/api/cycles/${cycle.id}/records`, {
          method: "DELETE",
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setSyncStatus("error");
          return { ok: false, message: json.error ?? "Could not undo last record." };
        }
        if (json.cycle) {
          setCycle(json.cycle as CycleState);
          setSyncStatus("saved");
        } else {
          await refreshCloudCycle();
        }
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
    if (!isSandboxActive) saveDemoCycle(next);
    return { ok: true, message: "Last simulated record removed." };
  }, [cycle, mode, isSandboxActive, refreshCloudCycle]);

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
    sandboxSnapshotRef.current = null;
    setJudgeModeOpenState(false);
    setPreShockRows(null);
    setCycle(loadValidatedDemoCycle());
  }, []);

  const uiValue = useMemo<WorkspaceUiContextValue>(
    () => ({
      activeTab,
      setActiveTab,
      lang,
      setLang,
      nudgeOpen,
      setNudgeOpen,
      judgeModeOpen,
      setJudgeModeOpen,
      isSandboxActive,
    }),
    [
      activeTab,
      lang,
      setLang,
      nudgeOpen,
      judgeModeOpen,
      setJudgeModeOpen,
      isSandboxActive,
    ]
  );

  // Memoized financial/data context — intentionally excludes nudgeOpen & judgeModeOpen
  // so opening drawers never re-renders financial charts or tabs.
  const dataValue = useMemo<WorkspaceContextValue>(
    () => ({
      cycle: effectiveCycle,
      plan,
      activeTab,
      setActiveTab,
      lang,
      setLang,
      setNudgeOpen,
      setJudgeModeOpen,
      isSandboxActive,
      protectionPreference,
      setProtectionPreference,
      activeShock,
      shockedPlan,
      setActiveShock,
      applyActiveShockToCycle,
      canRestorePreShock: preShockRows !== null,
      restorePreShockRows,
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
      isRecording,
      retryCloudSync: refreshCloudCycle,
      supabaseEnabled,
      user,
      isLoading,
      signOut,
    }),
    [
      effectiveCycle,
      plan,
      activeTab,
      lang,
      setLang,
      setJudgeModeOpen,
      isSandboxActive,
      protectionPreference,
      setProtectionPreference,
      activeShock,
      shockedPlan,
      applyActiveShockToCycle,
      preShockRows,
      restorePreShockRows,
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
      isRecording,
      refreshCloudCycle,
      supabaseEnabled,
      user,
      isLoading,
      signOut,
    ]
  );

  return (
    <WorkspaceUiContext.Provider value={uiValue}>
      <WorkspaceContext.Provider value={dataValue}>
        {children}
      </WorkspaceContext.Provider>
    </WorkspaceUiContext.Provider>
  );
}

export function useWorkspaceUi() {
  const ctx = useContext(WorkspaceUiContext);
  if (!ctx) {
    throw new Error("useWorkspaceUi must be used inside WorkspaceProvider");
  }
  return ctx;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return ctx;
}
