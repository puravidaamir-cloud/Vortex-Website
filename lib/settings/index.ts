import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";

/** Settings rows are edited from /admin/settings in Phase 5, which calls updateTag(SETTINGS_TAG). */
export const SETTINGS_TAG = "settings";

/** `whatsapp` is digits only in international format (e.g. 989123456789), or "" when not set. */
export type CompanyInfo = { legalName: string; email: string; phone: string; address: string; whatsapp: string };

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export type CommerceSettings = { currency: string; taxRatePercent: string; flatShipping: string };

const decimalString = (v: unknown, fallback: string) => {
  const s = typeof v === "number" ? String(v) : str(v);
  return /^\d+(\.\d+)?$/.test(s) ? s : fallback;
};

/** Tax and shipping rules (brief §8), edited from /admin/settings in Phase 5. */
export async function getCommerceSettings(): Promise<CommerceSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(SETTINGS_TAG);
  const row = await db.setting.findUnique({ where: { key: "commerce" } });
  const v = row?.value && typeof row.value === "object" && !Array.isArray(row.value) ? row.value : {};
  return {
    currency: str(v.currency) || "USD",
    taxRatePercent: decimalString(v.taxRatePercent, "0"),
    flatShipping: decimalString(v.flatShipping, "0"),
  };
}

/**
 * Staff recipients for order and contact notifications: the admin setting
 * first, STAFF_NOTIFICATION_EMAILS as a fallback. Read fresh, never cached.
 */
export async function getStaffEmails(): Promise<string[]> {
  const row = await db.setting.findUnique({ where: { key: "notifications" } });
  const v = row?.value && typeof row.value === "object" && !Array.isArray(row.value) ? row.value : {};
  const fromSetting = Array.isArray(v.staffEmails) ? v.staffEmails.filter((e): e is string => typeof e === "string") : [];
  const fromEnv = (process.env.STAFF_NOTIFICATION_EMAILS ?? "").split(",").map((e) => e.trim());
  return [...new Set([...fromSetting, ...fromEnv].filter((e) => e.includes("@")))];
}

export async function getCompanyInfo(): Promise<CompanyInfo> {
  "use cache";
  cacheLife("hours");
  cacheTag(SETTINGS_TAG);
  const row = await db.setting.findUnique({ where: { key: "company" } });
  const v = row?.value && typeof row.value === "object" && !Array.isArray(row.value) ? row.value : {};
  return {
    legalName: str(v.legalName) || "KaroVira Intl. P.S.",
    email: str(v.email),
    phone: str(v.phone),
    address: str(v.address),
    whatsapp: str(v.whatsapp).replace(/\D/g, ""),
  };
}
