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
  isPersonaPreview: boolean;
  previewKind: "persona" | "scenario" | null;
  isApplyingPreview: boolean;
  selectPersona: (personaKey: Exclude<PersonaKey, "custom">) => void;
  selectScenario: (scenario: Exclude<ScenarioKey, "custom">) => void;
  returnToMyWorkspace: () => void;
  applyPreviewToMyWorkspace: () => Promise<{ ok: boolean; message: string }>;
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
  // Isolated local preview cycle for authenticated cloud users exploring personas/scenarios
  const [previewCycle, setPreviewCycle] = useState<CycleState | null>(null);
  const [previewKind, setPreviewKind] = useState<"persona" | "scenario" | null>(
    null
  );
  const [isApplyingPreview, setIsApplyingPreview] = useState(false);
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
  const applyPreviewSeqRef = useRef(0);
  const isApplyingPreviewRef = useRef(false);
  const patchQueueRef = useRef<Promise<void>>(Promise.resolve());
  const isRecordingRef = useRef(false);
  const sandboxSnapshotRef = useRef<{
    cycle: CycleState;
    previewCycle: CycleState | null;
    previewKind: "persona" | "scenario" | null;
    shock: ShockConfig | null;
  } | null>(null);

  const supabaseEnabled = isSupabaseConfigured();
  const isSandboxActive = judgeModeOpen;
  const isPersonaPreview =
    mode === "cloud" && previewCycle !== null && !isSandboxActive;

  const setJudgeModeOpen = useCallback(
    (open: boolean) => {
      if (open && !judgeModeOpen) {
        // Snapshot real user/demo & preview state so Judge Mode runs in an isolated sandbox
        sandboxSnapshotRef.current = {
          cycle,
          previewCycle,
          previewKind,
          shock: activeShock,
        };
        setPreviewCycle(null);
        setPreviewKind(null);
        setJudgeModeOpenState(true);
      } else if (!open && judgeModeOpen) {
        if (sandboxSnapshotRef.current) {
          setCycle(sandboxSnapshotRef.current.cycle);
          setPreviewCycle(sandboxSnapshotRef.current.previewCycle);
          setPreviewKind(sandboxSnapshotRef.current.previewKind);
          setActiveShock(sandboxSnapshotRef.current.shock);
          sandboxSnapshotRef.current = null;
        }
        setJudgeModeOpenState(false);
      }
    },
    [judgeModeOpen, cycle, previewCycle, previewKind, activeShock]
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

  const activeCycleSource = previewCycle ?? cycle;

  const effectiveCycle = useMemo<CycleState>(
    () => ({
      ...activeCycleSource,
      protectionPreference,
    }),
    [activeCycleSource, protectionPreference]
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

  /**
   * Instant client-side persona switching (0 network requests, 0 DB writes).
   * Authenticated users explore personas in an isolated preview without
   * mutating or deactivating their saved cloud cycle.
   */
  const selectPersona = useCallback(
    (personaKey: Exclude<PersonaKey, "custom">) => {
      const current = previewCycle ?? cycle;
      const alreadyViewingSamePersona =
        current.personaKey === personaKey &&
        current.records.length === 0 &&
        activeShock === null &&
        (mode !== "cloud" || isSandboxActive || previewCycle !== null);

      if (alreadyViewingSamePersona) {
        return;
      }

      setActiveShock(null);
      setPreShockRows(null);
      const next = createCycleFromPersona(personaKey);

      if (isSandboxActive) {
        setCycle(next);
        return;
      }
      if (mode === "cloud") {
        setPreviewCycle(next);
        setPreviewKind("persona");
        return;
      }
      setCycle(next);
      saveDemoCycle(next);
    },
    [cycle, previewCycle, activeShock, mode, isSandboxActive]
  );

  /**
   * Instant client-side scenario preset switching (0 network requests, 0 DB writes).
   * Preserves authenticated users' saved cloud cycle in an isolated preview.
   */
  const selectScenario = useCallback(
    (scenario: Exclude<ScenarioKey, "custom">) => {
      const current = previewCycle ?? cycle;
      const alreadyViewingSameScenario =
        current.scenario === scenario &&
        current.records.length === 0 &&
        activeShock === null &&
        (mode !== "cloud" || isSandboxActive || previewCycle !== null);

      if (alreadyViewingSameScenario) {
        return;
      }

      setActiveShock(null);
      setPreShockRows(null);
      const next = createFreshCycle(scenario, current.personaKey);

      if (isSandboxActive) {
        setCycle(next);
        return;
      }
      if (mode === "cloud") {
        setPreviewCycle(next);
        setPreviewKind("scenario");
        return;
      }
      setCycle(next);
      saveDemoCycle(next);
    },
    [cycle, previewCycle, activeShock, mode, isSandboxActive]
  );

  const returnToMyWorkspace = useCallback(() => {
    setPreviewCycle(null);
    setPreviewKind(null);
    setActiveShock(null);
    setPreShockRows(null);
  }, []);

  /**
   * Explicitly applies the currently previewed persona or scenario template
   * to the authenticated user's saved cloud workspace (requires UI confirmation).
   */
  const applyPreviewToMyWorkspace = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (mode !== "cloud" || !previewCycle || isApplyingPreviewRef.current) {
      return { ok: false, message: "No cloud preview active to apply." };
    }

    const seq = ++applyPreviewSeqRef.current;
    isApplyingPreviewRef.current = true;
    setIsApplyingPreview(true);
    setSyncStatus("syncing");
    setSyncError(null);

    try {
      const payload =
        previewKind === "scenario"
          ? { scenario: previewCycle.scenario }
          : { personaKey: previewCycle.personaKey };

      const res = await fetch("/api/cycles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || "Failed to apply template to cloud workspace.");
      }

      if (seq === applyPreviewSeqRef.current) {
        setCycle(json.cycle as CycleState);
        setPreviewCycle(null);
        setPreviewKind(null);
        setActiveShock(null);
        setPreShockRows(null);
        setSyncStatus("saved");
      }
      return {
        ok: true,
        message: "Template applied to your saved cloud workspace.",
      };
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "Failed to apply template to cloud.";
      if (seq === applyPreviewSeqRef.current) {
        setSyncStatus("error");
        setSyncError(msg);
      }
      return { ok: false, message: msg };
    } finally {
      isApplyingPreviewRef.current = false;
      setIsApplyingPreview(false);
    }
  }, [mode, previewCycle, previewKind]);

  const updateAssumption = useCallback(
    (
      field: "premium" | "opening" | "cap" | "buffer" | "dueDate",
      value: number | string
    ) => {
      const applyUpdate = (prev: CycleState): CycleState => {
        if (prev.records.length > 0 && field !== "dueDate") return prev;
        if (field === "dueDate") {
          return { ...prev, dueDate: String(value) };
        }
        const min = field === "premium" ? 1 : 0;
        const max = field === "cap" ? 100 : 1_000_000;
        return { ...prev, [field]: clampInt(value, min, max) };
      };

      if (isPersonaPreview) {
        setPreviewCycle((prev) => (prev ? applyUpdate(prev) : prev));
        return;
      }

      setCycle((prev) => {
        const next = applyUpdate(prev);
        if (next === prev) return prev;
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
    [mode, isSandboxActive, isPersonaPreview, enqueueCloudPatch]
  );

  const updateWeekRow = useCallback(
    (weekIndex: number, col: 0 | 1, value: number) => {
      const applyRowUpdate = (prev: CycleState): CycleState => {
        if (weekIndex < prev.records.length) return prev;
        const rows = prev.rows.map((r, i) =>
          i === weekIndex
            ? ([
                col === 0 ? clampInt(value, 0) : r[0],
                col === 1 ? clampInt(value, 0) : r[1],
              ] as [number, number])
            : r
        );
        return { ...prev, rows };
      };

      if (isPersonaPreview) {
        setPreviewCycle((prev) => (prev ? applyRowUpdate(prev) : prev));
        return;
      }

      setCycle((prev) => {
        const next = applyRowUpdate(prev);
        if (next === prev) return prev;
        if (isSandboxActive) {
          return next;
        }
        if (mode === "demo") {
          saveDemoCycle(next);
        } else if (prev.id) {
          void enqueueCloudPatch(prev.id, { rows: next.rows });
        }
        return next;
      });
    },
    [mode, isSandboxActive, isPersonaPreview, enqueueCloudPatch]
  );

  const applyActiveShockToCycle = useCallback(async () => {
    if (!activeShock) return;
    const source = previewCycle ?? cycle;
    setPreShockRows((prev) => prev ?? source.rows.map(([i, c]) => [i, c]));
    const next = applyShockSimulation(source, activeShock);
    setActiveShock(null);

    if (isPersonaPreview) {
      setPreviewCycle(next);
      return;
    }

    setCycle(next);
    if (isSandboxActive) return;
    if (mode === "demo") {
      saveDemoCycle(next);
    } else if (cycle.id) {
      await enqueueCloudPatch(cycle.id, { rows: next.rows });
    }
  }, [
    activeShock,
    cycle,
    previewCycle,
    mode,
    isSandboxActive,
    isPersonaPreview,
    enqueueCloudPatch,
  ]);

  const restorePreShockRows = useCallback(async () => {
    if (!preShockRows) return;
    const restoredRows = preShockRows.map(
      ([i, c]) => [i, c] as [number, number]
    );
    const source = previewCycle ?? cycle;
    const next: CycleState = { ...source, rows: restoredRows };
    setPreShockRows(null);
    setActiveShock(null);

    if (isPersonaPreview) {
      setPreviewCycle(next);
      return;
    }

    setCycle(next);
    if (isSandboxActive) return;
    if (mode === "demo") {
      saveDemoCycle(next);
    } else if (cycle.id) {
      await enqueueCloudPatch(cycle.id, { rows: restoredRows });
    }
  }, [
    preShockRows,
    cycle,
    previewCycle,
    mode,
    isSandboxActive,
    isPersonaPreview,
    enqueueCloudPatch,
  ]);

  const recordWeek = useCallback(
    async (amount: number): Promise<{ ok: boolean; message: string }> => {
      if (isRecordingRef.current) {
        return { ok: false, message: "Recording in progress..." };
      }

      const targetCycle = previewCycle ?? cycle;
      const check = validateContribution(targetCycle, amount);
      if (!check.valid) {
        return { ok: false, message: check.error };
      }

      isRecordingRef.current = true;
      setIsRecording(true);
      try {
        if (!isSandboxActive && !isPersonaPreview && mode === "cloud" && cycle.id) {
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

        const weekIdx = targetCycle.records.length;
        const [income, cost] = targetCycle.rows[weekIdx];
        const next: CycleState = {
          ...targetCycle,
          records: [
            ...targetCycle.records,
            {
              week: weekIdx + 1,
              income,
              cost,
              contribution: amount,
              recordedAt: new Date().toISOString(),
            },
          ],
        };
        if (isPersonaPreview) {
          setPreviewCycle(next);
          setActiveShock(null);
          return {
            ok: true,
            message: `Week ${weekIdx + 1} recorded in fictional preview: ₹${amount.toLocaleString("en-IN")} (your saved cloud workspace is untouched).`,
          };
        }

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
    [cycle, previewCycle, mode, isSandboxActive, isPersonaPreview]
  );

  const undoLastWeek = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    const targetCycle = previewCycle ?? cycle;
    if (!targetCycle.records.length) {
      return { ok: false, message: "No recorded weeks to undo." };
    }

    if (!isSandboxActive && !isPersonaPreview && mode === "cloud" && cycle.id) {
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
      ...targetCycle,
      records: targetCycle.records.slice(0, -1),
    };
    if (isPersonaPreview) {
      setPreviewCycle(next);
      return { ok: true, message: "Last preview record removed." };
    }
    setCycle(next);
    if (!isSandboxActive) saveDemoCycle(next);
    return { ok: true, message: "Last simulated record removed." };
  }, [cycle, previewCycle, mode, isSandboxActive, isPersonaPreview, refreshCloudCycle]);

  const resetDemo = useCallback(async () => {
    selectPersona("rahul");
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
    setPreviewCycle(null);
    setPreviewKind(null);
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
      isPersonaPreview,
      previewKind,
      isApplyingPreview,
      activeShock,
      shockedPlan,
      setActiveShock,
      applyActiveShockToCycle,
      canRestorePreShock: preShockRows !== null,
      restorePreShockRows,
      selectPersona,
      selectScenario,
      returnToMyWorkspace,
      applyPreviewToMyWorkspace,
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
      isPersonaPreview,
      previewKind,
      isApplyingPreview,
      activeShock,
      shockedPlan,
      applyActiveShockToCycle,
      preShockRows,
      restorePreShockRows,
      selectPersona,
      selectScenario,
      returnToMyWorkspace,
      applyPreviewToMyWorkspace,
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
