import { Suspense, type ReactNode } from "react";
import { LogOut } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Logo, VortexAccent } from "@/components/brand";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/lib/auth/actions";
import { requirePortalUser } from "@/lib/auth/session";
import type { Portal } from "@/lib/auth/routes";

/**
 * Navy portal chrome. The header's user block reads the session, so it streams
 * in behind Suspense and the rest of the shell renders at once.
 */
export async function PortalShell({ portal, children }: { portal: Portal; children: ReactNode }) {
  const t = await getTranslations("Portal");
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
