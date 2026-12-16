import { z } from "zod";

export const MAX_INR = 1_000_000;

export const PersonaKeySchema = z.enum([
  "rahul",
  "asha",
  "imran",
  "neha",
  "rajesh",
  "custom",
]);
export type PersonaKey = z.infer<typeof PersonaKeySchema>;

export const ScenarioKeySchema = z.enum([
  "variable",
  "shock",
  "steady",
  "zero",
  "custom",
]);
export type ScenarioKey = z.infer<typeof ScenarioKeySchema>;

export const ProtectionPreferenceSchema = z.enum([
  "liquidity_first",
  "balanced",
  "premium_priority",
]);
export type ProtectionPreference = z.infer<typeof ProtectionPreferenceSchema>;

export const ContributionRecordSchema = z.object({
  week: z.number().int().min(1).max(12),
  income: z.number().int().min(0).max(MAX_INR),
  cost: z.number().int().min(0).max(MAX_INR),
  contribution: z.number().int().min(0).max(MAX_INR),
  recordedAt: z.string().optional(),
});
export type ContributionRecord = z.infer<typeof ContributionRecordSchema>;

export const CycleStateSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1).max(120).optional(),
  personaKey: PersonaKeySchema.default("rahul"),
  scenario: ScenarioKeySchema,
  premium: z.number().int().min(1).max(MAX_INR),
  opening: z.number().int().min(0).max(MAX_INR),
  cap: z.number().int().min(0).max(100),
  buffer: z.number().int().min(0).max(MAX_INR),
  dueDate: z.string().optional(),
  protectionPreference: ProtectionPreferenceSchema.optional(),
  rows: z
    .array(
      z.tuple([
        z.number().int().min(0).max(MAX_INR),
        z.number().int().min(0).max(MAX_INR),
      ])
    )
    .min(1)
    .max(12),
  records: z.array(ContributionRecordSchema).max(12),
});
export type CycleState = z.infer<typeof CycleStateSchema>;

export type ReadinessStatus = "target_reached" | "on_track" | "shortfall_risk";
export type DeadlinePressure = "comfortable" | "tight" | "urgent" | "overdue";

export interface WeekBreakdown {
  week: number;
  income: number;
  cost: number;
  disposableSurplus: number;
  capacity: number;
  status: "recorded" | "next" | "estimate";
  afterDeadline: boolean;
  adaptiveContribution: number;
  fixedContribution: number;
  catchUpContribution: number;
  cumulativeAdaptiveReserve: number;
  cumulativeFixedReserve: number;
  cumulativeCatchUpReserve: number;
}

export interface ForecastBand {
  label: "conservative" | "expected" | "optimistic";
  sourceLabel: "deterministic_stress" | "user_assumptions" | "history_informed";
  incomeMultiplier: number;
  projectedReserve: number;
  projectedGap: number;
  readinessPct: number;
}

export interface RecoveryOption {
  id: string;
  title: string;
  titleHi: string;
  detail: string;
  detailHi: string;
  impactLabel: string;
  verifiedResolvesGap: boolean;
  guardrailSafe: true;
}

export interface ApeExplanation {
  headline: string;
  headlineHi: string;
  detail: string;
  detailHi: string;
  formulaSummary: string;
}

export interface ProtectionModePreview {
  preference: ProtectionPreference;
  nextSuggested: number;
  projectedReserve: number;
  projectedReadinessPct: number;
  projectedGap: number;
  earlyDisposableRetainedInr: number;
  earlyDisposableRetainedPct: number;
  completedEarlyWeek: number | null;
}

export interface ApeComputation {
  actual: number;
  start: number;
  totalWeeks: number;
  complete: boolean;
  protectionPreference: ProtectionPreference;
  modePreviews: Record<ProtectionPreference, ProtectionModePreview>;
  capacities: number[];
  adaptive: number[];
  fixed: number[];
  catchUp: number[];
  forecast: number;
  fixedForecast: number;
  catchUpForecast: number;
  gap: number;
  fixedGap: number;
  catchUpGap: number;
  adaptiveAdvantage: number;
  goal: number;
  maxCurrent: number;
  nextSuggested: number;
  recordedReadinessPct: number;
  projectedReadinessPct: number;
  status: ReadinessStatus;
  daysUntilDue: number | null;
  deadlinePressure: DeadlinePressure;
  effectiveWeeksBeforeDue: number;
  historicalAvgIncome: number | null;
  historyInformedForecastReserve: number | null;
  forecastBands: ForecastBand[];
  explanation: ApeExplanation;
  recoveryOptions: RecoveryOption[];
  weeks: WeekBreakdown[];
}

export type ShockPresetKey =
  | "earnings_drop_40"
  | "medical_expense_1500"
  | "vehicle_repair_1200"
  | "zero_next_week"
  | "seasonal_dip_25"
  | "festival_peak_30";

export interface ShockConfig {
  key?: ShockPresetKey | "custom";
  label: string;
  labelHi?: string;
  description: string;
  incomeDeltaPct: number;
  extraExpenseInr: number;
  applyTo: "next_week" | "all_remaining";
}
