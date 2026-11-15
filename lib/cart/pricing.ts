import { Prisma } from "@/lib/generated/prisma/client";
import type { CommerceSettings } from "@/lib/settings";

/**
 * Money math in exact decimals, never floats. Tax is a percentage of the
 * subtotal, rounded half-up to cents. Shipping is a flat fee per order.
 * Both come from the "commerce" setting.
 */
export type Totals = { subtotal: string; tax: string; shipping: string; total: string };

const D = Prisma.Decimal;

export function lineTotal(unitPrice: Prisma.Decimal | string, quantity: number): Prisma.Decimal {
  return new D(unitPrice).times(quantity).toDecimalPlaces(2, D.ROUND_HALF_UP);
}

export function computeTotals(lines: { unitPrice: Prisma.Decimal | string; quantity: number }[], settings: CommerceSettings) {
  const subtotal = lines.reduce((sum, l) => sum.plus(lineTotal(l.unitPrice, l.quantity)), new D(0));
  const tax = subtotal.times(new D(settings.taxRatePercent)).dividedBy(100).toDecimalPlaces(2, D.ROUND_HALF_UP);
  const shipping = lines.length > 0 ? new D(settings.flatShipping).toDecimalPlaces(2) : new D(0);
  const total = subtotal.plus(tax).plus(shipping);
  return {
    decimals: { subtotal, tax, shipping, total },
    strings: { subtotal: subtotal.toFixed(2), tax: tax.toFixed(2), shipping: shipping.toFixed(2), total: total.toFixed(2) } satisfies Totals,
  };
}
