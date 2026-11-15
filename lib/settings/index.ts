import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";

/** Settings rows are edited from /admin/settings in Phase 5, which calls updateTag(SETTINGS_TAG). */
export const SETTINGS_TAG = "settings";

export type CompanyInfo = { legalName: string; email: string; phone: string; address: string };

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export async function getCompanyInfo(): Promise<CompanyInfo> {
  "use cache";
  cacheLife("hours");
  cacheTag(SETTINGS_TAG);
  const row = await db.setting.findUnique({ where: { key: "company" } });
  const v = row?.value && typeof row.value === "object" && !Array.isArray(row.value) ? row.value : {};
  return { legalName: str(v.legalName) || "KaroVira Intl. P.S.", email: str(v.email), phone: str(v.phone), address: str(v.address) };
}
