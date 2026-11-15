import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { CVJointLineArt, IATFBadge, Logo, PatternBg, VortexAccent, VWatermark } from "@/components/brand";
import { KitContents } from "@/components/catalog/KitContents";
import { ProductCard } from "@/components/catalog/ProductCard";
import { JsonLd } from "@/components/site/JsonLd";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { alternatesFor, siteUrl } from "@/i18n/paths";
import { isAppLocale, type AppLocale } from "@/i18n/routing";
import { getCategories, getFeaturedProducts } from "@/lib/catalog/queries";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "Home" });
  return { title: { absolute: `Vortex — ${t("metaTitle")}` }, description: t("body"), alternates: alternatesFor(locale, "/") };
}

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale: raw } = await params;
  const locale: AppLocale = isAppLocale(raw) ? raw : "en";
  const [t, categories, featured] = await Promise.all([getTranslations("Home"), getCategories(locale), getFeaturedProducts(locale, 4)]);
  const shownCategories = categories.filter((c) => c.productCount > 0);
  const arrow = <ArrowRight className="rtl:-scale-x-100" aria-hidden />;

  return (
    <main className="flex flex-1 flex-col">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Vortex",
          legalName: "KaroVira Intl. P.S.",
          url: siteUrl(),
          logo: `${siteUrl()}/brand/logo-white.png`,
        }}
      />

      {/* Hero: white wordmark band over the navy box panel, as on the packaging. */}
      <div className="relative flex h-32 items-end overflow-hidden bg-white sm:h-44">
        <VWatermark className="absolute top-0 start-0 w-32 sm:w-48" />
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-5 sm:px-6 lg:px-8">
          <Logo className="ms-auto block h-12 sm:h-16" />
        </div>
      </div>
      <VortexAccent size={14} />
      <section className="surface-navy relative overflow-hidden">
        <PatternBg tone="white" opacity={0.04} />
        <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1fr_auto] lg:px-8 lg:py-20">
          <div className="flex max-w-2xl flex-col justify-center gap-6">
            <p className="eyebrow">{t("eyebrow")}</p>
            <h1 className="font-display text-4xl leading-tight font-semibold sm:text-6xl">{t("title")}</h1>
            <p className="text-lg text-steel-200">{t("body")}</p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/products" className={buttonVariants({ variant: "cta", size: "lg" })}>
                {t("browse")}
                {arrow}
              </Link>
              <Link href="/register" className={buttonVariants({ variant: "outline-inverse", size: "lg" })}>
                {t("openAccount")}
              </Link>
            </div>
          </div>
          <div className="hidden flex-col items-end justify-between gap-6 md:flex">
            <IATFBadge className="size-28" />
            <CVJointLineArt className="-mb-24 w-64" />
          </div>
        </div>
      </section>

      {/* Categories */}
      <section aria-labelledby="categories" className="bg-paper">
        <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 id="categories" className="font-display text-3xl font-semibold text-navy">
            {t("categoriesTitle")}
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {shownCategories.map((c) => (
              <li key={c.id}>
                <Link
                  href={{ pathname: "/products", query: { category: c.slug } }}
                  className="group flex h-full flex-col gap-3 rounded-xl border-s-4 border-brand-red bg-white p-6 ring-1 ring-foreground/10 transition-shadow hover:shadow-md"
                >
                  <span className="font-display text-2xl font-semibold text-navy">{c.name}</span>
                  {c.description && <span className="text-sm text-muted-foreground">{c.description}</span>}
                  <span className="mt-auto flex items-center gap-1 text-sm font-semibold text-brand-blue">
                    {t("productCount", { count: c.productCount })}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Featured */}
      <section aria-labelledby="featured">
        <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="featured" className="font-display text-3xl font-semibold text-navy">
              {t("featuredTitle")}
            </h2>
            <Link href="/products" className="flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline">
              {t("viewAll")}
              <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
            </Link>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* Quality strip */}
      <section aria-labelledby="quality" className="surface-navy relative overflow-hidden">
        <PatternBg tone="white" opacity={0.03} />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:px-8">
          <div className="flex flex-col gap-4">
            <IATFBadge className="size-20" />
            <h2 id="quality" className="font-display text-3xl font-semibold">
              {t("qualityTitle")}
            </h2>
            <p className="text-steel-200">{t("qualityBody")}</p>
            <Link href="/quality" className={buttonVariants({ variant: "outline-inverse", className: "self-start" })}>
              {t("qualityLink")}
            </Link>
          </div>
          <KitContents tone="navy" />
        </div>
      </section>

      {/* Trade CTA */}
      <section aria-labelledby="trade" className="bg-paper">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-start gap-4 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div>
            <h2 id="trade" className="font-display text-3xl font-semibold text-navy">
              {t("tradeTitle")}
            </h2>
            <p className="mt-2 max-w-xl text-muted-foreground">{t("tradeBody")}</p>
          </div>
          <Link href="/register" className={buttonVariants({ variant: "cta", size: "lg" })}>
            {t("openAccount")}
          </Link>
        </div>
      </section>
    </main>
  );
}
