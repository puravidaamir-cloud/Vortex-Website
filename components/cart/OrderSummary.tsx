import type { ReactNode } from "react";
import { getFormatter, getTranslations } from "next-intl/server";
import type { Totals } from "@/lib/cart/pricing";

/** Subtotal / tax / shipping / total box, shared by the cart and checkout. */
export async function OrderSummary({ totals, currency, children }: { totals: Totals; currency: string; children?: ReactNode }) {
  const [t, format] = await Promise.all([getTranslations("Cart"), getFormatter()]);
  const money = (v: string) => format.number(Number(v), { style: "currency", currency });
  const row = "flex items-center justify-between gap-4 text-sm";
  return (
    <section aria-labelledby="order-summary" className="flex flex-col gap-3 rounded-xl bg-white p-5 ring-1 ring-foreground/10">
      <h2 id="order-summary" className="font-display text-xl font-semibold text-navy">
        {t("summary")}
      </h2>
      <dl className="flex flex-col gap-2">
        <div className={row}>
          <dt className="text-muted-foreground">{t("subtotal")}</dt>
          <dd>{money(totals.subtotal)}</dd>
        </div>
        <div className={row}>
          <dt className="text-muted-foreground">{t("tax")}</dt>
          <dd>{money(totals.tax)}</dd>
        </div>
        <div className={row}>
          <dt className="text-muted-foreground">{t("shipping")}</dt>
          <dd>{Number(totals.shipping) === 0 ? t("free") : money(totals.shipping)}</dd>
        </div>
        <div className={`${row} border-t pt-3 text-base font-semibold text-navy`}>
          <dt>{t("total")}</dt>
          <dd>{money(totals.total)}</dd>
        </div>
      </dl>
      {children}
    </section>
  );
}
