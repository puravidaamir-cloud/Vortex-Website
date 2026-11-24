import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { IATFBadge, PART_ICON_ORDER, VortexAccent } from "@/components/brand";
import { KitContents } from "@/components/catalog/KitContents";
import { ProductCard } from "@/components/catalog/ProductCard";
import { DriveShaftHero, type HeroFrames } from "@/components/home/DriveShaftHero";
import { ProductShowcase, type ShowcaseFilter, type ShowcaseItem } from "@/components/home/ProductShowcase";
import { BlurWords } from "@/components/motion/BlurWords";
import { CountUp } from "@/components/motion/CountUp";
import { Parallax } from "@/components/motion/Parallax";
import { HoverLift, Reveal } from "@/components/motion/Reveal";
import { Spotlight } from "@/components/motion/Spotlight";
import { JsonLd } from "@/components/site/JsonLd";
import { ShaftStage } from "@/components/site/ShaftStage";
import { SitePhoto } from "@/components/site/SitePhoto";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { alternatesFor, siteUrl } from "@/i18n/paths";
import { isAppLocale, type AppLocale } from "@/i18n/routing";
import { getCategories, getFacets, getFeaturedProducts, searchProducts } from "@/lib/catalog/queries";
import { categoryImage, siteImage } from "@/lib/images/site";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "Home" });
  return { title: { absolute: `Vortex — ${t("metaTitle")}` }, description: t("body"), alternates: alternatesFor(locale, "/") };
}

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale: raw } = await params;
  const locale: AppLocale = isAppLocale(raw) ? raw : "en";
  const [t, categories, featured, catalog, facets] = await Promise.all([
    getTranslations("Home"),
    getCategories(locale),
    getFeaturedProducts(locale, 4),
    searchProducts(locale, {}),
    getFacets(),
  ]);
  const shownCategories = categories.filter((c) => c.productCount > 0);
  const arrow = <ArrowRight className="rtl:-scale-x-100" aria-hidden />;
  const frames: HeroFrames = {
    assembled: siteImage("heroShaftAssembled"),
    exploded: siteImage("heroShaftExploded"),
    closeup: siteImage("heroShaftCloseup"),
  };
  const qualityPhoto = siteImage("homeQuality");
  const tradePhoto = siteImage("homeTrade");

  // Showcase: the featured parts first, then one filter per category with parts in it.
  const showcaseFilters: ShowcaseFilter[] = [
    {
      key: "featured",
      label: t("showcase.featured"),
      status: t("showcase.shown", { count: Math.min(featured.length, 8) }),
      viewAll: <ViewAll href="/products" label={t("viewAll")} />,
    },
    ...shownCategories.map((c) => ({
      key: c.slug,
      label: c.name,
      status: t("showcase.shown", { count: Math.min(c.productCount, 8) }),
      viewAll: <ViewAll href={{ pathname: "/products", query: { category: c.slug } }} label={t("showcase.viewCategory", { category: c.name })} />,
    })),
  ];
  const featuredIds = new Set(featured.map((p) => p.id));
  const showcaseItems: ShowcaseItem[] = [...featured, ...catalog.items.filter((p) => !featuredIds.has(p.id))].map((p) => ({
    id: p.id,
    filters: featuredIds.has(p.id) ? ["featured", p.category.slug] : [p.category.slug],
    card: <ProductCard product={p} />,
  }));

  // Trust figures, all counted from live data.
  const stats = [
    { key: "products", value: categories.reduce((sum, c) => sum + c.productCount, 0) },
    { key: "categories", value: shownCategories.length },
    { key: "makes", value: facets.makes.length },
    { key: "kit", value: PART_ICON_ORDER.length },
  ] as const;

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

      {/* Hero: scroll-driven photo sequence, assembled → exploded → close-up and back. */}
      <DriveShaftHero frames={frames} stageLabel={t("hero.stageLabel")} scrollHint={t("hero.scrollHint")} caption={t("hero.caption")}>
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1 className="font-display text-[2.6rem] leading-[1] font-semibold tracking-tight text-balance text-white sm:text-6xl lg:text-7xl">
          <BlurWords text={t("title")} delay={0.1} />
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">{t("body")}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/products" className={buttonVariants({ variant: "cta", size: "lg" })}>
            {t("browse")}
            {arrow}
          </Link>
          <Link href="/register" className={buttonVariants({ variant: "outline-inverse", size: "lg" })}>
            {t("openAccount")}
          </Link>
        </div>
      </DriveShaftHero>
      <VortexAccent size={10} />

      {/* Categories: the hero's navy carries on, with glass cards over a soft glow. */}
      <section aria-labelledby="categories" className="surface-navy relative isolate overflow-hidden">
        <Glow className="-top-40 start-[-10%] h-[36rem] w-[60%] bg-brand-blue/25" />
        <Glow className="end-[-15%] bottom-[-30%] h-[30rem] w-[45%] bg-brand-blue-200/10" />
        <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <Reveal>
            <h2 id="categories" className="font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              <BlurWords text={t("categoriesTitle")} trigger="view" />
            </h2>
          </Reveal>
          <ul className="mt-10 grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr))]">
            {shownCategories.map((c, i) => {
              const photo = categoryImage(c.slug);
              return (
                <Reveal as="li" key={c.id} delay={Math.min(i, 5) * 0.07}>
                  <HoverLift className="h-full">
                    <Spotlight className="h-full rounded-3xl">
                      <Link
                        href={{ pathname: "/products", query: { category: c.slug } }}
                        className="glass group flex h-full flex-col overflow-hidden rounded-3xl transition-[border-color] duration-300 hover:border-white/25"
                      >
                        {photo.exists && (
                          <SitePhoto
                            image={photo}
                            alt=""
                            rounded={false}
                            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                            className="[&_img]:transition-transform [&_img]:duration-700 group-hover:[&_img]:scale-105"
                          />
                        )}
                        <span className="flex flex-1 flex-col gap-3 p-6 sm:p-7">
                          <span className="font-display text-3xl font-semibold tracking-tight">{c.name}</span>
                          {c.description && <span className="text-sm leading-relaxed text-steel-200">{c.description}</span>}
                          <span className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-semibold text-brand-blue-200">
                            {t("productCount", { count: c.productCount })}
                            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" aria-hidden />
                          </span>
                        </span>
                      </Link>
                    </Spotlight>
                  </HoverLift>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Featured parts, with category filters. */}
      <section aria-labelledby="featured" className="bg-paper">
        <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <Reveal>
            <h2 id="featured" className="mb-8 font-display text-4xl font-semibold tracking-tight text-balance text-navy sm:text-5xl">
              <BlurWords text={t("featuredTitle")} trigger="view" />
            </h2>
          </Reveal>
          <Reveal delay={0.05}>
            <ProductShowcase label={t("showcase.filterLabel")} filters={showcaseFilters} items={showcaseItems} />
          </Reveal>
        </div>
      </section>

      {/* Trust: real figures from the catalog and the certification. */}
      <section aria-labelledby="trust" className="surface-navy relative isolate overflow-hidden">
        <Glow className="start-[30%] top-[10%] h-[30rem] w-[50%] bg-brand-blue/30" />
        <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:gap-16 lg:px-8 lg:py-28">
          <Reveal className="flex flex-col gap-5">
            <p className="eyebrow">{t("trust.eyebrow")}</p>
            <h2 id="trust" className="font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              <BlurWords text={t("trust.title")} trigger="view" />
            </h2>
            <p className="max-w-xl text-lg leading-relaxed text-steel-200">{t("trust.body")}</p>
            <div className="mt-2 flex items-center gap-4">
              <IATFBadge className="size-16 shrink-0 text-white" />
              <p className="text-sm font-semibold text-white">{t("trust.certified")}</p>
            </div>
          </Reveal>
          <ul className="grid grid-cols-2 gap-4 sm:gap-5">
            {stats.map((stat, i) => (
              <Reveal as="li" key={stat.key} delay={i * 0.08}>
                <Spotlight className="h-full rounded-3xl">
                  <div className="glass flex h-full flex-col gap-2 rounded-3xl p-5 sm:p-7">
                    <span className="font-display text-5xl leading-none font-semibold tracking-tight sm:text-6xl">
                      <CountUp value={stat.value} locale={locale} />
                    </span>
                    <span className="text-sm leading-snug text-steel-200">{t(`trust.${stat.key}`)}</span>
                  </div>
                </Spotlight>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Quality */}
      <section aria-labelledby="quality" className="bg-white">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-28">
          <Reveal>
            {qualityPhoto.exists ? (
              <Parallax distance={4} className="overflow-hidden rounded-3xl">
                <SitePhoto image={qualityPhoto} alt={t("images.quality")} sizes="(min-width: 1024px) 50vw, 100vw" />
              </Parallax>
            ) : (
              <ShaftStage image={frames.closeup} alt={t("images.shaftExploded")} className="aspect-[16/10] rounded-3xl" />
            )}
          </Reveal>
          <Reveal delay={0.1} className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <IATFBadge className="size-16 text-navy" />
              <p className="eyebrow">{t("qualityEyebrow")}</p>
            </div>
            <h2 id="quality" className="font-display text-4xl font-semibold tracking-tight text-balance text-navy sm:text-5xl">
              <BlurWords text={t("qualityTitle")} trigger="view" />
            </h2>
            <p className="text-lg leading-relaxed text-muted-foreground">{t("qualityBody")}</p>
            <KitContents tone="light" className="rounded-2xl bg-paper p-5" />
            <Link href="/quality" className={buttonVariants({ variant: "outline", className: "self-start" })}>
              {t("qualityLink")}
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Trade CTA */}
      <section aria-labelledby="trade" className="bg-white px-4 pb-20 sm:px-6 lg:px-8 lg:pb-28">
        <Reveal className="surface-navy relative isolate mx-auto grid w-full max-w-7xl overflow-hidden rounded-3xl lg:grid-cols-[1.1fr_1fr]">
          <Glow className="-start-20 -top-20 h-80 w-80 bg-brand-blue/30" />
          <div className="flex flex-col items-start justify-center gap-5 p-8 sm:p-12 lg:p-14">
            <p className="eyebrow">{t("tradeEyebrow")}</p>
            <h2 id="trade" className="font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              <BlurWords text={t("tradeTitle")} trigger="view" />
            </h2>
            <p className="max-w-xl text-lg leading-relaxed text-steel-200">{t("tradeBody")}</p>
            <Link href="/register" className={buttonVariants({ variant: "cta", size: "lg" })}>
              {t("openAccount")}
              {arrow}
            </Link>
          </div>
          {tradePhoto.exists ? (
            <SitePhoto image={tradePhoto} alt={t("images.trade")} rounded={false} sizes="(min-width: 1024px) 45vw, 100vw" className="min-h-64 lg:h-full lg:!aspect-auto" />
          ) : (
            <ShaftStage image={frames.assembled} alt={t("images.shaftAssembled")} className="min-h-64 lg:min-h-full" />
          )}
        </Reveal>
      </section>
    </main>
  );
}

/** Soft coloured light behind glass cards; pass position, size and colour classes. */
function Glow({ className }: { className: string }) {
  return <div aria-hidden className={`pointer-events-none absolute -z-10 rounded-[100%] blur-[110px] ${className}`} />;
}

/** "View all" link beside the showcase filters. */
function ViewAll({ href, label }: { href: React.ComponentProps<typeof Link>["href"]; label: string }) {
  return (
    <Link href={href} className="flex items-center gap-1 text-sm font-semibold whitespace-nowrap text-brand-blue hover:underline">
      {label}
      <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
    </Link>
  );
}
