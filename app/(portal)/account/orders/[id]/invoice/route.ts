import { isAppLocale } from "@/i18n/routing";
import { getSessionUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { loadOrderDoc } from "@/lib/orders/document-data";
import { invoiceFilename, renderInvoicePdf } from "@/lib/pdf/render";
import { pdfResponse } from "@/lib/pdf/response";

/** Buyer invoice download (brief §7). Only the buyer who placed the order; in their language. */
export async function GET(_req: Request, { params }: RouteContext<"/account/orders/[id]/invoice">) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user || user.role !== "CUSTOMER") return new Response("Not found", { status: 404 });
  const owned = await db.order.findFirst({ where: { id, userId: user.id }, select: { id: true } });
  if (!owned) return new Response("Not found", { status: 404 });
  const doc = await loadOrderDoc(id);
  if (!doc) return new Response("Not found", { status: 404 });
  const locale = isAppLocale(doc.customer.locale) ? doc.customer.locale : "fa";
  return pdfResponse(await renderInvoicePdf(doc, locale), invoiceFilename(doc));
}
