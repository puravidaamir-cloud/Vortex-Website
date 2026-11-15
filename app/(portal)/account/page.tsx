import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { OrdersTable } from "@/components/portal/OrdersTable";
import { PortalShell } from "@/components/portal/PortalShell";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { localizedPath } from "@/i18n/paths";
import { PORTAL_LOCALE } from "@/i18n/routing";
import { requirePortalUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { listOrders } from "@/lib/orders/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Portal.account");
  return { title: t("metaTitle") };
}

/** Buyer portal dashboard (Farsi-only). */
export default function AccountPage() {
  return (
    <PortalShell portal="account" active="dashboard">
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-white" aria-hidden />}>
        <AccountDashboard />
      </Suspense>
    </PortalShell>
  );
}

async function AccountDashboard() {
  const sessionUser = await requirePortalUser("account");
  const [t, tOrders, user, recent] = await Promise.all([
    getTranslations("Portal.account"),
    getTranslations("Orders"),
    db.user.findUnique({ where: { id: sessionUser.id }, select: { name: true, email: true, company: true } }),
    listOrders(sessionUser.id, 5),
  ]);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-navy">{t("welcome", { name: user?.name ?? sessionUser.email })}</h1>
          <p className="mt-2 text-muted-foreground">{t("intro")}</p>
        </div>
        <a href={localizedPath(PORTAL_LOCALE, "/products")} className={buttonVariants({ variant: "cta" })}>
          {tOrders("shop")}
        </a>
      </div>

      <section aria-labelledby="recent-orders" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <h2 id="recent-orders" className="font-display text-2xl font-semibold text-navy">
            {tOrders("recent")}
          </h2>
          {recent.length > 0 && (
            <Link href="/account/orders" className="text-sm font-semibold text-brand-blue hover:underline">
              {tOrders("viewAll")}
            </Link>
          )}
        </div>
        {recent.length > 0 ? (
          <OrdersTable orders={recent} />
        ) : (
          <p className="rounded-xl bg-white p-6 text-muted-foreground ring-1 ring-foreground/10">{t("ordersEmpty")}</p>
        )}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>{t("profile")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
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
    </>
  );
}
