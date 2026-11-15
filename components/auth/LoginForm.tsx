"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/auth/FormField";
import { Notice } from "@/components/auth/Notice";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { loginAction, resendVerificationAction } from "@/lib/auth/actions";
import type { LoginErrorCode } from "@/lib/auth/errors";
import { loginSchema } from "@/lib/validation/auth";

type Notice = "verified" | "reset" | null;

export function LoginForm({ callbackUrl, notice }: { callbackUrl?: string; notice: Notice }) {
  const t = useTranslations("Auth");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<LoginErrorCode | null>(null);
  const [resend, setResend] = useState<"idle" | "pending" | "sent">("idle");

  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", callbackUrl },
  });

  const onSubmit = form.handleSubmit((values) => {
    setError(null);
    setResend("idle");
    startTransition(async () => {
      // On success the action redirects (staff → /admin, buyers → /account).
      const result = await loginAction(values);
      if (!result.ok) setError(result.error ?? "invalid_credentials");
    });
  });

  const onResend = () => {
    setResend("pending");
    startTransition(async () => {
      await resendVerificationAction({ email: form.getValues("email") });
      setResend("sent");
    });
  };

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {notice && !error && <Notice tone="success">{t(`login.notices.${notice}`)}</Notice>}
      {error && (
        <Notice tone="error">
          <p>{t(`login.errors.${error}`)}</p>
          {error === "email_not_verified" &&
            (resend === "sent" ? (
              <p className="mt-2 text-navy">{t("login.resendSent")}</p>
            ) : (
              <Button type="button" variant="link" className="mt-1 h-auto p-0" onClick={onResend} disabled={resend === "pending"}>
                {t("login.resend")}
              </Button>
            ))}
        </Notice>
      )}

      <FormField
        label={t("fields.email")}
        type="email"
        autoComplete="email"
        inputMode="email"
        dir="ltr"
        error={form.formState.errors.email}
        {...form.register("email")}
      />
      <FormField
        label={t("fields.password")}
        type="password"
        autoComplete="current-password"
        dir="ltr"
        error={form.formState.errors.password}
        {...form.register("password")}
      />
      <div className="-mt-1 flex justify-end">
        <Link href="/forgot-password" className="text-sm font-medium text-brand-blue hover:underline">
          {t("login.forgot")}
        </Link>
      </div>
      <Button type="submit" variant="cta" size="lg" disabled={pending}>
        {t("login.submit")}
      </Button>
    </form>
  );
}
