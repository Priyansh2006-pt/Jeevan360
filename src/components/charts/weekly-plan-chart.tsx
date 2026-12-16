"use client";

import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { WeekBreakdown } from "@/lib/ape/types";
import { formatInr } from "@/lib/format";

interface WeeklyPlanChartProps {
  weeks: WeekBreakdown[];
}

export const WeeklyPlanChart = React.memo(function WeeklyPlanChart({
  weeks,
}: WeeklyPlanChartProps) {
  const data = useMemo(
    () =>
      weeks.map((w) => ({
        name: `Week ${w.week}`,
        contribution: w.adaptiveContribution,
        capacity: w.capacity,
        recorded: w.status === "recorded",
      })),
    [weeks]
  );

  return (
    <div className="w-full h-[230px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 10, left: -12, bottom: 0 }}
          barGap={6}
        >
          <defs>
            <linearGradient id="recordedBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#146a51" />
              <stop offset="100%" stopColor="#0f4e3c" />
            </linearGradient>
            <linearGradient id="projectedBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7ec49f" />
              <stop offset="100%" stopColor="#5ba880" />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#e8eeea"
            vertical={false}
          />
          <XAxis
            dataKey="name"
            tick={{ fill: "#526860", fontSize: 12 }}
            axisLine={{ stroke: "#dbe5df" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#526860", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `₹${v}`}
          />
          <Tooltip
            cursor={{ fill: "#f3f7f4" }}
            contentStyle={{
              backgroundColor: "#ffffff",
              border: "1px solid #dbe5df",
              borderRadius: "12px",
              boxShadow: "0 10px 24px -10px rgba(16,50,41,0.18)",
              fontSize: "12px",
              color: "#133028",
            }}
            formatter={(value: number, name: string) => [
              formatInr(value),
              name === "capacity" ? "Affordable limit" : "Adaptive contribution",
            ]}
          />
          <Bar
            dataKey="capacity"
            name="capacity"
            fill="#e2ece6"
            radius={[6, 6, 0, 0]}
            maxBarSize={28}
            isAnimationActive={false}
          />
          <Bar
            dataKey="contribution"
            name="contribution"
            radius={[6, 6, 0, 0]}
            maxBarSize={28}
            isAnimationActive={false}
          >
            {data.map((entry, idx) => (
              <Cell
                key={`cell-${idx}`}
                fill={
                  entry.recorded
                    ? "url(#recordedBarGrad)"
                    : "url(#projectedBarGrad)"
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
});
