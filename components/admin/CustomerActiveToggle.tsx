"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { setCustomerActiveAction } from "@/lib/admin/customers";

export function CustomerActiveToggle({ userId, active }: { userId: string; active: boolean }) {
  const t = useTranslations("Admin.customers");
  const [pending, startTransition] = useTransition();
  const toggle = () => {
    if (active && !window.confirm(t("deactivateConfirm"))) return;
    startTransition(async () => {
      await setCustomerActiveAction({ userId, active: !active });
    });
  };
  return (
    <Button type="button" variant={active ? "destructive" : "cta"} disabled={pending} onClick={toggle}>
      {active ? t("deactivate") : t("reactivate")}
    </Button>
  );
}
