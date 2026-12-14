import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { computeAdaptivePlan } from "@/lib/ape/engine";
import {
  mapDbToCycleState,
  type DbCycleRow,
  type DbRecordRow,
  type DbWeekRow,
} from "@/lib/supabase/mappers";
import { MAX_INR } from "@/lib/ape/types";

const UpdateCycleSchema = z.object({
  premium: z.number().int().min(1).max(MAX_INR).optional(),
  opening: z.number().int().min(0).max(MAX_INR).optional(),
  cap: z.number().int().min(0).max(100).optional(),
  buffer: z.number().int().min(0).max(MAX_INR).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  rows: z
    .array(
      z.tuple([
        z.number().int().min(0).max(MAX_INR),
        z.number().int().min(0).max(MAX_INR),
      ])
    )
    .min(1)
    .max(12)
    .optional(),
});

export async function PATCH(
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
  const parsed = UpdateCycleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  const { error: rpcErr } = await supabase.rpc(
    "update_cycle_assumptions_and_weeks",
    {
      p_cycle_id: id,
      p_premium: data.premium ?? null,
      p_opening: data.opening ?? null,
      p_cap: data.cap ?? null,
      p_buffer: data.buffer ?? null,
      p_due_date: data.dueDate ?? null,
      p_weeks: data.rows
        ? data.rows.map(([income, cost]) => ({ income, cost }))
        : null,
    }
  );

  if (rpcErr) {
    const status = rpcErr.message.includes("ASSUMPTIONS_LOCKED")
      ? 409
      : rpcErr.message.includes("CYCLE_NOT_FOUND")
        ? 404
        : 500;
    return NextResponse.json({ error: rpcErr.message }, { status });
  }

  // Reload authoritative state from DB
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
    cycleRow as DbCycleRow,
    (weeks ?? []) as DbWeekRow[],
    (records ?? []) as DbRecordRow[]
  );

  return NextResponse.json({
    ok: true,
    cycle,
    plan: computeAdaptivePlan(cycle),
  });
}
