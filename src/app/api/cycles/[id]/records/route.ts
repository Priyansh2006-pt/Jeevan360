import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { computeAdaptivePlan, validateContribution } from "@/lib/ape/engine";
import {
  mapDbToCycleState,
  type DbCycleRow,
  type DbRecordRow,
  type DbWeekRow,
} from "@/lib/supabase/mappers";
import { MAX_INR } from "@/lib/ape/types";

const RecordContributionSchema = z.object({
  contribution: z.number().int().min(0).max(MAX_INR),
});

async function fetchAuthoritativeCycle(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  cycleId: string,
  userId: string
) {
  const [{ data: cycleRow }, { data: weeks }, { data: records }] =
    await Promise.all([
      supabase
        .from("protection_cycles")
        .select("*")
        .eq("id", cycleId)
        .eq("user_id", userId)
        .single(),
      supabase
        .from("cycle_weeks")
        .select("*")
        .eq("cycle_id", cycleId)
        .order("week_number", { ascending: true }),
      supabase
        .from("contribution_records")
        .select("*")
        .eq("cycle_id", cycleId)
        .order("week_number", { ascending: true }),
    ]);

  if (!cycleRow) return null;
  return mapDbToCycleState(
    cycleRow as DbCycleRow,
    (weeks ?? []) as DbWeekRow[],
    (records ?? []) as DbRecordRow[]
  );
}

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

  const currentCycle = await fetchAuthoritativeCycle(supabase, id, user.id);
  if (!currentCycle) {
    return NextResponse.json({ error: "Cycle not found" }, { status: 404 });
  }

  const validation = validateContribution(
    currentCycle,
    parsed.data.contribution
  );
  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.error, maxAllowed: validation.maxAllowed },
      { status: 422 }
    );
  }

  const plan = computeAdaptivePlan(currentCycle);

  // Authoritative transactional DB-level RPC with row lock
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

  // Always return authoritative DB-persisted cycle & plan
  const authoritativeCycle = await fetchAuthoritativeCycle(
    supabase,
    id,
    user.id
  );
  if (!authoritativeCycle) {
    return NextResponse.json(
      { error: "Failed to reload recorded cycle" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    cycle: authoritativeCycle,
    plan: computeAdaptivePlan(authoritativeCycle),
    recordedRow: inserted,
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

  const authoritativeCycle = await fetchAuthoritativeCycle(
    supabase,
    id,
    user.id
  );

  return NextResponse.json({
    undoneWeek,
    cycle: authoritativeCycle,
    plan: authoritativeCycle ? computeAdaptivePlan(authoritativeCycle) : null,
  });
}
