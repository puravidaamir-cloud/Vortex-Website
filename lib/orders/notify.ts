import { buildOrderConfirmationEmail, buildOrderStatusEmail, buildStaffOrderEmail } from "@/emails/order";
import { sendEmail, type SendEmailResult } from "@/lib/email/send";
import { OrderStatus } from "@/lib/generated/prisma/enums";
import { logger } from "@/lib/logger";
import { invoiceFilename, orderFormFilename, renderInvoicePdf, renderOrderFormPdf } from "@/lib/pdf/render";
import { getStaffEmails } from "@/lib/settings";
import { loadOrderDoc } from "./document-data";

/**
 * Order notifications (brief §6). Each email has a stable idempotency key, so
 * it's sent at most once, and a failed send can be retried by key from
 * /admin/orders/[id]. These run after the response (next/server `after`), and
 * never throw into the caller.
 */
const keys = {
  confirmation: (orderId: string) => `order-confirmation:${orderId}`,
  staff: (orderId: string) => `staff-order:${orderId}`,
  status: (orderId: string, status: OrderStatus) => `order-status:${orderId}:${status}`,
};

async function sendConfirmation(orderId: string): Promise<SendEmailResult> {
  const doc = await loadOrderDoc(orderId);
  if (!doc) return { status: "failed" };
  const [message, invoice] = await Promise.all([buildOrderConfirmationEmail(doc), renderInvoicePdf(doc, doc.customer.locale)]);
  return sendEmail({
    type: "ORDER_CONFIRMATION",
    to: doc.customer.email,
    ...message,
    attachments: [{ filename: invoiceFilename(doc), content: invoice }],
    idempotencyKey: keys.confirmation(orderId),
    orderId,
  });
}

async function sendStaff(orderId: string): Promise<SendEmailResult> {
  const doc = await loadOrderDoc(orderId);
  if (!doc) return { status: "failed" };
  let to = await getStaffEmails();
  if (to.length === 0) {
    if (process.env.NODE_ENV === "production") {
      logger.warn("order.notify.no_staff_recipients", { orderId });
      return { status: "failed" };
    }
    to = ["staff@localhost"]; // dev outbox only
  }
  const [message, form] = await Promise.all([buildStaffOrderEmail(doc), renderOrderFormPdf(doc)]);
  return sendEmail({
    type: "STAFF_ORDER_NOTIFICATION",
    to,
    replyTo: doc.customer.email,
    ...message,
    attachments: [{ filename: orderFormFilename(doc), content: form }],
    idempotencyKey: keys.staff(orderId),
    orderId,
  });
}

async function sendStatus(orderId: string, status: OrderStatus): Promise<SendEmailResult> {
  const doc = await loadOrderDoc(orderId);
  if (!doc) return { status: "failed" };
  const message = await buildOrderStatusEmail(doc, status);
  return sendEmail({ type: "ORDER_STATUS_UPDATE", to: doc.customer.email, ...message, idempotencyKey: keys.status(orderId, status), orderId });
}

async function guard(label: string, ctx: Record<string, unknown>, fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (error) {
    logger.error(label, { ...ctx, error: error instanceof Error ? error : String(error) });
  }
}

/** After checkout: confirmation (+ invoice) to the buyer and notification (+ order form) to staff. */
export async function notifyOrderPlaced(orderId: string): Promise<void> {
  await Promise.all([
    guard("order.notify.confirmation_failed", { orderId }, () => sendConfirmation(orderId)),
    guard("order.notify.staff_failed", { orderId }, () => sendStaff(orderId)),
  ]);
}

/** After a status change in admin (brief §8: each transition emails the customer). */
export async function notifyOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  await guard("order.notify.status_failed", { orderId, status }, () => sendStatus(orderId, status));
}

/** Re-sends a failed or pending notification, rebuilt from the order, under the same key. */
export async function resendByKey(idempotencyKey: string): Promise<SendEmailResult> {
  const [kind, orderId, status] = idempotencyKey.split(":");
  if (kind === "order-confirmation" && orderId) return sendConfirmation(orderId);
  if (kind === "staff-order" && orderId) return sendStaff(orderId);
  if (kind === "order-status" && orderId && status && status in OrderStatus) return sendStatus(orderId, status as OrderStatus);
  return { status: "failed" };
}
