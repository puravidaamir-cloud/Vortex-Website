import type { AppLocale } from "@/i18n/routing";
import { db } from "@/lib/db";
import type { OrderStatus } from "@/lib/generated/prisma/enums";
import { getCompanyInfo, type CompanyInfo } from "@/lib/settings";
import type { AddressSnapshot } from "@/lib/validation/checkout";

/** Everything the invoice, the warehouse order form and the order emails need. */
export type OrderDoc = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  createdAt: Date;
  currency: string;
  subtotal: string;
  tax: string;
  shipping: string;
  total: string;
  poNumber: string | null;
  notes: string | null;
  shippingAddress: AddressSnapshot;
  billingAddress: AddressSnapshot;
  customer: { name: string | null; company: string | null; email: string; phone: string | null; locale: AppLocale };
  lines: { sku: string; name: { en: string; fa: string }; quantity: number; unitPrice: string; lineTotal: string }[];
  company: CompanyInfo;
};

export async function loadOrderDoc(orderId: string): Promise<OrderDoc | null> {
  const [o, company] = await Promise.all([
    db.order.findUnique({
      where: { id: orderId },
      include: {
        user: { select: { name: true, company: true, email: true, phone: true, locale: true } },
        items: { orderBy: { skuSnapshot: "asc" }, include: { product: { select: { translations: { where: { locale: "fa" }, select: { name: true } } } } } },
      },
    }),
    getCompanyInfo(),
  ]);
  if (!o) return null;
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    createdAt: o.createdAt,
    currency: o.currency,
    subtotal: o.subtotal.toFixed(2),
    tax: o.tax.toFixed(2),
    shipping: o.shipping.toFixed(2),
    total: o.total.toFixed(2),
    poNumber: o.poNumber,
    notes: o.notes,
    shippingAddress: o.shippingAddress as AddressSnapshot,
    billingAddress: o.billingAddress as AddressSnapshot,
    customer: { ...o.user, locale: o.user.locale },
    lines: o.items.map((i) => ({
      sku: i.skuSnapshot,
      // The line keeps the English name as ordered; Farsi follows the current translation.
      name: { en: i.nameSnapshot, fa: i.product.translations[0]?.name ?? i.nameSnapshot },
      quantity: i.quantity,
      unitPrice: i.unitPriceSnapshot.toFixed(2),
      lineTotal: i.lineTotal.toFixed(2),
    })),
    company,
  };
}

/** One-line postal address in the reader's language. */
export function addressLines(a: AddressSnapshot, locale: AppLocale): string[] {
  const country = new Intl.DisplayNames([locale], { type: "region" }).of(a.country) ?? a.country;
  // The separator follows the address's own script, not the document language.
  const persian = /[؀-ۿ]/.test([a.city, a.region].join(""));
  const sep = persian ? "، " : ", ";
  return [a.fullName, a.company, a.line1, a.line2, [a.city, a.region, a.postalCode].filter(Boolean).join(sep), country, a.phone].filter(
    (l): l is string => Boolean(l),
  );
}
