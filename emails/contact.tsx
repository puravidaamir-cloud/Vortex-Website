import { Column, Heading, Hr, Row, Section, Text } from "@react-email/components";
import { createTranslator } from "next-intl";
import { loadMessages } from "@/i18n/request";
import { PORTAL_LOCALE, type AppLocale } from "@/i18n/routing";
import { siteUrl } from "@/i18n/paths";
import { brand, EmailLayout } from "./components/EmailLayout";

type Enquiry = { name: string; company?: string; email: string; phone?: string; subject?: string; message: string; siteLocale: AppLocale };

/**
 * Contact-form notification to staff (brief §6.7). Written in Farsi like the
 * staff portal; the visitor's own text is shown as typed.
 */
export async function buildContactEmail(enquiry: Enquiry) {
  const locale = PORTAL_LOCALE;
  const messages = await loadMessages(locale);
  const t = createTranslator({ locale, messages, namespace: "Emails" });
  const tLang = createTranslator({ locale, messages, namespace: "LanguageSwitcher" });
  const rows: [string, string | undefined, boolean][] = [
    [t("contact.name"), enquiry.name, false],
    [t("contact.company"), enquiry.company, false],
    [t("contact.email"), enquiry.email, true],
    [t("contact.phone"), enquiry.phone, true],
    [t("contact.subject"), enquiry.subject, false],
    [t("contact.language"), tLang(enquiry.siteLocale), false],
  ];
  const cell = { fontSize: 14, lineHeight: "22px", margin: 0, padding: "6px 0", color: brand.navy } as const;

  return {
    subject: t("contact.emailSubject", { name: enquiry.name }),
    react: (
      <EmailLayout locale={locale} preview={t("contact.preview")} legal={t("legal")} siteUrl={siteUrl()}>
        <Heading as="h1" style={{ fontSize: 22, lineHeight: "30px", margin: "0 0 12px", color: brand.navy }}>
          {t("contact.heading")}
        </Heading>
        <Text style={{ ...cell, color: brand.muted, marginBottom: 16 }}>{t("contact.intro")}</Text>
        <Section>
          {rows
            .filter(([, value]) => value)
            .map(([label, value, ltr]) => (
              <Row key={label}>
                <Column style={{ width: "32%", verticalAlign: "top" }}>
                  <Text style={{ ...cell, color: brand.muted }}>{label}</Text>
                </Column>
                <Column style={{ verticalAlign: "top" }}>
                  <Text dir={ltr ? "ltr" : undefined} style={{ ...cell, fontWeight: 600 }}>
                    {value}
                  </Text>
                </Column>
              </Row>
            ))}
        </Section>
        <Hr style={{ borderColor: brand.steel200, margin: "16px 0" }} />
        <Text style={{ ...cell, color: brand.muted }}>{t("contact.message")}</Text>
        {/* dir="auto": the visitor may have written in English or Farsi. */}
        <Text dir="auto" style={{ ...cell, whiteSpace: "pre-wrap", backgroundColor: brand.paper, padding: 16, borderRadius: 6 }}>
          {enquiry.message}
        </Text>
        <Text style={{ ...cell, color: brand.muted, fontSize: 13, marginTop: 16 }}>{t("contact.replyHint")}</Text>
      </EmailLayout>
    ),
  };
}
