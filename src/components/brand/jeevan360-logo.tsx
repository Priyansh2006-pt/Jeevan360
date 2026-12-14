"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

interface Jeevan360MarkProps {
  size?: number;
  variant?: "dark" | "light";
  animated?: boolean;
  className?: string;
}

/**
 * Custom geometric Jeevan360 symbol:
 * - Open 360° circular motion arc (Champagne Gold)
 * - Geometric protective shield (Ivory on dark / Obsidian on light)
 * - Subtle life-energy heartbeat line (Soft Mint / Deep Emerald)
 */
export function Jeevan360Mark({
  size = 40,
  variant = "dark",
  animated = false,
  className,
}: Jeevan360MarkProps) {
  const prefersReduced = useReducedMotion();
  const shouldAnimate = animated && !prefersReduced;

  const ringStroke = variant === "dark" ? "#D6B975" : "#9C7D36";
  const shieldStroke = variant === "dark" ? "#F5F2E9" : "#071914";
  const pulseStroke = variant === "dark" ? "#92E6BC" : "#103D30";
  const dotFill = variant === "dark" ? "#92E6BC" : "#103D30";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      {/* 360-degree motion arc */}
      <motion.path
        d="M51.5 23.5A21 21 0 1 1 38.5 12"
        stroke={ringStroke}
        strokeWidth="2.6"
        strokeLinecap="round"
        initial={shouldAnimate ? { pathLength: 0, opacity: 0 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      />
      {/* Orbit dot */}
      <motion.circle
        cx="45.5"
        cy="16.5"
        r="2.3"
        fill={dotFill}
        initial={shouldAnimate ? { scale: 0, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.45, duration: 0.3 }}
      />
      {/* Geometric protective shield */}
      <motion.path
        d="M32 17.5L43 22V31.5C43 38.8 38.2 44.3 32 47.5C25.8 44.3 21 38.8 21 31.5V22L32 17.5Z"
        stroke={shieldStroke}
        strokeWidth="2.1"
        strokeLinejoin="round"
        initial={shouldAnimate ? { pathLength: 0, opacity: 0 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ delay: 0.25, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      />
      {/* Life-energy heartbeat pulse */}
      <motion.path
        d="M24.5 32.5H28.5L30.8 27L33.5 37.5L36 31H39.5"
        stroke={pulseStroke}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={shouldAnimate ? { pathLength: 0, opacity: 0 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ delay: 0.55, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

interface Jeevan360WordmarkProps {
  variant?: "dark" | "light";
  showTagline?: boolean;
  animated?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Jeevan360Wordmark({
  variant = "dark",
  showTagline = false,
  animated = false,
  size = "md",
  className,
}: Jeevan360WordmarkProps) {
  const iconSize = size === "lg" ? 48 : size === "sm" ? 32 : 38;
  const textSize =
    size === "lg"
      ? "text-2xl sm:text-3xl"
      : size === "sm"
        ? "text-lg"
        : "text-[22px]";

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <Jeevan360Mark size={iconSize} variant={variant} animated={animated} />
      <div className="leading-none">
        <span
          className={cn(
            "font-display font-semibold tracking-[-0.03em] block",
            textSize,
            variant === "dark" ? "text-[#F5F2E9]" : "text-[#071914]"
          )}
        >
          Jeevan
          <span
            className={
              variant === "dark" ? "text-[#D6B975]" : "text-[#9C7D36]"
            }
          >
            360
          </span>
        </span>
        {showTagline && (
          <span
            className={cn(
              "block text-[10px] tracking-[0.02em] mt-1 font-sans",
              variant === "dark" ? "text-[#9ec0b1]" : "text-[#52615b]"
            )}
          >
            Income changes. Protection shouldn&apos;t.
          </span>
        )}
      </div>
    </div>
  );
}
