import { routing, type AppLocale } from "@/i18n/routing";

/** Absolute site origin for links in emails. */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || process.env.AUTH_URL || "http://localhost:3000").replace(/\/+$/, "");
}

/** Public-site path in `locale`: English unprefixed, Farsi under /fa. */
export function localizedPath(locale: AppLocale, path: `/${string}`, query?: Record<string, string>): string {
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  const search = new URLSearchParams(query).toString();
  return `${prefix}${path}${search ? `?${search}` : ""}`;
}

/** Absolute public-site URL in `locale`, for email links. */
export const localizedUrl = (locale: AppLocale, path: `/${string}`, query?: Record<string, string>) =>
  `${siteUrl()}${localizedPath(locale, path, query)}`;
