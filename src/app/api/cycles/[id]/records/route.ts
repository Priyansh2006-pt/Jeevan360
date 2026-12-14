import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { computeAdaptivePlan, validateContribution } from "@/lib/ape/engine";
import { mapDbToCycleState } from "@/lib/supabase/mappers";
import { MAX_INR, type PersonaKey, type ScenarioKey } from "@/lib/ape/types";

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
    return NextResponse.json(
      { error: "Supabase not configured" },
      { status: 503 }
    );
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
      persona_key?: PersonaKey;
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

  const validation = validateContribution(cycle, parsed.data.contribution);
  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.error, maxAllowed: validation.maxAllowed },
      { status: 422 }
    );
  }

  const plan = computeAdaptivePlan(cycle);

  // Transactional DB-level guardrail check + row lock insert
  const { data: inserted, error: rpcErr } = await supabase.rpc(
    "record_week_contribution",
    {
      p_cycle_id: id,
      p_contribution: parsed.data.contribution,
      p_suggested: plan.nextSuggested,
    }
  );

  if (rpcErr || !inserted) {
    const status = rpcErr?.message?.includes("GUARDRAIL_VIOLATION")
      ? 422
      : rpcErr?.message?.includes("CYCLE_COMPLETE")
        ? 409
        : 500;
    return NextResponse.json(
      { error: rpcErr?.message ?? "Failed to record week contribution" },
      { status }
    );
  }

  const weekIdx = plan.start;
  const [income, cost] = cycle.rows[weekIdx];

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
    return NextResponse.json(
      { error: "Supabase not configured" },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: undoneWeek, error: rpcErr } = await supabase.rpc(
    "undo_last_contribution",
    { p_cycle_id: id }
  );

  if (rpcErr) {
    const status = rpcErr.message.includes("NO_RECORDS_TO_UNDO") ? 404 : 500;
    return NextResponse.json({ error: rpcErr.message }, { status });
  }

  return NextResponse.json({ undoneWeek });
}
