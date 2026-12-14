"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Jeevan360Mark } from "@/components/brand/jeevan360-logo";

const INTRO_SESSION_KEY = "jeevan360-v5-intro-seen";

export function BrandIntro() {
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reduced) return;
    try {
      if (window.sessionStorage.getItem(INTRO_SESSION_KEY)) {
        return;
      }
      window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      return;
    }

    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 1800);
    return () => clearTimeout(timer);
  }, [reduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#071914] text-[#F5F2E9] px-6"
          role="dialog"
          aria-label="Jeevan360 Brand Introduction"
        >
          <button
            type="button"
            onClick={() => setVisible(false)}
            className="absolute top-6 right-6 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-1.5 text-xs font-medium text-[#D6B975] transition-colors cursor-pointer"
          >
            Skip intro →
          </button>

          <div className="flex flex-col items-center text-center">
            <Jeevan360Mark size={76} variant="dark" animated />

            <motion.h1
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 font-display text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#F5F2E9]"
            >
              Jeevan<span className="text-[#D6B975]">360</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.85, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="mt-2.5 text-sm sm:text-base text-[#92E6BC] tracking-wide"
            >
              Income changes. Protection shouldn&apos;t.
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
