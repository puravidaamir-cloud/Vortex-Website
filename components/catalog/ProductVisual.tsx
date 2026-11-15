import { CVJointLineArt, PatternBg } from "@/components/brand";
import { cn } from "@/lib/utils";

/**
 * Product image area. Product photos arrive with S3 uploads in Phase 5. Until
 * then each product shows the packaging look: navy panel, faint logo pattern
 * and white line-art joint, with the part number like a box label.
 */
export function ProductVisual({ sku, alt, size = "card", className }: { sku: string; alt: string; size?: "card" | "hero"; className?: string }) {
  return (
    <div
      role="img"
      aria-label={alt}
      className={cn("surface-navy relative isolate flex overflow-hidden", size === "hero" ? "aspect-[4/3] rounded-xl" : "aspect-[4/3]", className)}
    >
      <PatternBg tone="white" opacity={0.05} />
      <CVJointLineArt className={cn("absolute -end-4 -bottom-6 opacity-90", size === "hero" ? "w-3/4" : "w-2/3")} />
      {/* SKUs are Latin, so they stay LTR inside Farsi pages. */}
      <span dir="ltr" className="relative m-3 self-start rounded-sm bg-white/10 px-2 py-1 font-display text-sm font-semibold tracking-wider">
        {sku}
      </span>
    </div>
  );
}
