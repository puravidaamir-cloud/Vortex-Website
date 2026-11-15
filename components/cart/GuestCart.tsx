"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Lock, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { guestCartProductsAction } from "@/lib/cart/actions";
import { readGuestCart, setGuestQuantity, subscribeGuestCart } from "@/lib/cart/guest";
import { GUEST_CART_KEY } from "@/lib/validation/cart";

type GuestProduct = Awaited<ReturnType<typeof guestCartProductsAction>>[number];

// Snapshot must be referentially stable between changes for useSyncExternalStore.
let cachedRaw: string | null = null;
let cachedItems: ReturnType<typeof readGuestCart> = [];
function snapshot() {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(GUEST_CART_KEY);
  } catch {}
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedItems = readGuestCart();
  }
  return cachedItems;
}
const EMPTY: ReturnType<typeof readGuestCart> = [];

/** Signed-out cart: lives in this browser, shows no prices, asks to sign in to check out. */
export function GuestCart({ loginCallback }: { loginCallback: string }) {
  const t = useTranslations("Cart");
  const locale = useLocale();
  const items = useSyncExternalStore(subscribeGuestCart, snapshot, () => EMPTY);
  const [products, setProducts] = useState<Record<string, GuestProduct>>({});
  const ids = items.map((i) => i.productId).join(",");

  useEffect(() => {
    if (!ids) return;
    let cancelled = false;
    guestCartProductsAction(ids.split(","), locale).then((rows) => {
      if (!cancelled) setProducts(Object.fromEntries(rows.map((r) => [r.id, r])));
    });
    return () => {
      cancelled = true;
    };
  }, [ids, locale]);

  const signIn = (
    <div className="flex flex-col gap-3 rounded-xl bg-white p-5 ring-1 ring-foreground/10">
      <h2 className="font-display text-xl font-semibold text-navy">{t("guestTitle")}</h2>
      <p className="text-sm text-muted-foreground">{t("guestBody")}</p>
      <Link href={{ pathname: "/login", query: { callbackUrl: loginCallback } }} className={buttonVariants({ variant: "cta", size: "lg" })}>
        <Lock aria-hidden />
        {t("signIn")}
      </Link>
      <Link href="/register" className="text-center text-sm font-semibold text-brand-blue hover:underline">
        {t("register")}
      </Link>
    </div>
  );

  if (items.length === 0) return <EmptyCart />;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <ul className="flex flex-col divide-y rounded-xl bg-white ring-1 ring-foreground/10">
        {items.map((item) => {
          const p = products[item.productId];
          return (
            <li key={item.productId} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                {p ? (
                  <Link href={`/products/${p.slug}`} className="font-semibold text-navy hover:underline">
                    {p.name}
                  </Link>
                ) : (
                  <span className="inline-block h-4 w-40 animate-pulse rounded bg-secondary" />
                )}
                <p className="text-xs text-muted-foreground">
                  <span dir="ltr">{p?.sku}</span>
                  {p && !p.inStock && <span className="ms-2 font-medium text-destructive">{t("outOfStock")}</span>}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center rounded-lg border border-input bg-white">
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={t("decrease")} disabled={item.quantity <= 1} onClick={() => setGuestQuantity(item.productId, item.quantity - 1)}>
                    <Minus aria-hidden />
                  </Button>
                  <span className="w-12 text-center text-sm" aria-label={t("quantityFor", { name: p?.name ?? "" })}>
                    {item.quantity}
                  </span>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={t("increase")} onClick={() => setGuestQuantity(item.productId, item.quantity + 1)}>
                    <Plus aria-hidden />
                  </Button>
                </div>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`${t("remove")}: ${p?.name ?? ""}`} onClick={() => setGuestQuantity(item.productId, 0)}>
                  <Trash2 className="text-destructive" aria-hidden />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {signIn}
    </div>
  );
}

export function EmptyCart() {
  const t = useTranslations("Cart");
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl bg-white px-6 py-16 text-center ring-1 ring-foreground/10">
      <ShoppingCart className="size-10 text-steel" aria-hidden />
      <h2 className="font-display text-2xl font-semibold text-navy">{t("emptyTitle")}</h2>
      <p className="max-w-sm text-sm text-muted-foreground">{t("emptyBody")}</p>
      <Link href="/products" className={buttonVariants({ variant: "cta", className: "mt-2" })}>
        {t("browse")}
      </Link>
    </div>
  );
}
