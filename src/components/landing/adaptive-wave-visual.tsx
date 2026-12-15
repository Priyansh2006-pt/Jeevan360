"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";

/**
 * Original procedural SVG showing volatile weekly income transformed into
 * a calm, adaptive life-insurance premium reserve curve.
 */
export function AdaptiveWaveVisual({ compact = false }: { compact?: boolean }) {
  const reduced = useReducedMotion();

  return (
    <div className="relative w-full rounded-2xl border border-white/10 bg-[#0B231C] p-5 sm:p-6">
      <div className="flex items-center justify-between text-[11px] mb-4">
        <span className="font-mono uppercase tracking-[0.14em] text-[#D6B975]">
          Adaptive Protection Engine · Live Flow
        </span>
        <span className="font-mono text-[#92E6BC]">₹600 Target · Ready</span>
      </div>

      <svg
        viewBox="0 0 460 220"
        className="w-full h-auto"
        role="img"
        aria-label="Illustration of volatile weekly earnings transformed into a steady adaptive premium reserve"
      >
        <defs>
          <linearGradient id="reserveFillV5" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#92E6BC" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#92E6BC" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Subtle grid lines */}
        {[48, 96, 144, 184].map((y) => (
          <line
            key={y}
            x1="28"
            y1={y}
            x2="432"
            y2={y}
            stroke="rgba(245,242,233,0.07)"
            strokeWidth="1"
          />
        ))}

        {/* Target Premium Line */}
        <line
          x1="28"
          y1="48"
          x2="432"
          y2="48"
          stroke="#D6B975"
          strokeDasharray="4 4"
          strokeWidth="1.3"
        />
        <text
          x="30"
          y="40"
          textAnchor="start"
          fill="#D6B975"
          fontSize="10"
          fontFamily="JetBrains Mono, monospace"
        >
          PREMIUM DUE · ₹600
        </text>

        {/* Volatile Income Wave (muted background curve) */}
        <motion.path
          d="M 44 128 C 92 78, 128 168, 174 162 C 224 156, 260 66, 304 72 C 352 78, 384 134, 416 122"
          fill="none"
          stroke="rgba(245,242,233,0.28)"
          strokeWidth="1.6"
          strokeDasharray="3 4"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Smooth Rising Adaptive Reserve Area */}
        <motion.path
          d="M 44 184 L 44 132 C 96 132, 128 122, 174 118 C 226 112, 260 62, 304 58 C 352 54, 384 48, 416 48 L 416 184 Z"
          fill="url(#reserveFillV5)"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35, duration: 0.7 }}
        />

        {/* Smooth Rising Adaptive Reserve Line */}
        <motion.path
          d="M 44 132 C 96 132, 128 122, 174 118 C 226 112, 260 62, 304 58 C 352 54, 384 48, 416 48"
          fill="none"
          stroke="#92E6BC"
          strokeWidth="2.6"
          strokeLinecap="round"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 0.2, duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Weekly nodes */}
        {[
          { x: 44, y: 132, wk: "W1", val: "+₹200" },
          { x: 174, y: 118, wk: "W2 · Dip", val: "+₹30" },
          { x: 304, y: 58, wk: "W3 · Peak", val: "+₹320" },
          { x: 416, y: 48, wk: "W4 · Ready", val: "+₹50" },
        ].map((node, i) => (
          <motion.g
            key={node.wk}
            initial={reduced ? false : { opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.45 + i * 0.12, duration: 0.3 }}
          >
            <circle
              cx={node.x}
              cy={node.y}
              r="5"
              fill="#071914"
              stroke={i === 3 ? "#D6B975" : "#92E6BC"}
              strokeWidth="2.4"
            />
            <text
              x={node.x}
              y="204"
              textAnchor="middle"
              fill="#9EC0B1"
              fontSize="10"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {node.wk}
            </text>
            <text
              x={node.x}
              y={node.y - 11}
              textAnchor="middle"
              fill={i === 3 ? "#D6B975" : "#F5F2E9"}
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              {node.val}
            </text>
          </motion.g>
        ))}
      </svg>

      {!compact && (
        <div className="mt-4 pt-3.5 border-t border-white/10 grid grid-cols-3 gap-3 text-xs">
          <div>
            <span className="text-[#87AB9D] text-[10px] uppercase tracking-wider block">
              Volatile Income
            </span>
            <strong className="font-mono text-[#F5F2E9] text-xs">
              ₹2.5k – ₹6k/wk
            </strong>
          </div>
          <div className="border-l border-white/10 pl-3">
            <span className="text-[#87AB9D] text-[10px] uppercase tracking-wider block">
              Essentials Guardrail
            </span>
            <strong className="font-mono text-[#92E6BC] text-xs">
              100% Protected
            </strong>
          </div>
          <div className="border-l border-white/10 pl-3">
            <span className="text-[#87AB9D] text-[10px] uppercase tracking-wider block">
              vs. Fixed Plan
            </span>
            <strong className="font-mono text-[#D6B975] text-xs">
              +₹180 Ahead
            </strong>
          </div>
        </div>
      )}
    </div>
  );
}
