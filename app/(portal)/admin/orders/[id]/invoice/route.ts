import { isAppLocale } from "@/i18n/routing";
import { canAccessArea } from "@/lib/admin/guard";
import { getSessionUser } from "@/lib/auth/session";
import { loadOrderDoc } from "@/lib/orders/document-data";
import { invoiceFilename, renderInvoicePdf } from "@/lib/pdf/render";
import { pdfResponse } from "@/lib/pdf/response";

/** Staff copy of the customer invoice, in the customer's language (or ?lang=). */
export async function GET(req: Request, { params }: RouteContext<"/admin/orders/[id]/invoice">) {
  const user = await getSessionUser();
  if (!user || !canAccessArea(user.role, "orders")) return new Response("Forbidden", { status: 403 });
  const doc = await loadOrderDoc((await params).id);
  if (!doc) return new Response("Not found", { status: 404 });
  // ?lang=en|fa lets staff produce a copy in the other language on request.
  const lang = new URL(req.url).searchParams.get("lang");
  const locale = isAppLocale(lang) ? lang : doc.customer.locale;
  return pdfResponse(await renderInvoicePdf(doc, locale), invoiceFilename(doc), true);
}
