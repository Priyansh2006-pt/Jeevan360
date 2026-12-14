import { describe, expect, it } from "vitest";
import {
  applyShockSimulation,
  buildActivityCsv,
  calculateWeeklyCapacity,
  computeAdaptivePlan,
  validateContribution,
} from "./engine";
import { createFreshCycle, SHOCK_PRESETS } from "./scenarios";

describe("Adaptive Protection Engine (APE) — V2 Mathematical Parity", () => {
  it("computes weekly affordable capacity with essentials and buffer deducted first", () => {
    expect(calculateWeeklyCapacity(5000, 3800, 30, 0)).toBe(360);
    expect(calculateWeeklyCapacity(2500, 2400, 30, 0)).toBe(30);
    expect(calculateWeeklyCapacity(2000, 2500, 30, 0)).toBe(0);
    expect(calculateWeeklyCapacity(5000, 3800, 30, 500)).toBe(210);
    expect(calculateWeeklyCapacity(5000, 3800, 0, 0)).toBe(0);
  });

  it("matches V2 Variable Income scenario exactly (Adaptive ₹600 vs Fixed ₹420)", () => {
    const cycle = createFreshCycle("variable");
    const plan = computeAdaptivePlan(cycle);

    expect(plan.capacities).toEqual([360, 30, 600, 90]);
    expect(plan.forecast).toBe(600);
    expect(plan.fixedForecast).toBe(420);
    expect(plan.gap).toBe(0);
    expect(plan.fixedGap).toBe(180);
    expect(plan.adaptiveAdvantage).toBe(180);
    expect(plan.status).toBe("on_track");
    expect(plan.maxCurrent).toBe(360);
    // Sum of adaptive allocations equals goal (600)
    expect(plan.adaptive.reduce((a, b) => a + b, 0)).toBe(600);
    expect(plan.fixed).toEqual([150, 30, 150, 90]);
  });

  it("matches V2 Income Shock scenario and raises early shortfall warning of ₹210", () => {
    const cycle = createFreshCycle("shock");
    const plan = computeAdaptivePlan(cycle);

    expect(plan.capacities).toEqual([360, 30, 0, 0]);
    expect(plan.forecast).toBe(390);
    expect(plan.gap).toBe(210);
    expect(plan.status).toBe("shortfall_risk");
  });

  it("matches V2 Steady Income scenario (Adaptive and Fixed both reach ₹600)", () => {
    const cycle = createFreshCycle("steady");
    const plan = computeAdaptivePlan(cycle);

    expect(plan.capacities).toEqual([240, 240, 240, 240]);
    expect(plan.forecast).toBe(600);
    expect(plan.fixedForecast).toBe(600);
    expect(plan.adaptiveAdvantage).toBe(0);
    expect(plan.gap).toBe(0);
  });

  it("protects essentials in No Surplus scenario (₹0 suggested, ₹600 gap)", () => {
    const cycle = createFreshCycle("zero");
    const plan = computeAdaptivePlan(cycle);

    expect(plan.capacities).toEqual([0, 0, 0, 0]);
    expect(plan.adaptive).toEqual([0, 0, 0, 0]);
    expect(plan.nextSuggested).toBe(0);
    expect(plan.maxCurrent).toBe(0);
    expect(plan.gap).toBe(600);
    expect(plan.status).toBe("shortfall_risk");
  });

  it("recalculates remaining weeks cleanly after recording ₹0 in Week 1", () => {
    const cycle = createFreshCycle("variable");
    cycle.records.push({
      week: 1,
      income: 5000,
      cost: 3800,
      contribution: 0,
    });

    const plan = computeAdaptivePlan(cycle);
    expect(plan.start).toBe(1);
    expect(plan.actual).toBe(0);
    expect(plan.goal).toBe(600);
    // Remaining capacities: [30, 600, 90] => total 720 >= 600 => still on track!
    expect(plan.forecast).toBe(600);
    expect(plan.gap).toBe(0);
    expect(plan.status).toBe("on_track");
  });

  it("enforces strict whole-rupee and maxCurrent guardrails on contributions", () => {
    const cycle = createFreshCycle("variable");
    expect(validateContribution(cycle, 0).valid).toBe(true);
    expect(validateContribution(cycle, 360).valid).toBe(true);
    expect(validateContribution(cycle, 361).valid).toBe(false);
    expect(validateContribution(cycle, -10).valid).toBe(false);
    expect(validateContribution(cycle, 100.5).valid).toBe(false);
  });

  it("marks target_reached when opening reserve already covers premium", () => {
    const cycle = createFreshCycle("variable");
    cycle.opening = 600;
    const plan = computeAdaptivePlan(cycle);
    expect(plan.goal).toBe(0);
    expect(plan.maxCurrent).toBe(0);
    expect(plan.status).toBe("target_reached");
    expect(plan.recordedReadinessPct).toBe(100);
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
    // Week 1 (recorded) untouched
    expect(shocked.rows[0]).toEqual([5000, 3800]);
    // Week 2..4 reduced by 40%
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
