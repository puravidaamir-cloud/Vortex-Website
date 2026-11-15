import { readFileSync } from "node:fs";
import path from "node:path";
import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import { createTranslator } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import { addressLines, type OrderDoc } from "@/lib/orders/document-data";
import { formatDate, formatMoney, formatNumber } from "./format";
import { PText } from "./text";

/**
 * Invoice (customer, in their language) and warehouse order form (staff, Farsi).
 * Packaging look (brief §6): navy header with the white logo, red/blue accent
 * bands, white body, legal footer.
 */
const FONT_DIR = path.join(process.cwd(), "node_modules", "vazirmatn", "fonts", "ttf");
Font.register({
  family: "Vazirmatn",
  fonts: [{ src: path.join(FONT_DIR, "Vazirmatn-Regular.ttf") }, { src: path.join(FONT_DIR, "Vazirmatn-Bold.ttf"), fontWeight: 700 }],
});
Font.registerHyphenationCallback((word) => [word]); // never hyphenate part numbers or Persian words
// Bytes, not a path: react-pdf doesn't load absolute Windows paths reliably.
const LOGO = { data: readFileSync(path.join(process.cwd(), "public", "brand", "logo-white.png")), format: "png" as const };

const C = { navy: "#0B2545", navy900: "#061529", red: "#D32F2F", blue: "#1565C0", steel: "#8A99A8", line: "#D7DEE5", paper: "#F7F9FB", muted: "#4B5B6C" };

const s = StyleSheet.create({
  page: { fontFamily: "Vazirmatn", fontSize: 9.5, color: C.navy, paddingBottom: 64 },
  header: { backgroundColor: C.navy, paddingHorizontal: 36, paddingVertical: 20, alignItems: "center", justifyContent: "space-between" },
  bands: { flexDirection: "row", height: 5 },
  body: { paddingHorizontal: 36, paddingTop: 22, gap: 16 },
  h1: { color: "#ffffff", fontSize: 18, fontWeight: 700 },
  label: { color: C.muted, fontSize: 8.5 },
  box: { flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 4, padding: 10, gap: 2 },
  // Not a flex item: `flex: 1` implies flexBasis 0, which collapses a box in a column.
  noteBox: { borderWidth: 1, borderColor: C.line, borderRadius: 4, padding: 10, gap: 2 },
  th: { backgroundColor: C.paper, color: C.muted, fontSize: 8.5, paddingVertical: 6, paddingHorizontal: 6 },
  td: { paddingVertical: 6, paddingHorizontal: 6, borderBottomWidth: 1, borderColor: C.line },
  footer: { position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: C.navy900, paddingHorizontal: 36, paddingVertical: 10, gap: 2 },
  footerText: { color: C.steel, fontSize: 7.5 },
});

type Kind = "invoice" | "orderForm";

/** Buyer-typed text keeps its own direction, whatever the document language. */
const noteLocale = (text: string): AppLocale => (/[؀-ۿ]/.test(text) ? "fa" : "en");
type Messages = Parameters<typeof createTranslator>[0]["messages"];

function Layout({ locale, title, doc, messages, children }: { locale: AppLocale; title: string; doc: OrderDoc; messages: Messages; children: React.ReactNode }) {
  const t = createTranslator({ locale, messages, namespace: "Pdf" });
  const tSite = createTranslator({ locale, messages, namespace: "Site" });
  const rtl = locale === "fa";
  return (
    <Document title={`${title} ${doc.orderNumber}`} author={doc.company.legalName} language={locale}>
      <Page size="A4" style={s.page}>
        <View style={[s.header, { flexDirection: rtl ? "row-reverse" : "row" }]}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt prop */}
          <Image src={LOGO} style={{ width: 110, height: 45 }} />
          <View style={{ alignItems: rtl ? "flex-start" : "flex-end", gap: 2 }}>
            <PText locale={locale} style={s.h1}>
              {title}
            </PText>
            <Text style={{ color: C.steel, fontSize: 10 }}>{doc.orderNumber}</Text>
          </View>
        </View>
        <View style={s.bands}>
          <View style={{ flex: 1, backgroundColor: C.red }} />
          <View style={{ flex: 1, backgroundColor: C.blue }} />
        </View>
        <View style={s.body}>{children}</View>
        <View style={s.footer} fixed>
          <PText locale={locale} style={s.footerText}>
            {[doc.company.legalName, doc.company.address, doc.company.phone, doc.company.email].filter(Boolean).join(" · ")}
          </PText>
          <View style={{ flexDirection: rtl ? "row-reverse" : "row", justifyContent: "space-between" }}>
            <PText locale={locale} style={s.footerText}>
              {tSite("legal")}
            </PText>
            <Text
              style={s.footerText}
              render={({ pageNumber, totalPages }) => t("page", { page: formatNumber(locale, pageNumber), total: formatNumber(locale, totalPages) })}
            />
          </View>
        </View>
      </Page>
    </Document>
  );
}

function AddressBox({ locale, label, lines }: { locale: AppLocale; label: string; lines: string[] }) {
  return (
    <View style={s.box}>
      <PText locale={locale} style={s.label}>
        {label}
      </PText>
      {lines.map((l, i) => (
        <PText key={i} locale={locale} style={i === 0 ? { fontWeight: 700 } : {}}>
          {l}
        </PText>
      ))}
    </View>
  );
}

function Meta({ locale, doc, messages, kind }: { locale: AppLocale; doc: OrderDoc; messages: Messages; kind: Kind }) {
  const t = createTranslator({ locale, messages, namespace: "Pdf" });
  const rtl = locale === "fa";
  const row = { flexDirection: rtl ? "row-reverse" : "row", gap: 10 } as Style;
  const facts: [string, string][] = [
    [t("orderNumber"), doc.orderNumber],
    [t("date"), formatDate(locale, doc.createdAt, kind === "orderForm")],
    ...(kind === "orderForm" ? ([[t("customer"), [doc.customer.company, doc.customer.name].filter(Boolean).join(" — ")]] as [string, string][]) : []),
    ...(doc.poNumber ? ([[t("poNumber"), doc.poNumber]] as [string, string][]) : []),
  ];
  return (
    <>
      <View style={row}>
        {facts.map(([label, value]) => (
          <View key={label} style={[s.box, { flex: 1 }]}>
            <PText locale={locale} style={s.label}>
              {label}
            </PText>
            <PText locale={locale} style={{ fontWeight: 700 }}>
              {value}
            </PText>
          </View>
        ))}
      </View>
      <View style={row}>
        {kind === "invoice" && <AddressBox locale={locale} label={t("billTo")} lines={addressLines(doc.billingAddress, locale)} />}
        <AddressBox locale={locale} label={t("shipTo")} lines={addressLines(doc.shippingAddress, locale)} />
      </View>
    </>
  );
}

export function InvoiceDocument({ doc, locale, messages }: { doc: OrderDoc; locale: AppLocale; messages: Messages }) {
  const t = createTranslator({ locale, messages, namespace: "Pdf" });
  const rtl = locale === "fa";
  const dir = rtl ? "row-reverse" : "row";
  const money = (v: string) => formatMoney(locale, v, doc.currency);
  const cols = [
    { key: "item", w: "40%" },
    { key: "sku", w: "17%" },
    { key: "qty", w: "9%" },
    { key: "unitPrice", w: "17%" },
    { key: "amount", w: "17%" },
  ] as const;
  const align = (k: string): Style => (k === "item" || k === "sku" ? {} : { textAlign: rtl ? "left" : "right" });
  return (
    <Layout locale={locale} title={t("invoiceTitle")} doc={doc} messages={messages}>
      <Meta locale={locale} doc={doc} messages={messages} kind="invoice" />
      <View>
        <View style={{ flexDirection: dir }} fixed>
          {cols.map((c) => (
            <View key={c.key} style={[s.th, { width: c.w }]}>
              <PText locale={locale} style={align(c.key)}>
                {t(c.key)}
              </PText>
            </View>
          ))}
        </View>
        {doc.lines.map((l, i) => (
          <View key={i} style={{ flexDirection: dir }} wrap={false}>
            <View style={[s.td, { width: cols[0].w }]}>
              <PText locale={locale}>{rtl ? l.name.fa : l.name.en}</PText>
            </View>
            <View style={[s.td, { width: cols[1].w }]}>
              <Text>{l.sku}</Text>
            </View>
            <View style={[s.td, { width: cols[2].w }]}>
              <PText locale={locale} style={align("qty")}>
                {formatNumber(locale, l.quantity)}
              </PText>
            </View>
            <View style={[s.td, { width: cols[3].w }]}>
              <PText locale={locale} style={align("unitPrice")}>
                {money(l.unitPrice)}
              </PText>
            </View>
            <View style={[s.td, { width: cols[4].w }]}>
              <PText locale={locale} style={[align("amount"), { fontWeight: 700 }]}>
                {money(l.lineTotal)}
              </PText>
            </View>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: dir }} wrap={false}>
        <View style={{ width: "55%" }}>
          {doc.notes && (
            <View style={s.noteBox}>
              <PText locale={locale} style={s.label}>
                {t("notes")}
              </PText>
              <PText locale={noteLocale(doc.notes)}>{doc.notes}</PText>
            </View>
          )}
        </View>
        <View style={{ width: "45%", gap: 4, paddingHorizontal: 6 }}>
          {(
            [
              ["subtotal", doc.subtotal],
              ["tax", doc.tax],
              ["shipping", doc.shipping],
            ] as const
          ).map(([k, v]) => (
            <View key={k} style={{ flexDirection: dir, justifyContent: "space-between" }}>
              <PText locale={locale} style={s.label}>
                {t(k)}
              </PText>
              <PText locale={locale}>{money(v)}</PText>
            </View>
          ))}
          <View style={{ flexDirection: dir, justifyContent: "space-between", borderTopWidth: 1.5, borderColor: C.navy, paddingTop: 6, marginTop: 2 }}>
            <PText locale={locale} style={{ fontWeight: 700, fontSize: 11 }}>
              {t("total")}
            </PText>
            <PText locale={locale} style={{ fontWeight: 700, fontSize: 11 }}>
              {money(doc.total)}
            </PText>
          </View>
        </View>
      </View>
      <PText locale={locale} style={[s.label, { marginTop: 8 }]}>
        {t("generated", { date: formatDate(locale, new Date(), true) })}
      </PText>
    </Layout>
  );
}

/** Warehouse picking form (staff, Farsi): quantities and a tick column, no prices. */
export function OrderFormDocument({ doc, messages }: { doc: OrderDoc; messages: Messages }) {
  const locale: AppLocale = "fa";
  const t = createTranslator({ locale, messages, namespace: "Pdf" });
  const totalQty = doc.lines.reduce((n, l) => n + l.quantity, 0);
  const cols = [
    { key: "row", w: "7%" },
    { key: "item", w: "50%" },
    { key: "sku", w: "21%" },
    { key: "qty", w: "11%" },
    { key: "picked", w: "11%" },
  ] as const;
  return (
    <Layout locale={locale} title={t("orderFormTitle")} doc={doc} messages={messages}>
      <Meta locale={locale} doc={doc} messages={messages} kind="orderForm" />
      <View>
        <View style={{ flexDirection: "row-reverse" }} fixed>
          {cols.map((c) => (
            <View key={c.key} style={[s.th, { width: c.w }]}>
              <PText locale={locale}>{c.key === "row" ? "#" : t(c.key)}</PText>
            </View>
          ))}
        </View>
        {doc.lines.map((l, i) => (
          <View key={i} style={{ flexDirection: "row-reverse", minHeight: 26 }} wrap={false}>
            <View style={[s.td, { width: cols[0].w }]}>
              <PText locale={locale}>{formatNumber(locale, i + 1)}</PText>
            </View>
            <View style={[s.td, { width: cols[1].w }]}>
              <PText locale={locale}>{l.name.fa}</PText>
            </View>
            <View style={[s.td, { width: cols[2].w }]}>
              <Text style={{ fontWeight: 700 }}>{l.sku}</Text>
            </View>
            <View style={[s.td, { width: cols[3].w }]}>
              <PText locale={locale} style={{ fontWeight: 700, fontSize: 11 }}>
                {formatNumber(locale, l.quantity)}
              </PText>
            </View>
            <View style={[s.td, { width: cols[4].w, alignItems: "center" }]}>
              <View style={{ width: 12, height: 12, borderWidth: 1, borderColor: C.navy }} />
            </View>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row-reverse", justifyContent: "space-between" }} wrap={false}>
        <PText locale={locale} style={{ fontWeight: 700 }}>
          {`${t("totalQty")}: ${formatNumber(locale, totalQty)} — ${t("lines", { count: doc.lines.length }).replace(/\d+/g, (d) => formatNumber(locale, Number(d)))}`}
        </PText>
      </View>
      {doc.notes && (
        <View style={s.noteBox}>
          <PText locale={locale} style={s.label}>
            {t("notes")}
          </PText>
          <PText locale={noteLocale(doc.notes)}>{doc.notes}</PText>
        </View>
      )}
      <View style={{ flexDirection: "row-reverse", gap: 24, marginTop: 24 }} wrap={false}>
        {(["packedBy", "checkedBy"] as const).map((k) => (
          <View key={k} style={{ flex: 1, borderTopWidth: 1, borderColor: C.navy, paddingTop: 4 }}>
            <PText locale={locale} style={s.label}>
              {t(k)}
            </PText>
          </View>
        ))}
      </View>
    </Layout>
  );
}
