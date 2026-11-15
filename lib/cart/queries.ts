import type { AppLocale } from "@/i18n/routing";
import { LOW_STOCK_THRESHOLD, type Availability } from "@/lib/catalog/queries";
import { db } from "@/lib/db";
import { getCommerceSettings } from "@/lib/settings";
import { computeTotals, lineTotal, type Totals } from "./pricing";

/**
 * A buyer's cart, read fresh per request (never cached: it's per user and
 * changes often). Call from inside a <Suspense> boundary after resolving the session.
 */
export type CartIssue = "unavailable" | "insufficient_stock";

export type CartLine = {
  productId: string;
  slug: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
  currency: string;
  availability: Availability;
  /** Only shown to the buyer when the quantity exceeds it. */
  stock: number;
  issue: CartIssue | null;
};

export type CartView = { lines: CartLine[]; itemCount: number; totals: Totals; currency: string; hasIssues: boolean };

export const MAX_LINE_QUANTITY = 9999;

export async function getCartView(userId: string, locale: AppLocale): Promise<CartView> {
  const [cart, settings] = await Promise.all([
    db.cart.findUnique({
      where: { userId },
      include: {
        items: {
          orderBy: { addedAt: "asc" },
          include: { product: { include: { translations: { where: { locale } } } } },
        },
      },
    }),
    getCommerceSettings(),
  ]);
  const items = cart?.items ?? [];
  const lines: CartLine[] = items.map(({ product: p, quantity }) => {
    const issue: CartIssue | null =
      !p.active || p.stock <= 0 || p.price === null ? "unavailable" : quantity > p.stock ? "insufficient_stock" : null;
    const price = p.price?.toFixed(2) ?? "0.00";
    return {
      productId: p.id,
      slug: p.slug,
      sku: p.sku,
      name: p.translations[0]?.name ?? p.name,
      quantity,
      unitPrice: price,
      lineTotal: lineTotal(price, quantity).toFixed(2),
      currency: p.currency,
      availability: p.stock <= 0 ? "out_of_stock" : p.stock <= LOW_STOCK_THRESHOLD ? "low_stock" : "in_stock",
      stock: p.stock,
      issue,
    };
  });
  // Unavailable lines stay visible (so the buyer sees why) but don't count toward totals.
  const billable = lines.filter((l) => l.issue !== "unavailable");
  const { strings } = computeTotals(billable, settings);
  return {
    lines,
    itemCount: lines.reduce((n, l) => n + l.quantity, 0),
    totals: strings,
    currency: lines[0]?.currency ?? settings.currency,
    hasIssues: lines.some((l) => l.issue !== null),
  };
}

/** Number of units in the cart, for the header badge. */
export async function getCartCount(userId: string): Promise<number> {
  const agg = await db.cartItem.aggregate({ where: { cart: { userId } }, _sum: { quantity: true } });
  return agg._sum.quantity ?? 0;
}
