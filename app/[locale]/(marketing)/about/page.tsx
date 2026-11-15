import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ContentSection, PageHero } from "@/components/site/PageHero";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { alternatesFor } from "@/i18n/paths";
import { isAppLocale } from "@/i18n/routing";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "About" });
  return { title: t("metaTitle"), description: t("metaDescription"), alternates: alternatesFor(locale, "/about") };
}

export default async function AboutPage() {
  const t = await getTranslations("About");
  return (
    <main className="flex flex-1 flex-col">
      <PageHero title={t("title")} lead={t("lead")} />
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3 lg:px-8">
        <ContentSection title={t("supplyTitle")}>
          <p>{t("supplyBody")}</p>
        </ContentSection>
        <ContentSection title={t("tradeTitle")}>
          <p>{t("tradeBody")}</p>
        </ContentSection>
        <ContentSection title={t("brandTitle")}>
          <p>{t("brandBody")}</p>
        </ContentSection>
      </div>
      <div className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <Link href="/products" className={buttonVariants({ variant: "cta", size: "lg" })}>
          {t("cta")}
        </Link>
      </div>
    </main>
  );
}
