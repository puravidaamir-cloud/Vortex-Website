"use client";

import { m } from "framer-motion";
import type { ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Fades and lifts its children into place the first time they scroll into
 * view. `data-reveal` lets the <noscript> rule in the layout show the content
 * when JavaScript is off.
 */
export function Reveal({ children, delay = 0, className, as = "div" }: { children: ReactNode; delay?: number; className?: string; as?: "div" | "li" | "section" }) {
  const Tag = m[as];
  return (
    <Tag
      data-reveal
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.6, ease: EASE, delay }}
    >
      {children}
    </Tag>
  );
}

/** Lifts a card slightly on hover and presses it on tap. */
export function HoverLift({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <m.div className={className} whileHover={{ y: -6 }} whileTap={{ scale: 0.985 }} transition={{ type: "spring", stiffness: 320, damping: 24 }}>
      {children}
    </m.div>
  );
}
