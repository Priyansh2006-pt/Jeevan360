import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createFreshCycle } from "@/lib/ape/scenarios";
import { createCycleFromPersona } from "@/lib/ape/personas";
import { computeAdaptivePlan } from "@/lib/ape/engine";
import {
  mapDbToCycleState,
  type DbCycleRow,
  type DbRecordRow,
  type DbWeekRow,
} from "@/lib/supabase/mappers";
import type { CycleState } from "@/lib/ape/types";

const CreateCycleSchema = z.object({
  scenario: z.enum(["variable", "shock", "steady", "zero"]).optional(),
  personaKey: z
    .enum(["rahul", "asha", "imran", "neha", "rajesh"])
    .optional(),
});

async function loadCycleById(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  cycleId: string
): Promise<CycleState | null> {
  const [{ data: cycleRow }, { data: weeks }, { data: records }] =
    await Promise.all([
      supabase
        .from("protection_cycles")
        .select("*")
        .eq("id", cycleId)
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

  let activeId = existingCycles?.[0]?.id as string | undefined;

  // Transactional auto-seed for first-time authenticated users
  if (!activeId) {
    const seed = createFreshCycle("variable", "rahul");
    const { data: createdId, error: rpcErr } = await supabase.rpc(
      "create_active_cycle",
      {
        p_title: seed.title,
        p_persona_key: seed.personaKey,
        p_scenario_key: seed.scenario,
        p_premium: seed.premium,
        p_opening: seed.opening,
        p_cap: seed.cap,
        p_buffer: seed.buffer,
        p_due_date: seed.dueDate ?? null,
        p_weeks: seed.rows.map(([income, cost]) => ({ income, cost })),
      }
    );

    if (rpcErr || !createdId) {
      return NextResponse.json(
        { error: rpcErr?.message ?? "Failed to initialize cycle" },
        { status: 500 }
      );
    }
    activeId = createdId as string;
  }

  const cycle = await loadCycleById(supabase, activeId);
  if (!cycle) {
    return NextResponse.json({ error: "Active cycle not found" }, { status: 404 });
  }

  return NextResponse.json({
    cycle,
    plan: computeAdaptivePlan(cycle),
  });
}

export async function POST(request: Request) {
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

  const body = await request.json().catch(() => ({}));
  const parsed = CreateCycleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid cycle creation payload" },
      { status: 400 }
    );
  }

  const seed = parsed.data.personaKey
    ? createCycleFromPersona(parsed.data.personaKey)
    : createFreshCycle(parsed.data.scenario ?? "variable", "rahul");

  const { data: createdId, error: rpcErr } = await supabase.rpc(
    "create_active_cycle",
    {
      p_title: seed.title,
      p_persona_key: seed.personaKey,
      p_scenario_key: seed.scenario,
      p_premium: seed.premium,
      p_opening: seed.opening,
      p_cap: seed.cap,
      p_buffer: seed.buffer,
      p_due_date: seed.dueDate ?? null,
      p_weeks: seed.rows.map(([income, cost]) => ({ income, cost })),
    }
  );

  if (rpcErr || !createdId) {
    return NextResponse.json(
      { error: rpcErr?.message ?? "Failed to create active cycle" },
      { status: 500 }
    );
  }

  const cycle: CycleState = { ...seed, id: createdId as string };
  return NextResponse.json({ cycle, plan: computeAdaptivePlan(cycle) });
}
