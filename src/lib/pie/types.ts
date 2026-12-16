export type PieOccupation =
  | "delivery"
  | "cab_driver"
  | "home_entrepreneur"
  | "freelancer"
  | "small_business";

export type PieOccupationFilter = "all" | PieOccupation;

export type PieStrategyKey =
  | "fixed"
  | "catch_up"
  | "max_affordable"
  | "adaptive";

export type ShockEventType =
  | "none"
  | "medical_emergency"
  | "vehicle_repair"
  | "missed_work_week";

export interface PieSimulationConfig {
  populationSize: number; // 100 .. 10000
  seed: number;
  occupationFilter: PieOccupationFilter;
  volatilityScale: number; // 0.5 .. 2.0 (1.0 = baseline)
  shockProbability: number; // 0 .. 0.6 (per-week probability of a financial shock)
  premiumMultiplier: number; // 0.5 .. 2.0 (scales occupation baseline premiums)
  contributionCapPct: number; // 10 .. 50 (customer-selected max share of disposable surplus)
  weeksPerCycle: number; // default 4
}

export interface RealizedWeek {
  week: number;
  income: number;
  cost: number;
  shockType: ShockEventType;
  shockAmountInr: number;
}

export interface SyntheticPolicyholderAgent {
  id: number;
  occupation: PieOccupation;
  baselineIncome: number;
  baselineCost: number;
  premium: number;
  buffer: number;
  capPct: number;
  seasonalFactor: number;
  weeks: RealizedWeek[];
  experiencedShock: boolean;
}

export interface StrategyMetrics {
  key: PieStrategyKey;
  label: string;
  fundingReadinessRatePct: number;
  readyCount: number;
  readinessLiftVsFixedPp: number;
  readinessLiftVsCatchUpPp: number;
  readinessDiffVsMaxAffordablePp: number;
  avgShortfallInr: number;
  avgShortfallAmongUnreadyInr: number;
  affordabilityViolationCount: number;
  affordabilityViolationRatePct: number;
  avgLiquidityRetainedPct: number;
  earlyLiquidityRetainedPct: number; // Retained disposable surplus in first half of cycle
  avgWeeklyBurdenPct: number;
  shockRecoveryRatePct: number;
  readinessDistribution: {
    bucket: string;
    count: number;
    pct: number;
  }[];
}

export interface EarlyWarningMetrics {
  truePositives: number;
  falsePositives: number;
  missedShortfalls: number;
  trueNegatives: number;
  falsePositiveRatePct: number;
  missedShortfallRatePct: number;
  avgLeadTimeWeeks: number;
}

export interface OccupationBreakdownRow {
  occupation: PieOccupation;
  label: string;
  count: number;
  fixedReadyPct: number;
  catchUpReadyPct: number;
  maxAffordableReadyPct: number;
  adaptiveReadyPct: number;
  adaptiveAvgShortfallInr: number;
}

export interface SeedSensitivityPoint {
  seed: number;
  fixedReadyPct: number;
  catchUpReadyPct: number;
  maxAffordableReadyPct: number;
  adaptiveReadyPct: number;
  adaptiveVsFixedPp: number;
}

export interface FailureScenarioNote {
  title: string;
  observation: string;
  whyItHappens: string;
}

export interface PieExperimentResult {
  config: PieSimulationConfig;
  runtimeMs: number;
  totalSimulated: number;
  shockedCount: number;
  strategies: Record<PieStrategyKey, StrategyMetrics>;
  earlyWarning: EarlyWarningMetrics;
  byOccupation: OccupationBreakdownRow[];
  multiSeedSensitivity: SeedSensitivityPoint[];
  failureScenarios: FailureScenarioNote[];
}

export interface BusinessImpactInputs {
  eligiblePolicyholders: number;
  avgAnnualPremiumInr: number;
  baselineReadinessPct: number;
  readinessLiftPp: number;
  readinessToPaymentConversionPct: number;
  costPerInterventionInr: number;
  interventionReachPct: number;
}

export interface BusinessImpactOutput {
  additionalReadyPolicyholders: number;
  estimatedAdditionalPayingPolicies: number;
  illustrativeIncrementalPremiumInr: number;
  estimatedInterventionCount: number;
  estimatedInterventionCostInr: number;
  netIllustrativePremiumAfterInterventionCostInr: number;
}
