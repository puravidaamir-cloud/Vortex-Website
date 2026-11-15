"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { buildContactEmail } from "@/emails/contact";
import { isAppLocale } from "@/i18n/routing";
import type { FieldErrors } from "@/lib/auth/actions";
import { sendEmail } from "@/lib/email/send";
import { logger } from "@/lib/logger";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import type { ValidationKey } from "@/lib/validation/auth";
import { contactSchema, type ContactInput } from "@/lib/validation/contact";
import { getStaffEmails } from "@/lib/settings";

export type ContactResult = { ok: true } | { ok: false; error?: "rate_limited" | "unknown"; fieldErrors?: FieldErrors };

const CONTACT_LIMIT = { limit: 5, windowMs: 60 * 60 * 1000 }; // 5 messages per hour per IP (brief §5)

export async function sendContactAction(input: ContactInput, locale: string): Promise<ContactResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: FieldErrors = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message as ValidationKey;
    return { ok: false, fieldErrors };
  }
  const data = parsed.data;

  // Honeypot filled → a bot. Pretend success so it learns nothing.
  if (data.website) return { ok: true };

  if (!rateLimit(`contact:${clientIp(await headers())}`, CONTACT_LIMIT.limit, CONTACT_LIMIT.windowMs).ok) {
    return { ok: false, error: "rate_limited" };
  }

  let to = await getStaffEmails();
  if (to.length === 0) {
    if (process.env.NODE_ENV === "production") {
      logger.error("contact.no_recipients", {});
      return { ok: false, error: "unknown" };
    }
    to = ["staff@localhost"]; // dev outbox only
  }

  const email = await buildContactEmail({
    name: data.name,
    company: data.company || undefined,
    email: data.email,
    phone: data.phone || undefined,
    subject: data.subject || undefined,
    message: data.message,
    siteLocale: isAppLocale(locale) ? locale : "en",
  });
  const result = await sendEmail({
    type: "CONTACT_FORM",
    to,
    replyTo: data.email,
    ...email,
    idempotencyKey: `contact:${randomUUID()}`,
  });
  return result.status === "failed" ? { ok: false, error: "unknown" } : { ok: true };
}
