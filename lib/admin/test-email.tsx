"use server";

import { randomUUID } from "node:crypto";
import { createTranslator } from "next-intl";
import { z } from "zod";
import { ActionEmail } from "@/emails/components/ActionEmail";
import { loadMessages } from "@/i18n/request";
import { siteUrl } from "@/i18n/paths";
import { PORTAL_LOCALE } from "@/i18n/routing";
import { requireArea } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { loadOrderDoc } from "@/lib/orders/document-data";
import { formatDate } from "@/lib/pdf/format";
import { invoiceFilename, renderInvoicePdf } from "@/lib/pdf/render";

export type TestEmailResult = { status: "sent" | "previewed" | "failed"; error?: string };

/**
 * ADMIN only: sends a branded test email through the real pipeline (Resend +
 * NotificationLog), with the latest order's invoice attached, to check
 * delivery after configuring RESEND_API_KEY / EMAIL_FROM or deploying.
 */
export async function sendTestEmailAction(to: string): Promise<TestEmailResult> {
  await requireArea("settings");
  const email = z.email().safeParse(String(to).trim());
  if (!email.success) return { status: "failed", error: "invalid email" };

  const locale = PORTAL_LOCALE;
  const t = createTranslator({ locale, messages: await loadMessages(locale), namespace: "Emails" });
  const latest = await db.order.findFirst({ orderBy: { createdAt: "desc" }, select: { id: true } });
  const doc = latest ? await loadOrderDoc(latest.id) : null;
  const attachments = doc ? [{ filename: invoiceFilename(doc), content: await renderInvoicePdf(doc, locale) }] : [];

  const result = await sendEmail({
    type: "TEST_EMAIL",
    to: email.data,
    subject: t("test.subject"),
    react: (
      <ActionEmail
        locale={locale}
        siteUrl={siteUrl()}
        actionUrl={`${siteUrl()}/admin`}
        copy={{
          preview: t("test.preview"),
          greeting: t("greetingAnonymous"),
          heading: t("test.heading"),
          body: [t("test.body"), doc ? t("test.attachment") : ""].filter(Boolean).join(" "),
          button: t("test.button"),
          expiry: t("test.sent", { site: siteUrl(), time: formatDate(locale, new Date(), true) }),
          fallback: t("fallback"),
          ignore: t("ignore"),
          legal: t("legal"),
        }}
      />
    ),
    attachments,
    idempotencyKey: `test-email:${randomUUID()}`,
  });

  if (result.status === "failed") {
    const log = await db.notificationLog.findFirst({ where: { type: "TEST_EMAIL", recipient: email.data }, orderBy: { createdAt: "desc" }, select: { error: true } });
    return { status: "failed", error: log?.error ?? "unknown" };
  }
  return { status: result.status === "previewed" ? "previewed" : "sent" };
}
