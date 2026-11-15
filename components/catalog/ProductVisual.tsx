import Image from "next/image";
import { CVJointLineArt, PatternBg } from "@/components/brand";
import { cn } from "@/lib/utils";

/**
 * Product image area: the primary uploaded photo when there is one, otherwise
 * the packaging look (navy panel, faint logo pattern, white line-art joint)
 * with the part number like a box label.
 */
export function ProductVisual({
  sku,
  alt,
  image,
  size = "card",
  className,
}: {
  sku: string;
  alt: string;
  image?: string;
  size?: "card" | "hero";
  className?: string;
}) {
  if (image) {
    return (
      <div className={cn("relative aspect-[4/3] overflow-hidden bg-white", size === "hero" && "rounded-xl ring-1 ring-foreground/10", className)}>
        {/* Uploads live on S3/R2 (or /uploads in dev); served as-is. */}
        <Image src={image} alt={alt} fill unoptimized sizes={size === "hero" ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1280px) 25vw, 50vw"} className="object-contain p-4" />
      </div>
    );
  }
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
