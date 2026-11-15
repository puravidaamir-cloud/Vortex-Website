import { useId } from "react";
import { cn } from "@/lib/utils";
import { LOGO } from "./paths";

type PatternBgProps = {
  /** `navy` marks for light surfaces, `white` marks for navy surfaces. */
  tone?: "navy" | "white";
  /** 0–1. Keep it low (default 0.06) so foreground text keeps AA contrast. */
  opacity?: number;
  /** Logo width inside each tile, in px. */
  logoWidth?: number;
  className?: string;
};

// Tile geometry measured from "plastic bag.pdf": logos rotated −45° on a 254.4 × 190.9 grid
// at ~150 units logo width. Scales proportionally with `logoWidth`.
const TILE_W = 254.4;
const TILE_H = 190.9;
const BASE_LOGO_W = 150;

/**
 * Diagonal repeating Vortex logo texture from the poly-bag print. Absolutely positioned —
 * drop it as the first child of a `relative overflow-hidden` section.
 */
export function PatternBg({ tone = "navy", opacity = 0.06, logoWidth = 110, className }: PatternBgProps) {
  const id = useId();
  const k = logoWidth / BASE_LOGO_W;
  const w = TILE_W * k;
  const h = TILE_H * k;
  const s = logoWidth / 533;
  const word = tone === "white" ? "#fff" : "var(--color-navy)";

  return (
    <svg aria-hidden focusable="false" className={cn("pointer-events-none absolute inset-0 h-full w-full", className)} style={{ opacity }}>
      <defs>
        <pattern id={id} width={w} height={h} patternUnits="userSpaceOnUse">
          <g transform={`translate(${w / 2} ${h / 2}) rotate(-45) scale(${s}) translate(-266.5 -108.5)`}>
            <path fill="var(--color-brand-red)" d={LOGO.redBand} />
            <path fill="var(--color-brand-blue)" d={LOGO.blueBand} />
            <g fill={word}>
              {LOGO.wordFills.map((d) => (
                <path key={d.slice(0, 24)} d={d} />
              ))}
            </g>
            <g fill="none" stroke={word} strokeWidth={LOGO.vStrokeWidth}>
              {LOGO.vStrokes.map((d) => (
                <path key={d.slice(0, 24)} d={d} />
              ))}
            </g>
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
