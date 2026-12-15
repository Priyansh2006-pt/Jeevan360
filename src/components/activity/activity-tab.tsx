"use client";

import React, { useState } from "react";
import { CalendarCheck, Download, RotateCcw, Undo2, Wallet } from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-context";
import { buildActivityCsv } from "@/lib/ape/engine";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatInr } from "@/lib/format";

export function ActivityTab() {
  const { cycle, plan, lang, mode, undoLastWeek, resetDemo, setActiveTab } =
    useWorkspace();
  const hi = lang === "hi";
  const [message, setMessage] = useState("");

  async function handleUndo() {
    const res = await undoLastWeek();
    setMessage(res.message);
  }

  async function handleReset() {
    if (
      cycle.records.length > 0 &&
      !window.confirm("Replace this demo cycle and its recorded history?")
    ) {
      return;
    }
    await resetDemo();
    setMessage("Demo records reset to default Variable Income scenario.");
  }

  function handleExportCsv() {
    const csv = buildActivityCsv(cycle);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Jeevan360_demo_activity.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Exported Jeevan360_demo_activity.csv.");
  }

  const totalContributed = cycle.records.reduce(
    (sum, r) => sum + r.contribution,
    0
  );
  const avgContribution = cycle.records.length
    ? Math.round(totalContributed / cycle.records.length)
    : 0;

  let runningReserve = cycle.opening;

  return (
    <section aria-label="Contribution activity history" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-[10px] font-bold tracking-[1.6px] uppercase text-[var(--green)]">
            {hi ? "योगदान इतिहास" : "Contribution history"}
          </div>
          <h1 className="text-3xl sm:text-[34px] font-bold tracking-[-0.03em] leading-tight text-[var(--ink)] mt-1">
            {hi ? "आपकी गतिविधि" : "Your activity"}
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            {hi
              ? "आपके सिम्युलेटेड साप्ताहिक योगदान का पूरा रिकॉर्ड।"
              : "Auditable ledger of your simulated weekly contributions."}
          </p>
        </div>
        <Badge variant="pill">
          {mode === "cloud"
            ? hi
              ? "Supabase क्लाउड रिकॉर्ड"
              : "Supabase cloud records"
            : hi
              ? "केवल स्थानीय डेमो रिकॉर्ड"
              : "Local demo records only"}
        </Badge>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--muted)]">
            <span>{hi ? "दर्ज सप्ताह" : "Weeks recorded"}</span>
            <CalendarCheck className="w-4 h-4 text-[var(--green)]" />
          </div>
          <strong className="block font-mono text-2xl font-bold text-[var(--ink)] mt-1.5 tabular-nums">
            {cycle.records.length} / {plan.totalWeeks}
          </strong>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--muted)]">
            <span>{hi ? "औसत साप्ताहिक बचत" : "Average weekly set-aside"}</span>
            <Wallet className="w-4 h-4 text-[var(--green)]" />
          </div>
          <strong className="block font-mono text-2xl font-bold text-[var(--ink)] mt-1.5 tabular-nums">
            {formatInr(avgContribution)}
          </strong>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--muted)]">
            <span>{hi ? "वर्तमान डेमो रिज़र्व" : "Current demo reserve"}</span>
            <Badge variant="recorded">{Math.round(plan.recordedReadinessPct)}%</Badge>
          </div>
          <strong className="block font-mono text-2xl font-bold text-[var(--green)] mt-1.5 tabular-nums">
            {formatInr(plan.actual)}
          </strong>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Recorded weeks</CardTitle>
            <CardDescription>
              Values reflect your voluntary inputs, not bank or UPI
              transactions.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            className="rounded-xl"
            disabled={cycle.records.length === 0}
            onClick={handleUndo}
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo last week
          </Button>
        </CardHeader>

        {cycle.records.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px] whitespace-nowrap">
              <thead>
                <tr className="border-b border-[#e8eeea] text-[10px] uppercase tracking-[0.7px] text-[var(--muted)]">
                  <th className="py-3 pr-3 font-bold">Week</th>
                  <th className="py-3 px-2 font-bold">Net income</th>
                  <th className="py-3 px-2 font-bold">Essentials</th>
                  <th className="py-3 px-2 font-bold">Contribution</th>
                  <th className="py-3 pl-2 font-bold">Reserve after record</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {cycle.records.map((rec) => {
                  runningReserve += rec.contribution;
                  return (
                    <tr
                      key={rec.week}
                      className="border-b border-[#e8eeea] last:border-b-0"
                    >
                      <td className="py-3.5 pr-3 font-sans font-bold text-[var(--ink)]">
                        Week {rec.week}
                      </td>
                      <td className="py-3.5 px-2 text-[var(--ink)]">
                        {formatInr(rec.income)}
                      </td>
                      <td className="py-3.5 px-2 text-[var(--muted)]">
                        {formatInr(rec.cost)}
                      </td>
                      <td className="py-3.5 px-2 font-bold text-[var(--green)]">
                        {rec.contribution === 0 ? (
                          <Badge variant="forecast">Paused (₹0)</Badge>
                        ) : (
                          formatInr(rec.contribution)
                        )}
                      </td>
                      <td className="py-3.5 pl-2 font-bold text-[var(--ink)]">
                        {formatInr(runningReserve)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-10 text-center">
            <p className="text-sm text-[var(--muted)]">
              No weeks recorded yet. Record your first week from Overview or
              Income &amp; plan.
            </p>
            <Button
              variant="secondary"
              className="mt-3 rounded-xl"
              onClick={() => setActiveTab("planner")}
            >
              Go to Income &amp; plan
            </Button>
          </div>
        )}

        <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-[var(--line)]">
          <Button
            variant="outline"
            className="rounded-xl"
            disabled={cycle.records.length === 0}
            onClick={handleExportCsv}
          >
            <Download className="w-3.5 h-3.5" />
            Export demo CSV
          </Button>
          <Button
            variant="danger"
            className="rounded-xl"
            onClick={handleReset}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset demo
          </Button>
        </div>

        {message && (
          <div
            role="status"
            className="text-xs font-medium text-[var(--green)] mt-3"
          >
            {message}
          </div>
        )}
      </Card>
    </section>
  );
}
