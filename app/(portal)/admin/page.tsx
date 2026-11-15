import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PortalShell } from "@/components/portal/PortalShell";
import { StatCard } from "@/components/portal/StatCard";
import { requirePortalUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Portal.admin");
  return { title: t("metaTitle") };
}

/** Admin / employee portal (Farsi-only). CRUD, pricing and the order queue come in later phases. */
export default function AdminPage() {
  return (
    <PortalShell portal="admin">
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-white" aria-hidden />}>
        <AdminDashboard />
      </Suspense>
    </PortalShell>
  );
}

const LOW_STOCK_THRESHOLD = 10;

async function AdminDashboard() {
  const user = await requirePortalUser("admin");
  const [t, tRoles, products, orders, customers, lowStock] = await Promise.all([
    getTranslations("Portal.admin"),
    getTranslations("Portal.roles"),
    db.product.count({ where: { active: true } }),
    db.order.count(),
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.product.count({ where: { active: true, stock: { lte: LOW_STOCK_THRESHOLD } } }),
  ]);
  return (
    <>
      <div>
        <h1 className="font-display text-3xl font-semibold text-navy">{t("welcome", { name: user.name ?? user.email })}</h1>
        <p className="mt-2 text-muted-foreground">
          {t("intro")} {t("role")}: <strong>{tRoles(user.role)}</strong>
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t("products")} value={products} />
        <StatCard label={t("orders")} value={orders} />
        <StatCard label={t("customers")} value={customers} />
        <StatCard label={t("lowStock")} value={lowStock} tone={lowStock > 0 ? "warning" : undefined} />
      </div>
    </>
  );
}
