import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "@/components/auth/AuthCard";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.register");
  return { title: t("metaTitle") };
}

export default async function RegisterPage() {
  const t = await getTranslations("Auth.register");
  return (
    <AuthCard
      title={t("title")}
      subtitle={t("subtitle")}
      footer={
        <>
          {t("haveAccount")}{" "}
          <Link href="/login" className="font-semibold text-brand-blue hover:underline">
            {t("login")}
          </Link>
        </>
      }
    >
      <RegisterForm />
      <p className="mt-4 text-center text-xs text-muted-foreground">
        {t.rich("agree", {
          terms: (chunks) => (
            <Link href="/legal/terms" className="underline hover:text-navy">
              {chunks}
            </Link>
          ),
          privacy: (chunks) => (
            <Link href="/legal/privacy" className="underline hover:text-navy">
              {chunks}
            </Link>
          ),
        })}
      </p>
    </AuthCard>
  );
}
