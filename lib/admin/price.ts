import type { Prisma } from "@/lib/generated/prisma/client";

/**
 * Applies price changes inside a transaction and records each one in
 * PriceHistory and the AuditLog (brief §5: audit every price change).
 * Used by the product form and bulk pricing.
 */
export type PriceChange = { productId: string; sku: string; oldPrice: Prisma.Decimal | null; newPrice: string };

export async function applyPriceChanges(tx: Prisma.TransactionClient, actorUserId: string, changes: PriceChange[], source: "product_form" | "bulk" | "csv") {
  for (const c of changes) {
    await tx.product.update({ where: { id: c.productId }, data: { price: c.newPrice } });
    await tx.priceHistory.create({ data: { productId: c.productId, oldPrice: c.oldPrice, newPrice: c.newPrice, changedByUserId: actorUserId } });
    await tx.auditLog.create({
      data: {
        actorUserId,
        action: "product.price.update",
        entity: "Product",
        entityId: c.productId,
        diff: { sku: c.sku, from: c.oldPrice?.toFixed(2) ?? null, to: c.newPrice, source },
      },
    });
  }
}
