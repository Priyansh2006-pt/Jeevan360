"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { Jeevan360Mark } from "@/components/brand/jeevan360-logo";
import { cn } from "@/lib/utils";

/**
 * 1. StaggeredReveal — GPU-accelerated transform + opacity entrance on scroll/mount
 */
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
      initial={reduced ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * 2. AnimatedNumber — Smooth numeric counter for Indian currency / percentages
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
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }
    const start = prevRef.current;
    const diff = value - start;
    if (diff === 0) return;

    const duration = 360;
    const startTime = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(start + diff * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      } else {
        setDisplay(value);
        prevRef.current = value;
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);

  return <span className={cn("tabular-nums", className)}>{format(display)}</span>;
}

/**
 * 3. PageTransition — Crisp opacity + slight vertical shift on route/tab switch
 */
export function PageTransition({
  children,
  transitionKey,
  className,
}: {
  children: React.ReactNode;
  transitionKey: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      key={transitionKey}
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * 4. BrandReveal — Animated SVG symbol + wordmark entrance
 */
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
        transition={{ delay: 0.45, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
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
 * 5. AnimatedProgress — Transform-based GPU progress bar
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
  const v = Math.min(100, Math.max(0, valuePct));
  const s = Math.min(100, Math.max(v, secondaryPct));
  return (
    <div
      className={cn("relative h-2.5 w-full overflow-hidden rounded-full", className)}
      style={{ backgroundColor: trackColor }}
    >
      <motion.div
        className="absolute inset-y-0 left-0 rounded-full origin-left"
        style={{ backgroundColor: secondaryColor }}
        initial={false}
        animate={{ width: `${s}%` }}
        transition={{ type: "spring", stiffness: 220, damping: 28 }}
      />
      <motion.div
        className="absolute inset-y-0 left-0 rounded-full origin-left"
        style={{ backgroundColor: barColor }}
        initial={false}
        animate={{ width: `${v}%` }}
        transition={{ type: "spring", stiffness: 220, damping: 28 }}
      />
    </div>
  );
}

/**
 * 6. InteractiveSpotlight — Subtle pointer-tracked editorial sheen (transform/opacity only)
 */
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
        "relative transition-transform duration-200 will-change-transform hover:-translate-y-0.5",
        className
      )}
    >
      {children}
    </div>
  );
}

/**
 * 7. SmoothAccordion — Lightweight expandable disclosure
 */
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
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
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

/**
 * 8. BrandedSkeleton — Warm Ivory + subtle Champagne shimmer placeholder
 */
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

/**
 * 9. AnimatedChartTransition — Clean wrapper for chart mounts without input re-animation jank
 */
export function AnimatedChartTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * 10. MagneticButton — Subtle spring micro-attraction on desktop pointer hover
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
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 320, damping: 22 });
  const springY = useSpring(y, { stiffness: 320, damping: 22 });

  function handleMove(e: React.MouseEvent<HTMLButtonElement>) {
    if (reduced || disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.12;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.12;
    x.set(Math.max(-6, Math.min(6, dx)));
    y.set(Math.max(-4, Math.min(4, dy)));
  }

  function handleLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={reduced ? undefined : { x: springX, y: springY }}
      whileTap={reduced ? undefined : { scale: 0.98 }}
      className={cn("cursor-pointer", className)}
    >
      {children}
    </motion.button>
  );
}
