"use client";

import { useId, useState, useTransition } from "react";
import { CircleCheck, ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "@/i18n/navigation";
import { addToCartAction } from "@/lib/cart/actions";
import { addGuestItem } from "@/lib/cart/guest";

/**
 * Quantity + "Add to order". Signed-in buyers write to their account cart.
 * Guests save to this browser and merge into the account at sign-in.
 */
export function AddToCart({ productId, mode, disabled = false }: { productId: string; mode: "account" | "guest"; disabled?: boolean }) {
  const t = useTranslations("AddToCart");
  const qtyId = useId();
  const [quantity, setQuantity] = useState(1);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "added" | "saved" | "unavailable" | "unknown">("idle");

  const add = () => {
    const qty = Number.isInteger(quantity) && quantity > 0 ? Math.min(quantity, 9999) : 1;
    if (mode === "guest") {
      addGuestItem(productId, qty);
      setStatus("saved");
      return;
    }
    startTransition(async () => {
      try {
        const result = await addToCartAction({ productId, quantity: qty });
        setStatus(result.ok ? "added" : result.error === "unavailable" ? "unavailable" : "unknown");
      } catch {
        setStatus("unknown");
      }
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-end gap-3">
        <div className="flex w-24 flex-col gap-1.5">
          <Label htmlFor={qtyId}>{t("quantity")}</Label>
          <Input
            id={qtyId}
            type="number"
            inputMode="numeric"
            min={1}
            max={9999}
            value={quantity}
            disabled={disabled}
            onChange={(e) => setQuantity(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
            className="h-12 bg-white text-center"
          />
        </div>
        <Button type="button" variant="cta" size="lg" className="flex-1" onClick={add} disabled={disabled || pending}>
          <ShoppingCart aria-hidden />
          {t("add")}
        </Button>
      </div>
      <div aria-live="polite" className="min-h-5 text-sm">
        {status === "added" && (
          <p className="flex items-center gap-1.5 text-emerald-800">
            <CircleCheck className="size-4" aria-hidden />
            {t("added")}{" "}
            <Link href="/cart" className="font-semibold text-brand-blue hover:underline">
              {t("viewCart")}
            </Link>
          </p>
        )}
        {status === "saved" && (
          <p className="text-emerald-800">
            {t("savedLocally")}{" "}
            <Link href="/cart" className="font-semibold text-brand-blue hover:underline">
              {t("viewCart")}
            </Link>
          </p>
        )}
        {(status === "unavailable" || status === "unknown") && <p className="text-destructive">{t(`errors.${status}`)}</p>}
      </div>
    </div>
  );
}
