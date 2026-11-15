import { cacheLife, cacheTag } from "next/cache";
import type { AppLocale } from "@/i18n/routing";
import { db } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { queryVariants } from "./search";

/**
 * Public catalog reads. Every function is a `use cache` scope tagged
 * CATALOG_TAG, so catalog pages prerender into static shells and refresh
 * hourly. Admin mutations (Phase 5) call `updateTag(CATALOG_TAG)` to refresh at once.
 *
 * Return values are plain JSON: Decimal prices become strings. Prices are
 * included, but pages only render them for signed-in users.
 */
export const CATALOG_TAG = "catalog";
export const LOW_STOCK_THRESHOLD = 10;
export const PAGE_SIZE = 24;

export type Availability = "in_stock" | "low_stock" | "out_of_stock";
export type Fitment = { make: string; model: string; years: string };
export type SpecValue = string | number;

export type CatalogCategory = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  productCount: number;
};

export type CatalogProduct = {
  id: string;
  sku: string;
  slug: string;
  name: string;
  description: string | null;
  category: { id: string; slug: string; name: string };
  specs: Record<string, SpecValue>;
  fitment: Fitment[];
  certifications: string[];
  images: string[];
  /** null = not priced yet ("price on request"). */
  price: string | null;
  currency: string;
  availability: Availability;
  featured: boolean;
  updatedAt: string;
};

export type ProductFilters = {
  q?: string;
  category?: string;
  make?: string;
  certification?: string;
  page?: number;
};

const productInclude = (locale: AppLocale) =>
  ({
    translations: { where: { locale } },
    category: { include: { translations: { where: { locale } } } },
  }) satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: ReturnType<typeof productInclude> }>;

const availabilityOf = (stock: number): Availability =>
  stock <= 0 ? "out_of_stock" : stock <= LOW_STOCK_THRESHOLD ? "low_stock" : "in_stock";

function asSpecs(value: Prisma.JsonValue): Record<string, SpecValue> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, SpecValue> = {};
  for (const [k, v] of Object.entries(value)) if (typeof v === "string" || typeof v === "number") out[k] = v;
  return out;
}

function asFitment(value: Prisma.JsonValue): Fitment[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((f) =>
    f && typeof f === "object" && !Array.isArray(f) && typeof f.make === "string"
      ? [{ make: f.make, model: String(f.model ?? ""), years: String(f.years ?? "") }]
      : [],
  );
}

function toCatalogProduct(p: ProductRow): CatalogProduct {
  const t = p.translations[0];
  const ct = p.category.translations[0];
  return {
    id: p.id,
    sku: p.sku,
    slug: p.slug,
    name: t?.name ?? p.name,
    description: t?.description ?? p.description,
    category: { id: p.category.id, slug: p.category.slug, name: ct?.name ?? p.category.name },
    specs: asSpecs(p.specs),
    fitment: asFitment(p.fitment),
    certifications: p.certifications,
    images: p.images,
    price: p.price?.toFixed(2) ?? null,
    currency: p.currency,
    availability: availabilityOf(p.stock),
    featured: p.featured,
    updatedAt: p.updatedAt.toISOString(),
  };
}

function cached() {
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
}

export async function getCategories(locale: AppLocale): Promise<CatalogCategory[]> {
  "use cache";
  cached();
  const rows = await db.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { translations: { where: { locale } }, _count: { select: { products: { where: { active: true } } } } },
  });
  return rows.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.translations[0]?.name ?? c.name,
    description: c.translations[0]?.description ?? c.description,
    productCount: c._count.products,
  }));
}

export async function getFeaturedProducts(locale: AppLocale, limit = 4): Promise<CatalogProduct[]> {
  "use cache";
  cached();
  const rows = await db.product.findMany({
    where: { active: true, featured: true },
    orderBy: [{ category: { sortOrder: "asc" } }, { sku: "asc" }],
    take: limit,
    include: productInclude(locale),
  });
  return rows.map(toCatalogProduct);
}

export async function searchProducts(
  locale: AppLocale,
  filters: ProductFilters,
): Promise<{ items: CatalogProduct[]; total: number; page: number; pageCount: number }> {
  "use cache";
  cached();
  const and: Prisma.ProductWhereInput[] = [{ active: true }];
  if (filters.category) and.push({ category: { slug: filters.category } });
  if (filters.make) and.push({ fitment: { array_contains: [{ make: filters.make }] } });
  if (filters.certification) and.push({ certifications: { has: filters.certification } });
  if (filters.q) {
    and.push({
      OR: queryVariants(filters.q).flatMap((v) => [
        { sku: { contains: v, mode: "insensitive" as const } },
        { name: { contains: v, mode: "insensitive" as const } },
        { translations: { some: { name: { contains: v, mode: "insensitive" as const } } } },
      ]),
    });
  }
  const where: Prisma.ProductWhereInput = { AND: and };
  const total = await db.product.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, filters.page ?? 1), pageCount);
  const rows = await db.product.findMany({
    where,
    orderBy: [{ category: { sortOrder: "asc" } }, { sku: "asc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    include: productInclude(locale),
  });
  return { items: rows.map(toCatalogProduct), total, page, pageCount };
}

export async function getProduct(locale: AppLocale, slug: string): Promise<CatalogProduct | null> {
  "use cache";
  cached();
  const row = await db.product.findFirst({ where: { slug, active: true }, include: productInclude(locale) });
  return row ? toCatalogProduct(row) : null;
}

export async function getRelatedProducts(locale: AppLocale, categoryId: string, excludeId: string, limit = 3): Promise<CatalogProduct[]> {
  "use cache";
  cached();
  const rows = await db.product.findMany({
    where: { active: true, categoryId, id: { not: excludeId } },
    orderBy: [{ featured: "desc" }, { sku: "asc" }],
    take: limit,
    include: productInclude(locale),
  });
  return rows.map(toCatalogProduct);
}

/** Filter options: vehicle makes and certifications present in the active catalog. */
export async function getFacets(): Promise<{ makes: string[]; certifications: string[] }> {
  "use cache";
  cached();
  const rows = await db.product.findMany({ where: { active: true }, select: { fitment: true, certifications: true } });
  const makes = new Set<string>();
  const certs = new Set<string>();
  for (const r of rows) {
    for (const f of asFitment(r.fitment)) makes.add(f.make);
    for (const c of r.certifications) certs.add(c);
  }
  return { makes: [...makes].sort(), certifications: [...certs].sort() };
}

/** Every active product slug, for generateStaticParams and the sitemap. */
export async function getProductSlugs(): Promise<{ slug: string; updatedAt: string }[]> {
  "use cache";
  cached();
  const rows = await db.product.findMany({ where: { active: true }, select: { slug: true, updatedAt: true }, orderBy: { sku: "asc" } });
  return rows.map((r) => ({ slug: r.slug, updatedAt: r.updatedAt.toISOString() }));
}
