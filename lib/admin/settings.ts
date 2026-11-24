"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { parseAmount } from "@/lib/admin/format";
import { requireArea } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { SETTINGS_TAG } from "@/lib/settings";

const schema = z.object({
  company: z.object({
    legalName: z.string().trim().min(1).max(160),
    email: z.union([z.literal(""), z.email()]),
    phone: z.string().trim().max(40),
    address: z.string().trim().max(500),
    // International format; spaces, dashes and brackets are allowed and stripped on save.
    whatsapp: z
      .string()
      .trim()
      .max(32)
      .refine((v) => v === "" || /^\+?[\d\s()-]{8,}$/.test(v) && v.replace(/\D/g, "").length >= 8),
  }),
  staffEmails: z.string().max(2000),
  taxRatePercent: z.string().max(10),
  flatShipping: z.string().max(40),
});

export type SettingsInput = z.input<typeof schema>;
export type SettingsResult = { ok: true } | { ok: false; fields: string[] };

/** Company info, notification emails and tax/shipping rules (brief §8, ADMIN only). */
export async function saveSettingsAction(input: SettingsInput): Promise<SettingsResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, fields: [...new Set(parsed.error.issues.map((i) => i.path.join(".")))] };
  const admin = await requireArea("settings");
  const d = parsed.data;

  const emails = d.staffEmails.split(/[\s,،;]+/).map((e) => e.trim()).filter(Boolean);
  const badEmails = emails.filter((e) => !z.email().safeParse(e).success);
  const tax = parseAmount(d.taxRatePercent);
  const shipping = parseAmount(d.flatShipping);
  const fields = [
    ...(badEmails.length ? ["staffEmails"] : []),
    ...(tax === null || Number(tax || 0) > 100 ? ["taxRatePercent"] : []),
    ...(shipping === null ? ["flatShipping"] : []),
  ];
  if (fields.length) return { ok: false, fields };

  const current = await db.setting.findUnique({ where: { key: "commerce" } });
  const commerceBase = current?.value && typeof current.value === "object" && !Array.isArray(current.value) ? current.value : {};
  const values = {
    company: {
      legalName: d.company.legalName,
      brand: "Vortex",
      email: d.company.email,
      phone: d.company.phone,
      address: d.company.address,
      whatsapp: d.company.whatsapp.replace(/\D/g, ""),
    },
    notifications: { staffEmails: [...new Set(emails.map((e) => e.toLowerCase()))] },
    commerce: { ...commerceBase, currency: "IRR", taxRatePercent: tax || "0", flatShipping: shipping || "0" },
  };
  await db.$transaction([
    ...Object.entries(values).map(([key, value]) => db.setting.upsert({ where: { key }, create: { key, value }, update: { value } })),
    db.auditLog.create({ data: { actorUserId: admin.id, action: "settings.update", entity: "Setting", entityId: "all", diff: values } }),
  ]);
  updateTag(SETTINGS_TAG);
  refresh();
  return { ok: true };
}
