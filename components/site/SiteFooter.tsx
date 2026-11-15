import { getTranslations } from "next-intl/server";

export async function SiteFooter() {
  const t = await getTranslations("Site");
  return <footer className="bg-navy-900 px-4 py-4 text-center text-xs text-steel">{t("legal")}</footer>;
}
