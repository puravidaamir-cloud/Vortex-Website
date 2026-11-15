import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { OrdersTable } from "@/components/portal/OrdersTable";
import { PortalShell } from "@/components/portal/PortalShell";
import { requirePortalUser } from "@/lib/auth/session";
import { listOrders } from "@/lib/orders/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Orders");
  return { title: t("title") };
}

export default function OrdersPage() {
  return (
    <PortalShell portal="account" active="orders">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-white" aria-hidden />}>
        <Orders />
      </Suspense>
    </PortalShell>
  );
}

async function Orders() {
  const user = await requirePortalUser("account");
  const [t, orders] = await Promise.all([getTranslations("Orders"), listOrders(user.id)]);
  return (
    <>
      <h1 className="font-display text-3xl font-semibold text-navy">{t("title")}</h1>
      {orders.length > 0 ? (
        <OrdersTable orders={orders} />
      ) : (
        <p className="rounded-xl bg-white p-6 text-muted-foreground ring-1 ring-foreground/10">{t("empty")}</p>
      )}
    </>
  );
}
