import type { AppLocale } from "@/i18n/routing";
import { db } from "@/lib/db";
import type { OrderStatus } from "@/lib/generated/prisma/enums";
import type { AddressSnapshot } from "@/lib/validation/checkout";

/**
 * A buyer's own orders. Every query is scoped by userId, so one buyer can
 * never read another's order, even with a guessed id.
 */
export type OrderSummaryRow = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  createdAt: Date;
  total: string;
  currency: string;
  itemCount: number;
};

export async function listOrders(userId: string, take?: number): Promise<OrderSummaryRow[]> {
  const rows = await db.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
    select: { id: true, orderNumber: true, status: true, createdAt: true, total: true, currency: true, items: { select: { quantity: true } } },
  });
  return rows.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    createdAt: o.createdAt,
    total: o.total.toFixed(2),
    currency: o.currency,
    itemCount: o.items.reduce((n, i) => n + i.quantity, 0),
  }));
}

export async function getOrderForUser(userId: string, orderId: string, locale: AppLocale) {
  const o = await db.order.findFirst({
    where: { id: orderId, userId },
    include: {
      items: {
        orderBy: { skuSnapshot: "asc" },
        include: { product: { select: { slug: true, active: true, translations: { where: { locale }, select: { name: true } } } } },
      },
    },
  });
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
    items: o.items.map((i) => ({
      id: i.id,
      sku: i.skuSnapshot,
      // Lines keep the price and SKU as ordered. The name follows the reader's language when available.
      name: i.product.translations[0]?.name ?? i.nameSnapshot,
      slug: i.product.active ? i.product.slug : null,
      quantity: i.quantity,
      unitPrice: i.unitPriceSnapshot.toFixed(2),
      lineTotal: i.lineTotal.toFixed(2),
    })),
  };
}
