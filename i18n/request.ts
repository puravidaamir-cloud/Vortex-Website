import { locale as rootLocale } from "next/root-params";
import { getRequestConfig } from "next-intl/server";
import { isAppLocale, PORTAL_LOCALE, routing, type AppLocale } from "./routing";

type Messages = typeof import("../messages/en.json");

/** Message catalogs. fa.json mirrors en.json's shape (typed against en). */
export async function loadMessages(locale: AppLocale): Promise<Messages> {
  return (await import(`../messages/${locale}.json`)).default;
}

export default getRequestConfig(async ({ locale: override }) => {
  let locale: AppLocale;
  if (isAppLocale(override)) {
    // Explicit override, e.g. getTranslations({ locale: "fa" }) for emails.
    locale = override;
  } else {
    // `locale` only exists under app/[locale]. The portal root layout has no
    // such segment, so an absent value means /account or /admin → Farsi.
    const segment = await rootLocale();
    locale = segment === undefined ? PORTAL_LOCALE : isAppLocale(segment) ? segment : routing.defaultLocale;
  }
  return { locale, messages: await loadMessages(locale) };
});
