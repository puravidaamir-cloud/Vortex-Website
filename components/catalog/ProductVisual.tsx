import Image from "next/image";
import { CVJointLineArt } from "@/components/brand";
import { cn } from "@/lib/utils";

/**
 * Product image area (4:3). Shows the uploaded photo when there is one;
 * otherwise a light studio-style placeholder with a faint line drawing and the
 * part number, so cards stay clean until photos are uploaded in admin.
 *
 * Product photos: 1600 × 1200 px (4:3), part centred on a white or transparent
 * background. They are uploaded per product in /admin/products.
 */
export function ProductVisual({
  sku,
  alt,
  image,
  size = "card",
  priority = false,
  className,
}: {
  sku: string;
  alt: string;
  image?: string;
  size?: "card" | "hero";
  priority?: boolean;
  className?: string;
}) {
  const frame = cn("relative isolate aspect-[4/3] overflow-hidden", size === "hero" && "rounded-2xl ring-1 ring-foreground/10", className);
  if (image) {
    return (
      <div className={cn(frame, "bg-white")}>
        {/* Uploads live on S3/R2 (or /uploads in dev) and are served as-is. */}
        <Image
          src={image}
          alt={alt}
          fill
          unoptimized
          priority={priority}
          sizes={size === "hero" ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"}
          className={cn("object-contain transition-transform duration-700 ease-out group-hover:scale-105", size === "hero" ? "p-6 sm:p-10" : "p-4")}
        />
      </div>
    );
  }
  return (
    <div role="img" aria-label={alt} className={cn(frame, "flex bg-[linear-gradient(135deg,#eef2f6_0%,#fbfcfd_45%,#e3e9ef_100%)]")}>
      <CVJointLineArt
        className={cn(
          "absolute -end-4 -bottom-6 text-navy/15 transition-transform duration-700 ease-out group-hover:scale-105",
          size === "hero" ? "w-3/4" : "w-2/3",
        )}
      />
      {/* SKUs are Latin, so they stay LTR inside Farsi pages. */}
      <span dir="ltr" className="relative m-3 self-start rounded-md bg-white/90 px-2 py-1 font-display text-sm font-semibold tracking-wider text-navy ring-1 ring-foreground/10">
        {sku}
      </span>
    </div>
  );
}
