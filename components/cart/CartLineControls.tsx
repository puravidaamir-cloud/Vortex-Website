"use client";

import { useState, useTransition } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { setCartQuantityAction } from "@/lib/cart/actions";

/** Quantity stepper + remove for one account-cart line. The server re-renders the cart afterwards. */
export function CartLineControls({ productId, name, quantity }: { productId: string; name: string; quantity: number }) {
  const t = useTranslations("Cart");
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState(String(quantity));
  const [synced, setSynced] = useState(quantity);

  // The server value changed (e.g. another tab): adopt it.
  if (synced !== quantity) {
    setSynced(quantity);
    setDraft(String(quantity));
  }

  const commit = (next: number) =>
    startTransition(async () => {
      await setCartQuantityAction({ productId, quantity: Math.max(0, Math.min(9999, next)) });
    });

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center rounded-lg border border-input bg-white" aria-busy={pending}>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t("decrease")} disabled={pending || quantity <= 1} onClick={() => commit(quantity - 1)}>
          <Minus aria-hidden />
        </Button>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={9999}
          aria-label={t("quantityFor", { name })}
          value={draft}
          disabled={pending}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            const n = Math.floor(Number(draft));
            if (Number.isFinite(n) && n >= 1 && n !== quantity) commit(n);
            else setDraft(String(quantity));
          }}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          className="h-8 w-14 bg-transparent text-center text-sm outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t("increase")} disabled={pending || quantity >= 9999} onClick={() => commit(quantity + 1)}>
          <Plus aria-hidden />
        </Button>
      </div>
      <Button type="button" variant="ghost" size="icon-sm" aria-label={`${t("remove")}: ${name}`} disabled={pending} onClick={() => commit(0)}>
        <Trash2 className="text-destructive" aria-hidden />
      </Button>
    </div>
  );
}
