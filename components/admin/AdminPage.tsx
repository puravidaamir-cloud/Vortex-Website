import { Suspense, type ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { Notice } from "@/components/auth/Notice";
import { PortalShell } from "@/components/portal/PortalShell";
import { canAccessArea, type AdminArea } from "@/lib/admin/guard";
import { requirePortalUser, type SessionUser } from "@/lib/auth/session";

/**
 * Wraps every admin page: Farsi portal chrome, the admin sub-nav, and a
 * permission check for `area` (employees see a notice on admin-only sections).
 * `children` is a render function so page content only runs once authorized.
 */
export function AdminPage({ area, children }: { area: AdminArea; children: (user: SessionUser) => Promise<ReactNode> }) {
  return (
    <PortalShell portal="admin" active={area}>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-white" aria-hidden />}>
        <Gate area={area}>{children}</Gate>
      </Suspense>
    </PortalShell>
  );
}

async function Gate({ area, children }: { area: AdminArea; children: (user: SessionUser) => Promise<ReactNode> }) {
  const user = await requirePortalUser("admin");
  if (!canAccessArea(user.role, area)) {
    const t = await getTranslations("Admin.common");
    return <Notice tone="error">{t("forbidden")}</Notice>;
  }
  return children(user);
}

/** Page title row with optional actions on the inline-end side. */
export function AdminHeader({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-display text-3xl font-semibold text-navy">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
