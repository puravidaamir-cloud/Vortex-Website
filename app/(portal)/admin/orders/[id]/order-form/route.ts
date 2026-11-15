import { canAccessArea } from "@/lib/admin/guard";
import { getSessionUser } from "@/lib/auth/session";
import { loadOrderDoc } from "@/lib/orders/document-data";
import { orderFormFilename, renderOrderFormPdf } from "@/lib/pdf/render";
import { pdfResponse } from "@/lib/pdf/response";

/** Warehouse order form PDF (brief §8: generate & download for any order). */
export async function GET(_req: Request, { params }: RouteContext<"/admin/orders/[id]/order-form">) {
  const user = await getSessionUser();
  if (!user || !canAccessArea(user.role, "orders")) return new Response("Forbidden", { status: 403 });
  const doc = await loadOrderDoc((await params).id);
  if (!doc) return new Response("Not found", { status: 404 });
  return pdfResponse(await renderOrderFormPdf(doc), orderFormFilename(doc), true);
}
