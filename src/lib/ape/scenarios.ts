import type { CycleState, PersonaKey, ScenarioKey, ShockConfig, ShockPresetKey } from "./types";
import { getDefaultDueDateIso } from "../format";

export interface ScenarioPreset {
  key: Exclude<ScenarioKey, "custom">;
  label: string;
  labelHi: string;
  shortDescription: string;
  rows: [number, number][];
}

/**
 * Exact canonical scenarios from Jeevan360_Prototype_V2.html
 */
export const SCENARIO_PRESETS: Record<
  Exclude<ScenarioKey, "custom">,
  ScenarioPreset
> = {
  variable: {
    key: "variable",
    label: "Variable income",
    labelHi: "अस्थिर आय",
    shortDescription:
      "Typical gig earnings with high and low weeks (Rahul's example).",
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
    labelHi: "आय में गिरावट",
    shortDescription:
      "Mid-cycle earnings drop triggers an early shortfall warning.",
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
    labelHi: "स्थिर आय",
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
    labelHi: "कोई बचत नहीं",
    shortDescription:
      "Essentials exceed income; APE protects essentials and suggests ₹0.",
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
    label: "40% income drop",
    labelHi: "40% कमाई में गिरावट",
    description:
      "Simulates monsoon slowdown, illness, or platform drop reducing remaining earnings by 40%.",
    incomeDeltaPct: -40,
    extraExpenseInr: 0,
    applyTo: "all_remaining",
  },
  medical_expense_1500: {
    key: "medical_expense_1500",
    label: "₹1,500 medical emergency",
    labelHi: "₹1,500 मेडिकल खर्च",
    description:
      "Simulates an unexpected clinic visit or medicine cost in the next unrecorded week.",
    incomeDeltaPct: 0,
    extraExpenseInr: 1500,
    applyTo: "next_week",
  },
  vehicle_repair_1200: {
    key: "vehicle_repair_1200",
    label: "₹1,200 vehicle repair",
    labelHi: "₹1,200 वाहन मरम्मत",
    description:
      "Simulates sudden bike or cab repair cost reducing next week's disposable surplus.",
    incomeDeltaPct: 0,
    extraExpenseInr: 1200,
    applyTo: "next_week",
  },
  zero_next_week: {
    key: "zero_next_week",
    label: "Missed work week (₹0)",
    labelHi: "काम से छुट्टी (₹0 आय)",
    description:
      "Simulates zero earnings next week while essential household costs continue.",
    incomeDeltaPct: -100,
    extraExpenseInr: 0,
    applyTo: "next_week",
  },
  seasonal_dip_25: {
    key: "seasonal_dip_25",
    label: "25% seasonal slowdown",
    labelHi: "25% मौसमी मंदी",
    description:
      "Simulates off-season demand dip across all remaining weeks of the cycle.",
    incomeDeltaPct: -25,
    extraExpenseInr: 0,
    applyTo: "all_remaining",
  },
  festival_peak_30: {
    key: "festival_peak_30",
    label: "+30% festival peak",
    labelHi: "+30% त्योहार बोनस",
    description:
      "Simulates stronger festival demand boosting remaining weekly earnings by 30%.",
    incomeDeltaPct: 30,
    extraExpenseInr: 0,
    applyTo: "all_remaining",
  },
};

export function createFreshCycle(
  scenario: Exclude<ScenarioKey, "custom"> = "variable",
  personaKey: PersonaKey = "rahul"
): CycleState {
  const preset = SCENARIO_PRESETS[scenario];
  return {
    title: "Illustrative Monthly Life Policy",
    personaKey,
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
