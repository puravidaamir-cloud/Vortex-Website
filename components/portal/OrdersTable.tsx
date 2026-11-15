import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { OrderStatusBadge } from "@/components/portal/OrderStatusBadge";
import type { OrderSummaryRow } from "@/lib/orders/queries";

/** Buyer's order list (portal, Farsi). Dates use the locale calendar (Solar Hijri in fa). */
export async function OrdersTable({ orders }: { orders: OrderSummaryRow[] }) {
  const [t, format] = await Promise.all([getTranslations("Orders"), getFormatter()]);
  return (
    <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-foreground/10">
      <table className="w-full text-sm">
        <thead className="bg-paper text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 text-start font-medium">{t("number")}</th>
            <th scope="col" className="px-4 py-3 text-start font-medium">{t("date")}</th>
            <th scope="col" className="px-4 py-3 text-start font-medium">{t("status")}</th>
            <th scope="col" className="px-4 py-3 text-start font-medium">{t("items")}</th>
            <th scope="col" className="px-4 py-3 text-end font-medium">{t("total")}</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {orders.map((o) => (
            <tr key={o.id} className="hover:bg-paper/60">
              <td className="px-4 py-3">
                <Link href={`/account/orders/${o.id}`} dir="ltr" className="font-mono font-semibold text-brand-blue hover:underline">
                  {o.orderNumber}
                </Link>
              </td>
              <td className="px-4 py-3">{format.dateTime(o.createdAt, { dateStyle: "medium" })}</td>
              <td className="px-4 py-3">
                <OrderStatusBadge status={o.status} />
              </td>
              <td className="px-4 py-3">{t("itemCount", { count: o.itemCount })}</td>
              <td className="px-4 py-3 text-end font-semibold text-navy">{format.number(Number(o.total), { style: "currency", currency: o.currency })}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
