"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { isAppLocale, PORTAL_LOCALE } from "@/i18n/routing";
import { localizedPath } from "@/i18n/paths";
import { getSessionUser, type SessionUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { cartItemSchema, guestCartSchema, setQuantitySchema } from "@/lib/validation/cart";
import { MAX_LINE_QUANTITY } from "./queries";

/*
 * Cart Server Actions (brief §7). Each validates with Zod, then checks the
 * session and role (only CUSTOMER accounts have carts; staff don't order),
 * then mutates and refreshes the client router.
 */

export type CartError = "unauthenticated" | "forbidden" | "unavailable" | "invalid";
export type CartResult = { ok: true } | { ok: false; error: CartError };

async function customer(): Promise<SessionUser | CartError> {
  const user = await getSessionUser();
  if (!user) return "unauthenticated";
  if (user.role !== "CUSTOMER") return "forbidden";
  return user;
}

async function cartIdFor(userId: string): Promise<string> {
  const cart = await db.cart.upsert({ where: { userId }, create: { userId }, update: {}, select: { id: true } });
  return cart.id;
}

/** Adds `quantity` to the line (creating it), capped at MAX_LINE_QUANTITY. */
async function addLine(cartId: string, productId: string, quantity: number): Promise<boolean> {
  // Only active, priced products can be ordered.
  const product = await db.product.findFirst({ where: { id: productId, active: true, price: { not: null } }, select: { id: true } });
  if (!product) return false;
  const existing = await db.cartItem.findUnique({ where: { cartId_productId: { cartId, productId } }, select: { quantity: true } });
  const next = Math.min(MAX_LINE_QUANTITY, (existing?.quantity ?? 0) + quantity);
  await db.cartItem.upsert({
    where: { cartId_productId: { cartId, productId } },
    create: { cartId, productId, quantity: next },
    update: { quantity: next },
  });
  return true;
}

export async function addToCartAction(input: { productId: string; quantity: number }): Promise<CartResult> {
  const parsed = cartItemSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const user = await customer();
  if (typeof user === "string") return { ok: false, error: user };
  const ok = await addLine(await cartIdFor(user.id), parsed.data.productId, parsed.data.quantity);
  if (!ok) return { ok: false, error: "unavailable" };
  refresh();
  return { ok: true };
}

/** Sets a line's quantity; 0 removes it. */
export async function setCartQuantityAction(input: { productId: string; quantity: number }): Promise<CartResult> {
  const parsed = setQuantitySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const user = await customer();
  if (typeof user === "string") return { ok: false, error: user };
  const cart = await db.cart.findUnique({ where: { userId: user.id }, select: { id: true } });
  if (cart) {
    const where = { cartId_productId: { cartId: cart.id, productId: parsed.data.productId } };
    if (parsed.data.quantity === 0) await db.cartItem.deleteMany({ where: { cartId: cart.id, productId: parsed.data.productId } });
    else await db.cartItem.updateMany({ where: where.cartId_productId, data: { quantity: parsed.data.quantity } });
  }
  refresh();
  return { ok: true };
}

/** Moves the browser-only guest cart into the account after sign-in. */
export async function mergeGuestCartAction(items: unknown): Promise<CartResult> {
  const parsed = guestCartSchema.safeParse(items);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const user = await customer();
  if (typeof user === "string") return { ok: false, error: user };
  if (parsed.data.length > 0) {
    const cartId = await cartIdFor(user.id);
    for (const item of parsed.data) await addLine(cartId, item.productId, item.quantity);
    refresh();
  }
  return { ok: true };
}

/** Public product info (no prices) for the guest cart page. */
export async function guestCartProductsAction(ids: unknown, locale: string) {
  const parsed = guestCartSchema.element.shape.productId.array().max(100).safeParse(ids);
  if (!parsed.success || !isAppLocale(locale)) return [];
  const rows = await db.product.findMany({
    where: { id: { in: parsed.data }, active: true },
    select: { id: true, slug: true, sku: true, name: true, stock: true, translations: { where: { locale }, select: { name: true } } },
  });
  return rows.map((p) => ({ id: p.id, slug: p.slug, sku: p.sku, name: p.translations[0]?.name ?? p.name, inStock: p.stock > 0 }));
}

/** "Order again": copies a past order's lines into the cart at today's prices. */
export async function reorderAction(orderId: string): Promise<void> {
  const user = await customer();
  if (typeof user === "string") redirect(localizedPath(PORTAL_LOCALE, "/login"));
  const order = await db.order.findFirst({ where: { id: String(orderId), userId: user.id }, select: { items: { select: { productId: true, quantity: true } } } });
  if (order) {
    const cartId = await cartIdFor(user.id);
    for (const item of order.items) await addLine(cartId, item.productId, item.quantity);
  }
  // The buyer portal is Farsi, so continue in the Farsi cart.
  redirect(localizedPath(PORTAL_LOCALE, "/cart"));
}
