"use client";

import React from "react";
import { Loader2, Play, RefreshCw, Sliders, X } from "lucide-react";
import { OCCUPATION_LIST } from "@/lib/pie/generator";
import type { PieOccupationFilter, PieSimulationConfig } from "@/lib/pie/types";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface ImpactControlsProps {
  draftConfig: PieSimulationConfig;
  hasUnappliedChanges: boolean;
  isRunning: boolean;
  shockedSummary: string;
  onChangeDraft: (updater: (prev: PieSimulationConfig) => PieSimulationConfig) => void;
  onRunExperiment: () => void;
  onCancelRun: () => void;
  onRunPreset: (preset: PieSimulationConfig) => void;
}

export const ImpactControls = React.memo(function ImpactControls({
  draftConfig,
  hasUnappliedChanges,
  isRunning,
  shockedSummary,
  onChangeDraft,
  onRunExperiment,
  onCancelRun,
  onRunPreset,
}: ImpactControlsProps) {
  return (
    <Card className="bg-white border-[#E2DDD0]">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sliders className="w-4 h-4 text-[#103D30]" />
              Experiment Controls
              {hasUnappliedChanges && (
                <span className="ml-1 rounded-full bg-[#FDF6E7] border border-[#E7D5A5] px-2 py-0.5 text-[10px] font-mono font-semibold text-[#8A6A1E]">
                  Draft modified
                </span>
              )}
            </CardTitle>
            <CardDescription>
              Adjust sliders freely with zero lag, then click{" "}
              <strong>Run Experiment</strong> (or choose a research preset) to
              execute off the main thread.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={onRunExperiment}
              className="bg-[#071914] hover:bg-[#103D30] text-[#F5F2E9]"
            >
              {isRunning ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin text-[#D6B975]" />
                  Re-run
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 mr-1.5 fill-current text-[#D6B975]" />
                  Run Experiment
                </>
              )}
            </Button>
            {isRunning && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onCancelRun}
              >
                <X className="w-3.5 h-3.5 mr-1" />
                Cancel
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                onRunPreset({
                  populationSize: 10_000,
                  seed: 202603,
                  occupationFilter: "all",
                  volatilityScale: 1.0,
                  shockProbability: 0.14,
                  premiumMultiplier: 1.0,
                  contributionCapPct: 30,
                  weeksPerCycle: 4,
                })
              }
            >
              10,000 Research Benchmark
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                onRunPreset({
                  populationSize: 10_000,
                  seed: 982135,
                  occupationFilter: "all",
                  volatilityScale: 1.5,
                  shockProbability: 0.3,
                  premiumMultiplier: 1.0,
                  contributionCapPct: 30,
                  weeksPerCycle: 4,
                })
              }
            >
              High-Stress (30% Shock)
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                onRunPreset({
                  populationSize: 2500,
                  seed: 202603,
                  occupationFilter: "all",
                  volatilityScale: 1.0,
                  shockProbability: 0.14,
                  premiumMultiplier: 1.0,
                  contributionCapPct: 30,
                  weeksPerCycle: 4,
                })
              }
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Reset
            </Button>
          </div>
        </div>
      </CardHeader>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 px-6 pb-6 text-xs">
        <label className="space-y-1.5">
          <div className="flex justify-between font-medium text-[#071914]">
            <span>Population Size</span>
            <span className="font-mono text-[#103D30]">
              {draftConfig.populationSize.toLocaleString("en-IN")}
            </span>
          </div>
          <input
            type="range"
            min={500}
            max={10000}
            step={500}
            value={draftConfig.populationSize}
            onChange={(e) => {
              const val = Number(e.target.value);
              onChangeDraft((c) => ({ ...c, populationSize: val }));
            }}
            className="w-full accent-[#103D30]"
          />
        </label>

        <label className="space-y-1.5">
          <div className="flex justify-between font-medium text-[#071914]">
            <span>Volatility Scale</span>
            <span className="font-mono text-[#103D30]">
              {draftConfig.volatilityScale.toFixed(2)}×
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={2.0}
            step={0.05}
            value={draftConfig.volatilityScale}
            onChange={(e) => {
              const val = Number(e.target.value);
              onChangeDraft((c) => ({ ...c, volatilityScale: val }));
            }}
            className="w-full accent-[#103D30]"
          />
        </label>

        <label className="space-y-1.5">
          <div className="flex justify-between font-medium text-[#071914]">
            <span>Weekly Shock Probability</span>
            <span className="font-mono text-[#103D30]">
              {Math.round(draftConfig.shockProbability * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={0.45}
            step={0.01}
            value={draftConfig.shockProbability}
            onChange={(e) => {
              const val = Number(e.target.value);
              onChangeDraft((c) => ({ ...c, shockProbability: val }));
            }}
            className="w-full accent-[#103D30]"
          />
        </label>

        <label className="space-y-1.5">
          <div className="flex justify-between font-medium text-[#071914]">
            <span>Contribution Cap</span>
            <span className="font-mono text-[#103D30]">
              {draftConfig.contributionCapPct}%
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={50}
            step={5}
            value={draftConfig.contributionCapPct}
            onChange={(e) => {
              const val = Number(e.target.value);
              onChangeDraft((c) => ({ ...c, contributionCapPct: val }));
            }}
            className="w-full accent-[#103D30]"
          />
        </label>

        <label className="space-y-1.5">
          <div className="flex justify-between font-medium text-[#071914]">
            <span>Premium Multiplier</span>
            <span className="font-mono text-[#103D30]">
              {draftConfig.premiumMultiplier.toFixed(2)}×
            </span>
          </div>
          <input
            type="range"
            min={0.6}
            max={1.8}
            step={0.1}
            value={draftConfig.premiumMultiplier}
            onChange={(e) => {
              const val = Number(e.target.value);
              onChangeDraft((c) => ({ ...c, premiumMultiplier: val }));
            }}
            className="w-full accent-[#103D30]"
          />
        </label>

        <label className="space-y-1.5">
          <span className="block font-medium text-[#071914]">
            Occupation Cohort
          </span>
          <select
            value={draftConfig.occupationFilter}
            onChange={(e) => {
              const val = e.target.value as PieOccupationFilter;
              onChangeDraft((c) => ({ ...c, occupationFilter: val }));
            }}
            className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-1.5 text-xs font-medium text-[#071914]"
          >
            <option value="all">All 5 Occupations</option>
            {OCCUPATION_LIST.map((occ) => (
              <option key={occ.key} value={occ.key}>
                {occ.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5">
          <span className="block font-medium text-[#071914]">
            Random Seed (Reproducible)
          </span>
          <input
            type="number"
            value={draftConfig.seed}
            onChange={(e) => {
              const val = Math.max(1, Math.floor(Number(e.target.value) || 202603));
              onChangeDraft((c) => ({ ...c, seed: val }));
            }}
            className="w-full rounded-xl border border-[#E2DDD0] bg-[#FBF9F4] px-3 py-1.5 font-mono text-xs text-[#071914]"
          />
        </label>

        <div className="rounded-xl bg-[#F5F2E9] border border-[#E2DDD0] px-3 py-2 flex flex-col justify-center">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#52615B]">
            Shocked Policyholders
          </span>
          <strong className="font-mono text-sm text-[#071914] mt-0.5">
            {shockedSummary}
          </strong>
        </div>
      </div>
    </Card>
  );
});
