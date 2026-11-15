import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, FileDown, RotateCcw } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { OrderStatusBadge } from "@/components/portal/OrderStatusBadge";
import { PortalShell } from "@/components/portal/PortalShell";
import { Button, buttonVariants } from "@/components/ui/button";
import { localizedPath } from "@/i18n/paths";
import { PORTAL_LOCALE } from "@/i18n/routing";
import { requirePortalUser } from "@/lib/auth/session";
import { reorderAction } from "@/lib/cart/actions";
import { getOrderForUser } from "@/lib/orders/queries";
import type { AddressSnapshot } from "@/lib/validation/checkout";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Orders");
  return { title: t("title") };
}

export default function OrderDetailPage({ params }: PageProps<"/account/orders/[id]">) {
  return (
    <PortalShell portal="account" active="orders">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-white" aria-hidden />}>
        <OrderDetail params={params} />
      </Suspense>
    </PortalShell>
  );
}

async function OrderDetail({ params }: Pick<PageProps<"/account/orders/[id]">, "params">) {
  const [{ id }, user] = await Promise.all([params, requirePortalUser("account")]);
  const order = await getOrderForUser(user.id, id, PORTAL_LOCALE);
  if (!order) notFound();
  const [t, format] = await Promise.all([getTranslations("Orders"), getFormatter()]);
  const money = (v: string) => format.number(Number(v), { style: "currency", currency: order.currency });
  const reorder = reorderAction.bind(null, order.id);

  return (
    <>
      <Link href="/account/orders" className="flex items-center gap-1 self-start text-sm font-semibold text-brand-blue hover:underline">
        <ArrowRight className="size-4 ltr:rotate-180" aria-hidden />
        {t("back")}
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-navy">
            {t("detailTitle", { number: "" })}
            <span dir="ltr" className="font-mono">
              {order.orderNumber}
            </span>
          </h1>
          <p className="mt-1 flex items-center gap-3 text-sm text-muted-foreground">
            {t("placedOn", { date: format.dateTime(order.createdAt, { dateStyle: "long", timeStyle: "short" }) })}
            <OrderStatusBadge status={order.status} />
          </p>
        </div>
        <form action={reorder}>
          <Button type="submit" variant="cta">
            <RotateCcw aria-hidden />
            {t("reorder")}
          </Button>
        </form>
      </div>

      <section aria-labelledby="order-lines" className="overflow-x-auto rounded-xl bg-white ring-1 ring-foreground/10">
        <h2 id="order-lines" className="sr-only">
          {t("lines")}
        </h2>
        <table className="w-full text-sm">
          <thead className="bg-paper text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 text-start font-medium">{t("lines")}</th>
              <th scope="col" className="px-4 py-3 text-start font-medium">{t("sku")}</th>
              <th scope="col" className="px-4 py-3 text-end font-medium">{t("quantity")}</th>
              <th scope="col" className="px-4 py-3 text-end font-medium">{t("unitPrice")}</th>
              <th scope="col" className="px-4 py-3 text-end font-medium">{t("lineTotal")}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {order.items.map((i) => (
              <tr key={i.id}>
                <td className="px-4 py-3 font-medium text-navy">
                  {i.slug ? (
                    <a href={localizedPath(PORTAL_LOCALE, `/products/${i.slug}`)} className="hover:underline">
                      {i.name}
                    </a>
                  ) : (
                    i.name
                  )}
                </td>
                <td className="px-4 py-3 font-mono" dir="ltr">
                  {i.sku}
                </td>
                <td className="px-4 py-3 text-end">{format.number(i.quantity)}</td>
                <td className="px-4 py-3 text-end">{money(i.unitPrice)}</td>
                <td className="px-4 py-3 text-end font-semibold text-navy">{money(i.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t text-sm">
            {(
              [
                [t("subtotal"), order.subtotal],
                [t("tax"), order.tax],
                [t("shipping"), order.shipping],
              ] as const
            ).map(([label, v]) => (
              <tr key={label}>
                <td colSpan={4} className="px-4 py-2 text-end text-muted-foreground">
                  {label}
                </td>
                <td className="px-4 py-2 text-end">{money(v)}</td>
              </tr>
            ))}
            <tr className="text-base font-semibold text-navy">
              <td colSpan={4} className="px-4 py-3 text-end">
                {t("total")}
              </td>
              <td className="px-4 py-3 text-end">{money(order.total)}</td>
            </tr>
          </tfoot>
        </table>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <AddressCard title={t("shipTo")} address={order.shippingAddress} />
        <AddressCard title={t("billTo")} address={order.billingAddress} />
      </div>

      {(order.poNumber || order.notes) && (
        <dl className="grid gap-3 rounded-xl bg-white p-5 text-sm ring-1 ring-foreground/10">
          {order.poNumber && (
            <div>
              <dt className="text-muted-foreground">{t("poNumber")}</dt>
              <dd dir="auto" className="font-medium">
                {order.poNumber}
              </dd>
            </div>
          )}
          {order.notes && (
            <div>
              <dt className="text-muted-foreground">{t("notes")}</dt>
              <dd dir="auto" className="whitespace-pre-line">
                {order.notes}
              </dd>
            </div>
          )}
        </dl>
      )}
      {/* Route handler download (PDF), not a page. */}
      <a href={`/account/orders/${order.id}/invoice`} download className={buttonVariants({ variant: "outline", className: "self-start" })}>
        <FileDown aria-hidden />
        {t("downloadInvoice")}
      </a>
    </>
  );
}

async function AddressCard({ title, address: a }: { title: string; address: AddressSnapshot }) {
  const regionNames = new Intl.DisplayNames([PORTAL_LOCALE], { type: "region" });
  return (
    <section className="rounded-xl bg-white p-5 text-sm ring-1 ring-foreground/10">
      <h2 className="font-display text-lg font-semibold text-navy">{title}</h2>
      <address className="mt-2 flex flex-col gap-0.5 not-italic" dir="auto">
        <span className="font-medium">{a.fullName}</span>
        {a.company && <span>{a.company}</span>}
        <span>{a.line1}</span>
        {a.line2 && <span>{a.line2}</span>}
        <span>{[a.city, a.region, a.postalCode].filter(Boolean).join("، ")}</span>
        <span>{regionNames.of(a.country) ?? a.country}</span>
        {a.phone && <span dir="ltr" className="text-start">{a.phone}</span>}
      </address>
    </section>
  );
}
