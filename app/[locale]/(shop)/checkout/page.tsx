import { randomUUID } from "node:crypto";
import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Notice } from "@/components/auth/Notice";
import { OrderSummary } from "@/components/cart/OrderSummary";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { localizedPath } from "@/i18n/paths";
import { isAppLocale, type AppLocale } from "@/i18n/routing";
import { getSessionUser } from "@/lib/auth/session";
import { getCartView } from "@/lib/cart/queries";
import { db } from "@/lib/db";
import type { Address } from "@/lib/generated/prisma/client";
import { COUNTRY_CODES, type AddressInput } from "@/lib/validation/checkout";

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout">): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "Checkout" });
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function CheckoutPage({ params }: PageProps<"/[locale]/checkout">) {
  const { locale: raw } = await params;
  const locale: AppLocale = isAppLocale(raw) ? raw : "en";
  const t = await getTranslations("Checkout");
  return (
    <main className="flex flex-1 flex-col bg-paper">
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="font-display text-4xl font-semibold text-navy">{t("title")}</h1>
        <div className="mt-6">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-white" aria-hidden />}>
            <CheckoutContent locale={locale} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

const toInput = (a: Address | undefined): AddressInput | undefined =>
  a && (COUNTRY_CODES as readonly string[]).includes(a.country)
    ? {
        fullName: a.fullName,
        company: a.company ?? "",
        line1: a.line1,
        line2: a.line2 ?? "",
        city: a.city,
        region: a.region ?? "",
        postalCode: a.postalCode ?? "",
        country: a.country as AddressInput["country"],
        phone: a.phone ?? "",
      }
    : undefined;

async function CheckoutContent({ locale }: { locale: AppLocale }) {
  const user = await getSessionUser();
  if (!user) redirect(localizedPath(locale, "/login", { callbackUrl: localizedPath(locale, "/checkout") }));
  const t = await getTranslations("Cart");
  if (user.role !== "CUSTOMER") return <Notice tone="error">{t("staffNote")}</Notice>;

  const [cart, addresses, format] = await Promise.all([
    getCartView(user.id, locale),
    db.address.findMany({ where: { userId: user.id, isDefault: true } }),
    getFormatter(),
  ]);
  // Nothing to buy, or something to fix first: back to the cart.
  if (cart.lines.length === 0 || cart.hasIssues) redirect(localizedPath(locale, "/cart"));

  const regionNames = new Intl.DisplayNames([locale], { type: "region" });
  const countries = COUNTRY_CODES.map((code) => ({ code, name: regionNames.of(code) ?? code }));
  const money = (v: string) => format.number(Number(v), { style: "currency", currency: cart.currency });

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
      <CheckoutForm
        defaults={{
          shipping: toInput(addresses.find((a) => a.type === "SHIPPING")),
          billing: toInput(addresses.find((a) => a.type === "BILLING")),
        }}
        countries={countries}
        clientRequestId={randomUUID()}
        expectedTotal={cart.totals.total}
      />
      <div className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
        <ul className="flex flex-col divide-y rounded-xl bg-white text-sm ring-1 ring-foreground/10">
          {cart.lines.map((l) => (
            <li key={l.productId} className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-medium text-navy">{l.name}</p>
                <p className="text-xs text-muted-foreground">
                  <span dir="ltr">{l.sku}</span> · {format.number(l.quantity)} × {money(l.unitPrice)}
                </p>
              </div>
              <span className="shrink-0 font-semibold text-navy">{money(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <OrderSummary totals={cart.totals} currency={cart.currency} />
      </div>
    </div>
  );
}
