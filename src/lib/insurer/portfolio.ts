import { computeAdaptivePlan } from "../ape/engine";
import type { CycleState } from "../ape/types";

export type CohortSegment =
  | "all"
  | "delivery"
  | "cab_driver"
  | "home_entrepreneur"
  | "freelancer"
  | "small_business";

export type RiskTier = "ready" | "watch" | "at_risk";

export interface SyntheticPolicyholder {
  id: string;
  name: string;
  city: string;
  segment: Exclude<CohortSegment, "all">;
  segmentLabel: string;
  monthlyPremium: number;
  adaptiveForecast: number;
  catchUpForecast: number;
  fixedForecast: number;
  adaptiveGap: number;
  catchUpGap: number;
  fixedGap: number;
  adaptiveReady: boolean;
  catchUpReady: boolean;
  fixedReady: boolean;
  riskTier: RiskTier;
  recommendedAction: string;
}

export interface PortfolioSummary {
  totalPolicies: number;
  adaptiveReadyCount: number;
  catchUpReadyCount: number;
  fixedReadyCount: number;
  adaptiveReadyRatePct: number;
  catchUpReadyRatePct: number;
  fixedReadyRatePct: number;
  simulatedLiftPp: number;
  earlyWarningCount: number;
  totalMonthlyPremiumAtStake: number;
  adaptiveCoveredPremium: number;
  catchUpCoveredPremium: number;
  fixedCoveredPremium: number;
  tierDistribution: {
    ready: number;
    watch: number;
    at_risk: number;
  };
  policies: SyntheticPolicyholder[];
}

interface SeedSpec {
  id: string;
  name: string;
  city: string;
  segment: Exclude<CohortSegment, "all">;
  segmentLabel: string;
  premium: number;
  cap: number;
  buffer: number;
  rows: [number, number][];
}

/**
 * Deterministic, transparent synthetic cohort derived purely from APE simulations.
 * Illustrative hackathon simulation only — not real SBI Life policyholder data.
 */
const SYNTHETIC_COHORT_SEEDS: SeedSpec[] = [
  {
    id: "SYN-101",
    name: "Rahul K.",
    city: "Pune",
    segment: "delivery",
    segmentLabel: "Delivery Partner",
    premium: 600,
    cap: 30,
    buffer: 0,
    rows: [[5000, 3800], [2500, 2400], [6000, 4000], [3500, 3200]],
  },
  {
    id: "SYN-102",
    name: "Vikram S.",
    city: "Delhi",
    segment: "delivery",
    segmentLabel: "Delivery Partner",
    premium: 600,
    cap: 30,
    buffer: 0,
    rows: [[4800, 3700], [2300, 2400], [1600, 2400], [2100, 2400]],
  },
  {
    id: "SYN-103",
    name: "Deepak M.",
    city: "Hyderabad",
    segment: "delivery",
    segmentLabel: "Delivery Partner",
    premium: 750,
    cap: 30,
    buffer: 100,
    rows: [[5500, 3900], [2800, 2700], [6200, 4000], [4100, 3400]],
  },
  {
    id: "SYN-104",
    name: "Imran S.",
    city: "Mumbai",
    segment: "cab_driver",
    segmentLabel: "Cab Driver",
    premium: 1200,
    cap: 25,
    buffer: 300,
    rows: [[7800, 5200], [4800, 4600], [8600, 5400], [6400, 5000]],
  },
  {
    id: "SYN-105",
    name: "Suresh P.",
    city: "Bengaluru",
    segment: "cab_driver",
    segmentLabel: "Cab Driver",
    premium: 1200,
    cap: 25,
    buffer: 300,
    rows: [[7000, 5200], [4200, 4800], [5100, 5000], [5800, 4900]],
  },
  {
    id: "SYN-106",
    name: "Manoj T.",
    city: "Chennai",
    segment: "cab_driver",
    segmentLabel: "Cab Driver",
    premium: 1000,
    cap: 28,
    buffer: 200,
    rows: [[7200, 5100], [4900, 4700], [7900, 5200], [5600, 4900]],
  },
  {
    id: "SYN-107",
    name: "Asha D.",
    city: "Jaipur",
    segment: "home_entrepreneur",
    segmentLabel: "Home Entrepreneur",
    premium: 900,
    cap: 30,
    buffer: 200,
    rows: [[4800, 3100], [3200, 3000], [6400, 3400], [4400, 3200]],
  },
  {
    id: "SYN-108",
    name: "Kavita R.",
    city: "Lucknow",
    segment: "home_entrepreneur",
    segmentLabel: "Home Entrepreneur",
    premium: 800,
    cap: 28,
    buffer: 150,
    rows: [[4200, 3100], [2900, 3000], [5400, 3200], [3900, 3100]],
  },
  {
    id: "SYN-109",
    name: "Meena B.",
    city: "Ahmedabad",
    segment: "home_entrepreneur",
    segmentLabel: "Home Entrepreneur",
    premium: 900,
    cap: 25,
    buffer: 200,
    rows: [[3600, 3100], [2800, 3000], [3400, 3100], [3100, 3000]],
  },
  {
    id: "SYN-110",
    name: "Neha V.",
    city: "Bengaluru",
    segment: "freelancer",
    segmentLabel: "Freelancer",
    premium: 1800,
    cap: 25,
    buffer: 500,
    rows: [[12500, 6200], [3500, 5800], [11800, 6200], [4200, 5800]],
  },
  {
    id: "SYN-111",
    name: "Arjun N.",
    city: "Mumbai",
    segment: "freelancer",
    segmentLabel: "Freelancer",
    premium: 1500,
    cap: 25,
    buffer: 400,
    rows: [[11000, 6000], [2800, 5600], [9800, 6000], [3600, 5600]],
  },
  {
    id: "SYN-112",
    name: "Priya C.",
    city: "Kolkata",
    segment: "freelancer",
    segmentLabel: "Freelancer",
    premium: 1500,
    cap: 25,
    buffer: 500,
    rows: [[6500, 5800], [3100, 5600], [7200, 5800], [4200, 5600]],
  },
  {
    id: "SYN-113",
    name: "Rajesh G.",
    city: "Indore",
    segment: "small_business",
    segmentLabel: "Small Business",
    premium: 1500,
    cap: 28,
    buffer: 400,
    rows: [[9400, 6400], [6100, 5900], [10800, 6800], [7800, 6200]],
  },
  {
    id: "SYN-114",
    name: "Ramesh Y.",
    city: "Surat",
    segment: "small_business",
    segmentLabel: "Small Business",
    premium: 1400,
    cap: 25,
    buffer: 300,
    rows: [[8900, 6200], [5800, 5900], [9600, 6400], [6900, 6000]],
  },
  {
    id: "SYN-115",
    name: "Sunita J.",
    city: "Nagpur",
    segment: "small_business",
    segmentLabel: "Small Business",
    premium: 1200,
    cap: 25,
    buffer: 300,
    rows: [[6500, 5900], [5400, 5800], [6800, 6000], [5700, 5800]],
  },
];

export function simulateSyntheticPortfolio(
  segment: CohortSegment = "all",
  macroShockPct = 0
): PortfolioSummary {
  const filtered =
    segment === "all"
      ? SYNTHETIC_COHORT_SEEDS
      : SYNTHETIC_COHORT_SEEDS.filter((s) => s.segment === segment);

  const policies: SyntheticPolicyholder[] = filtered.map((seed) => {
    const adjustedRows: [number, number][] = seed.rows.map(([inc, cost]) => [
      Math.max(0, Math.round(inc * (1 + macroShockPct / 100))),
      cost,
    ]);

    const cycle: CycleState = {
      personaKey: "custom",
      scenario: "custom",
      premium: seed.premium,
      opening: 0,
      cap: seed.cap,
      buffer: seed.buffer,
      rows: adjustedRows,
      records: [],
    };

    const plan = computeAdaptivePlan(cycle);
    const adaptiveReady = plan.gap === 0;
    const catchUpReady = plan.catchUpGap === 0;
    const fixedReady = plan.fixedGap === 0;
    const readinessRatio = plan.forecast / seed.premium;

    let riskTier: RiskTier = "ready";
    let recommendedAction = "Automated positive readiness check-in";
    if (!adaptiveReady && readinessRatio < 0.7) {
      riskTier = "at_risk";
      recommendedAction = "Proactive authorised servicing outreach (grace / mode review)";
    } else if (!adaptiveReady) {
      riskTier = "watch";
      recommendedAction = "Send non-coercive early shortfall nudge + recovery plan";
    }

    return {
      id: seed.id,
      name: seed.name,
      city: seed.city,
      segment: seed.segment,
      segmentLabel: seed.segmentLabel,
      monthlyPremium: seed.premium,
      adaptiveForecast: plan.forecast,
      catchUpForecast: plan.catchUpForecast,
      fixedForecast: plan.fixedForecast,
      adaptiveGap: plan.gap,
      catchUpGap: plan.catchUpGap,
      fixedGap: plan.fixedGap,
      adaptiveReady,
      catchUpReady,
      fixedReady,
      riskTier,
      recommendedAction,
    };
  });

  const totalPolicies = policies.length;
  const adaptiveReadyCount = policies.filter((p) => p.adaptiveReady).length;
  const catchUpReadyCount = policies.filter((p) => p.catchUpReady).length;
  const fixedReadyCount = policies.filter((p) => p.fixedReady).length;
  const adaptiveReadyRatePct = totalPolicies
    ? Math.round((adaptiveReadyCount / totalPolicies) * 100)
    : 0;
  const catchUpReadyRatePct = totalPolicies
    ? Math.round((catchUpReadyCount / totalPolicies) * 100)
    : 0;
  const fixedReadyRatePct = totalPolicies
    ? Math.round((fixedReadyCount / totalPolicies) * 100)
    : 0;

  return {
    totalPolicies,
    adaptiveReadyCount,
    catchUpReadyCount,
    fixedReadyCount,
    adaptiveReadyRatePct,
    catchUpReadyRatePct,
    fixedReadyRatePct,
    simulatedLiftPp: adaptiveReadyRatePct - fixedReadyRatePct,
    earlyWarningCount: policies.filter((p) => p.riskTier !== "ready").length,
    totalMonthlyPremiumAtStake: policies.reduce(
      (s, p) => s + p.monthlyPremium,
      0
    ),
    adaptiveCoveredPremium: policies.reduce((s, p) => s + p.adaptiveForecast, 0),
    catchUpCoveredPremium: policies.reduce((s, p) => s + p.catchUpForecast, 0),
    fixedCoveredPremium: policies.reduce((s, p) => s + p.fixedForecast, 0),
    tierDistribution: {
      ready: policies.filter((p) => p.riskTier === "ready").length,
      watch: policies.filter((p) => p.riskTier === "watch").length,
      at_risk: policies.filter((p) => p.riskTier === "at_risk").length,
    },
    policies,
  };
}

export function buildPortfolioReportCsv(summary: PortfolioSummary): string {
  const header =
    "policy_id,name,city,segment,monthly_premium_inr,adaptive_forecast_inr,fixed_forecast_inr,adaptive_gap_inr,risk_tier,recommended_action";
  const rows = summary.policies.map((p) =>
    [
      p.id,
      p.name,
      p.city,
      p.segmentLabel,
      p.monthlyPremium,
      p.adaptiveForecast,
      p.fixedForecast,
      p.adaptiveGap,
      p.riskTier,
      `"${p.recommendedAction}"`,
    ].join(",")
  );
  return [header, ...rows].join("\n");
}
