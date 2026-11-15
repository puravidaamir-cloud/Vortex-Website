import Image from "next/image";
import { ImageIcon } from "lucide-react";
import type { ResolvedImage } from "@/lib/images/site";
import { cn } from "@/lib/utils";

/**
 * A photo slot. Shows the real photo (next/image, responsive, lazy by default)
 * once its file exists under public/images, and a quiet branded placeholder
 * until then. The slot keeps the recommended aspect ratio either way, so the
 * layout doesn't move when photos arrive.
 */
export function SitePhoto({
  image,
  alt,
  sizes,
  priority = false,
  className,
  rounded = true,
}: {
  image: ResolvedImage;
  /** Describe the photo; pass "" when it is decorative. */
  alt: string;
  /** How wide the slot is on screen, e.g. "(min-width: 1024px) 50vw, 100vw". */
  sizes: string;
  priority?: boolean;
  className?: string;
  rounded?: boolean;
}) {
  return (
    <div
      className={cn("relative isolate overflow-hidden bg-secondary", rounded && "rounded-2xl", className)}
      style={{ aspectRatio: `${image.width} / ${image.height}` }}
    >
      {image.exists ? (
        <Image src={image.src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <PhotoPlaceholder src={image.src} width={image.width} height={image.height} />
      )}
    </div>
  );
}

/** Soft steel gradient with fine diagonal light, like a studio backdrop. */
export function PhotoPlaceholder({ src, width, height, className }: { src?: string; width?: number; height?: number; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[linear-gradient(135deg,#eef2f6_0%,#f9fbfc_45%,#e3e9ef_100%)] text-steel",
        className,
      )}
    >
      <ImageIcon className="size-8 opacity-60" strokeWidth={1.25} />
      {/* The expected file name helps while photos are still being collected; hidden in production. */}
      {process.env.NODE_ENV !== "production" && src && (
        <span dir="ltr" className="max-w-[90%] truncate rounded bg-white/70 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
          public{src}
          {width && height ? ` · ${width}×${height}` : ""}
        </span>
      )}
    </div>
  );
}
