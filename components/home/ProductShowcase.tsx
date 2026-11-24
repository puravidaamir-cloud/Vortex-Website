"use client";

import { AnimatePresence, m } from "framer-motion";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ShowcaseFilter = {
  key: string;
  label: string;
  /** Screen-reader status for this filter, e.g. "8 parts shown". */
  status: string;
  /** "View all" link for this filter, rendered on the server. */
  viewAll: ReactNode;
};
/** A server-rendered product card and the filters it belongs to. */
export type ShowcaseItem = { id: string; filters: string[]; card: ReactNode };

const MAX = 8;

/**
 * Homepage product showcase: filter chips above a grid of product cards.
 * The cards are rendered on the server (prices, translations, links); this
 * component only chooses which ones show and animates the change. Cards keep
 * their grid size, so filtering never shifts the content below more than the
 * row count changes.
 */
export function ProductShowcase({ filters, items, label }: { filters: ShowcaseFilter[]; items: ShowcaseItem[]; label: string }) {
  const [active, setActive] = useState(filters[0]?.key ?? "");
  const current = filters.find((f) => f.key === active) ?? filters[0];
  const shown = items.filter((i) => i.filters.includes(active)).slice(0, MAX);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Chips scroll sideways on small screens instead of wrapping into a wall. */}
        <div role="group" aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {filters.map((f) => {
            const on = f.key === active;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={on}
                onClick={() => setActive(f.key)}
                className={cn(
                  "relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors",
                  on ? "text-white" : "text-navy ring-1 ring-navy/15 hover:bg-white hover:ring-navy/30",
                )}
              >
                {on && <m.span layoutId="showcase-chip" aria-hidden className="absolute inset-0 rounded-full bg-navy" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="relative">{f.label}</span>
              </button>
            );
          })}
        </div>
        {current?.viewAll}
      </div>

      <p className="sr-only" aria-live="polite">
        {current?.status}
      </p>

      <m.ul layout className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((item) => (
            <m.li
              key={item.id}
              layout
              className="flex"
              initial={{ opacity: 0, scale: 0.96, filter: "blur(6px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.96, filter: "blur(6px)" }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              {item.card}
            </m.li>
          ))}
        </AnimatePresence>
      </m.ul>
    </div>
  );
}
