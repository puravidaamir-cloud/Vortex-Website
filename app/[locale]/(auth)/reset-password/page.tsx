import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthCard, AuthCardSkeleton } from "@/components/auth/AuthCard";
import { Notice } from "@/components/auth/Notice";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.reset");
  return { title: t("metaTitle"), robots: { index: false }, referrer: "no-referrer" };
}

export default async function ResetPasswordPage({ searchParams }: PageProps<"/[locale]/reset-password">) {
  const t = await getTranslations("Auth.reset");
  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <Suspense fallback={<AuthCardSkeleton />}>
        <ResetWithToken searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function ResetWithToken({ searchParams }: Pick<PageProps<"/[locale]/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  if (typeof token !== "string" || token.length < 20) {
    const t = await getTranslations("Auth.reset");
    return (
      <Notice tone="error">
        <p className="font-semibold">{t("missingTitle")}</p>
        <p>{t("missingBody")}</p>
        <Link href="/forgot-password" className="mt-1 inline-block font-medium text-brand-blue hover:underline">
          {t("requestNew")}
        </Link>
      </Notice>
    );
  }
  return <ResetPasswordForm token={token} />;
}
