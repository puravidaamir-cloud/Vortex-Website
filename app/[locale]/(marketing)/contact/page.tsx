import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ContactForm } from "@/components/contact/ContactForm";
import { PageHero } from "@/components/site/PageHero";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { alternatesFor } from "@/i18n/paths";
import { isAppLocale } from "@/i18n/routing";
import { getCompanyInfo } from "@/lib/settings";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "Contact" });
  return { title: t("metaTitle"), description: t("metaDescription"), alternates: alternatesFor(locale, "/contact") };
}

export default async function ContactPage() {
  const [t, company] = await Promise.all([getTranslations("Contact"), getCompanyInfo()]);
  return (
    <main className="flex flex-1 flex-col bg-paper">
      <PageHero title={t("title")} lead={t("lead")} />
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[2fr_1fr] lg:px-8 lg:py-20">
        <ContactForm />
        <aside className="flex flex-col gap-6">
          <div className="rounded-3xl bg-white p-7 shadow-[0_20px_50px_-30px_rgba(11,37,69,0.35)] ring-1 ring-foreground/10">
            <h2 className="font-display text-xl font-semibold text-navy">{t("companyTitle")}</h2>
            {/* Company details come from the admin settings (Phase 5); blank values are hidden. */}
            <address className="mt-3 flex flex-col gap-1 text-sm not-italic text-muted-foreground">
              {company.address && <p className="whitespace-pre-line">{company.address}</p>}
              {company.email && (
                <p dir="ltr" className="text-start">
                  <a className="text-brand-blue hover:underline" href={`mailto:${company.email}`}>
                    {company.email}
                  </a>
                </p>
              )}
              {company.whatsapp && (
                <p>
                  <a className="font-semibold text-brand-blue hover:underline" href={`https://wa.me/${company.whatsapp}`} target="_blank" rel="noopener noreferrer">
                    {t("whatsapp")}
                  </a>
                </p>
              )}
              {company.phone && (
                <p dir="ltr" className="text-start">
                  <a className="text-brand-blue hover:underline" href={`tel:${company.phone.replace(/\s+/g, "")}`}>
                    {company.phone}
                  </a>
                </p>
              )}
            </address>
          </div>
          <div className="rounded-3xl bg-white p-7 shadow-[0_20px_50px_-30px_rgba(11,37,69,0.35)] ring-1 ring-foreground/10">
            <h2 className="font-display text-xl font-semibold text-navy">{t("tradeTitle")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{t("tradeBody")}</p>
            <Link href="/login" className={buttonVariants({ variant: "default", className: "mt-4" })}>
              {t("tradeTitle")}
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
