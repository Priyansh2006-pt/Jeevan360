"use client";

import React, { useMemo, useState } from "react";
import { Calculator } from "lucide-react";
import { calculateBusinessImpact } from "@/lib/pie/engine";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatInr } from "@/lib/format";
import { cn } from "@/lib/utils";

interface BusinessImpactSectionProps {
  liftVsFixedPp: number | null;
  liftVsLegacyPp: number | null;
  diffVsMaxAffordablePp: number | null;
}

export const BusinessImpactSection = React.memo(function BusinessImpactSection({
  liftVsFixedPp,
  liftVsLegacyPp,
  diffVsMaxAffordablePp,
}: BusinessImpactSectionProps) {
  const [eligiblePolicyholders, setEligiblePolicyholders] = useState(10_000);
  const [cyclePremiumInr, setCyclePremiumInr] = useState(600);
  const [cyclesPerYear, setCyclesPerYear] = useState(1);
  const [baselineReadinessPct, setBaselineReadinessPct] = useState(15);
  const [useSimulatedLift, setUseSimulatedLift] = useState(true);
  const [compareBaselineKey, setCompareBaselineKey] = useState<
    "fixed" | "liquidity_first" | "max_affordable"
  >("fixed");
  const [manualLiftPp, setManualLiftPp] = useState(20);
  const [conversionPct, setConversionPct] = useState(55);
  const [interventionCostInr, setInterventionCostInr] = useState(18);
  const [interventionReachPct, setInterventionReachPct] = useState(40);

  const simulatedLiftPp = useMemo(() => {
    if (compareBaselineKey === "fixed") return liftVsFixedPp ?? 20;
    if (compareBaselineKey === "liquidity_first") return liftVsLegacyPp ?? 20;
    return diffVsMaxAffordablePp ?? -7;
  }, [compareBaselineKey, liftVsFixedPp, liftVsLegacyPp, diffVsMaxAffordablePp]);

  const activeLiftPp = useSimulatedLift ? simulatedLiftPp : manualLiftPp;

  const businessImpact = useMemo(
    () =>
      calculateBusinessImpact({
        eligiblePolicyholders,
        cyclePremiumInr,
        cyclesPerYear,
        baselineReadinessPct,
        readinessLiftPp: activeLiftPp,
        readinessToPaymentConversionPct: conversionPct,
        costPerInterventionInr: interventionCostInr,
        interventionReachPct,
      }),
    [
      eligiblePolicyholders,
      cyclePremiumInr,
      cyclesPerYear,
      baselineReadinessPct,
      activeLiftPp,
      conversionPct,
      interventionCostInr,
      interventionReachPct,
    ]
  );

  return (
    <Card className="bg-white border-[#E2DDD0]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Calculator className="w-4 h-4 text-[#103D30]" />
          Illustrative Insurer Business Impact Calculator (Cycle-Consistent)
        </CardTitle>
        <CardDescription>
          Bounds maximum readiness lift at{" "}
          <span className="font-mono">100% − baseline</span>, preserves negative
          experimental outcomes, models single 4-week cycles by default, and{" "}
          <strong>never labels premium collections as profit</strong>.
        </CardDescription>
      </CardHeader>

      <div className="px-6 pb-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-medium text-[#071914]">
              Eligible Policyholders
            </span>
            <input
              type="number"
              min={100}
              max={1_000_000}
              value={eligiblePolicyholders}
              onChange={(e) =>
                setEligiblePolicyholders(Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-2 font-mono"
            />
          </label>

          <label className="space-y-1">
            <span className="font-medium text-[#071914]">
              4-Week Cycle Premium (₹)
            </span>
            <input
              type="number"
              min={50}
              max={100_000}
              value={cyclePremiumInr}
              onChange={(e) =>
                setCyclePremiumInr(Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-2 font-mono"
            />
          </label>

          <label className="space-y-1">
            <div className="flex justify-between">
              <span className="font-medium text-[#071914]">
                Baseline Readiness (%)
              </span>
              <span className="font-mono text-[#103D30]">
                Max lift +{businessImpact.maxAllowableLiftPp} pp
              </span>
            </div>
            <input
              type="number"
              min={0}
              max={100}
              value={baselineReadinessPct}
              onChange={(e) =>
                setBaselineReadinessPct(
                  Math.min(100, Math.max(0, Number(e.target.value) || 0))
                )
              }
              className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-2 font-mono"
            />
          </label>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[#071914]">
                Readiness Delta (pp)
              </span>
              <label className="inline-flex items-center gap-1 text-[10px] text-[#52615B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={useSimulatedLift}
                  onChange={(e) => setUseSimulatedLift(e.target.checked)}
                  className="accent-[#103D30]"
                />
                Use PIE output
              </label>
            </div>
            {useSimulatedLift ? (
              <select
                value={compareBaselineKey}
                onChange={(e) =>
                  setCompareBaselineKey(
                    e.target.value as
                      | "fixed"
                      | "liquidity_first"
                      | "max_affordable"
                  )
                }
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-2 font-mono text-xs"
              >
                <option value="fixed">
                  Balanced vs. Fixed ({liftVsFixedPp !== null ? `${liftVsFixedPp} pp` : "…"})
                </option>
                <option value="liquidity_first">
                  Balanced vs. Legacy APE ({liftVsLegacyPp !== null ? `${liftVsLegacyPp} pp` : "…"})
                </option>
                <option value="max_affordable">
                  Balanced vs. Max Affordable ({diffVsMaxAffordablePp !== null ? `${diffVsMaxAffordablePp} pp` : "…"})
                </option>
              </select>
            ) : (
              <input
                type="number"
                min={-100}
                max={100}
                step={0.5}
                value={manualLiftPp}
                onChange={(e) => setManualLiftPp(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-2 font-mono"
              />
            )}
          </div>

          <label className="space-y-1">
            <div className="flex justify-between">
              <span className="font-medium text-[#071914]">
                Readiness → Payment Conversion
              </span>
              <span className="font-mono text-[#103D30]">{conversionPct}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={95}
              step={5}
              value={conversionPct}
              onChange={(e) => setConversionPct(Number(e.target.value))}
              className="w-full accent-[#103D30]"
            />
          </label>

          <label className="space-y-1">
            <div className="flex justify-between">
              <span className="font-medium text-[#071914]">
                Cycles Modelled (1 = 4-wk only)
              </span>
              <span className="font-mono text-[#103D30]">
                {cyclesPerYear} {cyclesPerYear === 1 ? "cycle" : "cycles"}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={12}
              step={1}
              value={cyclesPerYear}
              onChange={(e) => setCyclesPerYear(Number(e.target.value))}
              className="w-full accent-[#103D30]"
            />
          </label>

          <label className="space-y-1">
            <span className="font-medium text-[#071914]">
              Servicing / Nudge Cost per Contact (₹)
            </span>
            <input
              type="number"
              min={0}
              max={500}
              value={interventionCostInr}
              onChange={(e) =>
                setInterventionCostInr(Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-2 font-mono"
            />
          </label>

          <label className="space-y-1">
            <div className="flex justify-between">
              <span className="font-medium text-[#071914]">
                Intervention Reach (%)
              </span>
              <span className="font-mono text-[#103D30]">
                {interventionReachPct}%
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={100}
              step={5}
              value={interventionReachPct}
              onChange={(e) => setInterventionReachPct(Number(e.target.value))}
              className="w-full accent-[#103D30]"
            />
          </label>
        </div>

        <div
          className={cn(
            "lg:col-span-5 rounded-2xl p-5 flex flex-col justify-between space-y-4 border",
            businessImpact.isNegativeOutcome
              ? "bg-[#FDF2EF] border-[#F2CFC6] text-[#5C1F14]"
              : "bg-[#071914] border-white/10 text-[#F5F2E9]"
          )}
        >
          <div className="space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider opacity-80">
              Illustrative{" "}
              {cyclesPerYear === 1
                ? "Single 4-Week Cycle"
                : `${cyclesPerYear}-Cycle Extrapolated`}{" "}
              Output
            </div>

            <div className="flex justify-between items-baseline text-xs border-b border-current/15 pb-2">
              <span>Effective readiness delta (capped)</span>
              <strong className="font-mono text-base">
                {businessImpact.effectiveLiftPp > 0 ? "+" : ""}
                {businessImpact.effectiveLiftPp} pp →{" "}
                {businessImpact.projectedReadinessPct}%
              </strong>
            </div>

            <div className="flex justify-between items-baseline text-xs border-b border-current/15 pb-2">
              <span>Incremental ready policies</span>
              <strong className="font-mono text-sm">
                {businessImpact.additionalReadyPolicyholders.toLocaleString("en-IN")}
              </strong>
            </div>

            <div className="flex justify-between items-baseline text-xs border-b border-current/15 pb-2">
              <span>Est. additional paying policies</span>
              <strong className="font-mono text-sm">
                {businessImpact.estimatedAdditionalPayingPolicies.toLocaleString("en-IN")}
              </strong>
            </div>

            <div className="flex justify-between items-baseline text-xs border-b border-current/15 pb-2">
              <span>
                Incremental premium collected (
                {cyclesPerYear === 1 ? "4-wk" : `${cyclesPerYear} cycles`})
              </span>
              <strong className="font-mono text-base">
                {formatInr(businessImpact.illustrativeMultiCyclePremiumInr)}
              </strong>
            </div>

            <div className="flex justify-between items-baseline text-xs border-b border-current/15 pb-2">
              <span>
                Est. intervention cost (
                {cyclesPerYear === 1 ? "1 cycle" : `${cyclesPerYear} cycles`})
              </span>
              <strong className="font-mono text-sm">
                −{formatInr(businessImpact.estimatedInterventionCostInr * cyclesPerYear)}
              </strong>
            </div>

            <div className="flex justify-between items-baseline text-xs pt-1">
              <span className="font-semibold">
                Net incremental premium after servicing cost
              </span>
              <strong className="font-mono text-lg">
                {formatInr(
                  businessImpact.netMultiCyclePremiumAfterInterventionCostInr
                )}
              </strong>
            </div>
          </div>

          <p className="text-[10.5px] opacity-80 leading-relaxed">
            <strong>Not profit:</strong> Figures represent illustrative gross premium
            collections minus estimated nudge/servicing costs only (excluding claims,
            reserves, commissions, and acquisition expenses).{" "}
            {cyclesPerYear > 1 &&
              `Multi-cycle total (${cyclesPerYear} cycles) assumes identical conversion persists across every cycle without decay.`}
          </p>
        </div>
      </div>
    </Card>
  );
});
