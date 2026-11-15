import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PortalShell } from "@/components/portal/PortalShell";
import { StatCard } from "@/components/portal/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requirePortalUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Portal.account");
  return { title: t("metaTitle") };
}

/** Buyer portal (Farsi-only). Full dashboard arrives with ordering in Phase 4. */
export default function AccountPage() {
  return (
    <PortalShell portal="account">
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-white" aria-hidden />}>
        <AccountDashboard />
      </Suspense>
    </PortalShell>
  );
}

async function AccountDashboard() {
  const sessionUser = await requirePortalUser("account");
  const [t, user, orderCount] = await Promise.all([
    getTranslations("Portal.account"),
    db.user.findUnique({ where: { id: sessionUser.id }, select: { name: true, email: true, company: true } }),
    db.order.count({ where: { userId: sessionUser.id } }),
  ]);
  return (
    <>
      <div>
        <h1 className="font-display text-3xl font-semibold text-navy">{t("welcome", { name: user?.name ?? sessionUser.email })}</h1>
        <p className="mt-2 text-muted-foreground">{t("intro")}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <StatCard label={t("orders")} value={orderCount} hint={orderCount === 0 ? t("ordersEmpty") : undefined} />
        <Card>
          <CardHeader>
            <CardTitle>{t("profile")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            <p>
              <span className="text-muted-foreground">{t("company")}: </span>
              {user?.company ?? "—"}
            </p>
            <p>
              <span className="text-muted-foreground">{t("email")}: </span>
              <span dir="ltr">{user?.email}</span>
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
