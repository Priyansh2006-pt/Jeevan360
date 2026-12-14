import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { computeAdaptivePlan, validateContribution } from "@/lib/ape/engine";
import { mapDbToCycleState } from "../../route";
import { MAX_INR, type ScenarioKey } from "@/lib/ape/types";

const RecordContributionSchema = z.object({
  contribution: z.number().int().min(0).max(MAX_INR),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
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

  const body = await request.json().catch(() => null);
  const parsed = RecordContributionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Contribution must be a valid whole-rupee integer." },
      { status: 400 }
    );
  }

  const [{ data: cycleRow }, { data: weeks }, { data: records }] =
    await Promise.all([
      supabase
        .from("protection_cycles")
        .select("*")
        .eq("id", id)
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("cycle_weeks")
        .select("*")
        .eq("cycle_id", id)
        .order("week_number", { ascending: true }),
      supabase
        .from("contribution_records")
        .select("*")
        .eq("cycle_id", id)
        .order("week_number", { ascending: true }),
    ]);

  if (!cycleRow) {
    return NextResponse.json({ error: "Cycle not found" }, { status: 404 });
  }

  const cycle = mapDbToCycleState(
    cycleRow as {
      id: string;
      title: string;
      scenario_key: ScenarioKey;
      premium_target_inr: number;
      opening_reserve_inr: number;
      surplus_cap_pct: number;
      weekly_buffer_inr: number;
      due_date: string | null;
    },
    weeks ?? [],
    records ?? []
  );

  // Authoritative server-side APE guardrail validation
  const validation = validateContribution(cycle, parsed.data.contribution);
  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.error, maxAllowed: validation.maxAllowed },
      { status: 422 }
    );
  }

  const plan = computeAdaptivePlan(cycle);
  const weekIdx = plan.start;
  const [income, cost] = cycle.rows[weekIdx];
  const reserveAfter = plan.actual + parsed.data.contribution;

  const { error: insertErr } = await supabase
    .from("contribution_records")
    .insert({
      cycle_id: id,
      week_number: weekIdx + 1,
      net_income_inr: income,
      essential_expenses_inr: cost,
      affordable_limit_inr: plan.maxCurrent,
      suggested_amount_inr: plan.nextSuggested,
      contribution_inr: parsed.data.contribution,
      reserve_after_inr: reserveAfter,
    });

  if (insertErr) {
    return NextResponse.json({ error: insertErr.message }, { status: 500 });
  }

  const updatedCycle = {
    ...cycle,
    records: [
      ...cycle.records,
      {
        week: weekIdx + 1,
        income,
        cost,
        contribution: parsed.data.contribution,
        recordedAt: new Date().toISOString(),
      },
    ],
  };

  return NextResponse.json({
    cycle: updatedCycle,
    plan: computeAdaptivePlan(updatedCycle),
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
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

  // LIFO undo: delete only the latest recorded week
  const { data: latest } = await supabase
    .from("contribution_records")
    .select("id, week_number")
    .eq("cycle_id", id)
    .order("week_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!latest) {
    return NextResponse.json(
      { error: "No recorded weeks to undo." },
      { status: 404 }
    );
  }

  const { error } = await supabase
    .from("contribution_records")
    .delete()
    .eq("id", latest.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ undoneWeek: latest.week_number });
}
