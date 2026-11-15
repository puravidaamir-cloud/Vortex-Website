"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useForm, type FieldPath } from "react-hook-form";
import { FormField } from "@/components/auth/FormField";
import { Notice } from "@/components/auth/Notice";
import { Button } from "@/components/ui/button";
import { registerAction } from "@/lib/auth/actions";
import { registerSchema, type RegisterInput } from "@/lib/validation/auth";

export function RegisterForm() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<"rate_limited" | "unknown" | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const form = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", company: "", phone: "", email: "", password: "", confirmPassword: "" },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit((values) => {
    setError(null);
    startTransition(async () => {
      const result = await registerAction(values, locale);
      if (result.ok) return setSentTo(values.email);
      // Server-side validation is authoritative; surface its field errors too.
      for (const [field, key] of Object.entries(result.fieldErrors ?? {})) {
        form.setError(field as FieldPath<RegisterInput>, { message: key });
      }
      if (result.error) setError(result.error);
    });
  });

  if (sentTo) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center" role="status">
        <MailCheck className="size-10 text-brand-blue" aria-hidden />
        <h2 className="font-display text-2xl font-semibold text-navy">{t("register.sentTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("register.sentBody", { email: sentTo })}</p>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {error && <Notice tone="error">{t(`register.errors.${error}`)}</Notice>}
      <FormField label={t("fields.name")} autoComplete="name" error={errors.name} {...form.register("name")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label={t("fields.company")}
          optionalLabel={t("fields.optional")}
          autoComplete="organization"
          error={errors.company}
          {...form.register("company")}
        />
        <FormField
          label={t("fields.phone")}
          optionalLabel={t("fields.optional")}
          type="tel"
          autoComplete="tel"
          dir="ltr"
          error={errors.phone}
          {...form.register("phone")}
        />
      </div>
      <FormField
        label={t("fields.email")}
        type="email"
        autoComplete="email"
        inputMode="email"
        dir="ltr"
        error={errors.email}
        {...form.register("email")}
      />
      <FormField
        label={t("fields.password")}
        type="password"
        autoComplete="new-password"
        dir="ltr"
        hint={t("fields.passwordHint")}
        error={errors.password}
        {...form.register("password")}
      />
      <FormField
        label={t("fields.confirmPassword")}
        type="password"
        autoComplete="new-password"
        dir="ltr"
        error={errors.confirmPassword}
        {...form.register("confirmPassword")}
      />
      <Button type="submit" variant="cta" size="lg" disabled={pending}>
        {t("register.submit")}
      </Button>
    </form>
  );
}
