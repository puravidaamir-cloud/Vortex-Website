import { cn } from "@/lib/utils";
import { V_WATERMARK } from "./paths";

/**
 * Oversized light-grey "V" outline that the packaging crops off the top-left of every
 * white panel. Decorative; position it absolutely against a section edge.
 */
export function VWatermark({ className }: { className?: string }) {
  return (
    <svg
      viewBox={V_WATERMARK.viewBox}
      aria-hidden
      focusable="false"
      className={cn("pointer-events-none h-auto w-48 text-watermark", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={V_WATERMARK.strokeWidth}
      strokeMiterlimit={10}
    >
      {V_WATERMARK.paths.map((d) => (
        <path key={d.slice(0, 24)} d={d} />
      ))}
    </svg>
  );
}
