import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { AdminHeader, AdminPage } from "@/components/admin/AdminPage";
import { OrderStatusBadge } from "@/components/portal/OrderStatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/db";
import { OrderStatus } from "@/lib/generated/prisma/enums";
import type { Prisma } from "@/lib/generated/prisma/client";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.orders");
  return { title: t("title") };
}

const STATUSES = Object.values(OrderStatus);

/** Order queue (brief §8): filter by status, search by number or customer email. */
export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <AdminPage area="orders">
      {async () => {
        const sp = await searchParams;
        const status = STATUSES.find((s) => s === sp.status);
        const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
        const where: Prisma.OrderWhereInput = {
          ...(status ? { status } : {}),
          ...(q
            ? { OR: [{ orderNumber: { contains: q, mode: "insensitive" } }, { user: { email: { contains: q, mode: "insensitive" } } }] }
            : {}),
        };
        const [t, tCommon, tStatus, format, orders, counts] = await Promise.all([
          getTranslations("Admin.orders"),
          getTranslations("Admin.common"),
          getTranslations("Orders.statuses"),
          getFormatter(),
          db.order.findMany({
            where,
            orderBy: { createdAt: "desc" },
            take: 100,
            select: { id: true, orderNumber: true, status: true, total: true, currency: true, createdAt: true, user: { select: { name: true, company: true, email: true } } },
          }),
          db.order.groupBy({ by: ["status"], _count: true }),
        ]);
        const countOf = (s?: OrderStatus) => (s ? (counts.find((c) => c.status === s)?._count ?? 0) : counts.reduce((n, c) => n + c._count, 0));
        const tab = (s?: OrderStatus) => {
          const params = new URLSearchParams();
          if (s) params.set("status", s);
          if (q) params.set("q", q);
          const qs = params.toString();
          return `/admin/orders${qs ? `?${qs}` : ""}`;
        };

        return (
          <>
            <AdminHeader title={t("title")}>
              <form method="get" action="/admin/orders" role="search" className="flex gap-2">
                {status && <input type="hidden" name="status" value={status} />}
                <Input name="q" type="search" defaultValue={q} placeholder={t("searchPlaceholder")} aria-label={tCommon("search")} className="h-9 w-64 bg-white" />
                <button type="submit" className={buttonVariants({ variant: "default", size: "sm" })}>
                  {tCommon("search")}
                </button>
              </form>
            </AdminHeader>
            <nav aria-label={t("status")} className="flex flex-wrap gap-2">
              {[undefined, ...STATUSES].map((s) => (
                <Link
                  key={s ?? "all"}
                  href={tab(s)}
                  aria-current={s === status ? "page" : undefined}
                  className={cn(
                    "rounded-full border bg-white px-3 py-1 text-sm font-medium text-navy/80 hover:border-navy",
                    s === status && "border-navy bg-navy text-white hover:text-white",
                  )}
                >
                  {s ? tStatus(s) : tCommon("all")} <span className="opacity-70">({format.number(countOf(s))})</span>
                </Link>
              ))}
            </nav>
            {orders.length === 0 ? (
              <p className="rounded-xl bg-white p-6 text-muted-foreground ring-1 ring-foreground/10">{t("empty")}</p>
            ) : (
              <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-foreground/10">
                <table className="w-full text-sm">
                  <thead className="bg-paper text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-3 text-start font-medium">{t("number")}</th>
                      <th scope="col" className="px-4 py-3 text-start font-medium">{t("customer")}</th>
                      <th scope="col" className="px-4 py-3 text-start font-medium">{t("date")}</th>
                      <th scope="col" className="px-4 py-3 text-start font-medium">{t("status")}</th>
                      <th scope="col" className="px-4 py-3 text-end font-medium">{t("total")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {orders.map((o) => (
                      <tr key={o.id} className="hover:bg-paper/60">
                        <td className="px-4 py-3">
                          <Link href={`/admin/orders/${o.id}`} dir="ltr" className="font-mono font-semibold text-brand-blue hover:underline">
                            {o.orderNumber}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{o.user.company ?? o.user.name}</div>
                          <div dir="ltr" className="text-start text-xs text-muted-foreground">
                            {o.user.email}
                          </div>
                        </td>
                        <td className="px-4 py-3">{format.dateTime(o.createdAt, { dateStyle: "medium", timeStyle: "short" })}</td>
                        <td className="px-4 py-3">
                          <OrderStatusBadge status={o.status} />
                        </td>
                        <td className="px-4 py-3 text-end font-semibold text-navy">{format.number(Number(o.total), { style: "currency", currency: o.currency })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        );
      }}
    </AdminPage>
  );
}
