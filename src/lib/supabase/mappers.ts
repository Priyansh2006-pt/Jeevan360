import type { CycleState, PersonaKey, ScenarioKey } from "@/lib/ape/types";

export interface DbCycleRow {
  id: string;
  title: string;
  persona_key?: PersonaKey;
  scenario_key: ScenarioKey;
  premium_target_inr: number;
  opening_reserve_inr: number;
  surplus_cap_pct: number;
  weekly_buffer_inr: number;
  due_date: string | null;
}

export interface DbWeekRow {
  week_number: number;
  net_income_inr: number;
  essential_expenses_inr: number;
}

export interface DbRecordRow {
  week_number: number;
  net_income_inr: number;
  essential_expenses_inr: number;
  contribution_inr: number;
  recorded_at: string;
}

export function mapDbToCycleState(
  cycle: DbCycleRow,
  weeks: DbWeekRow[],
  records: DbRecordRow[]
): CycleState {
  const sortedWeeks = [...weeks].sort((a, b) => a.week_number - b.week_number);
  const sortedRecords = [...records].sort(
    (a, b) => a.week_number - b.week_number
  );

  return {
    id: cycle.id,
    title: cycle.title,
    personaKey: cycle.persona_key ?? "rahul",
    scenario: cycle.scenario_key,
    premium: cycle.premium_target_inr,
    opening: cycle.opening_reserve_inr,
    cap: cycle.surplus_cap_pct,
    buffer: cycle.weekly_buffer_inr,
    dueDate: cycle.due_date ?? undefined,
    rows: sortedWeeks.map((w) => [w.net_income_inr, w.essential_expenses_inr]),
    records: sortedRecords.map((r) => ({
      week: r.week_number,
      income: r.net_income_inr,
      cost: r.essential_expenses_inr,
      contribution: r.contribution_inr,
      recordedAt: r.recorded_at,
    })),
  };
}
