import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand";
import { LanguageSwitcher, LanguageSwitcherFallback } from "@/components/site/LanguageSwitcher";
import { MobileMenu, NavLinks, type NavItem } from "@/components/site/NavLinks";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { homeForRole } from "@/lib/auth/routes";
import { getSessionUser } from "@/lib/auth/session";

export async function SiteHeader() {
  const [t, tNav] = await Promise.all([getTranslations("Site"), getTranslations("Nav")]);
  const items: NavItem[] = [
    { href: "/products", label: tNav("products") },
    { href: "/quality", label: tNav("quality") },
    { href: "/about", label: tNav("about") },
    { href: "/contact", label: tNav("contact") },
  ];
  return (
    <header className="relative z-30 border-b bg-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        {t("skipToContent")}
      </a>
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" aria-label={t("home")} className="shrink-0">
            <Logo className="h-8 w-auto" title={null} />
          </Link>
          <NavLinks items={items} label={tNav("main")} />
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <Suspense fallback={<LanguageSwitcherFallback />}>
            <LanguageSwitcher />
          </Suspense>
          <div className="hidden sm:block">
            <Suspense fallback={<span className="block h-9 w-28" aria-hidden />}>
              <AccountLink label={t("login")} />
            </Suspense>
          </div>
          <MobileMenu items={items} label={tNav("main")} openLabel={tNav("openMenu")} closeLabel={tNav("closeMenu")}>
            <Suspense fallback={null}>
              <AccountLink label={t("login")} />
            </Suspense>
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}

/** Reads the session, so it streams in behind the Suspense boundary above. */
async function AccountLink({ label }: { label: string }) {
  const user = await getSessionUser();
  if (user) {
    // Portal routes are outside the [locale] tree: plain <a>, full navigation.
    return (
      <a href={homeForRole(user.role)} className={buttonVariants({ variant: "outline", size: "sm" })}>
        {user.name ?? user.email}
      </a>
    );
  }
  return (
    <Link href="/login" className={buttonVariants({ variant: "default", size: "sm" })}>
      {label}
    </Link>
  );
}
