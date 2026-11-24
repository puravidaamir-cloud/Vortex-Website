import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, ChevronRight } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { AvailabilityBadge } from "@/components/catalog/AvailabilityBadge";
import { KitContents } from "@/components/catalog/KitContents";
import { PriceGate, PriceGateSkeleton } from "@/components/catalog/PriceGate";
import { ProductCard } from "@/components/catalog/ProductCard";
import { ProductGallery } from "@/components/catalog/ProductGallery";
import { JsonLd } from "@/components/site/JsonLd";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { alternatesFor, localizedUrl, siteUrl } from "@/i18n/paths";
import { isAppLocale, type AppLocale } from "@/i18n/routing";
import { getProduct, getProductSlugs, getRelatedProducts, type SpecValue } from "@/lib/catalog/queries";
import { toPersianDigits } from "@/lib/catalog/search";
import { openGraphBase } from "@/lib/seo";

/** Prerender every active product in both languages; new products render on demand. */
export async function generateStaticParams() {
  const slugs = await getProductSlugs();
  return slugs.map(({ slug }) => ({ slug }));
}

const SPEC_ORDER = [
  "position",
  "side",
  "lengthMm",
  "outerSplines",
  "innerSplines",
  "splines",
  "abs",
  "diameterMm",
  "absTeeth",
  "sealDiameterMm",
  "rollerDiameterMm",
  "boreDiameterMm",
  "threadSize",
];

async function load(params: PageProps<"/[locale]/products/[slug]">["params"]) {
  const { locale: raw, slug } = await params;
  const locale: AppLocale = isAppLocale(raw) ? raw : "en";
  return { locale, slug, product: await getProduct(locale, slug) };
}

export async function generateMetadata({ params }: PageProps<"/[locale]/products/[slug]">): Promise<Metadata> {
  const { locale, slug, product } = await load(params);
  // Retired/unknown slugs render the not-found UI inside the streamed page:
  // Next 16 sends it with status 200 plus <meta name="robots" content="noindex">.
  if (!product) return {};
  return {
    title: `${product.name} (${product.sku})`,
    description: product.description ?? undefined,
    alternates: alternatesFor(locale, `/products/${slug}`),
    openGraph: {
      ...openGraphBase(locale, !product.images[0]),
      title: product.name,
      description: product.description ?? undefined,
      ...(product.images[0] ? { images: [{ url: product.images[0], alt: product.name }] } : {}),
    },
  };
}

/**
 * The slug is URL data: reading it inside <Suspense> keeps client navigations
 * instant (the shell shows at once and the product streams in). Known slugs are
 * still fully prerendered through generateStaticParams.
 */
export default function ProductPage({ params }: PageProps<"/[locale]/products/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: Pick<PageProps<"/[locale]/products/[slug]">, "params">) {
  const { locale, slug, product } = await load(params);
  if (!product) notFound();

  const [t, tCatalog, tSpecs, format, related] = await Promise.all([
    getTranslations("Product"),
    getTranslations("Catalog"),
    getTranslations("Specs"),
    getFormatter(),
    getRelatedProducts(locale, product.category.id, product.id),
  ]);

  // Digits in free-text values (years, thread sizes) follow the page language.
  const digits = (s: string) => (locale === "fa" ? toPersianDigits(s) : s);
  const specLabel = (key: string) => (tSpecs.has(`labels.${key}` as never) ? tSpecs(`labels.${key}` as never) : key);
  const specValue = (key: string, value: SpecValue) => {
    if (key === "absTeeth" && value === 0) return tSpecs("values.none");
    if (typeof value === "number") return format.number(value);
    if (tSpecs.has(`values.${value}` as never)) return tSpecs(`values.${value}` as never);
    return <span dir="ltr">{value}</span>;
  };
  // Postgres jsonb doesn't keep key order, so specs are sorted for display (unknown keys last).
  const rank = (k: string) => (SPEC_ORDER.indexOf(k) + 1 || SPEC_ORDER.length + 1);
  const specs = Object.entries(product.specs).sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));

  return (
    <main className="flex flex-1 flex-col">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          sku: product.sku,
          mpn: product.sku,
          description: product.description,
          category: product.category.name,
          brand: { "@type": "Brand", name: "Vortex" },
          url: localizedUrl(locale, `/products/${slug}`),
          image: product.images.length ? product.images : [`${siteUrl()}/brand/logo.svg`],
          manufacturer: { "@type": "Organization", name: "KaroVira Intl. P.S." },
        }}
      />

      <nav aria-label={t("breadcrumb")} className="border-b bg-white">
        <ol className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-1 px-4 py-3 text-sm text-muted-foreground sm:px-6 lg:px-8">
          <li>
            <Link href="/" className="hover:text-navy hover:underline">
              {t("home")}
            </Link>
          </li>
          <Sep />
          <li>
            <Link href="/products" className="hover:text-navy hover:underline">
              {tCatalog("metaTitle")}
            </Link>
          </li>
          <Sep />
          <li>
            <Link href={{ pathname: "/products", query: { category: product.category.slug } }} className="hover:text-navy hover:underline">
              {product.category.name}
            </Link>
          </li>
          <Sep />
          <li aria-current="page" className="font-medium text-navy">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:px-8">
        <ProductGallery
          images={product.images}
          sku={product.sku}
          alt={product.name}
          placeholderAlt={t("imageAlt", { name: product.name })}
          labels={{ gallery: t("gallery"), photos: product.images.map((_, i) => t("showPhoto", { number: i + 1 })) }}
        />

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <p className="eyebrow">{product.category.name}</p>
            <h1 className="font-display text-4xl leading-tight font-semibold text-navy">{product.name}</h1>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="text-muted-foreground">
                {t("partNumber")}:{" "}
                <span dir="ltr" className="font-mono font-semibold text-navy">
                  {product.sku}
                </span>
              </span>
              <AvailabilityBadge availability={product.availability} />
            </div>
          </div>
          {product.description && <p className="text-base leading-relaxed text-foreground/90">{product.description}</p>}
          {product.certifications.length > 0 && (
            <div className="flex flex-wrap items-center gap-2" aria-label={t("certifications")}>
              {product.certifications.map((c) => (
                <Badge key={c} variant="certified" className="gap-1">
                  <BadgeCheck className="size-3.5" aria-hidden />
                  {c}
                </Badge>
              ))}
            </div>
          )}
          <Suspense fallback={<PriceGateSkeleton />}>
            <PriceGate
              locale={locale}
              productId={product.id}
              slug={slug}
              price={product.price}
              currency={product.currency}
              availability={product.availability}
            />
          </Suspense>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 pb-12 sm:px-6 lg:grid-cols-2 lg:px-8">
        {specs.length > 0 && (
          <section aria-labelledby="specs">
            <h2 id="specs" className="font-display text-2xl font-semibold text-navy">
              {t("specs")}
            </h2>
            <dl className="mt-4 divide-y rounded-xl bg-white ring-1 ring-foreground/10">
              {specs.map(([key, value]) => (
                <div key={key} className="grid grid-cols-2 gap-4 px-4 py-3 text-sm">
                  <dt className="text-muted-foreground">{specLabel(key)}</dt>
                  <dd className="font-medium text-navy">{specValue(key, value)}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {product.fitment.length > 0 && (
          <section aria-labelledby="fitment">
            <h2 id="fitment" className="font-display text-2xl font-semibold text-navy">
              {t("fitment")}
            </h2>
            <div className="mt-4 overflow-x-auto rounded-xl bg-white ring-1 ring-foreground/10">
              <table className="w-full text-sm">
                <thead className="bg-paper text-start text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-start font-medium">{t("make")}</th>
                    <th scope="col" className="px-4 py-3 text-start font-medium">{t("model")}</th>
                    <th scope="col" className="px-4 py-3 text-start font-medium">{t("years")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {product.fitment.map((f) => (
                    <tr key={`${f.make}-${f.model}`}>
                      <td className="px-4 py-3 font-medium text-navy">{f.make}</td>
                      <td className="px-4 py-3">{digits(f.model)}</td>
                      <td className="px-4 py-3">{digits(f.years) || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {product.specs.position === "outer" && (
          <section aria-labelledby="in-the-box" className="lg:col-span-2">
            <h2 id="in-the-box" className="font-display text-2xl font-semibold text-navy">
              {t("inTheBox")}
            </h2>
            <KitContents className="mt-4 rounded-xl bg-white p-6 ring-1 ring-foreground/10" />
          </section>
        )}
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related" className="bg-paper">
          <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <h2 id="related" className="font-display text-2xl font-semibold text-navy">
              {t("related", { category: product.category.name })}
            </h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

function ProductSkeleton() {
  return (
    <main className="flex flex-1 flex-col" aria-hidden>
      <div className="h-11 border-b bg-white" />
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="aspect-[4/3] animate-pulse rounded-xl bg-navy/80" />
        <div className="flex flex-col gap-4">
          <div className="h-4 w-24 animate-pulse rounded bg-secondary" />
          <div className="h-10 w-3/4 animate-pulse rounded bg-secondary" />
          <div className="h-20 animate-pulse rounded bg-secondary" />
          <div className="h-40 animate-pulse rounded-xl bg-paper" />
        </div>
      </div>
    </main>
  );
}

function Sep() {
  return (
    <li aria-hidden>
      <ChevronRight className="size-4 rtl:-scale-x-100" />
    </li>
  );
}
