import { Body, Column, Container, Head, Html, Img, Preview, Row, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";
import type { AppLocale } from "@/i18n/routing";

/** Content-ID of the logo, attached inline to every email by lib/email/send.ts. */
export const EMAIL_LOGO_CID = "vortex-logo";
export const EMAIL_LOGO_SRC = `cid:${EMAIL_LOGO_CID}`;

/** Brand colours from the packaging (brief §9). Email CSS can't use Tailwind tokens. */
export const brand = {
  navy: "#0B2545",
  navy900: "#061529",
  red: "#D32F2F",
  blue: "#1565C0",
  steel: "#8A99A8",
  steel200: "#D7DEE5",
  paper: "#F7F9FB",
  muted: "#4B5B6C",
} as const;

export const fontFor = (locale: AppLocale) =>
  locale === "fa"
    ? "Vazirmatn, Tahoma, 'Segoe UI', Arial, sans-serif"
    : "Inter, 'Segoe UI', Helvetica, Arial, sans-serif";

type Props = {
  locale: AppLocale;
  preview: string;
  legal: string;
  children: ReactNode;
};

/**
 * Branded shell for every transactional email (brief §6): navy header with the
 * Vortex logo, red/blue accent bar, white body, navy legal footer. RTL for Farsi.
 */
export function EmailLayout({ locale, preview, legal, children }: Props) {
  const dir = locale === "fa" ? "rtl" : "ltr";
  const align = dir === "rtl" ? "right" : "left";
  return (
    <Html lang={locale} dir={dir}>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: brand.paper, margin: 0, padding: "24px 0", fontFamily: fontFor(locale) }}>
        <Container style={{ maxWidth: 560, width: "100%", backgroundColor: "#ffffff" }}>
          <Section style={{ backgroundColor: brand.navy, padding: "28px 32px", textAlign: align }}>
            {/* Inline attachment (lib/email/send.ts adds it), so Gmail shows it without loading a remote image. */}
            <Img src={EMAIL_LOGO_SRC} width="150" height="62" alt="Vortex" />
          </Section>
          {/* Red/blue accent bands, as under the logo wordmark. */}
          <Row>
            <Column style={{ backgroundColor: brand.red, height: 6, width: "50%", lineHeight: "6px", fontSize: 0 }}>&nbsp;</Column>
            <Column style={{ backgroundColor: brand.blue, height: 6, width: "50%", lineHeight: "6px", fontSize: 0 }}>&nbsp;</Column>
          </Row>
          <Section dir={dir} style={{ padding: "32px", textAlign: align, color: brand.navy }}>
            {children}
          </Section>
          <Section style={{ backgroundColor: brand.navy900, padding: "16px 32px" }}>
            <Text dir={dir} style={{ margin: 0, fontSize: 12, lineHeight: "18px", color: brand.steel, textAlign: "center" }}>
              {legal}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
