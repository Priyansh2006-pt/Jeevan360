import type { CycleState, ScenarioKey, ShockConfig, ShockPresetKey } from "./types";
import { getDefaultDueDateIso } from "../format";

export interface ScenarioPreset {
  key: Exclude<ScenarioKey, "custom">;
  label: string;
  shortDescription: string;
  rows: [number, number][];
}

/**
 * Exact canonical scenarios from Jeevan360_Prototype_V2.html
 */
export const SCENARIO_PRESETS: Record<Exclude<ScenarioKey, "custom">, ScenarioPreset> = {
  variable: {
    key: "variable",
    label: "Variable income",
    shortDescription: "Typical gig earnings with high and low weeks (Rahul's example).",
    rows: [
      [5000, 3800],
      [2500, 2400],
      [6000, 4000],
      [3500, 3200],
    ],
  },
  shock: {
    key: "shock",
    label: "Income shock",
    shortDescription: "Mid-cycle earnings drop triggers an early shortfall warning.",
    rows: [
      [5000, 3800],
      [2500, 2400],
      [1200, 2400],
      [1500, 2400],
    ],
  },
  steady: {
    key: "steady",
    label: "Stable income",
    shortDescription: "Consistent weekly net income and household essentials.",
    rows: [
      [4000, 3200],
      [4000, 3200],
      [4000, 3200],
      [4000, 3200],
    ],
  },
  zero: {
    key: "zero",
    label: "No surplus",
    shortDescription: "Essentials exceed income; APE protects essentials and suggests ₹0.",
    rows: [
      [2000, 2500],
      [2000, 2500],
      [2000, 2500],
      [2000, 2500],
    ],
  },
};

export const SCENARIO_LIST: ScenarioPreset[] = [
  SCENARIO_PRESETS.variable,
  SCENARIO_PRESETS.shock,
  SCENARIO_PRESETS.steady,
  SCENARIO_PRESETS.zero,
];

export const SHOCK_PRESETS: Record<ShockPresetKey, ShockConfig> = {
  earnings_drop_40: {
    key: "earnings_drop_40",
    label: "40% earnings drop",
    description: "Simulates rain, platform slowdown, or illness reducing remaining earnings by 40%.",
    incomeDeltaPct: -40,
    extraExpenseInr: 0,
    applyTo: "all_remaining",
  },
  medical_expense_1500: {
    key: "medical_expense_1500",
    label: "₹1,500 emergency expense",
    description: "Simulates an unexpected vehicle repair or clinic bill in the next week.",
    incomeDeltaPct: 0,
    extraExpenseInr: 1500,
    applyTo: "next_week",
  },
  zero_next_week: {
    key: "zero_next_week",
    label: "Missed work week (₹0)",
    description: "Simulates zero earnings next week while essential household costs continue.",
    incomeDeltaPct: -100,
    extraExpenseInr: 0,
    applyTo: "next_week",
  },
  festival_peak_30: {
    key: "festival_peak_30",
    label: "+30% festival peak",
    description: "Simulates stronger demand boosting remaining weekly earnings by 30%.",
    incomeDeltaPct: 30,
    extraExpenseInr: 0,
    applyTo: "all_remaining",
  },
};

export function createFreshCycle(
  scenario: Exclude<ScenarioKey, "custom"> = "variable"
): CycleState {
  const preset = SCENARIO_PRESETS[scenario];
  return {
    title: "Illustrative Monthly Life Policy",
    scenario,
    premium: 600,
    opening: 0,
    cap: 30,
    buffer: 0,
    dueDate: getDefaultDueDateIso(4),
    rows: preset.rows.map(([income, cost]) => [income, cost]),
    records: [],
  };
}
