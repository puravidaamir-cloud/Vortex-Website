import { Lock, ShoppingCart } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { Button, buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { localizedPath } from "@/i18n/paths";
import type { AppLocale } from "@/i18n/routing";
import { getSessionUser } from "@/lib/auth/session";

/**
 * Trade price, shown only to signed-in accounts (B2B). Guests get a sign-in
 * prompt that returns them to this product. Reads the session, so render it
 * inside <Suspense>.
 */
export async function PriceGate({ locale, slug, price, currency }: { locale: AppLocale; slug: string; price: string; currency: string }) {
  const [user, t, format] = await Promise.all([getSessionUser(), getTranslations("Product"), getFormatter()]);

  if (!user) {
    const callbackUrl = localizedPath(locale, `/products/${slug}`);
    return (
      <div className="flex flex-col gap-3 rounded-xl bg-paper p-5 ring-1 ring-foreground/10">
        <Link href={{ pathname: "/login", query: { callbackUrl } }} className={buttonVariants({ variant: "cta", size: "lg" })}>
          <Lock aria-hidden />
          {t("signInForPrice")}
        </Link>
        <p className="text-sm text-muted-foreground">
          {t("noAccount")}{" "}
          <Link href="/register" className="font-semibold text-brand-blue hover:underline">
            {t("openAccount")}
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-paper p-5 ring-1 ring-foreground/10">
      <div>
        <p className="text-sm font-medium text-muted-foreground">{t("tradePrice")}</p>
        <p className="font-display text-4xl font-semibold text-navy">{format.number(Number(price), { style: "currency", currency })}</p>
        <p className="text-xs text-muted-foreground">{t("priceNote")}</p>
      </div>
      {/* Cart and checkout are Phase 4. */}
      <Button variant="cta" size="lg" disabled aria-describedby="ordering-soon">
        <ShoppingCart aria-hidden />
        {t("addToOrder")}
      </Button>
      <p id="ordering-soon" className="text-xs text-muted-foreground">
        {t("orderingSoon")}
      </p>
    </div>
  );
}

export function PriceGateSkeleton() {
  return <div className="h-40 animate-pulse rounded-xl bg-paper ring-1 ring-foreground/10" aria-hidden />;
}
