"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { clearGuestCart, guestCartCount, readGuestCart, subscribeGuestCart } from "@/lib/cart/guest";
import { mergeGuestCartAction } from "@/lib/cart/actions";

/**
 * Header cart link with item count. `serverCount` is the account cart for a
 * signed-in buyer, or null for guests (count then read from this browser).
 */
export function CartButton({ serverCount }: { serverCount: number | null }) {
  const t = useTranslations("Cart");
  const guestCount = useSyncExternalStore(subscribeGuestCart, guestCartCount, () => 0);
  const count = serverCount ?? guestCount;
  return (
    <Link
      href="/cart"
      aria-label={t("labelWithCount", { count })}
      className="relative inline-flex size-10 items-center justify-center rounded-md text-navy hover:bg-secondary"
    >
      <ShoppingCart className="size-5" aria-hidden />
      {count > 0 && (
        <span className="absolute -end-0.5 -top-0.5 min-w-5 rounded-full bg-brand-red px-1 text-center text-[11px] leading-5 font-semibold text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

/** After sign-in, moves anything saved in the guest cart into the account cart, once. */
export function GuestCartMerge() {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const items = readGuestCart();
    if (items.length === 0) return;
    mergeGuestCartAction(items)
      .then((result) => {
        if (result.ok) clearGuestCart();
      })
      .catch(() => {
        // Keep the guest cart; the merge retries on the next page load.
        done.current = false;
      });
  }, []);
  return null;
}
