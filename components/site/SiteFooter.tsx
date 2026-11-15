import { getTranslations } from "next-intl/server";
import { Logo, VortexAccent } from "@/components/brand";
import { Link } from "@/i18n/navigation";

export async function SiteFooter() {
  const [t, tNav, tSite] = await Promise.all([getTranslations("Footer"), getTranslations("Nav"), getTranslations("Site")]);
  const linkClass = "text-sm text-steel-200 hover:text-white";
  return (
    <footer className="surface-navy">
      <VortexAccent size={6} />
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:grid-cols-2 md:grid-cols-[2fr_1fr_1fr_1fr_1fr] lg:px-8">
        <div className="flex flex-col gap-4">
          <Logo tone="inverse" className="h-9 w-auto self-start" />
          <p className="max-w-xs text-sm text-steel-200">{t("tagline")}</p>
        </div>
        <FooterColumn title={t("catalog")}>
          <Link className={linkClass} href="/products">
            {tNav("products")}
          </Link>
          <Link className={linkClass} href="/quality">
            {tNav("quality")}
          </Link>
        </FooterColumn>
        <FooterColumn title={t("company")}>
          <Link className={linkClass} href="/about">
            {tNav("about")}
          </Link>
          <Link className={linkClass} href="/contact">
            {tNav("contact")}
          </Link>
        </FooterColumn>
        <FooterColumn title={t("trade")}>
          <Link className={linkClass} href="/login">
            {t("login")}
          </Link>
          <Link className={linkClass} href="/register">
            {t("register")}
          </Link>
        </FooterColumn>
        <FooterColumn title={t("legal")}>
          <Link className={linkClass} href="/legal/terms">
            {t("terms")}
          </Link>
          <Link className={linkClass} href="/legal/privacy">
            {t("privacy")}
          </Link>
          <Link className={linkClass} href="/legal/trademarks">
            {t("trademarks")}
          </Link>
        </FooterColumn>
      </div>
      <div className="border-t border-white/10 bg-navy-900">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-4 py-4 text-xs text-steel sm:flex-row sm:justify-between sm:px-6 lg:px-8">
          {/* Latin-only string: isolate it so RTL doesn't move the trailing period. */}
          <span dir="ltr" className="self-start sm:self-auto">
            {t("rights")}
          </span>
          <span>{tSite("legal")}</span>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="eyebrow">{title}</h2>
      {children}
    </div>
  );
}
