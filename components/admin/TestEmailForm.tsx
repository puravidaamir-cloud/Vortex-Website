"use client";

import { useId, useState, useTransition } from "react";
import { Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { Notice } from "@/components/auth/Notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sendTestEmailAction } from "@/lib/admin/test-email";

/** ADMIN settings: send a branded test email through Resend to check delivery. */
export function TestEmailForm({ defaultTo }: { defaultTo: string }) {
  const t = useTranslations("Admin.settings");
  const id = useId();
  const [to, setTo] = useState(defaultTo);
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    startTransition(async () => {
      try {
        const r = await sendTestEmailAction(to);
        if (r.status === "sent") setNotice({ tone: "success", text: t("testSent", { email: to }) });
        else if (r.status === "previewed") setNotice({ tone: "success", text: t("testPreviewed") });
        else setNotice({ tone: "error", text: t("testFailed", { error: r.error ?? "unknown" }) });
      } catch {
        setNotice({ tone: "error", text: t("testFailed", { error: "unknown" }) });
      }
    });
  };

  return (
    <form method="post" onSubmit={send} className="flex flex-col gap-3 rounded-xl bg-white p-5 ring-1 ring-foreground/10">
      <h2 className="font-display text-lg font-semibold text-navy">{t("testEmail")}</h2>
      <p className="text-sm text-muted-foreground">{t("testEmailHint")}</p>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex min-w-64 flex-1 flex-col gap-1.5">
          <Label htmlFor={id}>{t("testEmailTo")}</Label>
          <Input id={id} type="email" dir="ltr" value={to} onChange={(e) => setTo(e.target.value)} className="h-10 bg-white" />
        </div>
        <Button type="submit" variant="default" disabled={pending || !to}>
          <Send aria-hidden />
          {t("sendTest")}
        </Button>
      </div>
    </form>
  );
}
