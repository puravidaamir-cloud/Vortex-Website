"use client";

import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, type ReactNode } from "react";

/**
 * Subtle parallax: the content drifts by `distance` (in % of its own height)
 * against the scroll while the wrapper passes through the viewport. Transform
 * only, so it stays on the compositor (60fps) and never shifts layout.
 * Off with "reduce motion".
 */
export function Parallax({ children, distance = 6, className }: { children: ReactNode; distance?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`${distance}%`, `${-distance}%`]);
  return (
    <div ref={ref} className={className}>
      <m.div style={reduce ? undefined : { y }} className="h-full w-full will-change-transform">
        {children}
      </m.div>
    </div>
  );
}
