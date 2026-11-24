import type { Metadata } from "next";

/**
 * Open Graph fields shared by every public page. No title or description here:
 * a page that doesn't set its own og:title lets link previews fall back to the
 * page's <title>, so each page previews under its own name.
 *
 * A page that sets `openGraph` replaces the layout's object entirely, so it
 * should spread this in. `withDefaultImage` adds the generated share image
 * (app/[locale]/opengraph-image.tsx) for pages that have no image of their own.
 */
export function openGraphBase(locale: string, withDefaultImage = false): NonNullable<Metadata["openGraph"]> {
  return {
    type: "website",
    siteName: "Vortex",
    locale: locale === "fa" ? "fa_IR" : "en_US",
    alternateLocale: locale === "fa" ? ["en_US"] : ["fa_IR"],
    ...(withDefaultImage ? { images: [{ url: `/${locale}/opengraph-image`, width: 1200, height: 630 }] } : {}),
  };
}
