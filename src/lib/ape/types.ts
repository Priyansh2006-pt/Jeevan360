import { z } from "zod";

export const MAX_INR = 1_000_000;

export const ScenarioKeySchema = z.enum([
  "variable",
  "shock",
  "steady",
  "zero",
  "custom",
]);
export type ScenarioKey = z.infer<typeof ScenarioKeySchema>;

export const WeekEstimateSchema = z.object({
  week: z.number().int().min(1).max(12),
  income: z.number().int().min(0).max(MAX_INR),
  cost: z.number().int().min(0).max(MAX_INR),
});
export type WeekEstimate = z.infer<typeof WeekEstimateSchema>;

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
  scenario: ScenarioKeySchema,
  premium: z.number().int().min(1).max(MAX_INR),
  opening: z.number().int().min(0).max(MAX_INR),
  cap: z.number().int().min(0).max(100),
  buffer: z.number().int().min(0).max(MAX_INR),
  dueDate: z.string().optional(),
  rows: z.array(z.tuple([z.number().int().min(0).max(MAX_INR), z.number().int().min(0).max(MAX_INR)])).min(1).max(12),
  records: z.array(ContributionRecordSchema).max(12),
});
export type CycleState = z.infer<typeof CycleStateSchema>;

export type ReadinessStatus = "target_reached" | "on_track" | "shortfall_risk";

export interface WeekBreakdown {
  week: number;
  income: number;
  cost: number;
  disposableSurplus: number;
  capacity: number;
  status: "recorded" | "next" | "estimate";
  adaptiveContribution: number;
  fixedContribution: number;
  cumulativeAdaptiveReserve: number;
  cumulativeFixedReserve: number;
}

export interface ApeComputation {
  actual: number;
  start: number;
  totalWeeks: number;
  complete: boolean;
  capacities: number[];
  adaptive: number[];
  fixed: number[];
  forecast: number;
  fixedForecast: number;
  gap: number;
  fixedGap: number;
  adaptiveAdvantage: number;
  goal: number;
  maxCurrent: number;
  nextSuggested: number;
  recordedReadinessPct: number;
  projectedReadinessPct: number;
  status: ReadinessStatus;
  weeks: WeekBreakdown[];
}

export type ShockPresetKey =
  | "earnings_drop_40"
  | "medical_expense_1500"
  | "zero_next_week"
  | "festival_peak_30";

export interface ShockConfig {
  key?: ShockPresetKey | "custom";
  label: string;
  description: string;
  incomeDeltaPct: number; // e.g. -40 for -40%
  extraExpenseInr: number; // e.g. 1500
  applyTo: "next_week" | "all_remaining";
}
