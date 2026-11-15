import { Button, Heading, Hr, Link, Text } from "@react-email/components";
import type { AppLocale } from "@/i18n/routing";
import { brand, EmailLayout } from "./EmailLayout";

export type ActionEmailCopy = {
  preview: string;
  greeting: string;
  heading: string;
  body: string;
  button: string;
  expiry: string;
  fallback: string;
  ignore: string;
  legal: string;
};

type Props = { locale: AppLocale; siteUrl: string; actionUrl: string; copy: ActionEmailCopy };

/** One call to action (verify email, reset password) inside the branded layout. */
export function ActionEmail({ locale, siteUrl, actionUrl, copy }: Props) {
  const text = { fontSize: 15, lineHeight: "24px", color: brand.navy, margin: "0 0 16px" } as const;
  const small = { fontSize: 13, lineHeight: "20px", color: brand.muted, margin: "0 0 12px" } as const;
  return (
    <EmailLayout locale={locale} preview={copy.preview} legal={copy.legal} siteUrl={siteUrl}>
      <Heading as="h1" style={{ fontSize: 22, lineHeight: "30px", margin: "0 0 20px", color: brand.navy }}>
        {copy.heading}
      </Heading>
      <Text style={text}>{copy.greeting}</Text>
      <Text style={text}>{copy.body}</Text>
      <Button
        href={actionUrl}
        style={{
          backgroundColor: brand.red,
          color: "#ffffff",
          fontSize: 15,
          fontWeight: 600,
          padding: "12px 24px",
          borderRadius: 6,
          textDecoration: "none",
          display: "inline-block",
          margin: "8px 0 24px",
        }}
      >
        {copy.button}
      </Button>
      <Text style={small}>{copy.expiry}</Text>
      <Hr style={{ borderColor: brand.steel200, margin: "24px 0" }} />
      <Text style={small}>{copy.fallback}</Text>
      {/* URLs read left-to-right even inside a Farsi email. */}
      <Text dir="ltr" style={{ ...small, textAlign: "left", wordBreak: "break-all" }}>
        <Link href={actionUrl} style={{ color: brand.blue }}>
          {actionUrl}
        </Link>
      </Text>
      <Text style={small}>{copy.ignore}</Text>
    </EmailLayout>
  );
}
