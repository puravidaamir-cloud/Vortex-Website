import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ContentSection, PageHero } from "@/components/site/PageHero";
import { Link } from "@/i18n/navigation";
import { alternatesFor } from "@/i18n/paths";
import { isAppLocale, type AppLocale } from "@/i18n/routing";
import { LEGAL_DOCS, LEGAL_UPDATED, legalContent, type LegalDoc } from "@/lib/legal/content";
import { cn } from "@/lib/utils";

export async function legalMetadata(params: Promise<{ locale: string }>, doc: LegalDoc): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "Legal" });
  return { title: legalContent(locale, doc).title, description: t(`metaDescription.${doc}`), alternates: alternatesFor(locale, `/legal/${doc}`) };
}

const formatUpdated = (locale: AppLocale) =>
  new Intl.DateTimeFormat(locale === "fa" ? "fa-IR-u-ca-persian" : "en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(LEGAL_UPDATED));

/** /legal/terms, /legal/privacy, /legal/trademarks: navy hero, links between the three, numbered sections. */
export async function LegalPage({ doc }: { doc: LegalDoc }) {
  const locale = (await getLocale()) as AppLocale;
  const [t, tFooter] = await Promise.all([getTranslations("Legal"), getTranslations("Footer")]);
  const content = legalContent(locale, doc);
  return (
    <main className="flex flex-1 flex-col">
      <PageHero title={content.title} lead={content.lead} />
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[14rem_1fr] lg:px-8">
        <nav aria-label={t("nav")} className="flex flex-row flex-wrap gap-2 lg:flex-col">
          {LEGAL_DOCS.map((d) => (
            <Link
              key={d}
              href={`/legal/${d}`}
              aria-current={d === doc ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                d === doc ? "bg-navy text-white" : "text-navy hover:bg-steel-200/60",
              )}
            >
              {tFooter(d)}
            </Link>
          ))}
        </nav>
        <article className="flex max-w-3xl flex-col gap-8">
          <p className="text-sm text-muted-foreground">{t("updated", { date: formatUpdated(locale) })}</p>
          {content.sections.map((s, i) => (
            <ContentSection key={s.title} title={`${(i + 1).toLocaleString(locale === "fa" ? "fa-IR" : "en")}. ${s.title}`}>
              {s.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </ContentSection>
          ))}
        </article>
      </div>
    </main>
  );
}
