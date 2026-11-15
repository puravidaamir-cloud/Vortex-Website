import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ClipboardList, FileText } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { AdminHeader, AdminPage } from "@/components/admin/AdminPage";
import { ResendButton } from "@/components/admin/ResendButton";
import { StatusButtons } from "@/components/admin/StatusButtons";
import { Badge } from "@/components/ui/badge";
import { OrderStatusBadge } from "@/components/portal/OrderStatusBadge";
import { PORTAL_LOCALE } from "@/i18n/routing";
import { TRANSITIONS } from "@/lib/admin/order-status";
import { db } from "@/lib/db";
import type { AddressSnapshot } from "@/lib/validation/checkout";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.orders");
  return { title: t("title") };
}

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <AdminPage area="orders">
      {async () => {
        const { id } = await params;
        const order = await db.order.findUnique({
          where: { id },
          include: {
            user: { select: { id: true, name: true, company: true, email: true, phone: true } },
            items: { orderBy: { skuSnapshot: "asc" }, include: { product: { select: { translations: { where: { locale: PORTAL_LOCALE }, select: { name: true } } } } } },
          },
        });
        if (!order) notFound();
        const [t, tOrders, tCommon, tAudit, tStatus, format, history, notifications] = await Promise.all([
          getTranslations("Admin.orders"),
          getTranslations("Orders"),
          getTranslations("Admin.common"),
          getTranslations("Admin.audit"),
          getTranslations("Orders.statuses"),
          getFormatter(),
          db.auditLog.findMany({
            where: { entity: "Order", entityId: id },
            orderBy: { createdAt: "asc" },
            include: { actor: { select: { name: true, email: true } } },
          }),
          db.notificationLog.findMany({ where: { orderId: id }, orderBy: { createdAt: "asc" } }),
        ]);
        const money = (v: { toString(): string }) => format.number(Number(v.toString()), { style: "currency", currency: order.currency });
        const describe = (h: (typeof history)[number]) => {
          const d = h.diff && typeof h.diff === "object" && !Array.isArray(h.diff) ? h.diff : {};
          if (h.action === "order.status.update" && typeof d.from === "string" && typeof d.to === "string") {
            return t("statusChanged", { from: tStatus(d.from as never), to: tStatus(d.to as never) });
          }
          if (h.action === "order.create") return t("created");
          return tAudit.has(h.action.replace(/\./g, "_") as never) ? tAudit(h.action.replace(/\./g, "_") as never) : h.action;
        };

        return (
          <>
            <Link href="/admin/orders" className="flex items-center gap-1 self-start text-sm font-semibold text-brand-blue hover:underline">
              <ArrowRight className="size-4 ltr:rotate-180" aria-hidden />
              {tCommon("back")}
            </Link>
            <AdminHeader
              title={
                <>
                  {t("detailTitle", { number: "" })}
                  <span dir="ltr" className="font-mono">
                    {order.orderNumber}
                  </span>
                </>
              }
            >
              <OrderStatusBadge status={order.status} />
            </AdminHeader>

            <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
              <div className="flex flex-col gap-6">
                <section className="overflow-x-auto rounded-xl bg-white ring-1 ring-foreground/10" aria-label={t("lines")}>
                  <table className="w-full text-sm">
                    <thead className="bg-paper text-muted-foreground">
                      <tr>
                        <th scope="col" className="px-4 py-3 text-start font-medium">{tOrders("lines")}</th>
                        <th scope="col" className="px-4 py-3 text-start font-medium">{tOrders("sku")}</th>
                        <th scope="col" className="px-4 py-3 text-end font-medium">{tOrders("quantity")}</th>
                        <th scope="col" className="px-4 py-3 text-end font-medium">{tOrders("unitPrice")}</th>
                        <th scope="col" className="px-4 py-3 text-end font-medium">{tOrders("lineTotal")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {order.items.map((i) => (
                        <tr key={i.id}>
                          <td className="px-4 py-3 font-medium">{i.product.translations[0]?.name ?? i.nameSnapshot}</td>
                          <td className="px-4 py-3 font-mono" dir="ltr">{i.skuSnapshot}</td>
                          <td className="px-4 py-3 text-end">{format.number(i.quantity)}</td>
                          <td className="px-4 py-3 text-end">{money(i.unitPriceSnapshot)}</td>
                          <td className="px-4 py-3 text-end font-semibold">{money(i.lineTotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t">
                      {(
                        [
                          [tOrders("subtotal"), order.subtotal],
                          [tOrders("tax"), order.tax],
                          [tOrders("shipping"), order.shipping],
                        ] as const
                      ).map(([label, v]) => (
                        <tr key={label}>
                          <td colSpan={4} className="px-4 py-2 text-end text-muted-foreground">{label}</td>
                          <td className="px-4 py-2 text-end">{money(v)}</td>
                        </tr>
                      ))}
                      <tr className="text-base font-semibold text-navy">
                        <td colSpan={4} className="px-4 py-3 text-end">{tOrders("total")}</td>
                        <td className="px-4 py-3 text-end">{money(order.total)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </section>
                <div className="grid gap-4 md:grid-cols-2">
                  <AddressBlock title={tOrders("shipTo")} a={order.shippingAddress as AddressSnapshot} />
                  <AddressBlock title={tOrders("billTo")} a={order.billingAddress as AddressSnapshot} />
                </div>
                {(order.poNumber || order.notes) && (
                  <dl className="grid gap-3 rounded-xl bg-white p-5 text-sm ring-1 ring-foreground/10">
                    {order.poNumber && (
                      <div>
                        <dt className="text-muted-foreground">{tOrders("poNumber")}</dt>
                        <dd dir="auto" className="font-medium">{order.poNumber}</dd>
                      </div>
                    )}
                    {order.notes && (
                      <div>
                        <dt className="text-muted-foreground">{tOrders("notes")}</dt>
                        <dd dir="auto" className="whitespace-pre-line">{order.notes}</dd>
                      </div>
                    )}
                  </dl>
                )}
              </div>

              <aside className="flex flex-col gap-6">
                <section className="flex flex-col gap-3 rounded-xl bg-white p-5 ring-1 ring-foreground/10">
                  <h2 className="font-display text-lg font-semibold text-navy">{t("changeStatus")}</h2>
                  <StatusButtons orderId={order.id} status={order.status} next={TRANSITIONS[order.status]} />
                </section>
                <section className="flex flex-col gap-2 rounded-xl bg-white p-5 text-sm ring-1 ring-foreground/10">
                  <h2 className="font-display text-lg font-semibold text-navy">{t("documents")}</h2>
                  {/* Route handlers that open the PDF in a new tab. */}
                  <a href={`/admin/orders/${order.id}/invoice`} target="_blank" rel="noopener" className="flex items-center gap-2 font-semibold text-brand-blue hover:underline">
                    <FileText className="size-4" aria-hidden />
                    {t("invoice")}
                  </a>
                  <div className="flex gap-3 ps-6 text-xs">
                    <a href={`/admin/orders/${order.id}/invoice?lang=fa`} target="_blank" rel="noopener" className="text-brand-blue hover:underline">فارسی</a>
                    <a href={`/admin/orders/${order.id}/invoice?lang=en`} target="_blank" rel="noopener" className="text-brand-blue hover:underline">English</a>
                  </div>
                  <a href={`/admin/orders/${order.id}/order-form`} target="_blank" rel="noopener" className="flex items-center gap-2 font-semibold text-brand-blue hover:underline">
                    <ClipboardList className="size-4" aria-hidden />
                    {t("orderForm")}
                  </a>
                </section>
                <section className="flex flex-col gap-2 rounded-xl bg-white p-5 text-sm ring-1 ring-foreground/10">
                  <h2 className="font-display text-lg font-semibold text-navy">{t("notifications")}</h2>
                  {notifications.length === 0 ? (
                    <p className="text-muted-foreground">{t("noNotifications")}</p>
                  ) : (
                    <ul className="flex flex-col divide-y">
                      {notifications.map((n) => (
                        <li key={n.id} className="flex flex-col gap-1 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium">
                              {t.has(`notificationTypes.${n.type}` as never) ? t(`notificationTypes.${n.type}` as never) : n.type}
                              {n.type === "ORDER_STATUS_UPDATE" && ` (${tStatus(n.idempotencyKey.split(":")[2] as never)})`}
                            </span>
                            <Badge variant={n.status === "SENT" ? "success" : n.status === "FAILED" ? "destructive" : "warning"}>{t(`notificationStatus.${n.status}`)}</Badge>
                          </div>
                          <span dir="ltr" className="text-start text-xs text-muted-foreground">{n.recipient}</span>
                          <span className="text-xs text-muted-foreground">
                            {format.dateTime(n.sentAt ?? n.createdAt, { dateStyle: "medium", timeStyle: "short" })} · {format.number(n.attempts)}×
                          </span>
                          {n.status !== "SENT" && (
                            <>
                              {n.error && <span dir="ltr" className="text-start text-xs text-destructive">{n.error}</span>}
                              <ResendButton logId={n.id} label={t("retry")} />
                            </>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <section className="flex flex-col gap-1 rounded-xl bg-white p-5 text-sm ring-1 ring-foreground/10">
                  <h2 className="mb-1 font-display text-lg font-semibold text-navy">{t("customerInfo")}</h2>
                  <p className="font-medium">{order.user.name}</p>
                  {order.user.company && <p>{order.user.company}</p>}
                  <p dir="ltr" className="text-start">{order.user.email}</p>
                  {order.user.phone && <p dir="ltr" className="text-start">{order.user.phone}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">
                    {tOrders("placedOn", { date: format.dateTime(order.createdAt, { dateStyle: "long", timeStyle: "short" }) })}
                  </p>
                </section>
                <section className="flex flex-col gap-2 rounded-xl bg-white p-5 text-sm ring-1 ring-foreground/10">
                  <h2 className="font-display text-lg font-semibold text-navy">{t("history")}</h2>
                  {history.length === 0 ? (
                    <p className="text-muted-foreground">{t("noHistory")}</p>
                  ) : (
                    <ol className="flex flex-col gap-2 border-s-2 border-steel-200 ps-3">
                      {history.map((h) => (
                        <li key={h.id}>
                          <p className="font-medium">{describe(h)}</p>
                          <p className="text-xs text-muted-foreground">
                            {format.dateTime(h.createdAt, { dateStyle: "medium", timeStyle: "short" })}
                            {h.actor && ` · ${t("by", { name: h.actor.name ?? h.actor.email })}`}
                          </p>
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              </aside>
            </div>
          </>
        );
      }}
    </AdminPage>
  );
}

function AddressBlock({ title, a }: { title: string; a: AddressSnapshot }) {
  const region = new Intl.DisplayNames([PORTAL_LOCALE], { type: "region" });
  return (
    <section className="rounded-xl bg-white p-5 text-sm ring-1 ring-foreground/10">
      <h2 className="font-display text-lg font-semibold text-navy">{title}</h2>
      <address className="mt-2 flex flex-col gap-0.5 not-italic" dir="auto">
        <span className="font-medium">{a.fullName}</span>
        {a.company && <span>{a.company}</span>}
        <span>{a.line1}</span>
        {a.line2 && <span>{a.line2}</span>}
        <span>{[a.city, a.region, a.postalCode].filter(Boolean).join("، ")}</span>
        <span>{region.of(a.country) ?? a.country}</span>
        {a.phone && <span dir="ltr" className="text-start">{a.phone}</span>}
      </address>
    </section>
  );
}
