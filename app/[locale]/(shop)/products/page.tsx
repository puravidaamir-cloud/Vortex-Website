import { Suspense } from "react";
import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ProductCard } from "@/components/catalog/ProductCard";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "@/i18n/navigation";
import { alternatesFor, localizedPath } from "@/i18n/paths";
import { isAppLocale, type AppLocale } from "@/i18n/routing";
import { getCategories, getFacets, searchProducts, type ProductFilters } from "@/lib/catalog/queries";
import { normalizeQuery } from "@/lib/catalog/search";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[locale]/products">): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "Catalog" });
  return { title: t("metaTitle"), description: t("metaDescription"), alternates: alternatesFor(locale, "/products") };
}

export default async function ProductsPage({ params, searchParams }: PageProps<"/[locale]/products">) {
  const { locale: raw } = await params;
  const locale: AppLocale = isAppLocale(raw) ? raw : "en";
  const t = await getTranslations("Catalog");
  return (
    <main className="flex flex-1 flex-col bg-paper">
      <div className="surface-navy">
        <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-steel-200">{t("subtitle")}</p>
        </div>
      </div>
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog locale={locale} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Reads the query string (request-time), then renders from cached catalog data. */
async function Catalog({ locale, searchParams }: { locale: AppLocale; searchParams: PageProps<"/[locale]/products">["searchParams"] }) {
  const sp = await searchParams;
  const [t, categories, facets] = await Promise.all([getTranslations("Catalog"), getCategories(locale), getFacets()]);

  // Only accept filter values that exist; anything else is ignored.
  const category = categories.find((c) => c.slug === one(sp.category))?.slug;
  const make = facets.makes.find((m) => m === one(sp.make));
  const certification = facets.certifications.find((c) => c === one(sp.certification));
  const q = normalizeQuery(one(sp.q));
  const page = Number.parseInt(one(sp.page) ?? "1", 10) || 1;

  const filters: ProductFilters = { q: q || undefined, category, make, certification, page };
  const { items, total, page: current, pageCount } = await searchProducts(locale, filters);
  const filtered = Boolean(q || category || make || certification);
  const queryFor = (p: number) => {
    const query: Record<string, string> = {};
    if (q) query.q = q;
    if (category) query.category = category;
    if (make) query.make = make;
    if (certification) query.certification = certification;
    if (p > 1) query.page = String(p);
    return query;
  };
  const select = "h-10 w-full rounded-lg border border-input bg-white px-2.5 text-sm";

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[16rem_1fr] lg:px-8">
      {/* Plain GET form: filtering works before (and without) JavaScript. */}
      <form method="get" action={localizedPath(locale, "/products")} role="search" className="flex flex-col gap-4 self-start rounded-xl bg-white p-4 ring-1 ring-foreground/10">
        <h2 className="font-display text-lg font-semibold text-navy">{t("filters")}</h2>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="q">{t("search")}</Label>
          <Input id="q" name="q" type="search" defaultValue={q} placeholder={t("searchPlaceholder")} className="h-10 bg-white" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="category">{t("category")}</Label>
          <select id="category" name="category" defaultValue={category ?? ""} className={select}>
            <option value="">{t("allCategories")}</option>
            {categories.filter((c) => c.productCount > 0).map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="make">{t("make")}</Label>
          <select id="make" name="make" defaultValue={make ?? ""} className={select}>
            <option value="">{t("allMakes")}</option>
            {facets.makes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        {facets.certifications.length > 1 && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="certification">{t("certification")}</Label>
            <select id="certification" name="certification" defaultValue={certification ?? ""} className={select}>
              <option value="">{t("allCertifications")}</option>
              {facets.certifications.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}
        <button type="submit" className={buttonVariants({ variant: "default" })}>
          {t("apply")}
        </button>
        {filtered && (
          <Link href="/products" className="text-center text-sm font-medium text-brand-blue hover:underline">
            {t("clear")}
          </Link>
        )}
      </form>

      <section aria-labelledby="results-count" className="flex flex-col gap-6">
        <p id="results-count" role="status" className="text-sm font-medium text-muted-foreground">
          {t("results", { count: total })}
        </p>
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl bg-white px-6 py-16 text-center ring-1 ring-foreground/10">
            <SearchX className="size-10 text-steel" aria-hidden />
            <h2 className="font-display text-2xl font-semibold text-navy">{t("emptyTitle")}</h2>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyBody")}</p>
            <Link href="/products" className={buttonVariants({ variant: "outline", className: "mt-2" })}>
              {t("clear")}
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} headingLevel="h2" />
            ))}
          </div>
        )}
        {pageCount > 1 && (
          <nav aria-label={t("pagination")} className="flex items-center justify-between gap-4">
            <PageLink disabled={current <= 1} query={queryFor(current - 1)} label={t("previous")} icon="prev" />
            <span className="text-sm text-muted-foreground">{t("pageOf", { page: current, pageCount })}</span>
            <PageLink disabled={current >= pageCount} query={queryFor(current + 1)} label={t("next")} icon="next" />
          </nav>
        )}
      </section>
    </div>
  );
}

function PageLink({ disabled, query, label, icon }: { disabled: boolean; query: Record<string, string>; label: string; icon: "prev" | "next" }) {
  const Icon = icon === "prev" ? ChevronLeft : ChevronRight;
  const content = (
    <>
      {icon === "prev" && <Icon className="rtl:-scale-x-100" aria-hidden />}
      {label}
      {icon === "next" && <Icon className="rtl:-scale-x-100" aria-hidden />}
    </>
  );
  if (disabled) return <span className={cn(buttonVariants({ variant: "outline" }), "pointer-events-none opacity-50")} aria-disabled>{content}</span>;
  return (
    <Link href={{ pathname: "/products", query }} rel={icon} className={buttonVariants({ variant: "outline" })}>
      {content}
    </Link>
  );
}

function CatalogSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[16rem_1fr] lg:px-8" aria-hidden>
      <div className="h-80 animate-pulse rounded-xl bg-white" />
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-80 animate-pulse rounded-xl bg-white" />
        ))}
      </div>
    </div>
  );
}
