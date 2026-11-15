"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useForm, type FieldPath } from "react-hook-form";
import { FormField } from "@/components/auth/FormField";
import { Notice } from "@/components/auth/Notice";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { resetPasswordAction } from "@/lib/auth/actions";
import { resetPasswordSchema, type ResetPasswordInput } from "@/lib/validation/auth";

export function ResetPasswordForm({ token }: { token: string }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<"invalid" | "unknown" | null>(null);
  const form = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
  });

  const onSubmit = form.handleSubmit((values) => {
    setError(null);
    startTransition(async () => {
      // On success the action redirects to the login page with a notice.
      const result = await resetPasswordAction(values, locale);
      if (result.ok) return;
      for (const [field, key] of Object.entries(result.fieldErrors ?? {})) {
        form.setError(field as FieldPath<ResetPasswordInput>, { message: key });
      }
      if (result.error) setError(result.error);
    });
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {error && (
        <Notice tone="error">
          <p>{t(`reset.errors.${error}`)}</p>
          {error === "invalid" && (
            <Link href="/forgot-password" className="mt-1 inline-block font-medium text-brand-blue hover:underline">
              {t("reset.requestNew")}
            </Link>
          )}
        </Notice>
      )}
      <input type="hidden" {...form.register("token")} />
      <FormField
        label={t("fields.newPassword")}
        type="password"
        autoComplete="new-password"
        dir="ltr"
        hint={t("fields.passwordHint")}
        error={form.formState.errors.password}
        {...form.register("password")}
      />
      <FormField
        label={t("fields.confirmPassword")}
        type="password"
        autoComplete="new-password"
        dir="ltr"
        error={form.formState.errors.confirmPassword}
        {...form.register("confirmPassword")}
      />
      <Button type="submit" variant="cta" size="lg" disabled={pending}>
        {t("reset.submit")}
      </Button>
    </form>
  );
}
