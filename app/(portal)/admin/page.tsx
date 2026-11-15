import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { AdminHeader, AdminPage } from "@/components/admin/AdminPage";
import { OrderStatusBadge } from "@/components/portal/OrderStatusBadge";
import { StatCard } from "@/components/portal/StatCard";
import { buttonVariants } from "@/components/ui/button";
import { LOW_STOCK_THRESHOLD } from "@/lib/catalog/queries";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Portal.admin");
  return { title: t("metaTitle") };
}

/** Admin dashboard (brief §3: KPIs for orders, revenue, low stock). Farsi-only. */
export default function AdminDashboardPage() {
  return (
    <AdminPage area="dashboard">
      {async (user) => {
        const now = new Date();
        const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
        const [t, tPortal, format, pending, monthOrders, revenue, activeProducts, lowStock, unpriced, lowest, recent] = await Promise.all([
          getTranslations("Admin.dashboard"),
          getTranslations("Portal.admin"),
          getFormatter(),
          db.order.count({ where: { status: "PENDING" } }),
          db.order.count({ where: { createdAt: { gte: monthStart } } }),
          db.order.groupBy({ by: ["currency"], where: { createdAt: { gte: monthStart }, status: { not: "CANCELLED" } }, _sum: { total: true } }),
          db.product.count({ where: { active: true } }),
          db.product.count({ where: { active: true, stock: { lte: LOW_STOCK_THRESHOLD } } }),
          db.product.count({ where: { active: true, price: null } }),
          db.product.findMany({
            where: { active: true },
            orderBy: { stock: "asc" },
            take: 6,
            select: { id: true, sku: true, stock: true, translations: { where: { locale: "fa" }, select: { name: true } }, name: true },
          }),
          db.order.findMany({
            orderBy: { createdAt: "desc" },
            take: 6,
            select: { id: true, orderNumber: true, status: true, total: true, currency: true, createdAt: true, user: { select: { name: true, company: true } } },
          }),
        ]);
        const revenueText =
          revenue.length === 0
            ? format.number(0)
            : revenue.map((r) => format.number(Number(r._sum.total ?? 0), { style: "currency", currency: r.currency })).join(" + ");

        return (
          <>
            <AdminHeader title={tPortal("welcome", { name: user.name ?? user.email })} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label={t("pending")} value={pending} tone={pending > 0 ? "warning" : undefined} />
              <StatCard label={t("monthOrders")} value={monthOrders} />
              <div className="rounded-xl bg-white p-4 ring-1 ring-foreground/10">
                <p className="text-sm font-medium text-muted-foreground">{t("monthRevenue")}</p>
                <p className="mt-2 font-display text-2xl font-semibold text-navy">{revenueText}</p>
              </div>
              <StatCard label={t("activeProducts")} value={activeProducts} />
            </div>

            {unpriced > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
                <p className="flex items-center gap-2 text-sm">
                  <AlertTriangle className="size-4 shrink-0" aria-hidden />
                  <strong>
                    {t("unpriced")}: {format.number(unpriced)}
                  </strong>
                  <span>{t("unpricedHint")}</span>
                </p>
                <Link href="/admin/pricing" className={buttonVariants({ variant: "default", size: "sm" })}>
                  {t("setPrices")}
                </Link>
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
              <section aria-labelledby="recent-orders" className="flex flex-col gap-3">
                <h2 id="recent-orders" className="font-display text-xl font-semibold text-navy">
                  {t("recentOrders")}
                </h2>
                {recent.length === 0 ? (
                  <p className="rounded-xl bg-white p-6 text-muted-foreground ring-1 ring-foreground/10">{t("noOrders")}</p>
                ) : (
                  <ul className="divide-y rounded-xl bg-white ring-1 ring-foreground/10">
                    {recent.map((o) => (
                      <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                        <div>
                          <Link href={`/admin/orders/${o.id}`} dir="ltr" className="font-mono font-semibold text-brand-blue hover:underline">
                            {o.orderNumber}
                          </Link>
                          <p className="text-muted-foreground">
                            {o.user.company ?? o.user.name} · {format.dateTime(o.createdAt, { dateStyle: "medium" })}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <OrderStatusBadge status={o.status} />
                          <span className="font-semibold text-navy">{format.number(Number(o.total), { style: "currency", currency: o.currency })}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <section aria-labelledby="low-stock" className="flex flex-col gap-3">
                <h2 id="low-stock" className="font-display text-xl font-semibold text-navy">
                  {t("lowStockList")} <span className="text-sm font-normal text-muted-foreground">({t("lowStock")}: {format.number(lowStock)})</span>
                </h2>
                <ul className="divide-y rounded-xl bg-white ring-1 ring-foreground/10">
                  {lowest.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                      <Link href={`/admin/products/${p.id}`} className="min-w-0 truncate hover:underline">
                        {p.translations[0]?.name ?? p.name}
                      </Link>
                      <span className={p.stock <= LOW_STOCK_THRESHOLD ? "font-semibold text-brand-red-600" : "text-muted-foreground"}>
                        {format.number(p.stock)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </>
        );
      }}
    </AdminPage>
  );
}
