"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireArea } from "@/lib/admin/guard";
import { db } from "@/lib/db";

const schema = z.object({ userId: z.string().min(1).max(40), active: z.boolean() });

/**
 * Deactivate / reactivate a customer (brief §8, ADMIN only). Deactivating bumps
 * sessionVersion, so the customer is signed out on every device at the next
 * session check and can't sign in again.
 */
export async function setCustomerActiveAction(input: { userId: string; active: boolean }): Promise<{ ok: boolean }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const admin = await requireArea("customers");
  const { userId, active } = parsed.data;

  const updated = await db.$transaction(async (tx) => {
    const res = await tx.user.updateMany({
      where: { id: userId, role: "CUSTOMER", active: !active },
      data: { active, ...(active ? {} : { sessionVersion: { increment: 1 } }) },
    });
    if (res.count !== 1) return false;
    await tx.auditLog.create({
      data: { actorUserId: admin.id, action: active ? "user.reactivate" : "user.deactivate", entity: "User", entityId: userId },
    });
    return true;
  });
  refresh();
  return { ok: updated };
}
