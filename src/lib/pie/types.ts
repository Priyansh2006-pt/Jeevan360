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
  | "liquidity_first"
  | "balanced"
  | "premium_priority"
  | "max_affordable";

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
  shortLabel: string;
  fundingReadinessRatePct: number;
  readyCount: number;
  readinessLiftVsFixedPp: number;
  readinessLiftVsCatchUpPp: number;
  readinessLiftVsLegacyApePp: number;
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

export interface WarningThresholdComparison {
  thresholdPct: number; // e.g., 25, 40, 55, 70
  truePositives: number;
  falsePositives: number;
  missedShortfalls: number;
  trueNegatives: number;
  precisionPct: number;
  recallPct: number;
  falsePositiveRatePct: number;
  missedShortfallRatePct: number;
  avgLeadTimeWeeks: number;
}

export interface MissedWarningAttribution {
  finalWeekShockCount: number;
  finalWeekShockSharePct: number;
  midCycleShockCount: number;
  midCycleShockSharePct: number;
  gradualCapacityErosionCount: number;
  gradualCapacityErosionSharePct: number;
}

export interface EarlyWarningMetrics {
  strategyEvaluated: PieStrategyKey;
  activeThresholdPct: number;
  truePositives: number;
  falsePositives: number;
  missedShortfalls: number;
  trueNegatives: number;
  precisionPct: number;
  recallPct: number;
  falsePositiveRatePct: number;
  missedShortfallRatePct: number;
  avgLeadTimeWeeks: number;
  missedAttribution: MissedWarningAttribution;
  thresholdComparisons: WarningThresholdComparison[];
}

export interface OccupationBreakdownRow {
  occupation: PieOccupation;
  label: string;
  count: number;
  fixedReadyPct: number;
  catchUpReadyPct: number;
  liquidityFirstReadyPct: number;
  balancedReadyPct: number;
  premiumPriorityReadyPct: number;
  maxAffordableReadyPct: number;
  balancedAvgShortfallInr: number;
}

export interface SeedSensitivityPoint {
  seed: number;
  label?: string;
  fixedReadyPct: number;
  catchUpReadyPct: number;
  liquidityFirstReadyPct: number;
  balancedReadyPct: number;
  premiumPriorityReadyPct: number;
  maxAffordableReadyPct: number;
  balancedVsFixedPp: number;
  balancedVsLegacyPp: number;
}

export interface StressScenarioPoint {
  id: "high_stress" | "lower_stress";
  label: string;
  seed: number;
  shockProbability: number;
  volatilityScale: number;
  populationSize: number;
  fixedReadyPct: number;
  catchUpReadyPct: number;
  liquidityFirstReadyPct: number;
  balancedReadyPct: number;
  premiumPriorityReadyPct: number;
  maxAffordableReadyPct: number;
  balancedEarlyLiquidityPct: number;
  balancedAvgShortfallInr: number;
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
  stressScenarios: StressScenarioPoint[];
  failureScenarios: FailureScenarioNote[];
}

export interface BusinessImpactInputs {
  eligiblePolicyholders: number;
  cyclePremiumInr: number; // Single 4-week cycle premium (consistent with simulation cycle)
  cyclesPerYear: number; // 1 for single 4-week cycle; >1 only if explicit multi-cycle assumption is enabled
  baselineReadinessPct: number; // 0..100
  readinessLiftPp: number; // Can be negative; upper-bounded by (100 - baselineReadinessPct)
  readinessToPaymentConversionPct: number; // 0..100
  costPerInterventionInr: number;
  interventionReachPct: number; // 0..100
}

export interface BusinessImpactOutput {
  effectiveLiftPp: number;
  maxAllowableLiftPp: number;
  projectedReadinessPct: number;
  isNegativeOutcome: boolean;
  additionalReadyPolicyholders: number;
  estimatedAdditionalPayingPolicies: number;
  singleCycleIncrementalPremiumInr: number;
  illustrativeMultiCyclePremiumInr: number;
  estimatedInterventionCount: number;
  estimatedInterventionCostInr: number;
  netSingleCyclePremiumAfterInterventionCostInr: number;
  netMultiCyclePremiumAfterInterventionCostInr: number;
}
