"use client";

import { useId, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useForm, type FieldPath } from "react-hook-form";
import { FormField } from "@/components/auth/FormField";
import { Notice } from "@/components/auth/Notice";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { sendContactAction } from "@/lib/contact/actions";
import type { ValidationKey } from "@/lib/validation/auth";
import { contactSchema, type ContactInput } from "@/lib/validation/contact";
import { cn } from "@/lib/utils";

export function ContactForm() {
  const t = useTranslations("Contact");
  const tValidation = useTranslations("Validation");
  const locale = useLocale();
  const messageId = useId();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<"rate_limited" | "unknown" | null>(null);
  const [sent, setSent] = useState<{ name: string; email: string } | null>(null);

  const form = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", company: "", email: "", phone: "", subject: "", message: "", website: "" },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit((values) => {
    setError(null);
    startTransition(async () => {
      try {
        const result = await sendContactAction(values, locale);
        if (result.ok) return setSent({ name: values.name, email: values.email });
        for (const [field, key] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(field as FieldPath<ContactInput>, { message: key });
        }
        if (result.error) setError(result.error);
      } catch {
        setError("unknown");
      }
    });
  });

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-3xl bg-white px-6 py-12 text-center shadow-[0_24px_60px_-34px_rgba(11,37,69,0.4)] ring-1 ring-foreground/10" role="status">
        <MailCheck className="size-10 text-brand-blue" aria-hidden />
        <h2 className="font-display text-2xl font-semibold text-navy">{t("sentTitle")}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{t("sentBody", sent)}</p>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-[0_24px_60px_-34px_rgba(11,37,69,0.4)] ring-1 ring-foreground/10 sm:p-10">
      {error && <Notice tone="error">{t(`errors.${error}`)}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t("fields.name")} autoComplete="name" error={errors.name} {...form.register("name")} />
        <FormField label={t("fields.company")} optionalLabel={t("fields.optional")} autoComplete="organization" error={errors.company} {...form.register("company")} />
        <FormField label={t("fields.email")} type="email" autoComplete="email" inputMode="email" dir="ltr" error={errors.email} {...form.register("email")} />
        <FormField label={t("fields.phone")} optionalLabel={t("fields.optional")} type="tel" autoComplete="tel" dir="ltr" error={errors.phone} {...form.register("phone")} />
      </div>
      <FormField label={t("fields.subject")} optionalLabel={t("fields.optional")} error={errors.subject} {...form.register("subject")} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={messageId}>{t("fields.message")}</Label>
        <textarea
          id={messageId}
          rows={6}
          dir="auto"
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? `${messageId}-error` : undefined}
          className={cn(
            "w-full rounded-lg border border-input bg-white px-2.5 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm",
          )}
          {...form.register("message")}
        />
        {errors.message?.message && (
          <p id={`${messageId}-error`} className="text-xs font-medium text-destructive">
            {tValidation(errors.message.message as ValidationKey)}
          </p>
        )}
      </div>
      {/* Honeypot: off-screen and skipped by keyboard and screen readers. */}
      <div aria-hidden className="absolute -start-[9999px] h-px w-px overflow-hidden">
        <label>
          {t("fields.website")}
          <input type="text" tabIndex={-1} autoComplete="off" {...form.register("website")} />
        </label>
      </div>
      <Button type="submit" variant="cta" size="lg" disabled={pending} className="self-start">
        {t("submit")}
      </Button>
    </form>
  );
}
