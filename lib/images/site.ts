import { existsSync } from "node:fs";
import path from "node:path";

/**
 * Every photo slot on the public site, in one place.
 *
 * To add a real photo, save the file at `public` + `src` (for example
 * `public/images/home/quality.jpg`) and redeploy. Nothing else changes: until
 * the file exists, the slot shows a styled placeholder.
 *
 * `width` and `height` are the recommended pixel size. They set the slot's
 * aspect ratio, so a photo with a different ratio is cropped to fit.
 */
export const SITE_IMAGES = {
  // Homepage hero: transparent PNG cut-outs, side view, shaft axis horizontal.
  heroOuterJoint: { src: "/images/hero/hero-shaft-outer-joint.png", width: 920, height: 800 },
  heroOuterCage: { src: "/images/hero/hero-shaft-outer-cage.png", width: 320, height: 520 },
  heroOuterBoot: { src: "/images/hero/hero-shaft-outer-boot.png", width: 540, height: 600 },
  heroShaft: { src: "/images/hero/hero-shaft-bar.png", width: 1440, height: 160 },
  heroInnerBoot: { src: "/images/hero/hero-shaft-inner-boot.png", width: 540, height: 600 },
  heroInnerTripod: { src: "/images/hero/hero-shaft-inner-tripod.png", width: 320, height: 520 },
  heroInnerJoint: { src: "/images/hero/hero-shaft-inner-joint.png", width: 920, height: 760 },

  // Homepage sections.
  homeQuality: { src: "/images/home/quality.jpg", width: 1600, height: 1200 },
  homeTrade: { src: "/images/home/trade.jpg", width: 1600, height: 1200 },

  // About page.
  aboutHero: { src: "/images/about/hero.jpg", width: 2400, height: 1030 },
  aboutSupply: { src: "/images/about/supply.jpg", width: 1600, height: 1200 },
  aboutTrade: { src: "/images/about/trade.jpg", width: 1600, height: 1200 },
  aboutBrand: { src: "/images/about/brand.jpg", width: 1600, height: 1200 },
} as const satisfies Record<string, { src: `/images/${string}`; width: number; height: number }>;

export type SiteImageKey = keyof typeof SITE_IMAGES;

/** Category card photos follow the category slug: public/images/categories/<slug>.jpg (4:3). */
export const CATEGORY_IMAGE_SIZE = { width: 1200, height: 900 };
export const categoryImageSrc = (slug: string) => `/images/categories/${slug.replace(/[^a-z0-9-]/gi, "")}.jpg` as const;

/**
 * Whether a file under public/ has been added. The files ship with the server
 * (next.config.ts `outputFileTracingIncludes`), so this also works at runtime.
 */
const seen = new Map<string, boolean>();
export function publicFileExists(src: string): boolean {
  // Development: look every time, so a photo shows up as soon as it is saved.
  if (process.env.NODE_ENV === "production" && seen.has(src)) return seen.get(src) as boolean;
  const found = existsSync(path.join(process.cwd(), "public", ...src.split("/").filter(Boolean)));
  seen.set(src, found);
  return found;
}

export type ResolvedImage = { src: string; width: number; height: number; exists: boolean };

export function siteImage(key: SiteImageKey): ResolvedImage {
  const image = SITE_IMAGES[key];
  return { ...image, exists: publicFileExists(image.src) };
}

export function categoryImage(slug: string): ResolvedImage {
  const src = categoryImageSrc(slug);
  return { src, ...CATEGORY_IMAGE_SIZE, exists: publicFileExists(src) };
}
