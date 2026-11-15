import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AdminHeader, AdminPage } from "@/components/admin/AdminPage";
import { ProductForm } from "@/components/admin/ProductForm";
import { adminCategories, emptyProduct } from "@/lib/admin/product-data";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.products");
  return { title: t("newTitle") };
}

export default function NewProductPage() {
  return (
    <AdminPage area="products">
      {async () => {
        const [t, categories] = await Promise.all([getTranslations("Admin.products"), adminCategories()]);
        return (
          <>
            <AdminHeader title={t("newTitle")} />
            <ProductForm initial={emptyProduct(categories[0]?.id ?? "")} categories={categories} />
          </>
        );
      }}
    </AdminPage>
  );
}
