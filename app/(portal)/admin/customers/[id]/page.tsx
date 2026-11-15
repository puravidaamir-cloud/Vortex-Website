import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { AdminHeader, AdminPage } from "@/components/admin/AdminPage";
import { CustomerActiveToggle } from "@/components/admin/CustomerActiveToggle";
import { OrderStatusBadge } from "@/components/portal/OrderStatusBadge";
import { Badge } from "@/components/ui/badge";
import { PORTAL_LOCALE } from "@/i18n/routing";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.customers");
  return { title: t("title") };
}

export default function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  return (
    <AdminPage area="customers">
      {async () => {
        const { id } = await params;
        const customer = await db.user.findFirst({
          where: { id, role: "CUSTOMER" },
          include: {
            addresses: { orderBy: { type: "asc" } },
            orders: { orderBy: { createdAt: "desc" }, take: 50, select: { id: true, orderNumber: true, status: true, total: true, currency: true, createdAt: true } },
          },
        });
        if (!customer) notFound();
        const [t, tCommon, tOrders, format] = await Promise.all([
          getTranslations("Admin.customers"),
          getTranslations("Admin.common"),
          getTranslations("Orders"),
          getFormatter(),
        ]);
        const region = new Intl.DisplayNames([PORTAL_LOCALE], { type: "region" });
        return (
          <>
            <Link href="/admin/customers" className="flex items-center gap-1 self-start text-sm font-semibold text-brand-blue hover:underline">
              <ArrowRight className="size-4 ltr:rotate-180" aria-hidden />
              {tCommon("back")}
            </Link>
            <AdminHeader title={t("detailTitle", { name: customer.name ?? customer.email })}>
              <Badge variant={customer.active ? "success" : "destructive"}>{customer.active ? t("active") : t("inactive")}</Badge>
              <CustomerActiveToggle userId={customer.id} active={customer.active} />
            </AdminHeader>
            <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
              <section className="flex flex-col gap-2 rounded-xl bg-white p-5 text-sm ring-1 ring-foreground/10">
                <p><span className="text-muted-foreground">{t("company")}: </span>{customer.company ?? "—"}</p>
                <p><span className="text-muted-foreground">{t("email")}: </span><span dir="ltr">{customer.email}</span></p>
                <p><span className="text-muted-foreground">{t("phone")}: </span><span dir="ltr">{customer.phone ?? "—"}</span></p>
                <p><span className="text-muted-foreground">{t("verified")}: </span>{customer.emailVerified ? tCommon("yes") : tCommon("no")}</p>
                <p><span className="text-muted-foreground">{t("joined")}: </span>{format.dateTime(customer.createdAt, { dateStyle: "long" })}</p>
                {customer.addresses.length > 0 && (
                  <>
                    <h2 className="mt-3 font-display text-lg font-semibold text-navy">{t("addresses")}</h2>
                    {customer.addresses.map((a) => (
                      <address key={a.id} dir="auto" className="not-italic text-muted-foreground">
                        <span className="font-medium text-foreground">{a.type === "SHIPPING" ? tOrders("shipTo") : tOrders("billTo")}: </span>
                        {[a.line1, a.line2, a.city, a.region, a.postalCode, region.of(a.country) ?? a.country].filter(Boolean).join("، ")}
                      </address>
                    ))}
                  </>
                )}
              </section>
              <section className="flex flex-col gap-3">
                <h2 className="font-display text-xl font-semibold text-navy">{t("orders")}</h2>
                {customer.orders.length === 0 ? (
                  <p className="rounded-xl bg-white p-6 text-muted-foreground ring-1 ring-foreground/10">{tOrders("empty")}</p>
                ) : (
                  <ul className="divide-y rounded-xl bg-white ring-1 ring-foreground/10">
                    {customer.orders.map((o) => (
                      <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                        <Link href={`/admin/orders/${o.id}`} dir="ltr" className="font-mono font-semibold text-brand-blue hover:underline">
                          {o.orderNumber}
                        </Link>
                        <span className="text-muted-foreground">{format.dateTime(o.createdAt, { dateStyle: "medium" })}</span>
                        <OrderStatusBadge status={o.status} />
                        <span className="font-semibold">{format.number(Number(o.total), { style: "currency", currency: o.currency })}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        );
      }}
    </AdminPage>
  );
}
