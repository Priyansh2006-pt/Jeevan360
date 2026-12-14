"use client";

import React from "react";
import { formatInr } from "@/lib/format";

interface ReadinessRingProps {
  recordedPct: number;
  projectedPct: number;
  actual: number;
  premium: number;
  hasGap: boolean;
}

export function ReadinessRing({
  recordedPct,
  projectedPct,
  actual,
  premium,
  hasGap,
}: ReadinessRingProps) {
  const size = 148;
  const stroke = 11;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  const clampedRecorded = Math.min(100, Math.max(0, recordedPct));
  const clampedProjected = Math.min(100, Math.max(clampedRecorded, projectedPct));

  const projectedOffset = circumference * (1 - clampedProjected / 100);
  const recordedOffset = circumference * (1 - clampedRecorded / 100);

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-label={`Premium readiness ${Math.round(clampedRecorded)}% recorded, ${Math.round(clampedProjected)}% projected`}
      >
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={stroke}
        />
        {/* Projected arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={hasGap ? "rgba(251, 191, 36, 0.45)" : "rgba(165, 225, 188, 0.42)"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={projectedOffset}
          className="transition-all duration-500 ease-out"
        />
        {/* Recorded arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={hasGap ? "#fbbf24" : "#a5e1bc"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={recordedOffset}
          className="transition-all duration-500 ease-out"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-2xl font-bold text-white tabular-nums leading-none">
          {Math.round(clampedRecorded)}%
        </span>
        <span className="text-[10px] font-medium text-[#b9d8c8] mt-1">
          recorded
        </span>
        <span className="font-mono text-[10px] text-[#8eb7a5] mt-0.5 tabular-nums">
          {formatInr(actual)} / {formatInr(premium)}
        </span>
      </div>
    </div>
  );
}
