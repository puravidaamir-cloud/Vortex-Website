import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { AdminHeader, AdminPage } from "@/components/admin/AdminPage";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PORTAL_LOCALE } from "@/i18n/routing";
import { adminCategories } from "@/lib/admin/product-data";
import { LOW_STOCK_THRESHOLD } from "@/lib/catalog/queries";
import { queryVariants, normalizeQuery } from "@/lib/catalog/search";
import { db } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.products");
  return { title: t("title") };
}

export default function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <AdminPage area="products">
      {async () => {
        const sp = await searchParams;
        const categories = await adminCategories();
        const q = normalizeQuery(typeof sp.q === "string" ? sp.q : "");
        const category = categories.find((c) => c.slug === sp.category);
        const where: Prisma.ProductWhereInput = {
          ...(category ? { categoryId: category.id } : {}),
          ...(q
            ? {
                OR: queryVariants(q).flatMap((v) => [
                  { sku: { contains: v, mode: "insensitive" as const } },
                  { name: { contains: v, mode: "insensitive" as const } },
                  { translations: { some: { name: { contains: v, mode: "insensitive" as const } } } },
                ]),
              }
            : {}),
        };
        const [t, tCommon, format, products] = await Promise.all([
          getTranslations("Admin.products"),
          getTranslations("Admin.common"),
          getFormatter(),
          db.product.findMany({
            where,
            orderBy: [{ active: "desc" }, { category: { sortOrder: "asc" } }, { sku: "asc" }],
            include: { translations: { where: { locale: PORTAL_LOCALE } }, category: { include: { translations: { where: { locale: PORTAL_LOCALE } } } } },
          }),
        ]);

        return (
          <>
            <AdminHeader title={t("title")}>
              <form method="get" action="/admin/products" role="search" className="flex flex-wrap gap-2">
                <Input name="q" type="search" defaultValue={q} placeholder={t("searchPlaceholder")} aria-label={tCommon("search")} className="h-9 w-56 bg-white" />
                <select name="category" defaultValue={category?.slug ?? ""} aria-label={t("category")} className="h-9 rounded-lg border border-input bg-white px-2 text-sm">
                  <option value="">{t("allCategories")}</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button type="submit" className={buttonVariants({ variant: "outline", size: "sm" })}>
                  {tCommon("search")}
                </button>
              </form>
              <Link href="/admin/products/new" className={buttonVariants({ variant: "cta", size: "sm" })}>
                <Plus aria-hidden />
                {t("new")}
              </Link>
            </AdminHeader>
            {products.length === 0 ? (
              <p className="rounded-xl bg-white p-6 text-muted-foreground ring-1 ring-foreground/10">{t("empty")}</p>
            ) : (
              <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-foreground/10">
                <table className="w-full text-sm">
                  <thead className="bg-paper text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-3 text-start font-medium">{t("sku")}</th>
                      <th scope="col" className="px-4 py-3 text-start font-medium">{t("name")}</th>
                      <th scope="col" className="px-4 py-3 text-start font-medium">{t("category")}</th>
                      <th scope="col" className="px-4 py-3 text-end font-medium">{t("price")}</th>
                      <th scope="col" className="px-4 py-3 text-end font-medium">{t("stock")}</th>
                      <th scope="col" className="px-4 py-3 text-start font-medium">{t("status")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {products.map((p) => (
                      <tr key={p.id} className={p.active ? "hover:bg-paper/60" : "bg-paper/40 text-muted-foreground"}>
                        <td className="px-4 py-3 font-mono" dir="ltr">
                          <Link href={`/admin/products/${p.id}`} className="font-semibold text-brand-blue hover:underline">
                            {p.sku}
                          </Link>
                        </td>
                        <td className="px-4 py-3">{p.translations[0]?.name ?? p.name}</td>
                        <td className="px-4 py-3">{p.category.translations[0]?.name ?? p.category.name}</td>
                        <td className="px-4 py-3 text-end">
                          {p.price ? format.number(Number(p.price), { style: "currency", currency: p.currency }) : <span className="text-amber-700">{tCommon("notPriced")}</span>}
                        </td>
                        <td className={`px-4 py-3 text-end ${p.stock <= LOW_STOCK_THRESHOLD ? "font-semibold text-brand-red-600" : ""}`}>{format.number(p.stock)}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            <Badge variant={p.active ? "success" : "secondary"}>{p.active ? t("active") : t("inactive")}</Badge>
                            {p.featured && <Badge variant="info">{t("featured")}</Badge>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        );
      }}
    </AdminPage>
  );
}
