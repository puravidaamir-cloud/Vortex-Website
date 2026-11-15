import { useId } from "react";
import { cn } from "@/lib/utils";

type IATFBadgeProps = {
  className?: string;
  /** Accessible name; pass `null` when adjacent text already says it. */
  title?: string | null;
};

const star = (cx: number, cy: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.42 : r;
    return `${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`;
  }).join(" ");

/**
 * Circular "CERTIFIED · IATF 16949" stamp, redrawn as clean vector from the raster seal on
 * the CV joint box. Monochrome (`currentColor`); the banner text is knocked out with a mask
 * so the badge works on navy, white or photo backgrounds.
 */
export function IATFBadge({ className, title = "IATF 16949 certified" }: IATFBadgeProps) {
  const id = useId();
  const top = `${id}-top`;
  const bottom = `${id}-bottom`;
  const knock = `${id}-knock`;
  const decorative = title === null;

  return (
    <svg
      viewBox="0 0 200 200"
      className={cn("size-28 text-steel", className)}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : title}
      aria-hidden={decorative || undefined}
      focusable="false"
    >
      <defs>
        {/* Top text sits outside its baseline; bottom text reads left→right along the lower arc. */}
        <path id={top} d="M 17,100 A 83,83 0 0 1 183,100" />
        <path id={bottom} d="M 9,100 A 91,91 0 0 0 191,100" />
        {/* Mask content resolves in the banner's (already rotated) user space — no extra transform. */}
        <mask id={knock} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
          <rect width="200" height="200" fill="#fff" />
          <text
            x="100"
            y="111.5"
            textAnchor="middle"
            fontSize="31"
            fontWeight="700"
            letterSpacing="1"
            fill="#000"
            fontFamily="var(--font-display), 'Barlow Condensed', 'Arial Narrow', sans-serif"
          >
            IATF 16949
          </text>
        </mask>
      </defs>

      <circle cx="100" cy="100" r="95" fill="none" stroke="currentColor" strokeWidth="4" />
      <circle cx="100" cy="100" r="78" fill="none" stroke="currentColor" strokeWidth="1.5" />

      <g
        fill="currentColor"
        fontFamily="var(--font-display), 'Barlow Condensed', 'Arial Narrow', sans-serif"
        fontWeight="700"
        fontSize="15"
        letterSpacing="4"
      >
        <text>
          <textPath href={`#${top}`} startOffset="50%" textAnchor="middle">
            CERTIFIED
          </textPath>
        </text>
        <text>
          <textPath href={`#${bottom}`} startOffset="50%" textAnchor="middle">
            CERTIFIED
          </textPath>
        </text>
      </g>

      <g fill="currentColor">
        <polygon points={star(13, 100, 5)} />
        <polygon points={star(187, 100, 5)} />
        <polygon points={star(100, 47, 4)} />
        <polygon points={star(86, 50, 2.6)} />
        <polygon points={star(114, 50, 2.6)} />
        <polygon points={star(100, 153, 4)} />
        <polygon points={star(86, 150, 2.6)} />
        <polygon points={star(114, 150, 2.6)} />
      </g>

      <rect
        x="16"
        y="80"
        width="168"
        height="40"
        rx="5"
        fill="currentColor"
        mask={`url(#${knock})`}
        transform="rotate(-10 100 100)"
      />
    </svg>
  );
}
