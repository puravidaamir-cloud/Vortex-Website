"use client";

import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";

/**
 * A number that counts up from zero the first time it scrolls into view.
 *
 * The server renders the final value (no-JS, crawlers and screen readers see the
 * real figure), and the count only rewrites the text node, so React never
 * re-renders and the width is reserved with tabular figures. Off with "reduce motion".
 */
export function CountUp({ value, locale, duration = 1.4 }: { value: number; locale: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const format = (n: number) => new Intl.NumberFormat(locale).format(Math.round(n));

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce || !inView) return;
    const controls = animate(0, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        el.textContent = format(v);
      },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce, value]);

  return (
    <span ref={ref} className="tabular-nums">
      {format(value)}
    </span>
  );
}
