"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/auth/FormField";
import { Notice } from "@/components/auth/Notice";
import { Button } from "@/components/ui/button";
import { forgotPasswordAction } from "@/lib/auth/actions";
import { forgotPasswordSchema } from "@/lib/validation/auth";

export function ForgotPasswordForm() {
  const t = useTranslations("Auth");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<"rate_limited" | "unknown" | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });

  const onSubmit = form.handleSubmit((values) => {
    setError(null);
    startTransition(async () => {
      try {
        const result = await forgotPasswordAction(values);
        if (result.ok) setSentTo(values.email);
        else setError(result.error ?? "unknown");
      } catch {
        setError("unknown");
      }
    });
  });

  if (sentTo) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center" role="status">
        <MailCheck className="size-10 text-brand-blue" aria-hidden />
        <h2 className="font-display text-2xl font-semibold text-navy">{t("forgot.sentTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("forgot.sentBody", { email: sentTo })}</p>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {error && <Notice tone="error">{t(`forgot.errors.${error}`)}</Notice>}
      <FormField
        label={t("fields.email")}
        type="email"
        autoComplete="email"
        inputMode="email"
        dir="ltr"
        error={form.formState.errors.email}
        {...form.register("email")}
      />
      <Button type="submit" variant="cta" size="lg" disabled={pending}>
        {t("forgot.submit")}
      </Button>
    </form>
  );
}
