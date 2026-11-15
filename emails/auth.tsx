import { createTranslator } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import { loadMessages } from "@/i18n/request";
import { ActionEmail } from "./components/ActionEmail";

type AuthEmailKind = "verify" | "reset";

/**
 * Builds the verify-email or password-reset message in the recipient's
 * language (User.locale), ready for lib/email/send.
 */
export async function buildAuthEmail(opts: {
  kind: AuthEmailKind;
  locale: AppLocale;
  name: string | null;
  actionUrl: string;
  siteUrl: string;
}) {
  const messages = await loadMessages(opts.locale);
  const t = createTranslator({ locale: opts.locale, messages, namespace: "Emails" });
  const copy = {
    preview: t(`${opts.kind}.preview`),
    greeting: opts.name ? t("greeting", { name: opts.name }) : t("greetingAnonymous"),
    heading: t(`${opts.kind}.heading`),
    body: t(`${opts.kind}.body`),
    button: t(`${opts.kind}.button`),
    expiry: t(`${opts.kind}.expiry`),
    fallback: t("fallback"),
    ignore: t("ignore"),
    legal: t("legal"),
  };
  return {
    subject: t(`${opts.kind}.subject`),
    react: <ActionEmail locale={opts.locale} siteUrl={opts.siteUrl} actionUrl={opts.actionUrl} copy={copy} />,
  };
}
