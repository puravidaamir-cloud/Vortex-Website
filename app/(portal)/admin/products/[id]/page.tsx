import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ExternalLink } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { AdminHeader, AdminPage } from "@/components/admin/AdminPage";
import { ProductForm } from "@/components/admin/ProductForm";
import { buttonVariants } from "@/components/ui/button";
import { localizedPath } from "@/i18n/paths";
import { PORTAL_LOCALE } from "@/i18n/routing";
import { adminCategories, productFormInput } from "@/lib/admin/product-data";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.products");
  return { title: t("title") };
}

export default function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <AdminPage area="products">
      {async () => {
        const { id } = await params;
        const [initial, categories, t, tCommon, format, history] = await Promise.all([
          productFormInput(id),
          adminCategories(),
          getTranslations("Admin.products"),
          getTranslations("Admin.common"),
          getFormatter(),
          db.priceHistory.findMany({
            where: { productId: id },
            orderBy: { changedAt: "desc" },
            take: 20,
            include: { changedBy: { select: { name: true, email: true } }, product: { select: { currency: true } } },
          }),
        ]);
        if (!initial) notFound();
        const money = (v: { toString(): string } | null, currency: string) => (v === null ? "—" : format.number(Number(v.toString()), { style: "currency", currency }));

        return (
          <>
            <Link href="/admin/products" className="flex items-center gap-1 self-start text-sm font-semibold text-brand-blue hover:underline">
              <ArrowRight className="size-4 ltr:rotate-180" aria-hidden />
              {tCommon("back")}
            </Link>
            <AdminHeader title={<span dir="ltr">{t("editTitle", { sku: initial.sku })}</span>}>
              {initial.active && (
                <a href={localizedPath(PORTAL_LOCALE, `/products/${initial.slug}`)} target="_blank" rel="noopener" className={buttonVariants({ variant: "outline", size: "sm" })}>
                  <ExternalLink aria-hidden />
                  {tCommon("view")}
                </a>
              )}
            </AdminHeader>
            <ProductForm initial={initial} categories={categories} />
            <section aria-labelledby="price-history" className="flex flex-col gap-3">
              <h2 id="price-history" className="font-display text-xl font-semibold text-navy">
                {t("priceHistory")}
              </h2>
              {history.length === 0 ? (
                <p className="text-sm text-muted-foreground">—</p>
              ) : (
                <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-foreground/10">
                  <table className="w-full text-sm">
                    <thead className="bg-paper text-muted-foreground">
                      <tr>
                        <th scope="col" className="px-4 py-3 text-start font-medium">{t("changedAt")}</th>
                        <th scope="col" className="px-4 py-3 text-end font-medium">{t("oldPrice")}</th>
                        <th scope="col" className="px-4 py-3 text-end font-medium">{t("newPrice")}</th>
                        <th scope="col" className="px-4 py-3 text-start font-medium">{t("changedBy")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {history.map((h) => (
                        <tr key={h.id}>
                          <td className="px-4 py-3">{format.dateTime(h.changedAt, { dateStyle: "medium", timeStyle: "short" })}</td>
                          <td className="px-4 py-3 text-end text-muted-foreground">{money(h.oldPrice, h.product.currency)}</td>
                          <td className="px-4 py-3 text-end font-semibold">{money(h.newPrice, h.product.currency)}</td>
                          <td className="px-4 py-3">{h.changedBy?.name ?? h.changedBy?.email ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        );
      }}
    </AdminPage>
  );
}
