"use client";

import { m, useReducedMotion } from "framer-motion";
import { Fragment } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Headline reveal: each word fades in from a soft blur, one after another.
 *
 * The full text is server-rendered (search engines and screen readers get the
 * plain sentence), `data-reveal` lets the no-JS rule show it at once, and with
 * "reduce motion" on the words simply appear. Words are split on whitespace
 * only, so Farsi words (joined letters, half-spaces) stay intact.
 *
 * `trigger="view"` waits until the heading scrolls into view; the default plays on load.
 */
export function BlurWords({ text, delay = 0, stagger = 0.06, trigger = "load" }: { text: string; delay?: number; stagger?: number; trigger?: "load" | "view" }) {
  const reduce = useReducedMotion();
  if (reduce) return <>{text}</>;

  const visible = { opacity: 1, filter: "blur(0px)", y: 0 };
  const play = trigger === "load" ? { animate: visible } : { whileInView: visible, viewport: { once: true, margin: "0px 0px -10% 0px" } };
  let n = 0;

  return (
    <>
      {text.split(/(\s+)/).map((part, i) => {
        if (!part) return null;
        if (/^\s+$/.test(part)) return <Fragment key={i}>{part}</Fragment>;
        const index = n++;
        return (
          <m.span
            key={i}
            data-reveal
            className="inline-block will-change-[filter,opacity,transform]"
            initial={{ opacity: 0, filter: "blur(12px)", y: "0.2em" }}
            {...play}
            transition={{ duration: 0.75, ease: EASE, delay: delay + index * stagger }}
          >
            {part}
          </m.span>
        );
      })}
    </>
  );
}
