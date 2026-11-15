import { Lock } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { AddToCart } from "@/components/cart/AddToCart";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { localizedPath } from "@/i18n/paths";
import type { AppLocale } from "@/i18n/routing";
import { getSessionUser } from "@/lib/auth/session";
import type { Availability } from "@/lib/catalog/queries";

type Props = { locale: AppLocale; productId: string; slug: string; price: string | null; currency: string; availability: Availability };

/**
 * Trade price and ordering (B2B):
 *   guests   → sign-in prompt, plus a browser-saved cart that merges at sign-in
 *   buyers   → price + quantity + Add to order (account cart)
 *   staff    → price only; staff accounts don't place orders
 * Reads the session, so render it inside <Suspense>.
 */
export async function PriceGate({ locale, productId, slug, price, currency, availability }: Props) {
  const [user, t, tCart, format] = await Promise.all([
    getSessionUser(),
    getTranslations("Product"),
    getTranslations("AddToCart"),
    getFormatter(),
  ]);
  const outOfStock = availability === "out_of_stock";

  // Not priced yet: nobody can order it; point everyone to sales for a quote.
  if (price === null) {
    return (
      <div className="flex flex-col gap-2 rounded-xl bg-paper p-5 ring-1 ring-foreground/10">
        <p className="font-display text-2xl font-semibold text-navy">{t("priceOnRequest")}</p>
        <p className="text-sm text-muted-foreground">{t("priceOnRequestBody")}</p>
        <Link href="/contact" className={buttonVariants({ variant: "default", className: "mt-2 self-start" })}>
          {t("contactSales")}
        </Link>
      </div>
    );
  }

  if (!user) {
    const callbackUrl = localizedPath(locale, `/products/${slug}`);
    return (
      <div className="flex flex-col gap-4 rounded-xl bg-paper p-5 ring-1 ring-foreground/10">
        <Link href={{ pathname: "/login", query: { callbackUrl } }} className={buttonVariants({ variant: "default", size: "lg" })}>
          <Lock aria-hidden />
          {t("signInForPrice")}
        </Link>
        <p className="text-sm text-muted-foreground">
          {t("noAccount")}{" "}
          <Link href="/register" className="font-semibold text-brand-blue hover:underline">
            {t("openAccount")}
          </Link>
        </p>
        <AddToCart productId={productId} mode="guest" disabled={outOfStock} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl bg-paper p-5 ring-1 ring-foreground/10">
      <div>
        <p className="text-sm font-medium text-muted-foreground">{t("tradePrice")}</p>
        <p className="font-display text-4xl font-semibold text-navy">{format.number(Number(price), { style: "currency", currency })}</p>
        <p className="text-xs text-muted-foreground">{t("priceNote")}</p>
      </div>
      {user.role === "CUSTOMER" ? (
        <AddToCart productId={productId} mode="account" disabled={outOfStock} />
      ) : (
        <p className="text-sm text-muted-foreground">{tCart("staff")}</p>
      )}
    </div>
  );
}

export function PriceGateSkeleton() {
  return <div className="h-48 animate-pulse rounded-xl bg-paper ring-1 ring-foreground/10" aria-hidden />;
}
