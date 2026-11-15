import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

type VortexAccentProps = {
  /** Total height of both bands in px (each band is half). Packaging uses ~1/6 of the logo height. */
  size?: number;
  /** Mirror so the slanted end sits on the right (e.g. for right-aligned headings). */
  flip?: boolean;
  className?: string;
};

// The logo's band edge slants 23.1 units across per 37.4 units of height (≈ 31.7° from vertical).
const SLANT = 0.618;

/**
 * Red-over-blue angled bands — the underline from the Vortex logo, used on the packaging
 * as a full-bleed stripe across panels. Purely decorative; stretches to its container width.
 */
export function VortexAccent({ size = 12, flip = false, className }: VortexAccentProps) {
  const h = size;
  const style = { height: h, transform: flip ? "scaleX(-1)" : undefined } satisfies CSSProperties;
  return (
    <div aria-hidden className={cn("flex w-full flex-col", className)} style={style}>
      <div
        className="flex-1 bg-brand-red"
        style={{ clipPath: `polygon(${h * SLANT}px 0, 100% 0, 100% 100%, ${(h * SLANT) / 2}px 100%)` }}
      />
      <div
        className="flex-1 bg-brand-blue"
        style={{ clipPath: `polygon(${(h * SLANT) / 2}px 0, 100% 0, 100% 100%, 0 100%)` }}
      />
    </div>
  );
}
