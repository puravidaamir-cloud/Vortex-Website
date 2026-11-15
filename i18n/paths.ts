import type { Metadata } from "next";
import { routing, type AppLocale } from "./routing";

/**
 * Absolute site origin, for emails, canonical URLs, sitemap and JSON-LD.
 * On Vercel, without NEXT_PUBLIC_SITE_URL, it falls back to the project's
 * production domain (a system variable Vercel sets on every build).
 */
export function siteUrl(): string {
  const vercel = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (process.env.NEXT_PUBLIC_SITE_URL || process.env.AUTH_URL || (vercel ? `https://${vercel}` : "") || "http://localhost:3000").replace(/\/+$/, "");
}

/** Public-site path in `locale`: English unprefixed, Farsi under /fa. */
export function localizedPath(locale: AppLocale, path: `/${string}`, query?: Record<string, string>): string {
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  const clean = path === "/" && prefix ? "" : path;
  const search = new URLSearchParams(query).toString();
  return `${prefix}${clean}${search ? `?${search}` : ""}`;
}

/** Absolute public-site URL in `locale`. */
export const localizedUrl = (locale: AppLocale, path: `/${string}`, query?: Record<string, string>) =>
  `${siteUrl()}${localizedPath(locale, path, query)}`;

/** Canonical + hreflang alternates for a public page (SEO). */
export function alternatesFor(locale: AppLocale, path: `/${string}`): Metadata["alternates"] {
  return {
    canonical: localizedUrl(locale, path),
    languages: {
      en: localizedUrl("en", path),
      fa: localizedUrl("fa", path),
      "x-default": localizedUrl("en", path),
    },
  };
}
