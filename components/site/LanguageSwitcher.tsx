"use client";

import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const itemClass =
  "rounded-sm px-2 py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=true]:bg-secondary aria-[current=true]:text-foreground";

/**
 * Public-site language switcher. Keeps the current path and query string
 * (so a reset-password link survives a language switch). Never rendered in the portal.
 */
export function LanguageSwitcher() {
  const t = useTranslations("LanguageSwitcher");
  const locale = useLocale();
  const pathname = usePathname();
  const query = Object.fromEntries(useSearchParams().entries());

  return (
    <nav aria-label={t("label")} className="flex items-center gap-1">
      {routing.locales.map((l) => (
        <Link
          key={l}
          href={{ pathname, query }}
          locale={l}
          lang={l}
          hrefLang={l}
          aria-current={l === locale}
          className={cn(itemClass, l === "fa" && "font-[family-name:var(--font-vazirmatn)]")}
        >
          {t(l)}
        </Link>
      ))}
    </nav>
  );
}

/** Static fallback while search params resolve (same layout, no query preservation). */
export function LanguageSwitcherFallback() {
  return (
    <span className="flex items-center gap-1" aria-hidden>
      <span className={itemClass}>English</span>
      <span className={cn(itemClass, "font-[family-name:var(--font-vazirmatn)]")}>فارسی</span>
    </span>
  );
}
