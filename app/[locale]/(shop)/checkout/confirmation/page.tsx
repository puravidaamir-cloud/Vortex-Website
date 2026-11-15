import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { localizedPath } from "@/i18n/paths";
import { isAppLocale, type AppLocale } from "@/i18n/routing";
import { getSessionUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout/confirmation">): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "Confirmation" });
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function ConfirmationPage({ params, searchParams }: PageProps<"/[locale]/checkout/confirmation">) {
  const { locale: raw } = await params;
  const locale: AppLocale = isAppLocale(raw) ? raw : "en";
  return (
    <main className="flex flex-1 flex-col bg-paper">
      <div className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-white" aria-hidden />}>
          <Confirmation locale={locale} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Confirmation({
  locale,
  searchParams,
}: {
  locale: AppLocale;
  searchParams: PageProps<"/[locale]/checkout/confirmation">["searchParams"];
}) {
  const { order: number } = await searchParams;
  const user = await getSessionUser();
  if (!user) redirect(localizedPath(locale, "/login"));
  if (typeof number !== "string") notFound();
  // Only the buyer who placed it can see it.
  const order = await db.order.findFirst({ where: { orderNumber: number, userId: user.id }, select: { id: true, orderNumber: true } });
  if (!order) notFound();
  const t = await getTranslations("Confirmation");
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl bg-white px-6 py-12 text-center ring-1 ring-foreground/10" role="status">
      <CircleCheck className="size-12 text-emerald-600" aria-hidden />
      <h1 className="font-display text-3xl font-semibold text-navy">{t("title")}</h1>
      <p className="text-sm text-muted-foreground">{t("number")}</p>
      <p dir="ltr" className="-mt-3 font-mono text-2xl font-semibold text-navy">
        {order.orderNumber}
      </p>
      <p className="max-w-md text-muted-foreground">{t("body", { number: order.orderNumber })}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        {/* The buyer portal is outside the [locale] tree: plain <a>. */}
        <a href={`/account/orders/${order.id}`} className={buttonVariants({ variant: "cta" })}>
          {t("viewOrder")}
        </a>
        <Link href="/products" className={buttonVariants({ variant: "outline" })}>
          {t("continue")}
        </Link>
      </div>
    </div>
  );
}
