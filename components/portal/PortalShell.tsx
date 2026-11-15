import { Suspense, type ReactNode } from "react";
import { LogOut } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Logo, VortexAccent } from "@/components/brand";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { localizedPath } from "@/i18n/paths";
import { PORTAL_LOCALE } from "@/i18n/routing";
import { signOutAction } from "@/lib/auth/actions";
import { requirePortalUser } from "@/lib/auth/session";
import type { Portal } from "@/lib/auth/routes";
import { AdminNav } from "@/components/admin/AdminNav";
import type { AdminArea } from "@/lib/admin/guard";

/**
 * Navy portal chrome. The header's user block reads the session, so it streams
 * in behind Suspense and the rest of the shell renders at once.
 */
export async function PortalShell({ portal, active, children }: { portal: Portal; active?: AdminArea | "dashboard" | "orders"; children: ReactNode }) {
  const [t, tOrders] = await Promise.all([getTranslations("Portal"), getTranslations("Orders")]);
  // Buyer portal sub-navigation. Shop and cart are on the public site, in Farsi to match.
  const accountNav = [
    { href: "/account", label: tOrders("dashboard"), key: "dashboard" },
    { href: "/account/orders", label: tOrders("orders"), key: "orders" },
    { href: localizedPath(PORTAL_LOCALE, "/products"), label: tOrders("shop"), key: "shop" },
    { href: localizedPath(PORTAL_LOCALE, "/cart"), label: t("cart"), key: "cart" },
  ];
  return (
    <>
      <header className="surface-navy">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <a href={portal === "admin" ? "/admin" : "/account"} aria-label={t(`${portal}.nav`)}>
              <Logo tone="inverse" className="h-8 w-auto" title={null} />
            </a>
            <span className="hidden border-s border-white/20 ps-4 text-sm font-medium text-steel-200 sm:inline">
              {t(`${portal}.nav`)}
            </span>
          </div>
          <Suspense fallback={<span className="text-sm text-steel-200">{t("loading")}</span>}>
            <UserMenu portal={portal} />
          </Suspense>
        </div>
        <VortexAccent size={6} />
      </header>
      {portal === "account" && (
        <nav aria-label={t("account.nav")} className="border-b bg-white">
          <ul className="mx-auto flex w-full max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8">
            {accountNav.map((item) => (
              <li key={item.key}>
                <a
                  href={item.href}
                  aria-current={item.key === active ? "page" : undefined}
                  className="block border-b-2 border-transparent px-3 py-3 text-sm font-semibold whitespace-nowrap text-navy/75 hover:text-navy aria-[current=page]:border-brand-red aria-[current=page]:text-navy"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {portal === "admin" && (
        <nav aria-label={t("admin.nav")} className="border-b bg-white">
          <Suspense fallback={<div className="h-11" aria-hidden />}>
            <AdminNav active={active as AdminArea | undefined} />
          </Suspense>
        </nav>
      )}
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </>
  );
}

async function UserMenu({ portal }: { portal: Portal }) {
  const [user, t] = await Promise.all([requirePortalUser(portal), getTranslations("Portal")]);
  return (
    <div className="flex items-center gap-3">
      <div className="hidden flex-col items-end text-end sm:flex">
        <span className="text-sm font-semibold">{user.name ?? user.email}</span>
        <span className="text-xs text-steel-200" dir="ltr">
          {user.email}
        </span>
      </div>
      <Badge variant="secondary">{t(`roles.${user.role}`)}</Badge>
      <form action={signOutAction}>
        <Button type="submit" variant="outline-inverse" size="sm">
          <LogOut className="rtl:-scale-x-100" aria-hidden />
          {t("signOut")}
        </Button>
      </form>
    </div>
  );
}
