import { PORTAL_LOCALE } from "@/i18n/routing";
import { db } from "@/lib/db";
import type { ProductInput } from "@/lib/admin/products";

/** Categories with Farsi names, for admin selects. */
export async function adminCategories() {
  const rows = await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { translations: { where: { locale: PORTAL_LOCALE } } } });
  return rows.map((c) => ({ id: c.id, slug: c.slug, name: c.translations[0]?.name ?? c.name }));
}

/** A product as the admin form edits it. */
export async function productFormInput(id: string): Promise<ProductInput | null> {
  const p = await db.product.findUnique({ where: { id }, include: { translations: { where: { locale: "fa" } } } });
  if (!p) return null;
  const specs = p.specs && typeof p.specs === "object" && !Array.isArray(p.specs) ? p.specs : {};
  const fitment = Array.isArray(p.fitment) ? p.fitment : [];
  return {
    id: p.id,
    sku: p.sku,
    slug: p.slug,
    categoryId: p.categoryId,
    nameEn: p.name,
    nameFa: p.translations[0]?.name ?? "",
    descEn: p.description ?? "",
    descFa: p.translations[0]?.description ?? "",
    price: p.price ? p.price.toFixed(0 === p.price.decimalPlaces() ? 0 : 2) : "",
    stock: p.stock,
    active: p.active,
    featured: p.featured,
    certifications: p.certifications.join(", "),
    specs: Object.entries(specs).map(([key, value]) => ({ key, value: String(value) })),
    fitment: fitment.flatMap((f) =>
      f && typeof f === "object" && !Array.isArray(f) ? [{ make: String(f.make ?? ""), model: String(f.model ?? ""), years: String(f.years ?? "") }] : [],
    ),
    images: p.images,
  };
}

export const emptyProduct = (categoryId: string): ProductInput => ({
  sku: "",
  slug: "",
  categoryId,
  nameEn: "",
  nameFa: "",
  descEn: "",
  descFa: "",
  price: "",
  stock: 0,
  active: true,
  featured: false,
  certifications: "",
  specs: [],
  fitment: [],
  images: [],
});
