import type { Metadata } from "next";
import { Download } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { AdminHeader, AdminPage } from "@/components/admin/AdminPage";
import { PricingTable } from "@/components/admin/PricingTable";
import { buttonVariants } from "@/components/ui/button";
import { PORTAL_LOCALE } from "@/i18n/routing";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.pricing");
  return { title: t("title") };
}

/** Bulk price update (brief §8: inline edit + CSV import/export). */
export default function PricingPage() {
  return (
    <AdminPage area="pricing">
      {async () => {
        const [t, products] = await Promise.all([
          getTranslations("Admin.pricing"),
          db.product.findMany({
            orderBy: [{ active: "desc" }, { category: { sortOrder: "asc" } }, { sku: "asc" }],
            select: { id: true, sku: true, name: true, price: true, currency: true, active: true, translations: { where: { locale: PORTAL_LOCALE }, select: { name: true } } },
          }),
        ]);
        const rows = products.map((p) => ({
          id: p.id,
          sku: p.sku,
          name: p.translations[0]?.name ?? p.name,
          price: p.price ? p.price.toFixed(2).replace(/\.00$/, "") : null,
          currency: p.currency,
          active: p.active,
        }));
        return (
          <>
            <AdminHeader title={t("title")}>
              {/* Route handler download, not a page navigation. */}
              <a href="/admin/pricing/export" download className={buttonVariants({ variant: "outline", size: "sm" })}>
                <Download aria-hidden />
                {t("exportCsv")}
              </a>
            </AdminHeader>
            <p className="max-w-3xl text-sm text-muted-foreground">{t("intro")}</p>
            <PricingTable rows={rows} />
          </>
        );
      }}
    </AdminPage>
  );
}
