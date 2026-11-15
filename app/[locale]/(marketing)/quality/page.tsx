import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { IATFBadge } from "@/components/brand";
import { KitContents } from "@/components/catalog/KitContents";
import { ContentSection, PageHero } from "@/components/site/PageHero";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { alternatesFor } from "@/i18n/paths";
import { isAppLocale } from "@/i18n/routing";

export async function generateMetadata({ params }: PageProps<"/[locale]/quality">): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "Quality" });
  return { title: t("metaTitle"), description: t("metaDescription"), alternates: alternatesFor(locale, "/quality") };
}

export default async function QualityPage() {
  const t = await getTranslations("Quality");
  return (
    <main className="flex flex-1 flex-col">
      <PageHero title={t("title")} lead={t("lead")} aside={<IATFBadge className="size-36 text-steel-200" />} />
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-12 px-4 py-14 sm:px-6 lg:px-8">
        <ContentSection title={t("iatfTitle")}>
          <p>{t("iatfBody")}</p>
        </ContentSection>
        <ContentSection title={t("kitTitle")}>
          <p>{t("kitBody")}</p>
          <KitContents className="mt-2 rounded-xl bg-paper p-6 ring-1 ring-foreground/10" />
        </ContentSection>
        <ContentSection title={t("packTitle")}>
          <p>{t("packBody")}</p>
        </ContentSection>
        <Link href="/contact" className={buttonVariants({ variant: "cta", size: "lg", className: "self-start" })}>
          {t("cta")}
        </Link>
      </div>
    </main>
  );
}
