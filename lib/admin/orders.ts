"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { requireArea } from "@/lib/admin/guard";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import { db } from "@/lib/db";
import { OrderStatus } from "@/lib/generated/prisma/enums";
import { logger } from "@/lib/logger";

import { TRANSITIONS } from "./order-status";

const inputSchema = z.object({ orderId: z.string().min(1).max(40), from: z.enum(OrderStatus), to: z.enum(OrderStatus) });

export type StatusResult = { ok: true } | { ok: false; error: "invalid" | "stale" | "unknown" };

/**
 * Moves an order to its next status. `from` is the status the staff member
 * saw: if someone else changed it meanwhile, nothing happens ("stale").
 * Cancelling returns the items to stock. Every change is audited.
 */
export async function changeOrderStatusAction(input: { orderId: string; from: OrderStatus; to: OrderStatus }): Promise<StatusResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success || !TRANSITIONS[parsed.data.from].includes(parsed.data.to)) return { ok: false, error: "invalid" };
  const user = await requireArea("orders");
  const { orderId, from, to } = parsed.data;

  try {
    const changed = await db.$transaction(async (tx) => {
      const res = await tx.order.updateMany({ where: { id: orderId, status: from }, data: { status: to } });
      if (res.count !== 1) return false;
      if (to === "CANCELLED") {
        const items = await tx.orderItem.findMany({ where: { orderId }, select: { productId: true, quantity: true } });
        for (const i of items) await tx.product.update({ where: { id: i.productId }, data: { stock: { increment: i.quantity } } });
      }
      await tx.auditLog.create({
        data: { actorUserId: user.id, action: "order.status.update", entity: "Order", entityId: orderId, diff: { from, to } },
      });
      return true;
    });
    if (!changed) return { ok: false, error: "stale" };
  } catch (error) {
    logger.error("admin.order.status_failed", { orderId, error: error instanceof Error ? error : String(error) });
    return { ok: false, error: "unknown" };
  }

  // Phase 6 emails the customer about the new status from here.
  if (to === "CANCELLED") updateTag(CATALOG_TAG);
  refresh();
  return { ok: true };
}
