import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createFreshCycle } from "@/lib/ape/scenarios";
import { computeAdaptivePlan } from "@/lib/ape/engine";
import type { CycleState, ScenarioKey } from "@/lib/ape/types";

interface DbCycleRow {
  id: string;
  title: string;
  scenario_key: ScenarioKey;
  premium_target_inr: number;
  opening_reserve_inr: number;
  surplus_cap_pct: number;
  weekly_buffer_inr: number;
  due_date: string | null;
}

interface DbWeekRow {
  week_number: number;
  net_income_inr: number;
  essential_expenses_inr: number;
}

interface DbRecordRow {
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
  const sortedRecords = [...records].sort((a, b) => a.week_number - b.week_number);

  return {
    id: cycle.id,
    title: cycle.title,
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

const CreateCycleSchema = z.object({
  scenario: z.enum(["variable", "shock", "steady", "zero"]).default("variable"),
});

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { mode: "demo", message: "Supabase not configured; use local demo mode." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: existingCycles, error: cycleErr } = await supabase
    .from("protection_cycles")
    .select("*")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1);

  if (cycleErr) {
    return NextResponse.json({ error: cycleErr.message }, { status: 500 });
  }

  let activeCycle = existingCycles?.[0] as DbCycleRow | undefined;

  // Auto-seed a default Rahul variable-income cycle for first-time authenticated users
  if (!activeCycle) {
    const seed = createFreshCycle("variable");
    const { data: inserted, error: insertErr } = await supabase
      .from("protection_cycles")
      .insert({
        user_id: user.id,
        title: seed.title,
        scenario_key: seed.scenario,
        premium_target_inr: seed.premium,
        opening_reserve_inr: seed.opening,
        surplus_cap_pct: seed.cap,
        weekly_buffer_inr: seed.buffer,
        total_weeks: seed.rows.length,
        due_date: seed.dueDate ?? null,
        is_active: true,
      })
      .select()
      .single();

    if (insertErr || !inserted) {
      return NextResponse.json(
        { error: insertErr?.message ?? "Failed to initialize cycle" },
        { status: 500 }
      );
    }

    activeCycle = inserted as DbCycleRow;

    const weekPayload = seed.rows.map(([income, cost], i) => ({
      cycle_id: activeCycle!.id,
      week_number: i + 1,
      net_income_inr: income,
      essential_expenses_inr: cost,
    }));

    const { error: weeksErr } = await supabase
      .from("cycle_weeks")
      .insert(weekPayload);
    if (weeksErr) {
      return NextResponse.json({ error: weeksErr.message }, { status: 500 });
    }
  }

  const [{ data: weeks }, { data: records }] = await Promise.all([
    supabase
      .from("cycle_weeks")
      .select("*")
      .eq("cycle_id", activeCycle.id)
      .order("week_number", { ascending: true }),
    supabase
      .from("contribution_records")
      .select("*")
      .eq("cycle_id", activeCycle.id)
      .order("week_number", { ascending: true }),
  ]);

  const cycle = mapDbToCycleState(
    activeCycle,
    (weeks ?? []) as DbWeekRow[],
    (records ?? []) as DbRecordRow[]
  );

  return NextResponse.json({
    cycle,
    plan: computeAdaptivePlan(cycle),
  });
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = CreateCycleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid scenario" }, { status: 400 });
  }

  // Deactivate previous active cycles so history is preserved
  await supabase
    .from("protection_cycles")
    .update({ is_active: false })
    .eq("user_id", user.id)
    .eq("is_active", true);

  const seed = createFreshCycle(parsed.data.scenario);
  const { data: inserted, error: insertErr } = await supabase
    .from("protection_cycles")
    .insert({
      user_id: user.id,
      title: seed.title,
      scenario_key: seed.scenario,
      premium_target_inr: seed.premium,
      opening_reserve_inr: seed.opening,
      surplus_cap_pct: seed.cap,
      weekly_buffer_inr: seed.buffer,
      total_weeks: seed.rows.length,
      due_date: seed.dueDate ?? null,
      is_active: true,
    })
    .select()
    .single();

  if (insertErr || !inserted) {
    return NextResponse.json(
      { error: insertErr?.message ?? "Failed to create cycle" },
      { status: 500 }
    );
  }

  const weekPayload = seed.rows.map(([income, cost], i) => ({
    cycle_id: inserted.id,
    week_number: i + 1,
    net_income_inr: income,
    essential_expenses_inr: cost,
  }));

  const { error: weeksErr } = await supabase
    .from("cycle_weeks")
    .insert(weekPayload);
  if (weeksErr) {
    return NextResponse.json({ error: weeksErr.message }, { status: 500 });
  }

  const cycle: CycleState = { ...seed, id: inserted.id };
  return NextResponse.json({ cycle, plan: computeAdaptivePlan(cycle) });
}
