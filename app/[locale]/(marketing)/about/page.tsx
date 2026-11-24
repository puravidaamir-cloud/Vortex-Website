import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { VortexAccent } from "@/components/brand";
import { BlurWords } from "@/components/motion/BlurWords";
import { Reveal } from "@/components/motion/Reveal";
import { ShaftStage } from "@/components/site/ShaftStage";
import { SitePhoto } from "@/components/site/SitePhoto";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { alternatesFor } from "@/i18n/paths";
import { isAppLocale } from "@/i18n/routing";
import { siteImage, type SiteImageKey } from "@/lib/images/site";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "About" });
  return { title: t("metaTitle"), description: t("metaDescription"), alternates: alternatesFor(locale, "/about") };
}

/** Text + photo rows; the photo alternates sides on wide screens. */
const ROWS = [
  { key: "supply", image: "aboutSupply" },
  { key: "trade", image: "aboutTrade" },
  { key: "brand", image: "aboutBrand" },
] as const satisfies readonly { key: string; image: SiteImageKey }[];

export default async function AboutPage() {
  const t = await getTranslations("About");
  const heroPhoto = siteImage("aboutHero");
  return (
    <main className="flex flex-1 flex-col bg-white">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 pt-14 sm:px-6 lg:px-8 lg:pt-20">
        <div className="max-w-3xl">
          <h1 className="font-display text-4xl leading-[1.02] font-semibold tracking-tight text-balance text-navy sm:text-6xl lg:text-7xl">
            <BlurWords text={t("title")} />
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">{t("lead")}</p>
        </div>
        {heroPhoto.exists ? (
          <SitePhoto image={heroPhoto} alt={t("images.hero")} priority sizes="(min-width: 1280px) 1216px, 100vw" />
        ) : (
          // No team photo yet: the assembled shaft on a navy stage (same slot shape, so nothing jumps when the photo arrives).
          <ShaftStage image={siteImage("heroShaftAssembled")} alt={t("images.hero")} className="aspect-[2400/1030] rounded-3xl" />
        )}
        <VortexAccent size={8} />
      </section>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-16 px-4 py-16 sm:px-6 lg:gap-24 lg:px-8 lg:py-24">
        {ROWS.map((row, i) => {
          const photo = siteImage(row.image);
          // With a photo: text beside it, alternating sides. Without one yet: an editorial
          // text row (heading left, body right) instead of an empty image box.
          return (
            <Reveal
              as="section"
              key={row.key}
              className={cn("grid items-center gap-8 lg:gap-16", photo.exists ? "lg:grid-cols-2" : "border-t border-navy/10 pt-10 lg:grid-cols-[1fr_1.4fr] lg:items-start lg:pt-14")}
            >
              {photo.exists && <SitePhoto image={photo} alt={t(`images.${row.key}`)} sizes="(min-width: 1024px) 50vw, 100vw" className={cn(i % 2 === 1 && "lg:order-2")} />}
              {photo.exists ? (
                <div className="flex flex-col gap-4">
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-navy sm:text-4xl">{t(`${row.key}Title`)}</h2>
                  <p className="text-lg leading-relaxed text-muted-foreground">{t(`${row.key}Body`)}</p>
                </div>
              ) : (
                <>
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-balance text-navy sm:text-5xl">
                    <BlurWords text={t(`${row.key}Title`)} trigger="view" />
                  </h2>
                  <p className="text-lg leading-relaxed text-muted-foreground sm:text-xl">{t(`${row.key}Body`)}</p>
                </>
              )}
            </Reveal>
          );
        })}
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <Link href="/products" className={buttonVariants({ variant: "cta", size: "lg" })}>
          {t("cta")}
          <ArrowRight className="rtl:-scale-x-100" aria-hidden />
        </Link>
      </div>
    </main>
  );
}
