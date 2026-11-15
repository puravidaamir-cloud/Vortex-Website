import type { AppLocale } from "@/i18n/routing";

/** Number/money/date formatting for PDFs and emails, matching the site. */
const numberLocale = (locale: AppLocale) => (locale === "fa" ? "fa-IR" : "en-US");

export const formatNumber = (locale: AppLocale, n: number) => new Intl.NumberFormat(numberLocale(locale)).format(n);

/** IRR is written "۱۲٬۵۰۰٬۰۰۰ ریال" / "12,500,000 IRR"; other currencies use Intl. */
export function formatMoney(locale: AppLocale, amount: string | number, currency: string): string {
  const n = Number(amount);
  if (currency === "IRR") {
    return locale === "fa" ? `${formatNumber(locale, Math.round(n))} ریال` : `${formatNumber(locale, Math.round(n))} IRR`;
  }
  return new Intl.NumberFormat(numberLocale(locale), { style: "currency", currency }).format(n);
}

/** Solar Hijri calendar in Farsi ("۲۴ آبان ۱۴۰۵"), Gregorian in English. */
export function formatDate(locale: AppLocale, date: Date, withTime = false): string {
  return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR-u-ca-persian" : "en-GB", {
    dateStyle: "long",
    ...(withTime ? { timeStyle: "short" } : {}),
    timeZone: "Asia/Tehran",
  }).format(date);
}
