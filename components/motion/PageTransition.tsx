"use client";

import { m } from "framer-motion";
import { useEffect, type ReactNode } from "react";

/**
 * Soft fade-up when moving between pages. The first page load is left alone:
 * server-rendered HTML must be visible at once (no flash, no layout shift), so
 * the animation only runs for navigations after the app has hydrated.
 */
let hasHydrated = false;

export function PageTransition({ children }: { children: ReactNode }) {
  useEffect(() => {
    hasHydrated = true;
  }, []);
  return (
    <m.div
      className="flex flex-1 flex-col"
      initial={hasHydrated ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </m.div>
  );
}
