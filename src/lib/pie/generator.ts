import { createSeededRng } from "./prng";
import type {
  PieOccupation,
  PieSimulationConfig,
  RealizedWeek,
  ShockEventType,
  SyntheticPolicyholderAgent,
} from "./types";

export interface OccupationSpec {
  key: PieOccupation;
  label: string;
  weight: number;
  incomeMean: number;
  incomeCv: number; // coefficient of variation
  costRatioMean: number; // essential expenses as fraction of baseline income
  basePremium: number;
  baseBuffer: number;
}

/**
 * Explicitly hypothetical Indian irregular-income occupation distributions.
 * Used solely for reproducible synthetic benchmarking — not empirical SBI Life data.
 */
export const OCCUPATION_SPECS: Record<PieOccupation, OccupationSpec> = {
  delivery: {
    key: "delivery",
    label: "Delivery Partner",
    weight: 0.28,
    incomeMean: 4400,
    incomeCv: 0.34,
    costRatioMean: 0.72,
    basePremium: 650,
    baseBuffer: 100,
  },
  cab_driver: {
    key: "cab_driver",
    label: "Cab Driver",
    weight: 0.22,
    incomeMean: 6800,
    incomeCv: 0.3,
    costRatioMean: 0.73,
    basePremium: 1100,
    baseBuffer: 250,
  },
  home_entrepreneur: {
    key: "home_entrepreneur",
    label: "Home Entrepreneur",
    weight: 0.18,
    incomeMean: 4700,
    incomeCv: 0.32,
    costRatioMean: 0.69,
    basePremium: 850,
    baseBuffer: 150,
  },
  freelancer: {
    key: "freelancer",
    label: "Freelancer",
    weight: 0.16,
    incomeMean: 8200,
    incomeCv: 0.48,
    costRatioMean: 0.68,
    basePremium: 1500,
    baseBuffer: 400,
  },
  small_business: {
    key: "small_business",
    label: "Small Business Owner",
    weight: 0.16,
    incomeMean: 8600,
    incomeCv: 0.28,
    costRatioMean: 0.72,
    basePremium: 1400,
    baseBuffer: 350,
  },
};

export const OCCUPATION_LIST: OccupationSpec[] = [
  OCCUPATION_SPECS.delivery,
  OCCUPATION_SPECS.cab_driver,
  OCCUPATION_SPECS.home_entrepreneur,
  OCCUPATION_SPECS.freelancer,
  OCCUPATION_SPECS.small_business,
];

const WEIGHTED_OCCUPATIONS = OCCUPATION_LIST.map((o) => ({
  item: o.key,
  weight: o.weight,
}));

export function generateSyntheticCohort(
  config: PieSimulationConfig
): SyntheticPolicyholderAgent[] {
  const rng = createSeededRng(config.seed);
  const count = Math.max(100, Math.min(10_000, Math.floor(config.populationSize)));
  const weeksPerCycle = Math.max(2, Math.min(12, Math.floor(config.weeksPerCycle)));
  const agents: SyntheticPolicyholderAgent[] = new Array(count);

  for (let i = 0; i < count; i++) {
    const occupation: PieOccupation =
      config.occupationFilter === "all"
        ? rng.pickWeighted(WEIGHTED_OCCUPATIONS)
        : config.occupationFilter;
    const spec = OCCUPATION_SPECS[occupation];

    // Individual baseline variation around occupation mean
    const indivIncomeMult = Math.max(0.65, Math.min(1.5, rng.nextNormal(1.0, 0.16)));
    const baselineIncome = Math.round((spec.incomeMean * indivIncomeMult) / 50) * 50;

    const costRatio = Math.max(
      0.52,
      Math.min(0.92, rng.nextNormal(spec.costRatioMean, 0.08))
    );
    const baselineCost = Math.round((baselineIncome * costRatio) / 50) * 50;

    const premium = Math.max(
      100,
      Math.round((spec.basePremium * config.premiumMultiplier * rng.nextNormal(1.0, 0.1)) / 50) * 50
    );
    const buffer = Math.max(
      0,
      Math.round((spec.baseBuffer * rng.nextNormal(1.0, 0.25)) / 50) * 50
    );
    const capPct = Math.max(
      5,
      Math.min(50, Math.round(config.contributionCapPct))
    );

    // Seasonal earnings multiplier (e.g. monsoon dip 0.85 to festival lift 1.15)
    const seasonalFactor = Math.max(0.82, Math.min(1.18, rng.nextNormal(1.0, 0.09)));

    const weeks: RealizedWeek[] = new Array(weeksPerCycle);
    let experiencedShock = false;

    for (let w = 0; w < weeksPerCycle; w++) {
      const effectiveCv = spec.incomeCv * config.volatilityScale;
      const rawIncomeMult = Math.max(0.15, rng.nextNormal(seasonalFactor, effectiveCv));
      let income = Math.max(0, Math.round((baselineIncome * rawIncomeMult) / 10) * 10);

      const costNoise = Math.max(0.88, Math.min(1.15, rng.nextNormal(1.0, 0.05)));
      let cost = Math.max(0, Math.round((baselineCost * costNoise) / 10) * 10);

      let shockType: ShockEventType = "none";
      let shockAmountInr = 0;

      if (rng.nextBool(config.shockProbability)) {
        experiencedShock = true;
        const roll = rng.next();
        if (roll < 0.35) {
          shockType = "medical_emergency";
          shockAmountInr = rng.nextInt(8, 25) * 100;
          cost += shockAmountInr;
        } else if (roll < 0.7) {
          shockType = "vehicle_repair";
          shockAmountInr = rng.nextInt(6, 18) * 100;
          cost += shockAmountInr;
        } else {
          shockType = "missed_work_week";
          const dropPct = 0.75 + rng.next() * 0.25;
          shockAmountInr = Math.round(income * dropPct);
          income = Math.max(0, income - shockAmountInr);
        }
      }

      weeks[w] = {
        week: w + 1,
        income,
        cost,
        shockType,
        shockAmountInr,
      };
    }

    agents[i] = {
      id: i + 1,
      occupation,
      baselineIncome,
      baselineCost,
      premium,
      buffer,
      capPct,
      seasonalFactor,
      weeks,
      experiencedShock,
    };
  }

  return agents;
}
