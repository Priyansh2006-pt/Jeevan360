import { describe, expect, it } from "vitest";
import {
  applyShockSimulation,
  buildActivityCsv,
  calculateWeeklyCapacity,
  computeAdaptivePlan,
  validateContribution,
} from "./engine";
import { createFreshCycle, SHOCK_PRESETS } from "./scenarios";
import { createCycleFromPersona, PERSONA_LIST } from "./personas";
import { simulateSyntheticPortfolio } from "../insurer/portfolio";
import { sanitizeRedirectPath } from "../supabase/redirect";

describe("Adaptive Protection Engine (APE 2.1) — V2 Parity & Deadline Constraints", () => {
  it("computes weekly affordable capacity with essentials and buffer deducted first", () => {
    expect(calculateWeeklyCapacity(5000, 3800, 30, 0)).toBe(360);
    expect(calculateWeeklyCapacity(2500, 2400, 30, 0)).toBe(30);
    expect(calculateWeeklyCapacity(2000, 2500, 30, 0)).toBe(0);
    expect(calculateWeeklyCapacity(5000, 3800, 30, 500)).toBe(210);
    expect(calculateWeeklyCapacity(5000, 3800, 0, 0)).toBe(0);
  });

  it("matches V2 Variable Income scenario exactly when all 4 weeks fit before due date", () => {
    const cycle = createFreshCycle("variable");
    cycle.dueDate = "2027-01-20";
    const plan = computeAdaptivePlan(cycle, {
      referenceDate: new Date("2026-12-15T00:00:00Z"),
    });

    expect(plan.capacities).toEqual([360, 30, 600, 90]);
    expect(plan.forecast).toBe(600);
    expect(plan.fixedForecast).toBe(420);
    expect(plan.gap).toBe(0);
    expect(plan.fixedGap).toBe(180);
    expect(plan.adaptiveAdvantage).toBe(180);
    expect(plan.status).toBe("on_track");
    expect(plan.maxCurrent).toBe(360);
    expect(plan.fixed).toEqual([150, 30, 150, 90]);
  });

  it("excludes post-deadline weeks for partial-week deadlines (10 days -> only 2 weeks eligible)", () => {
    const cycle = createFreshCycle("variable");
    cycle.dueDate = "2026-12-25"; // 10 days after 2026-12-15 -> ceil(10/7) = 2 weeks
    const plan = computeAdaptivePlan(cycle, {
      referenceDate: new Date("2026-12-15T00:00:00Z"),
    });

    expect(plan.daysUntilDue).toBe(10);
    expect(plan.effectiveWeeksBeforeDue).toBe(2);
    // Weeks 3 and 4 are after the deadline and MUST contribute 0
    expect(plan.adaptive[2]).toBe(0);
    expect(plan.adaptive[3]).toBe(0);
    expect(plan.fixed[2]).toBe(0);
    expect(plan.fixed[3]).toBe(0);
    expect(plan.catchUp[2]).toBe(0);
    expect(plan.catchUp[3]).toBe(0);
    expect(plan.weeks[2].afterDeadline).toBe(true);
    expect(plan.weeks[3].afterDeadline).toBe(true);
    // Only Week 1 (360) + Week 2 (30) = 390 can fund the ₹600 due date -> ₹210 gap
    expect(plan.forecast).toBe(390);
    expect(plan.gap).toBe(210);
    // Forecast bands must also exclude post-deadline weeks
    expect(plan.forecastBands[1].projectedReserve).toBe(390);
  });

  it("handles same-day deadline (daysUntilDue === 0 -> only current week eligible)", () => {
    const cycle = createFreshCycle("variable");
    cycle.dueDate = "2026-12-15";
    const plan = computeAdaptivePlan(cycle, {
      referenceDate: new Date("2026-12-15T00:00:00Z"),
    });

    expect(plan.daysUntilDue).toBe(0);
    expect(plan.effectiveWeeksBeforeDue).toBe(1);
    expect(plan.deadlinePressure).toBe("urgent");
    expect(plan.forecast).toBe(360);
    expect(plan.gap).toBe(240);
    expect(plan.weeks[0].afterDeadline).toBe(false);
    expect(plan.weeks[1].afterDeadline).toBe(true);
  });

  it("handles overdue deadline (daysUntilDue < 0 -> 0 unrecorded weeks eligible, recorded reserve preserved)", () => {
    const cycle = createFreshCycle("variable");
    cycle.dueDate = "2026-12-10"; // 5 days overdue
    cycle.records.push({
      week: 1,
      income: 5000,
      cost: 3800,
      contribution: 200,
    });
    const plan = computeAdaptivePlan(cycle, {
      referenceDate: new Date("2026-12-15T00:00:00Z"),
    });

    expect(plan.daysUntilDue).toBe(-5);
    expect(plan.effectiveWeeksBeforeDue).toBe(0);
    expect(plan.deadlinePressure).toBe("overdue");
    expect(plan.actual).toBe(200);
    expect(plan.forecast).toBe(200);
    expect(plan.gap).toBe(400);
    expect(plan.maxCurrent).toBe(0);
    expect(plan.recoveryOptions[0].verifiedResolvesGap).toBe(false);
  });

  it("verifies deficit-aware recovery math on No Surplus scenario (accounts for ₹500/wk deficit)", () => {
    const cycle = createFreshCycle("zero");
    cycle.dueDate = "2027-01-20";
    const plan = computeAdaptivePlan(cycle, {
      referenceDate: new Date("2026-12-15T00:00:00Z"),
    });

    expect(plan.gap).toBe(600);
    // Zero-surplus wording must NOT claim pausing is completely safe without shortfall caveat
    expect(plan.explanation.detail.toLowerCase()).toContain("shortfall");
    const verifiedOpt = plan.recoveryOptions.find(
      (o) => o.id === "verified_extra_income"
    );
    expect(verifiedOpt).toBeDefined();
    expect(verifiedOpt?.verifiedResolvesGap).toBe(true);
  });

  it("produces history-informed forecast when >= 2 weeks are recorded", () => {
    const cycle = createFreshCycle("variable");
    cycle.dueDate = "2027-01-20";
    cycle.records.push(
      { week: 1, income: 5000, cost: 3800, contribution: 200 },
      { week: 2, income: 3000, cost: 2400, contribution: 50 }
    );
    const plan = computeAdaptivePlan(cycle, {
      referenceDate: new Date("2026-12-15T00:00:00Z"),
    });

    expect(plan.historicalAvgIncome).toBe(4000);
    expect(plan.historyInformedForecastReserve).not.toBeNull();
    expect(plan.forecastBands[1].sourceLabel).toBe("history_informed");
  });

  it("enforces strict mathematical invariants across all 5 realistic personas", () => {
    for (const persona of PERSONA_LIST) {
      const cycle = createCycleFromPersona(persona.key);
      cycle.dueDate = "2027-01-20";
      const plan = computeAdaptivePlan(cycle, {
        referenceDate: new Date("2026-12-15T00:00:00Z"),
      });

      expect(plan.forecast).toBeLessThanOrEqual(cycle.premium);
      expect(plan.forecast).toBeGreaterThanOrEqual(plan.fixedForecast);
      expect(plan.nextSuggested).toBeLessThanOrEqual(plan.maxCurrent);
      plan.weeks.forEach((w) => {
        expect(w.adaptiveContribution).toBeLessThanOrEqual(w.capacity);
        expect(w.adaptiveContribution).toBeGreaterThanOrEqual(0);
      });
    }
  });

  it("enforces strict whole-rupee and maxCurrent guardrails on contributions", () => {
    const cycle = createFreshCycle("variable");
    cycle.dueDate = "2027-01-20";
    const opts = { referenceDate: new Date("2026-12-15T00:00:00Z") };
    expect(validateContribution(cycle, 0, opts).valid).toBe(true);
    expect(validateContribution(cycle, 360, opts).valid).toBe(true);
    expect(validateContribution(cycle, 361, opts).valid).toBe(false);
    expect(validateContribution(cycle, -10, opts).valid).toBe(false);
    expect(validateContribution(cycle, 100.5, opts).valid).toBe(false);
  });

  it("applies non-destructive shock simulation only to unrecorded weeks", () => {
    const cycle = createFreshCycle("variable");
    cycle.records.push({
      week: 1,
      income: 5000,
      cost: 3800,
      contribution: 200,
    });

    const shocked = applyShockSimulation(cycle, SHOCK_PRESETS.earnings_drop_40);
    expect(shocked.rows[0]).toEqual([5000, 3800]);
    expect(shocked.rows[1][0]).toBe(1500);
    expect(shocked.rows[2][0]).toBe(3600);
    expect(shocked.rows[3][0]).toBe(2100);
  });

  it("exports activity CSV with running reserve", () => {
    const cycle = createFreshCycle("variable");
    cycle.opening = 50;
    cycle.records.push(
      { week: 1, income: 5000, cost: 3800, contribution: 200 },
      { week: 2, income: 2500, cost: 2400, contribution: 30 }
    );
    const csv = buildActivityCsv(cycle);
    expect(csv).toBe(
      [
        "week,net_income_inr,essential_expenses_inr,simulated_contribution_inr,simulated_reserve_inr",
        "1,5000,3800,200,250",
        "2,2500,2400,30,280",
      ].join("\n")
    );
  });
});

describe("Security & Insurer Portfolio Simulation (with Catch-Up Benchmark)", () => {
  it("prevents open-redirect attacks in OAuth callback next parameter", () => {
    expect(sanitizeRedirectPath("/planner")).toBe("/planner");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/");
    expect(sanitizeRedirectPath("//evil.com/phish")).toBe("/");
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/");
    expect(sanitizeRedirectPath(null)).toBe("/");
  });

  it("produces deterministic, transparent synthetic insurer portfolio metrics including Catch-Up", () => {
    const all = simulateSyntheticPortfolio("all", 0);
    expect(all.totalPolicies).toBe(15);
    expect(all.adaptiveReadyRatePct).toBeGreaterThanOrEqual(all.fixedReadyRatePct);
    expect(all.catchUpCoveredPremium).toBeGreaterThanOrEqual(
      all.fixedCoveredPremium
    );
    expect(all.adaptiveCoveredPremium).toBeGreaterThanOrEqual(
      all.fixedCoveredPremium
    );

    const shocked = simulateSyntheticPortfolio("all", -25);
    expect(shocked.earlyWarningCount).toBeGreaterThanOrEqual(
      all.earlyWarningCount
    );
  });
});
