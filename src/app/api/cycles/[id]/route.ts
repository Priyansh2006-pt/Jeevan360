import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MAX_INR } from "@/lib/ape/types";

const UpdateCycleSchema = z.object({
  premium: z.number().int().min(1).max(MAX_INR).optional(),
  opening: z.number().int().min(0).max(MAX_INR).optional(),
  cap: z.number().int().min(0).max(100).optional(),
  buffer: z.number().int().min(0).max(MAX_INR).optional(),
  dueDate: z.string().optional(),
  rows: z
    .array(
      z.tuple([
        z.number().int().min(0).max(MAX_INR),
        z.number().int().min(0).max(MAX_INR),
      ])
    )
    .optional(),
});

export async function PATCH(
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
  const parsed = UpdateCycleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { count: recordCount } = await supabase
    .from("contribution_records")
    .select("*", { count: "exact", head: true })
    .eq("cycle_id", id);

  const recorded = recordCount ?? 0;
  const data = parsed.data;

  // Enforce V2 auditability guardrail: assumptions lock once first record exists
  const tryingToEditAssumptions =
    data.premium !== undefined ||
    data.opening !== undefined ||
    data.cap !== undefined ||
    data.buffer !== undefined;

  if (tryingToEditAssumptions && recorded > 0) {
    return NextResponse.json(
      {
        error:
          "Cycle assumptions are locked after the first recorded week. Undo records or reset to modify them.",
      },
      { status: 409 }
    );
  }

  if (tryingToEditAssumptions || data.dueDate !== undefined) {
    const updateFields: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (data.premium !== undefined) updateFields.premium_target_inr = data.premium;
    if (data.opening !== undefined) updateFields.opening_reserve_inr = data.opening;
    if (data.cap !== undefined) updateFields.surplus_cap_pct = data.cap;
    if (data.buffer !== undefined) updateFields.weekly_buffer_inr = data.buffer;
    if (data.dueDate !== undefined) updateFields.due_date = data.dueDate;

    const { error } = await supabase
      .from("protection_cycles")
      .update(updateFields)
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  // Update only unrecorded weeks
  if (data.rows) {
    for (let i = recorded; i < data.rows.length; i++) {
      const [income, cost] = data.rows[i];
      const { error } = await supabase
        .from("cycle_weeks")
        .update({
          net_income_inr: income,
          essential_expenses_inr: cost,
          updated_at: new Date().toISOString(),
        })
        .eq("cycle_id", id)
        .eq("week_number", i + 1);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }
  }

  return NextResponse.json({ ok: true });
}
