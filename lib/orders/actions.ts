"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { refresh, updateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import { z } from "zod";
import { localizedPath } from "@/i18n/paths";
import { isAppLocale, type AppLocale } from "@/i18n/routing";
import { getSessionUser } from "@/lib/auth/session";
import { computeTotals, lineTotal } from "@/lib/cart/pricing";
import { db } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";
import { logger } from "@/lib/logger";
import { notifyOrderPlaced } from "@/lib/orders/notify";
import { rateLimit } from "@/lib/rate-limit";
import { getCommerceSettings } from "@/lib/settings";
import { checkoutSchema, type AddressSnapshot, type CheckoutInput } from "@/lib/validation/checkout";

export type CheckoutError = "empty" | "prices_changed" | "insufficient_stock" | "rate_limited" | "unknown";
export type CheckoutResult = { ok: false; error: CheckoutError; skus?: string[]; fieldErrors?: Record<string, string> };

class CheckoutFailure extends Error {
  constructor(
    readonly code: CheckoutError,
    readonly skus: string[] = [],
  ) {
    super(code);
  }
}

const ORDER_LIMIT = { limit: 10, windowMs: 60 * 60 * 1000 }; // brief §5: rate-limit order creation
const metaSchema = z.object({ clientRequestId: z.uuid(), expectedTotal: z.string().regex(/^\d+\.\d{2}$/), locale: z.string() });

const confirmationPath = (locale: AppLocale, orderNumber: string) => localizedPath(locale, "/checkout/confirmation", { order: orderNumber });

/**
 * Places an order from the buyer's cart (brief §7) in one transaction:
 * re-prices from the database, refuses if the total moved since the page was
 * shown, decrements stock with conditional updates (no overselling), snapshots
 * SKU/name/price per line, numbers the order, empties the cart, saves the
 * addresses as defaults, and writes an audit entry. Re-submitting the same
 * checkout (clientRequestId) lands on the existing order.
 */
export async function placeOrderAction(input: CheckoutInput, meta: { clientRequestId: string; expectedTotal: string; locale: string }): Promise<CheckoutResult> {
  const parsedMeta = metaSchema.safeParse(meta);
  const parsed = checkoutSchema.safeParse(input);
  if (!parsedMeta.success) return { ok: false, error: "unknown" };
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
    return { ok: false, error: "unknown", fieldErrors };
  }
  const locale: AppLocale = isAppLocale(parsedMeta.data.locale) ? parsedMeta.data.locale : "en";
  const { clientRequestId, expectedTotal } = parsedMeta.data;
  const data = parsed.data;

  const user = await getSessionUser();
  if (!user || user.role !== "CUSTOMER") redirect(localizedPath(locale, "/login", { callbackUrl: localizedPath(locale, "/checkout") }));

  const existing = await db.order.findFirst({ where: { clientRequestId, userId: user.id }, select: { orderNumber: true } });
  if (existing) redirect(confirmationPath(locale, existing.orderNumber));

  if (!rateLimit(`order:${user.id}`, ORDER_LIMIT.limit, ORDER_LIMIT.windowMs).ok) return { ok: false, error: "rate_limited" };

  const shipping: AddressSnapshot = data.shipping;
  const billing: AddressSnapshot = data.billingSameAsShipping || !data.billing ? data.shipping : data.billing;
  const settings = await getCommerceSettings();

  let orderNumber: string;
  let orderId: string;
  try {
    ({ orderNumber, orderId } = await db.$transaction(
      async (tx) => {
        const cart = await tx.cart.findUnique({
          where: { userId: user.id },
          include: { items: { orderBy: { addedAt: "asc" }, include: { product: true } } },
        });
        const cartItems = cart?.items ?? [];
        if (!cart || cartItems.length === 0) throw new CheckoutFailure("empty");
        // Every line must be active and priced. A price removed or a product
        // deactivated since the page loaded counts as "changed".
        const items = cartItems.flatMap((i) => (i.product.active && i.product.price !== null ? [{ ...i, price: i.product.price }] : []));
        if (items.length !== cartItems.length) throw new CheckoutFailure("prices_changed");
        const currencies = new Set(items.map((i) => i.product.currency));
        if (currencies.size !== 1) throw new CheckoutFailure("prices_changed");

        const { decimals, strings } = computeTotals(
          items.map((i) => ({ unitPrice: i.price, quantity: i.quantity })),
          settings,
        );
        if (strings.total !== expectedTotal) throw new CheckoutFailure("prices_changed");

        // Reserve stock. A conditional decrement can't go negative, even with concurrent orders.
        const short: string[] = [];
        for (const i of items) {
          const res = await tx.product.updateMany({
            where: { id: i.productId, active: true, stock: { gte: i.quantity } },
            data: { stock: { decrement: i.quantity } },
          });
          if (res.count !== 1) short.push(i.product.sku);
        }
        if (short.length > 0) throw new CheckoutFailure("insufficient_stock", short);

        const year = new Date().getUTCFullYear();
        const seq = await tx.orderSequence.upsert({ where: { year }, create: { year, value: 1 }, update: { value: { increment: 1 } } });
        const number = `VX-${year}-${String(seq.value).padStart(6, "0")}`;

        const order = await tx.order.create({
          data: {
            orderNumber: number,
            clientRequestId,
            userId: user.id,
            currency: [...currencies][0],
            subtotal: decimals.subtotal,
            tax: decimals.tax,
            shipping: decimals.shipping,
            total: decimals.total,
            poNumber: data.poNumber || null,
            notes: data.notes || null,
            shippingAddress: shipping,
            billingAddress: billing,
            items: {
              create: items.map((i) => ({
                productId: i.productId,
                skuSnapshot: i.product.sku,
                nameSnapshot: i.product.name,
                unitPriceSnapshot: i.price,
                quantity: i.quantity,
                lineTotal: lineTotal(i.price, i.quantity),
              })),
            },
          },
          select: { id: true },
        });

        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
        await saveDefaultAddress(tx, user.id, "SHIPPING", shipping);
        await saveDefaultAddress(tx, user.id, "BILLING", billing);
        await tx.auditLog.create({
          data: {
            actorUserId: user.id,
            action: "order.create",
            entity: "Order",
            entityId: order.id,
            diff: { orderNumber: number, total: strings.total, currency: [...currencies][0], lines: items.length },
          },
        });
        return { orderNumber: number, orderId: order.id };
      },
      { timeout: 20_000, maxWait: 10_000 },
    ));
  } catch (error) {
    if (error instanceof CheckoutFailure) {
      if (error.code === "prices_changed") refresh(); // re-render the summary with current prices
      return { ok: false, error: error.code, skus: error.skus };
    }
    // A concurrent duplicate submit won the race on clientRequestId.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const dup = await db.order.findFirst({ where: { clientRequestId, userId: user.id }, select: { orderNumber: true } });
      if (dup) redirect(confirmationPath(locale, dup.orderNumber));
    }
    logger.error("order.place_failed", { userId: user.id, error: error instanceof Error ? error : String(error) });
    return { ok: false, error: "unknown" };
  }

  logger.info("order.placed", { orderNumber, userId: user.id });
  // Confirmation (+ invoice PDF) to the buyer and notification (+ order form PDF)
  // to staff, sent after the response so the redirect isn't held up by PDFs/Resend.
  after(() => notifyOrderPlaced(orderId));
  // Stock changed: catalog availability badges must not wait for the hourly cache refresh.
  updateTag(CATALOG_TAG);
  // The header cart badge lives in the layout, which a redirect alone doesn't re-render.
  refresh();
  redirect(confirmationPath(locale, orderNumber));
}

async function saveDefaultAddress(tx: Prisma.TransactionClient, userId: string, type: "SHIPPING" | "BILLING", a: AddressSnapshot) {
  const fields = {
    fullName: a.fullName,
    company: a.company || null,
    line1: a.line1,
    line2: a.line2 || null,
    city: a.city,
    region: a.region || null,
    postalCode: a.postalCode || null,
    country: a.country,
    phone: a.phone || null,
  };
  const current = await tx.address.findFirst({ where: { userId, type, isDefault: true }, select: { id: true } });
  if (current) await tx.address.update({ where: { id: current.id }, data: fields });
  else await tx.address.create({ data: { userId, type, isDefault: true, ...fields } });
}
