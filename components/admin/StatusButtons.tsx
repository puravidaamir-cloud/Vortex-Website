"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Notice } from "@/components/auth/Notice";
import { Button } from "@/components/ui/button";
import { changeOrderStatusAction } from "@/lib/admin/orders";
import type { OrderStatus } from "@/lib/generated/prisma/enums";

/** One button per allowed next status. Cancelling asks for confirmation (it restocks items). */
export function StatusButtons({ orderId, status, next }: { orderId: string; status: OrderStatus; next: OrderStatus[] }) {
  const t = useTranslations("Admin.orders");
  const tCommon = useTranslations("Admin.common");
  const tStatus = useTranslations("Orders.statuses");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const move = (to: OrderStatus) => {
    if (to === "CANCELLED" && !window.confirm(t("cancelConfirm"))) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await changeOrderStatusAction({ orderId, from: status, to });
        if (!result.ok) setError(result.error === "stale" ? t("stale") : tCommon("error"));
      } catch {
        setError(tCommon("error"));
      }
    });
  };

  if (next.length === 0) return <p className="text-sm text-muted-foreground">{t("finalStatus")}</p>;
  return (
    <div className="flex flex-col gap-3">
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex flex-wrap gap-2">
        {next.map((to) =>
          to === "CANCELLED" ? (
            <Button key={to} type="button" variant="destructive" disabled={pending} onClick={() => move(to)}>
              {t("cancelOrder")}
            </Button>
          ) : (
            <Button key={to} type="button" variant="cta" disabled={pending} onClick={() => move(to)}>
              {t("moveTo", { status: tStatus(to) })}
            </Button>
          ),
        )}
      </div>
    </div>
  );
}
