import { Suspense } from "react";
import type { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { CartLineControls } from "@/components/cart/CartLineControls";
import { EmptyCart, GuestCart } from "@/components/cart/GuestCart";
import { OrderSummary } from "@/components/cart/OrderSummary";
import { Notice } from "@/components/auth/Notice";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { localizedPath } from "@/i18n/paths";
import { isAppLocale, type AppLocale } from "@/i18n/routing";
import { getSessionUser } from "@/lib/auth/session";
import { getCartView } from "@/lib/cart/queries";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[locale]/cart">): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "Cart" });
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function CartPage({ params }: PageProps<"/[locale]/cart">) {
  const { locale: raw } = await params;
  const locale: AppLocale = isAppLocale(raw) ? raw : "en";
  const t = await getTranslations("Cart");
  return (
    <main className="flex flex-1 flex-col bg-paper">
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="font-display text-4xl font-semibold text-navy">{t("title")}</h1>
        <div className="mt-6">
          <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-white" aria-hidden />}>
            <CartContent locale={locale} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function CartContent({ locale }: { locale: AppLocale }) {
  const user = await getSessionUser();
  if (!user) return <GuestCart loginCallback={localizedPath(locale, "/cart")} />;
  const t = await getTranslations("Cart");
  if (user.role !== "CUSTOMER") return <Notice tone="error">{t("staffNote")}</Notice>;

  const [cart, format] = await Promise.all([getCartView(user.id, locale), getFormatter()]);
  if (cart.lines.length === 0) return <EmptyCart />;
  const money = (v: string, currency: string) => format.number(Number(v), { style: "currency", currency });

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div className="flex flex-col gap-4">
        {cart.hasIssues && <Notice tone="error">{t("fixIssues")}</Notice>}
        <ul className="flex flex-col divide-y rounded-xl bg-white ring-1 ring-foreground/10">
          {cart.lines.map((line) => (
            <li key={line.productId} className={cn("flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between", line.issue && "bg-red-50/60")}>
              <div className="min-w-0 flex-1">
                <Link href={`/products/${line.slug}`} className="font-semibold text-navy hover:underline">
                  {line.name}
                </Link>
                <p className="text-xs text-muted-foreground">
                  <span dir="ltr">{line.sku}</span> · {money(line.unitPrice, line.currency)}
                </p>
                {line.issue && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                    <AlertTriangle className="size-3.5" aria-hidden />
                    {line.issue === "unavailable" ? t("issues.unavailable") : t("issues.insufficient_stock", { stock: format.number(line.stock) })}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between gap-6 sm:justify-end">
                <CartLineControls productId={line.productId} name={line.name} quantity={line.quantity} />
                <span className="w-24 text-end font-semibold text-navy">{money(line.lineTotal, line.currency)}</span>
              </div>
            </li>
          ))}
        </ul>
        <Link href="/products" className="self-start text-sm font-semibold text-brand-blue hover:underline">
          {t("continue")}
        </Link>
      </div>
      <OrderSummary totals={cart.totals} currency={cart.currency}>
        {cart.hasIssues ? (
          <span className={cn(buttonVariants({ variant: "cta", size: "lg" }), "pointer-events-none opacity-50")} aria-disabled>
            {t("checkout")}
          </span>
        ) : (
          <Link href="/checkout" className={buttonVariants({ variant: "cta", size: "lg" })}>
            {t("checkout")}
          </Link>
        )}
      </OrderSummary>
    </div>
  );
}
