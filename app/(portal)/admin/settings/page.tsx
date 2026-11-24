import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AdminHeader, AdminPage } from "@/components/admin/AdminPage";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { TestEmailForm } from "@/components/admin/TestEmailForm";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.settings");
  return { title: t("title") };
}

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");

/** ADMIN only: company info, staff notification emails, tax and shipping. */
export default function SettingsPage() {
  return (
    <AdminPage area="settings">
      {async (user) => {
        const [t, rows] = await Promise.all([getTranslations("Admin.settings"), db.setting.findMany()]);
        const get = (key: string) => obj(rows.find((r) => r.key === key)?.value);
        const company = get("company");
        const notifications = get("notifications");
        const commerce = get("commerce");
        return (
          <>
            <AdminHeader title={t("title")} />
            <SettingsForm
              initial={{
                company: { legalName: str(company.legalName) || "KaroVira Intl. P.S.", email: str(company.email), phone: str(company.phone), address: str(company.address), whatsapp: str(company.whatsapp) },
                staffEmails: Array.isArray(notifications.staffEmails) ? notifications.staffEmails.filter((e) => typeof e === "string").join("\n") : "",
                taxRatePercent: str(commerce.taxRatePercent) || "0",
                flatShipping: str(commerce.flatShipping) || "0",
              }}
            />
            <TestEmailForm defaultTo={user.email} />
          </>
        );
      }}
    </AdminPage>
  );
}
