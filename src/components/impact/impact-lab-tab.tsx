"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  FlaskConical,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { DEFAULT_PIE_CONFIG } from "@/lib/pie/engine";
import {
  buildMethodologyReportMarkdown,
  buildPieResultsCsv,
} from "@/lib/pie/report";
import type { PieExperimentResult, PieSimulationConfig } from "@/lib/pie/types";
import { PieWorkerController } from "@/lib/pie/worker-client";
import {
  buildPieCacheKey,
  sharedPieResultCache,
} from "@/lib/pie/worker-protocol";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ImpactControls } from "./impact-controls";
import { ImpactResultsView } from "./impact-results-view";
import { BusinessImpactSection } from "./business-impact-section";

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ImpactLabTab() {
  const [draftConfig, setDraftConfig] =
    useState<PieSimulationConfig>(DEFAULT_PIE_CONFIG);
  const [committedConfig, setCommittedConfig] =
    useState<PieSimulationConfig>(DEFAULT_PIE_CONFIG);
  const [result, setResult] = useState<PieExperimentResult | null>(
    () => sharedPieResultCache.get(DEFAULT_PIE_CONFIG) ?? null
  );
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [progressPhase, setProgressPhase] = useState<string>("");
  const [progressPct, setProgressPct] = useState<number>(0);
  const [fromCache, setFromCache] = useState<boolean>(
    () => sharedPieResultCache.has(DEFAULT_PIE_CONFIG)
  );
  const [workerError, setWorkerError] = useState<string | null>(null);

  const controllerRef = useRef<PieWorkerController | null>(null);

  const executeSimulation = useCallback(
    (targetConfig: PieSimulationConfig, bypassCache = false) => {
      if (!controllerRef.current) {
        controllerRef.current = new PieWorkerController();
      }
      setCommittedConfig(targetConfig);
      setWorkerError(null);

      // Synchronous cache hit avoids flickering loading UI
      if (!bypassCache && sharedPieResultCache.has(targetConfig)) {
        const cached = sharedPieResultCache.get(targetConfig)!;
        setResult(cached);
        setFromCache(true);
        setIsRunning(false);
        setProgressPct(100);
        return;
      }

      setIsRunning(true);
      setFromCache(false);
      setProgressPhase(
        `Starting ${targetConfig.populationSize.toLocaleString("en-IN")}-policyholder simulation…`
      );
      setProgressPct(10);

      controllerRef.current.run(
        targetConfig,
        {
          onProgress: (phase, pct) => {
            setProgressPhase(phase);
            setProgressPct(pct);
          },
          onSuccess: (res, cachedHit) => {
            setResult(res);
            setFromCache(cachedHit);
            setIsRunning(false);
            setProgressPct(100);
            setProgressPhase("");
          },
          onError: (msg) => {
            setIsRunning(false);
            setProgressPhase("");
            setWorkerError(msg);
          },
        },
        { bypassCache }
      );
    },
    []
  );

  // Run lightweight 2,500-agent preview once on first mount if not already cached; clean up on unmount
  useEffect(() => {
    if (!sharedPieResultCache.has(DEFAULT_PIE_CONFIG)) {
      executeSimulation(DEFAULT_PIE_CONFIG, false);
    }
    return () => {
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
  }, [executeSimulation]);

  const hasUnappliedChanges = useMemo(
    () => buildPieCacheKey(draftConfig) !== buildPieCacheKey(committedConfig),
    [draftConfig, committedConfig]
  );

  const handleRunExperiment = useCallback(() => {
    executeSimulation(draftConfig, false);
  }, [draftConfig, executeSimulation]);

  const handleCancelRun = useCallback(() => {
    controllerRef.current?.cancel();
    setIsRunning(false);
    setProgressPhase("");
  }, []);

  const handleRunPreset = useCallback(
    (preset: PieSimulationConfig) => {
      setDraftConfig(preset);
      executeSimulation(preset, false);
    },
    [executeSimulation]
  );

  const shockedSummary = useMemo(() => {
    if (!result) return "—";
    return `${result.shockedCount.toLocaleString("en-IN")} (${(
      (result.shockedCount / Math.max(1, result.totalSimulated)) *
      100
    ).toFixed(1)}%)`;
  }, [result]);

  const handleExportCsv = useCallback(() => {
    if (!result) return;
    triggerDownload(
      `jeevan360-ape3-pie-seed-${result.config.seed}-n${result.totalSimulated}.csv`,
      buildPieResultsCsv(result),
      "text/csv;charset=utf-8"
    );
  }, [result]);

  const handleExportReport = useCallback(() => {
    if (!result) return;
    triggerDownload(
      `jeevan360-ape3-methodology-seed-${result.config.seed}.md`,
      buildMethodologyReportMarkdown(result),
      "text/markdown;charset=utf-8"
    );
  }, [result]);

  return (
    <section aria-label="Protection Impact Lab" className="space-y-6 pb-8">
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#071914] text-[#F5F2E9] p-6 sm:p-8 border border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D6B975]/35 bg-[#D6B975]/12 px-3 py-1 text-[11px] font-mono font-semibold text-[#D6B975] uppercase tracking-wider">
              <FlaskConical className="w-3.5 h-3.5" />
              APE 3.0 · Protection Impact Lab · 6-Strategy Causal Engine
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
              Reproducible Synthetic Evidence for Risk-Aware Adaptive Protection
            </h1>
            <p className="text-xs sm:text-sm text-[#BDD3C8] leading-relaxed">
              Evaluates up to <strong>10,000</strong> fictional policyholders off the
              main thread using identical realized incomes, expenses, deadlines, and
              shocks with <strong>zero future-data leakage</strong>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={handleExportCsv}
              disabled={!result}
              className="border-white/20 bg-white/8 text-[#F5F2E9] hover:bg-white/15"
            >
              <Download className="w-3.5 h-3.5 mr-1.5 text-[#D6B975]" />
              Export CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleExportReport}
              disabled={!result}
              className="border-[#D6B975]/40 bg-[#D6B975]/15 text-[#F4DFB0] hover:bg-[#D6B975]/25"
            >
              <FileText className="w-3.5 h-3.5 mr-1.5 text-[#D6B975]" />
              Methodology Report (.md)
            </Button>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#9EC0B1]">
          <span>
            <strong>Research Integrity:</strong> Synthetic data only. Zero simulated
            cap violations do not prove real-world affordability. Readiness is not
            proven policy persistency.
          </span>
          <span className="font-mono text-[#D6B975]">
            {isRunning ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {progressPhase || "Simulating in Web Worker…"} ({progressPct}%)
              </span>
            ) : result ? (
              `N = ${result.totalSimulated.toLocaleString("en-IN")} · Seed ${result.config.seed} · ${
                fromCache ? "Cached (0 ms)" : `${result.runtimeMs} ms`
              }`
            ) : (
              "Ready to run experiment"
            )}
          </span>
        </div>

        {/* Localized Non-Blocking Progress Bar */}
        {isRunning && (
          <div className="mt-3 h-1 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#D6B975] transition-all duration-200"
              style={{ width: `${Math.max(12, progressPct)}%` }}
            />
          </div>
        )}
      </div>

      {/* Explicit Worker Error Banner (never silently blocks main thread) */}
      {workerError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#F2CFC6] bg-[#FDF2EF] p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#9F3C28]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-semibold">
                Background simulation did not complete
              </strong>
              <span>{workerError}</span>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => executeSimulation(committedConfig, true)}
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Retry in Worker
          </Button>
        </div>
      )}

      {/* Isolated Draft Controls */}
      <ImpactControls
        draftConfig={draftConfig}
        hasUnappliedChanges={hasUnappliedChanges}
        isRunning={isRunning}
        shockedSummary={shockedSummary}
        onChangeDraft={setDraftConfig}
        onRunExperiment={handleRunExperiment}
        onCancelRun={handleCancelRun}
        onRunPreset={handleRunPreset}
      />

      {/* Memoized Results & Charts (preserved during background runs; never re-renders on draft slider drag) */}
      {result ? (
        <ImpactResultsView result={result} />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-hidden="true">
          {[0, 1, 2, 3].map((k) => (
            <div
              key={k}
              className="h-28 rounded-2xl bg-[#EAE5D9]/70 border border-[#E2DDD0] animate-pulse"
            />
          ))}
        </div>
      )}

      {/* Isolated Conservative Business Impact Calculator */}
      <BusinessImpactSection
        liftVsFixedPp={result?.strategies.balanced.readinessLiftVsFixedPp ?? null}
        liftVsLegacyPp={
          result?.strategies.balanced.readinessLiftVsLegacyApePp ?? null
        }
        diffVsMaxAffordablePp={
          result?.strategies.balanced.readinessDiffVsMaxAffordablePp ?? null
        }
      />

      {/* Proposed Real-World Validation Pilot (Proposal Only) */}
      <Card className="bg-white border-[#E2DDD0]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardList className="w-4 h-4 text-[#103D30]" />
            Proposed Real-World Validation Pilot (SBI Life RCT Blueprint)
          </CardTitle>
          <CardDescription>
            Proposal only — no actual SBI Life customer data has been used and no
            real-world pilot has taken place.
          </CardDescription>
        </CardHeader>
        <div className="px-6 pb-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#52615B]">
          <div className="rounded-2xl bg-[#FBF9F4] border border-[#E2DDD0] p-4 space-y-1.5">
            <div className="font-semibold text-[#071914] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#103D30]" />
              1. Randomized Control vs. Treatment
            </div>
            <p className="leading-relaxed">
              Enroll consented irregular-income policyholders into a Control group
              (existing SBI Life reminders) and a Treatment group (voluntary APE 3.0
              preference selector + early-warning servicing nudges) alongside existing
              policy terms.
            </p>
          </div>
          <div className="rounded-2xl bg-[#FBF9F4] border border-[#E2DDD0] p-4 space-y-1.5">
            <div className="font-semibold text-[#071914] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#103D30]" />
              2. Consent &amp; Data Minimization
            </div>
            <p className="leading-relaxed">
              Collect only customer-volunteered weekly income/expense bands with
              explicit opt-in, zero auto-debit mandates, zero credit scoring, and
              instant opt-out at any point without affecting policy status.
            </p>
          </div>
          <div className="rounded-2xl bg-[#FBF9F4] border border-[#E2DDD0] p-4 space-y-1.5">
            <div className="font-semibold text-[#071914] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#103D30]" />
              3. Empirical Outcomes &amp; Calibration
            </div>
            <p className="leading-relaxed">
              Measure actual on-time premium payment rate, self-reported household
              affordability stress, calibration of model-based shortfall warnings
              against real missed payments, and 13th-month policy persistency.
            </p>
          </div>
        </div>
      </Card>
    </section>
  );
}
