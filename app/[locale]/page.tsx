import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { IATFBadge, VortexAccent } from "@/components/brand";
import { KitContents } from "@/components/catalog/KitContents";
import { ProductCard } from "@/components/catalog/ProductCard";
import { DriveShaftHero, type ShaftPart, type ShaftPartId } from "@/components/home/DriveShaftHero";
import { HoverLift, Reveal } from "@/components/motion/Reveal";
import { JsonLd } from "@/components/site/JsonLd";
import { SitePhoto } from "@/components/site/SitePhoto";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { alternatesFor, siteUrl } from "@/i18n/paths";
import { isAppLocale, type AppLocale } from "@/i18n/routing";
import { getCategories, getFeaturedProducts } from "@/lib/catalog/queries";
import { categoryImage, siteImage } from "@/lib/images/site";

/** Drive shaft parts, outer (wheel) side first. Labels come from Home.hero.parts. */
const HERO_PARTS = [
  ["heroOuterJoint", "outerJoint"],
  ["heroOuterCage", "outerCage"],
  ["heroOuterBoot", "outerBoot"],
  ["heroShaft", "shaft"],
  ["heroInnerBoot", "innerBoot"],
  ["heroInnerTripod", "innerTripod"],
  ["heroInnerJoint", "innerJoint"],
] as const satisfies readonly (readonly [ShaftPartId, string])[];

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
  const parts: ShaftPart[] = HERO_PARTS.map(([id, key]) => {
    const image = siteImage(id);
    return { id, label: t(`hero.parts.${key}`), src: image.exists ? image.src : null };
  });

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

      {/* Hero: the drive shaft comes apart as the page scrolls. */}
      <DriveShaftHero parts={parts} stageLabel={t("hero.stageLabel")} scrollHint={t("hero.scrollHint")} caption={t("hero.caption")}>
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1 className="font-display text-4xl leading-[1.05] font-semibold text-navy sm:text-5xl">{t("title")}</h1>
        <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">{t("body")}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/products" className={buttonVariants({ variant: "cta", size: "lg" })}>
            {t("browse")}
            {arrow}
          </Link>
          <Link href="/register" className={buttonVariants({ variant: "outline", size: "lg" })}>
            {t("openAccount")}
          </Link>
        </div>
      </DriveShaftHero>
      <VortexAccent size={10} />

      {/* Categories */}
      <section aria-labelledby="categories" className="bg-white">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <Reveal>
            <h2 id="categories" className="font-display text-3xl font-semibold text-navy sm:text-4xl">
              {t("categoriesTitle")}
            </h2>
          </Reveal>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shownCategories.map((c, i) => (
              <Reveal as="li" key={c.id} delay={Math.min(i, 5) * 0.06}>
                <HoverLift className="h-full">
                  <Link
                    href={{ pathname: "/products", query: { category: c.slug } }}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-foreground/10 transition-shadow hover:shadow-xl hover:shadow-navy/10"
                  >
                    <SitePhoto
                      image={categoryImage(c.slug)}
                      alt=""
                      rounded={false}
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="[&_img]:transition-transform [&_img]:duration-700 group-hover:[&_img]:scale-105"
                    />
                    <span className="flex flex-1 flex-col gap-2 p-6">
                      <span className="font-display text-2xl font-semibold text-navy">{c.name}</span>
                      {c.description && <span className="text-sm text-muted-foreground">{c.description}</span>}
                      <span className="mt-auto flex items-center gap-1 pt-2 text-sm font-semibold text-brand-blue">
                        {t("productCount", { count: c.productCount })}
                        <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" aria-hidden />
                      </span>
                    </span>
                  </Link>
                </HoverLift>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Featured */}
      <section aria-labelledby="featured" className="bg-paper">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="featured" className="font-display text-3xl font-semibold text-navy sm:text-4xl">
              {t("featuredTitle")}
            </h2>
            <Link href="/products" className="flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline">
              {t("viewAll")}
              <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
            </Link>
          </Reveal>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.06} className="flex">
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Quality */}
      <section aria-labelledby="quality" className="bg-white">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-20">
          <Reveal>
            <SitePhoto image={siteImage("homeQuality")} alt={t("images.quality")} sizes="(min-width: 1024px) 50vw, 100vw" />
          </Reveal>
          <Reveal delay={0.1} className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <IATFBadge className="size-16 text-navy" />
              <p className="eyebrow">{t("qualityEyebrow")}</p>
            </div>
            <h2 id="quality" className="font-display text-3xl font-semibold text-navy sm:text-4xl">
              {t("qualityTitle")}
            </h2>
            <p className="text-lg text-muted-foreground">{t("qualityBody")}</p>
            <KitContents tone="light" className="rounded-2xl bg-paper p-5" />
            <Link href="/quality" className={buttonVariants({ variant: "outline", className: "self-start" })}>
              {t("qualityLink")}
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Trade CTA: the one navy block on the page. */}
      <section aria-labelledby="trade" className="bg-white px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <Reveal className="surface-navy mx-auto grid w-full max-w-7xl overflow-hidden rounded-3xl lg:grid-cols-[1.1fr_1fr]">
          <div className="flex flex-col items-start justify-center gap-5 p-8 sm:p-12">
            <p className="eyebrow">{t("tradeEyebrow")}</p>
            <h2 id="trade" className="font-display text-3xl font-semibold sm:text-4xl">
              {t("tradeTitle")}
            </h2>
            <p className="max-w-xl text-steel-200">{t("tradeBody")}</p>
            <Link href="/register" className={buttonVariants({ variant: "cta", size: "lg" })}>
              {t("openAccount")}
              {arrow}
            </Link>
          </div>
          <SitePhoto image={siteImage("homeTrade")} alt={t("images.trade")} rounded={false} sizes="(min-width: 1024px) 45vw, 100vw" className="min-h-64 lg:h-full lg:!aspect-auto" />
        </Reveal>
      </section>
    </main>
  );
}
