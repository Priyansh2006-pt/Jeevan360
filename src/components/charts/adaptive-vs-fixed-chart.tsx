"use client";

import React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { WeekBreakdown } from "@/lib/ape/types";
import { formatInr } from "@/lib/format";

interface AdaptiveVsFixedChartProps {
  weeks: WeekBreakdown[];
  opening: number;
  premium: number;
}

export const AdaptiveVsFixedChart = React.memo(function AdaptiveVsFixedChart({
  weeks,
  opening,
  premium,
}: AdaptiveVsFixedChartProps) {
  const data = [
    {
      name: "Start",
      adaptive: opening,
      fixed: opening,
    },
    ...weeks.map((w) => ({
      name: `W${w.week}`,
      adaptive: w.cumulativeAdaptiveReserve,
      fixed: w.cumulativeFixedReserve,
    })),
  ];

  return (
    <div className="w-full h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 14, right: 14, left: -10, bottom: 0 }}
        >
          <defs>
            <linearGradient id="adaptiveAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#146a51" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#146a51" stopOpacity={0.02} />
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
              name === "adaptive" ? "Adaptive (APE)" : "Fixed equal-weekly",
            ]}
          />
          <Legend
            wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
            formatter={(value) =>
              value === "adaptive" ? "Adaptive (APE)" : "Fixed equal-weekly"
            }
          />
          <ReferenceLine
            y={premium}
            stroke="#8a5710"
            strokeDasharray="4 4"
            label={{
              value: `Target ${formatInr(premium)}`,
              position: "insideTopRight",
              fill: "#8a5710",
              fontSize: 11,
              fontWeight: 600,
            }}
          />
          <Area
            type="monotone"
            dataKey="adaptive"
            stroke="#146a51"
            strokeWidth={2.75}
            fill="url(#adaptiveAreaGrad)"
            dot={{ r: 4, fill: "#146a51", stroke: "#fff", strokeWidth: 2 }}
            activeDot={{ r: 6 }}
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="fixed"
            stroke="#90a59c"
            strokeWidth={2}
            strokeDasharray="5 4"
            fill="none"
            dot={{ r: 3, fill: "#90a59c" }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
});
