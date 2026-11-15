import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthCard, AuthCardSkeleton } from "@/components/auth/AuthCard";
import { Notice } from "@/components/auth/Notice";
import { VerifyEmailForm } from "@/components/auth/VerifyEmailForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.verify");
  return { title: t("metaTitle"), robots: { index: false }, referrer: "no-referrer" };
}

export default async function VerifyEmailPage({ searchParams }: PageProps<"/[locale]/verify-email">) {
  const t = await getTranslations("Auth.verify");
  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <Suspense fallback={<AuthCardSkeleton />}>
        <VerifyWithToken searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function VerifyWithToken({ searchParams }: Pick<PageProps<"/[locale]/verify-email">, "searchParams">) {
  const { token } = await searchParams;
  if (typeof token !== "string" || token.length < 20) {
    const t = await getTranslations("Auth.verify");
    return (
      <Notice tone="error">
        <p className="font-semibold">{t("missingTitle")}</p>
        <p>{t("missingBody")}</p>
      </Notice>
    );
  }
  return <VerifyEmailForm token={token} />;
}
