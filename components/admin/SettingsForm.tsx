"use client";

import { useId, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Notice } from "@/components/auth/Notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveSettingsAction, type SettingsInput } from "@/lib/admin/settings";

export function SettingsForm({ initial }: { initial: SettingsInput }) {
  const t = useTranslations("Admin.settings");
  const tCommon = useTranslations("Admin.common");
  const id = useId();
  const [form, setForm] = useState(initial);
  const [bad, setBad] = useState<string[]>([]);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const company = (k: keyof SettingsInput["company"], v: string) => setForm((f) => ({ ...f, company: { ...f.company, [k]: v } }));
  const inv = (k: string) => (bad.includes(k) ? true : undefined);
  const section = "flex flex-col gap-4 rounded-xl bg-white p-5 ring-1 ring-foreground/10";
  const area = "w-full rounded-lg border border-input bg-white px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    startTransition(async () => {
      try {
        const r = await saveSettingsAction(form);
        if (r.ok) {
          setBad([]);
          setNotice({ tone: "success", text: tCommon("saved") });
        } else {
          setBad(r.fields);
          setNotice({ tone: "error", text: r.fields.includes("staffEmails") ? t("invalidEmails") : tCommon("error") });
        }
      } catch {
        setNotice({ tone: "error", text: tCommon("error") });
      }
    });
  };

  return (
    <form method="post" onSubmit={submit} noValidate className="flex flex-col gap-6">
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <section className={section}>
        <h2 className="font-display text-lg font-semibold text-navy">{t("company")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`${id}-ln`} label={t("legalName")}>
            <Input id={`${id}-ln`} dir="auto" value={form.company.legalName} aria-invalid={inv("company.legalName")} onChange={(e) => company("legalName", e.target.value)} className="h-10 bg-white" />
          </Field>
          <Field id={`${id}-em`} label={t("email")}>
            <Input id={`${id}-em`} type="email" dir="ltr" value={form.company.email} aria-invalid={inv("company.email")} onChange={(e) => company("email", e.target.value)} className="h-10 bg-white" />
          </Field>
          <Field id={`${id}-ph`} label={t("phone")}>
            <Input id={`${id}-ph`} type="tel" dir="ltr" value={form.company.phone} onChange={(e) => company("phone", e.target.value)} className="h-10 bg-white" />
          </Field>
          <Field id={`${id}-wa`} label={t("whatsapp")} hint={t("whatsappHint")}>
            <Input
              id={`${id}-wa`}
              type="tel"
              dir="ltr"
              inputMode="tel"
              placeholder="+98 912 345 6789"
              value={form.company.whatsapp}
              aria-invalid={inv("company.whatsapp")}
              onChange={(e) => company("whatsapp", e.target.value)}
              className="h-10 bg-white"
            />
          </Field>
          <Field id={`${id}-ad`} label={t("address")}>
            <textarea id={`${id}-ad`} rows={3} dir="auto" value={form.company.address} onChange={(e) => company("address", e.target.value)} className={area} />
          </Field>
        </div>
      </section>
      <section className={section}>
        <h2 className="font-display text-lg font-semibold text-navy">{t("notifications")}</h2>
        <Field id={`${id}-se`} label={t("staffEmails")} hint={t("staffEmailsHint")}>
          <textarea
            id={`${id}-se`}
            rows={4}
            dir="ltr"
            value={form.staffEmails}
            aria-invalid={inv("staffEmails")}
            onChange={(e) => setForm((f) => ({ ...f, staffEmails: e.target.value }))}
            className={area}
          />
        </Field>
      </section>
      <section className={section}>
        <h2 className="font-display text-lg font-semibold text-navy">{t("commerce")}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id={`${id}-cur`} label={t("currency")}>
            <Input id={`${id}-cur`} dir="ltr" value="IRR" disabled className="h-10 bg-paper" />
          </Field>
          <Field id={`${id}-tax`} label={t("taxRate")}>
            <Input id={`${id}-tax`} dir="ltr" inputMode="decimal" value={form.taxRatePercent} aria-invalid={inv("taxRatePercent")} onChange={(e) => setForm((f) => ({ ...f, taxRatePercent: e.target.value }))} className="h-10 bg-white" />
          </Field>
          <Field id={`${id}-sh`} label={t("flatShipping")}>
            <Input id={`${id}-sh`} dir="ltr" inputMode="decimal" value={form.flatShipping} aria-invalid={inv("flatShipping")} onChange={(e) => setForm((f) => ({ ...f, flatShipping: e.target.value }))} className="h-10 bg-white" />
          </Field>
        </div>
      </section>
      <div className="flex justify-end">
        <Button type="submit" variant="cta" size="lg" disabled={pending}>
          {tCommon("save")}
        </Button>
      </div>
    </form>
  );
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
