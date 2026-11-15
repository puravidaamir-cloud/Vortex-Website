import { Button, Column, Heading, Hr, Row, Section, Text } from "@react-email/components";
import { createTranslator } from "next-intl";
import type { ReactNode } from "react";
import { loadMessages } from "@/i18n/request";
import { siteUrl } from "@/i18n/paths";
import { PORTAL_LOCALE, type AppLocale } from "@/i18n/routing";
import type { OrderStatus } from "@/lib/generated/prisma/enums";
import { addressLines, type OrderDoc } from "@/lib/orders/document-data";
import { formatMoney, formatNumber } from "@/lib/pdf/format";
import { brand, EmailLayout } from "./components/EmailLayout";

/**
 * Order emails (brief §6): customer confirmation (+ invoice PDF), staff
 * notification (+ warehouse order form PDF) and status updates. Customer
 * emails use the customer's language; staff emails are Farsi.
 */
const emailT = async (locale: AppLocale) => createTranslator({ locale, messages: await loadMessages(locale), namespace: "Emails" });
type T = Awaited<ReturnType<typeof emailT>>;
const text = { fontSize: 15, lineHeight: "24px", color: brand.navy, margin: "0 0 14px" } as const;
const small = { fontSize: 13, lineHeight: "20px", color: brand.muted, margin: "0 0 8px" } as const;
const button = {
  backgroundColor: brand.red,
  color: "#ffffff",
  fontSize: 15,
  fontWeight: 600,
  padding: "12px 24px",
  borderRadius: 6,
  textDecoration: "none",
  display: "inline-block",
  margin: "16px 0 8px",
} as const;

function Lines({ doc, locale, t }: { doc: OrderDoc; locale: AppLocale; t: T }) {
  const align = locale === "fa" ? "left" : "right";
  const cell = { fontSize: 13, lineHeight: "20px", color: brand.navy, margin: 0, padding: "8px 0" } as const;
  const money = (v: string) => formatMoney(locale, v, doc.currency);
  const totals: [string, string, boolean][] = [
    [t("table.subtotal"), doc.subtotal, false],
    [t("table.tax"), doc.tax, false],
    [t("table.shipping"), doc.shipping, false],
    [t("table.total"), doc.total, true],
  ];
  return (
    <Section style={{ margin: "8px 0 16px" }}>
      <Row style={{ borderBottom: `1px solid ${brand.steel200}` }}>
        <Column><Text style={{ ...cell, color: brand.muted }}>{t("table.item")}</Text></Column>
        <Column style={{ width: 60 }}><Text style={{ ...cell, color: brand.muted, textAlign: "center" }}>{t("table.qty")}</Text></Column>
        <Column style={{ width: 140 }}><Text style={{ ...cell, color: brand.muted, textAlign: align }}>{t("table.amount")}</Text></Column>
      </Row>
      {doc.lines.map((l, i) => (
        <Row key={i} style={{ borderBottom: `1px solid ${brand.steel200}` }}>
          <Column>
            <Text style={cell}>
              {locale === "fa" ? l.name.fa : l.name.en}
              <br />
              <span dir="ltr" style={{ color: brand.muted, fontSize: 12 }}>{l.sku}</span>
            </Text>
          </Column>
          <Column style={{ width: 60 }}><Text style={{ ...cell, textAlign: "center" }}>{formatNumber(locale, l.quantity)}</Text></Column>
          <Column style={{ width: 140 }}><Text style={{ ...cell, textAlign: align }}>{money(l.lineTotal)}</Text></Column>
        </Row>
      ))}
      {totals.map(([label, v, strong]) => (
        <Row key={label}>
          <Column><Text style={{ ...cell, padding: "4px 0", color: strong ? brand.navy : brand.muted, fontWeight: strong ? 700 : 400 }}>{label}</Text></Column>
          <Column style={{ width: 200 }}>
            <Text style={{ ...cell, padding: "4px 0", textAlign: align, fontWeight: strong ? 700 : 400 }}>{money(v)}</Text>
          </Column>
        </Row>
      ))}
    </Section>
  );
}

async function frame(locale: AppLocale, preview: string, children: (t: T) => ReactNode) {
  const t = await emailT(locale);
  return <EmailLayout locale={locale} preview={preview} legal={t("legal")} siteUrl={siteUrl()}>{children(t)}</EmailLayout>;
}

export async function buildOrderConfirmationEmail(doc: OrderDoc) {
  const locale = doc.customer.locale;
  const t = await emailT(locale);
  const n = { number: doc.orderNumber };
  return {
    subject: t("orderConfirmation.subject", n),
    react: await frame(locale, t("orderConfirmation.preview", n), (t) => (
      <>
        <Heading as="h1" style={{ fontSize: 22, lineHeight: "30px", margin: "0 0 16px", color: brand.navy }}>{t("orderConfirmation.heading")}</Heading>
        <Text style={text}>{doc.customer.name ? t("greeting", { name: doc.customer.name }) : t("greetingAnonymous")}</Text>
        <Text style={text}>{t("orderConfirmation.body", n)}</Text>
        <Lines doc={doc} locale={locale} t={t} />
        <Text style={small}>{t("orderConfirmation.eta")}</Text>
        <Text style={small}>{t("orderConfirmation.invoiceAttached")}</Text>
        <Hr style={{ borderColor: brand.steel200, margin: "16px 0" }} />
        <Text style={{ ...small, color: brand.navy, fontWeight: 600 }}>{t("orderConfirmation.shipTo")}</Text>
        <Text dir="auto" style={small}>{addressLines(doc.shippingAddress, locale).join(" · ")}</Text>
        <Button href={`${siteUrl()}/account/orders/${doc.id}`} style={button}>{t("orderConfirmation.viewOrder")}</Button>
      </>
    )),
  };
}

export async function buildStaffOrderEmail(doc: OrderDoc) {
  const locale = PORTAL_LOCALE;
  const t = await emailT(locale);
  const customer = [doc.customer.company, doc.customer.name].filter(Boolean).join(" — ") || doc.customer.email;
  const vars = { number: doc.orderNumber, customer, total: formatMoney(locale, doc.total, doc.currency) };
  return {
    subject: t("staffOrder.subject", vars),
    react: await frame(locale, t("staffOrder.preview", vars), (t) => (
      <>
        <Heading as="h1" style={{ fontSize: 22, lineHeight: "30px", margin: "0 0 16px", color: brand.navy }}>{t("staffOrder.heading")}</Heading>
        <Text style={text}>{t("staffOrder.body", vars)}</Text>
        <Text style={small}>
          {t("staffOrder.customer")}: {customer} · <span dir="ltr">{doc.customer.email}</span>
          {doc.customer.phone && (
            <>
              {" · "}
              <span dir="ltr">{doc.customer.phone}</span>
            </>
          )}
        </Text>
        {doc.poNumber && <Text style={small}>{t("staffOrder.poNumber")}: {doc.poNumber}</Text>}
        {doc.notes && <Text dir="auto" style={{ ...small, whiteSpace: "pre-wrap" }}>{t("staffOrder.notes")}: {doc.notes}</Text>}
        <Lines doc={doc} locale={locale} t={t} />
        <Button href={`${siteUrl()}/admin/orders/${doc.id}`} style={button}>{t("staffOrder.open")}</Button>
      </>
    )),
  };
}

export async function buildOrderStatusEmail(doc: OrderDoc, status: OrderStatus) {
  const locale = doc.customer.locale;
  const messages = await loadMessages(locale);
  const t = createTranslator({ locale, messages, namespace: "Emails" });
  const tStatus = createTranslator({ locale, messages, namespace: "Orders.statuses" });
  const vars = { number: doc.orderNumber, status: tStatus(status) };
  return {
    subject: t("orderStatus.subject", vars),
    react: await frame(locale, t("orderStatus.preview", vars), (t) => (
      <>
        <Heading as="h1" style={{ fontSize: 22, lineHeight: "30px", margin: "0 0 16px", color: brand.navy }}>{t("orderStatus.heading")}</Heading>
        <Text style={text}>{doc.customer.name ? t("greeting", { name: doc.customer.name }) : t("greetingAnonymous")}</Text>
        <Text style={text}>{t(`orderStatus.bodies.${status}`, vars)}</Text>
        <Text style={{ ...text, fontWeight: 700 }}>{vars.status}</Text>
        <Button href={`${siteUrl()}/account/orders/${doc.id}`} style={button}>{t("orderStatus.viewOrder")}</Button>
      </>
    )),
  };
}
