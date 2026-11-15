"use client";

import Image from "next/image";
import { AnimatePresence, m } from "framer-motion";
import { useState } from "react";
import { ProductVisual } from "@/components/catalog/ProductVisual";
import { cn } from "@/lib/utils";

/**
 * Product photo gallery: one large 4:3 photo with thumbnails underneath when a
 * product has more than one. Falls back to the placeholder visual when the
 * product has no photos yet.
 */
export function ProductGallery({
  images,
  sku,
  alt,
  placeholderAlt,
  labels,
}: {
  images: string[];
  sku: string;
  /** Alt text for real photos (the product name). */
  alt: string;
  placeholderAlt: string;
  /** `photos[i]` names the button that shows photo i + 1. */
  labels: { gallery: string; photos: string[] };
}) {
  const [index, setIndex] = useState(0);
  if (images.length === 0) return <ProductVisual sku={sku} alt={placeholderAlt} size="hero" />;
  const current = images[Math.min(index, images.length - 1)];

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-white ring-1 ring-foreground/10">
        <AnimatePresence initial={false} mode="popLayout">
          <m.div key={current} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <Image src={current} alt={alt} fill unoptimized priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-contain p-6 sm:p-10" />
          </m.div>
        </AnimatePresence>
      </div>
      {images.length > 1 && (
        <ul aria-label={labels.gallery} className="grid grid-cols-5 gap-2 sm:gap-3">
          {images.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                aria-label={labels.photos[i]}
                aria-current={i === index ? "true" : undefined}
                onClick={() => setIndex(i)}
                className={cn(
                  "relative block aspect-[4/3] w-full overflow-hidden rounded-lg bg-white ring-1 ring-foreground/10 transition",
                  "hover:ring-brand-blue focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  i === index && "ring-2 ring-navy",
                )}
              >
                <Image src={src} alt="" fill unoptimized sizes="120px" className="object-contain p-1.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
