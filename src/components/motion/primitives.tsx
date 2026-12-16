"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Jeevan360Mark } from "@/components/brand/jeevan360-logo";
import { cn } from "@/lib/utils";

export function StaggeredReveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.32, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Zero-re-render AnimatedNumber: updates textContent directly on the DOM node
 * via requestAnimationFrame instead of calling React setState every frame.
 * Pauses cleanly when tab is hidden and snaps immediately under reduced motion.
 */
export function AnimatedNumber({
  value,
  format = (n) => `₹${Math.round(n).toLocaleString("en-IN")}`,
  className,
}: {
  value: number;
  format?: (n: number) => string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const prevRef = useRef(value);
  const formatRef = useRef(format);
  formatRef.current = format;

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    const start = prevRef.current;
    const diff = value - start;
    if (reduced || diff === 0 || (typeof document !== "undefined" && document.hidden)) {
      el.textContent = formatRef.current(value);
      prevRef.current = value;
      return;
    }

    const duration = 260;
    const startTime = performance.now();
    let raf = 0;

    const step = (now: number) => {
      if (document.hidden) {
        el.textContent = formatRef.current(value);
        prevRef.current = value;
        return;
      }
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatRef.current(start + diff * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      } else {
        el.textContent = formatRef.current(value);
        prevRef.current = value;
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);

  return (
    <span ref={spanRef} className={cn("tabular-nums", className)}>
      {format(value)}
    </span>
  );
}

export function PageTransition({
  children,
  transitionKey,
  className,
}: {
  children: React.ReactNode;
  transitionKey: string;
  className?: string;
}) {
  return (
    <div key={transitionKey} className={className}>
      {children}
    </div>
  );
}

export function BrandReveal({
  size = 64,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex flex-col items-center gap-3", className)}>
      <Jeevan360Mark size={size} variant="dark" animated />
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="text-center"
      >
        <span className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F5F2E9]">
          Jeevan<span className="text-[#D6B975]">360</span>
        </span>
      </motion.div>
    </div>
  );
}

/**
 * GPU-composited progress bar using transform: scaleX(...) instead of width
 * animation so updates trigger zero layout recalculations.
 */
export function AnimatedProgress({
  valuePct,
  secondaryPct = 0,
  barColor = "#103D30",
  secondaryColor = "#92E6BC",
  trackColor = "#E6E1D5",
  className,
}: {
  valuePct: number;
  secondaryPct?: number;
  barColor?: string;
  secondaryColor?: string;
  trackColor?: string;
  className?: string;
}) {
  const v = Math.min(100, Math.max(0, valuePct)) / 100;
  const s = Math.min(100, Math.max(valuePct, secondaryPct)) / 100;
  return (
    <div
      className={cn(
        "relative h-2.5 w-full overflow-hidden rounded-full",
        className
      )}
      style={{ backgroundColor: trackColor }}
    >
      <div
        className="absolute inset-0 rounded-full origin-left transition-transform duration-300 ease-out"
        style={{
          backgroundColor: secondaryColor,
          transform: `scaleX(${s})`,
        }}
      />
      <div
        className="absolute inset-0 rounded-full origin-left transition-transform duration-300 ease-out"
        style={{
          backgroundColor: barColor,
          transform: `scaleX(${v})`,
        }}
      />
    </div>
  );
}

export function InteractiveSpotlight({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative transition-transform duration-200 hover:-translate-y-0.5",
        className
      )}
    >
      {children}
    </div>
  );
}

export function SmoothAccordion({
  title,
  children,
  defaultOpen = false,
  className,
}: {
  title: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={cn("border-b border-[var(--line)]", className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full py-3.5 flex items-center justify-between text-left text-sm font-semibold text-[var(--ink)] cursor-pointer"
      >
        <span>{title}</span>
        <span className="font-mono text-xs text-[var(--muted)]">
          {open ? "−" : "+"}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="pb-4 text-xs text-[var(--muted)] leading-relaxed">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function BrandedSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-xl bg-[#EAE5D9] border border-[#E2DDD0]",
        className
      )}
      aria-hidden="true"
    />
  );
}

export function AnimatedChartTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

/**
 * Lightweight tactile button without per-mousemove spring layout reads.
 */
export function MagneticButton({
  children,
  className,
  onClick,
  type = "button",
  disabled,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "cursor-pointer transition-transform duration-150 active:scale-[0.98] disabled:active:scale-100",
        className
      )}
    >
      {children}
    </button>
  );
}
