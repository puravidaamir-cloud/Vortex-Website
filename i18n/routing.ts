import { defineRouting } from "next-intl/routing";

export const locales = ["en", "fa"] as const;
export type AppLocale = (typeof locales)[number];

/** The buyer portal (/account) and admin portal (/admin) are Farsi-only. */
export const PORTAL_LOCALE: AppLocale = "fa";

export const RTL_LOCALES: ReadonlySet<AppLocale> = new Set(["fa"]);
export const dirFor = (locale: AppLocale) => (RTL_LOCALES.has(locale) ? "rtl" : "ltr");

/**
 * Public site routing: English at `/…` (no prefix), Farsi at `/fa/…`.
 * Portal routes live outside the `[locale]` segment and never pass through
 * next-intl's middleware (see proxy.ts).
 */
export const routing = defineRouting({
  locales,
  defaultLocale: "en",
  localePrefix: "as-needed",
});

export function isAppLocale(value: unknown): value is AppLocale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}
