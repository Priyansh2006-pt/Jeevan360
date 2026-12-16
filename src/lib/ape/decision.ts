import type { ProtectionPreference } from "./types";

export interface CausalDecisionInput {
  currentIncome: number;
  currentEssentials: number;
  buffer: number;
  capPct: number;
  remainingGoal: number;
  currentCapacity: number;
  estimatedFutureCapacity: number;
  weekIndex: number; // 0-based week index (0 = Week 1)
  totalWeeks: number;
  remainingEligibleWeeks: number; // eligible weeks remaining including current week
  preference: ProtectionPreference;
}

export interface CausalDecisionOutput {
  contribution: number;
  proportionalBase: number; // A
  maxAffordable: number; // M = min(C, G)
  riskWeight: number | null; // populated for premium_priority
  completedEarly: boolean;
  reasonCode:
    | "no_eligible_weeks"
    | "goal_met"
    | "zero_capacity"
    | "liquidity_first_proportional"
    | "balanced_safe_target_completion"
    | "balanced_proportional_plus"
    | "premium_priority_immediate_completion"
    | "premium_priority_risk_weighted";
}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Shared APE 3.0 causal decision function used identically by the customer
 * workspace and the Protection Impact Engine (PIE).
 *
 * Guardrails enforced unconditionally:
 *   - Essentials + buffer deducted before calculating capacity C
 *   - Contribution never exceeds M = min(C, G)
 *   - Contribution is ₹0 when C <= 0, G <= 0, or remainingEligibleWeeks <= 0
 */
export function decideAdaptiveContribution(
  input: CausalDecisionInput
): CausalDecisionOutput {
  const G = Math.max(0, Math.floor(input.remainingGoal));
  const disposable = Math.max(
    0,
    input.currentIncome - input.currentEssentials - input.buffer
  );
  const derivedCapacity = Math.floor((disposable * Math.max(0, Math.min(100, input.capPct))) / 100);
  // Enforce the stricter of derivedCapacity and passed currentCapacity so guardrails can never be bypassed
  const C = Math.max(0, Math.min(Math.floor(input.currentCapacity), derivedCapacity));
  const M = Math.min(C, G);

  if (input.remainingEligibleWeeks <= 0) {
    return {
      contribution: 0,
      proportionalBase: 0,
      maxAffordable: 0,
      riskWeight: null,
      completedEarly: false,
      reasonCode: "no_eligible_weeks",
    };
  }

  if (G <= 0) {
    return {
      contribution: 0,
      proportionalBase: 0,
      maxAffordable: 0,
      riskWeight: null,
      completedEarly: false,
      reasonCode: "goal_met",
    };
  }

  if (C <= 0) {
    return {
      contribution: 0,
      proportionalBase: 0,
      maxAffordable: 0,
      riskWeight: null,
      completedEarly: false,
      reasonCode: "zero_capacity",
    };
  }

  const F = Math.max(0, Math.floor(input.estimatedFutureCapacity));
  const denom = C + F;
  const A = denom > 0 ? Math.min(M, Math.ceil((G * C) / denom)) : 0;

  if (input.preference === "liquidity_first") {
    return {
      contribution: A,
      proportionalBase: A,
      maxAffordable: M,
      riskWeight: null,
      completedEarly: false,
      reasonCode: "liquidity_first_proportional",
    };
  }

  if (input.preference === "balanced") {
    const base = Math.min(M, Math.ceil(A + 0.15 * (M - A)));
    if (input.weekIndex >= 1 && C >= G) {
      return {
        contribution: M,
        proportionalBase: A,
        maxAffordable: M,
        riskWeight: null,
        completedEarly: true,
        reasonCode: "balanced_safe_target_completion",
      };
    }
    return {
      contribution: base,
      proportionalBase: A,
      maxAffordable: M,
      riskWeight: null,
      completedEarly: false,
      reasonCode: "balanced_proportional_plus",
    };
  }

  // Premium Priority — Risk-Aware Adaptive Front-Loading
  const elapsedCycleFraction =
    input.weekIndex / Math.max(1, input.totalWeeks - 1);
  const riskWeight = clampNumber(
    0.25 + (0.35 * G) / Math.max(1, C + F) + 0.15 * elapsedCycleFraction,
    0.25,
    0.85
  );

  if (C >= G) {
    return {
      contribution: M,
      proportionalBase: A,
      maxAffordable: M,
      riskWeight,
      completedEarly: true,
      reasonCode: "premium_priority_immediate_completion",
    };
  }

  const contribution = Math.min(M, Math.ceil(A + riskWeight * (M - A)));
  return {
    contribution,
    proportionalBase: A,
    maxAffordable: M,
    riskWeight,
    completedEarly: false,
    reasonCode: "premium_priority_risk_weighted",
  };
}

export const PROTECTION_PREFERENCE_META: Record<
  ProtectionPreference,
  {
    label: string;
    labelHi: string;
    shortLabel: string;
    tagline: string;
    taglineHi: string;
    description: string;
    descriptionHi: string;
    tradeOffNote: string;
    tradeOffNoteHi: string;
    recommended?: boolean;
  }
> = {
  liquidity_first: {
    label: "Liquidity First",
    labelHi: "नकदी प्राथमिकता (Legacy APE)",
    shortLabel: "Liquidity",
    tagline: "Legacy proportional pacing",
    taglineHi: "पारंपरिक आनुपातिक गति",
    description:
      "Preserves maximum disposable cash in early weeks by spreading the goal purely proportionally across expected capacity.",
    descriptionHi:
      "शुरुआती हफ्तों में अधिकतम नकदी हाथ में रखता है और लक्ष्य को अपेक्षित क्षमता के अनुपात में बांटता है।",
    tradeOffNote:
      "Retains more early cash, but leaves higher exposure if an unexpected income shock hits late in the cycle.",
    tradeOffNoteHi:
      "शुरुआत में अधिक नकदी बचती है, लेकिन अंतिम हफ्तों में झटका आने पर कमी का जोखिम अधिक रहता है।",
  },
  balanced: {
    label: "Balanced Protection",
    labelHi: "संतुलित सुरक्षा",
    shortLabel: "Balanced",
    tagline: "Safe target completion (Proposed default)",
    taglineHi: "सुरक्षित लक्ष्य पूर्णता (सुझाया गया)",
    description:
      "Adds a modest 15% buffer toward your safe cap and completes the remaining goal from Week 2 onward whenever affordable surplus covers it.",
    descriptionHi:
      "सुरक्षित सीमा की ओर 15% हल्का बफर जोड़ता है और सप्ताह 2 से जब भी सुरक्षित अधिशेष पर्याप्त हो, लक्ष्य पूरा कर देता है।",
    tradeOffNote:
      "Substantially improves readiness against late-cycle shocks while preserving Week 1 cash flexibility.",
    tradeOffNoteHi:
      "पहले सप्ताह की नकदी सुरक्षित रखते हुए अंतिम हफ्तों के झटकों से प्रीमियम तैयारी को काफी मजबूत बनाता है।",
    recommended: true,
  },
  premium_priority: {
    label: "Premium Priority",
    labelHi: "प्रीमियम प्राथमिकता",
    shortLabel: "Priority",
    tagline: "Risk-aware adaptive front-loading",
    taglineHi: "जोखिम-सचेत अग्रिम तैयारी",
    description:
      "Dynamically scales contributions using remaining goal pressure and cycle elapsed time, completing the goal as soon as safe capacity allows—even in Week 1.",
    descriptionHi:
      "शेष लक्ष्य के दबाव और बीते समय के अनुसार योगदान बढ़ाता है और सुरक्षित क्षमता होते ही—सप्ताह 1 में भी—लक्ष्य पूरा कर देता है।",
    tradeOffNote:
      "Maximizes adaptive protection against shocks while staying strictly within your cap, with less unspent cash in early weeks.",
    tradeOffNoteHi:
      "आपकी तय सीमा के भीतर रहकर झटकों से अधिकतम सुरक्षा देता है, हालांकि शुरुआती हफ्तों में नकदी कम बचती है।",
  },
};
