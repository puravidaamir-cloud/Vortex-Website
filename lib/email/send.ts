import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { render } from "@react-email/components";
import type { ReactElement } from "react";
import { Resend } from "resend";
import { EMAIL_LOGO_CID, EMAIL_LOGO_SRC } from "@/emails/components/EmailLayout";
import { db } from "@/lib/db";
import type { NotificationType } from "@/lib/generated/prisma/enums";
import { logger } from "@/lib/logger";

type SendEmailInput = {
  type: NotificationType;
  to: string | string[];
  /** Where replies go, e.g. the visitor who filled in the contact form. */
  replyTo?: string;
  subject: string;
  react: ReactElement;
  /** Same key → sent at most once (brief §6: idempotent, logged in NotificationLog). */
  idempotencyKey: string;
  orderId?: string;
  /** PDFs etc. (invoice, order form). */
  attachments?: { filename: string; content: Buffer }[];
  /** Dev-only: logged next to the preview file so links can be clicked from the terminal. */
  devLink?: string;
};

export type SendEmailResult = { status: "sent" | "skipped" | "failed" | "previewed" };

const DEV_OUTBOX = path.join(process.cwd(), ".emails");

/**
 * The header logo travels with each email as an inline (CID) attachment.
 * Gmail and Outlook block remote images by default and Gmail drops data: URIs,
 * so this is the one way the logo shows everywhere, before and after deploy.
 * The file ships with every server route (next.config.ts outputFileTracingIncludes).
 */
let logo: Promise<Buffer> | undefined;
const logoPng = () => (logo ??= readFile(path.join(process.cwd(), "public/brand/logo-white.png")));

let resend: Resend | null | undefined;
function client(): Resend | null {
  // EMAIL_OUTBOX=1 (development and e2e tests only) keeps mail in .emails/ even with a Resend key set.
  const outbox = process.env.EMAIL_OUTBOX === "1" && process.env.NODE_ENV !== "production";
  if (resend === undefined) resend = process.env.RESEND_API_KEY && !outbox ? new Resend(process.env.RESEND_API_KEY) : null;
  return resend;
}

/**
 * Sends one transactional email through Resend (branded HTML + plain-text fallback).
 *
 * Without RESEND_API_KEY in development, it writes the rendered HTML to
 * `.emails/` and logs the path instead, so auth flows can be tested locally.
 * Without a key in production, the send is recorded as FAILED.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const recipient = Array.isArray(input.to) ? input.to.join(", ") : input.to;
  const log = await db.notificationLog.upsert({
    where: { idempotencyKey: input.idempotencyKey },
    create: { idempotencyKey: input.idempotencyKey, type: input.type, recipient, orderId: input.orderId },
    update: {},
  });
  if (log.status === "SENT") return { status: "skipped" };

  const [html, text] = await Promise.all([render(input.react), render(input.react, { plainText: true })]);
  await db.notificationLog.update({ where: { id: log.id }, data: { attempts: { increment: 1 } } });

  const mailer = client();
  if (!mailer) {
    if (process.env.NODE_ENV === "production") {
      await markFailed(log.id, "RESEND_API_KEY is not configured");
      return { status: "failed" };
    }
    await mkdir(DEV_OUTBOX, { recursive: true });
    const file = path.join(DEV_OUTBOX, `${Date.now()}-${input.type.toLowerCase()}.html`);
    // Browsers can't resolve cid: in a saved file, so the preview embeds the logo.
    const preview = html.replaceAll(EMAIL_LOGO_SRC, `data:image/png;base64,${(await logoPng()).toString("base64")}`);
    await writeFile(file, preview, "utf8");
    for (const a of input.attachments ?? []) await writeFile(file.replace(/.html$/, `-${a.filename}`), a.content);
    await db.notificationLog.update({ where: { id: log.id }, data: { status: "SENT", sentAt: new Date(), providerId: "dev-outbox" } });
    logger.info("email.dev_outbox", { type: input.type, to: recipient, file, link: input.devLink });
    return { status: "previewed" };
  }

  try {
    const { data, error } = await mailer.emails.send(
      {
        from: process.env.EMAIL_FROM || "Vortex <no-reply@karovira.com>",
        to: input.to,
        replyTo: input.replyTo,
        subject: input.subject,
        html,
        text,
        attachments: [
          { filename: "vortex-logo.png", content: await logoPng(), contentId: EMAIL_LOGO_CID, contentType: "image/png" },
          ...(input.attachments ?? []).map((a) => ({ filename: a.filename, content: a.content })),
        ],
      },
      { idempotencyKey: input.idempotencyKey },
    );
    if (error) throw new Error(`${error.name}: ${error.message}`);
    await db.notificationLog.update({
      where: { id: log.id },
      data: { status: "SENT", sentAt: new Date(), providerId: data?.id ?? null, error: null },
    });
    return { status: "sent" };
  } catch (error) {
    await markFailed(log.id, error instanceof Error ? error.message : String(error));
    logger.error("email.send_failed", { type: input.type, idempotencyKey: input.idempotencyKey, error: error instanceof Error ? error : String(error) });
    return { status: "failed" };
  }
}

async function markFailed(id: string, message: string) {
  await db.notificationLog.update({ where: { id }, data: { status: "FAILED", error: message.slice(0, 1000) } });
}
