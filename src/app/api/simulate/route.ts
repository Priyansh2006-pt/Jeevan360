import { NextResponse } from "next/server";
import { z } from "zod";
import { applyShockSimulation, computeAdaptivePlan } from "@/lib/ape/engine";
import { CycleStateSchema } from "@/lib/ape/types";

const SimulateRequestSchema = z.object({
  cycle: CycleStateSchema,
  shock: z
    .object({
      label: z.string(),
      description: z.string().default(""),
      incomeDeltaPct: z.number().min(-100).max(200),
      extraExpenseInr: z.number().int().min(0).max(1_000_000),
      applyTo: z.enum(["next_week", "all_remaining"]),
    })
    .optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = SimulateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid simulation payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { cycle, shock } = parsed.data;
    const baseline = computeAdaptivePlan(cycle);

    if (!shock) {
      return NextResponse.json({ baseline });
    }

    const shockedCycle = applyShockSimulation(cycle, shock);
    const simulated = computeAdaptivePlan(shockedCycle);

    return NextResponse.json({
      baseline,
      simulated,
      shockedRows: shockedCycle.rows,
      delta: {
        forecastDelta: simulated.forecast - baseline.forecast,
        gapDelta: simulated.gap - baseline.gap,
        nextSuggestedDelta: simulated.nextSuggested - baseline.nextSuggested,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to run Adaptive Protection Engine simulation." },
      { status: 500 }
    );
  }
}
