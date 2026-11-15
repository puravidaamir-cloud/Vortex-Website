import { renderToBuffer } from "@react-pdf/renderer";
import { loadMessages } from "@/i18n/request";
import type { AppLocale } from "@/i18n/routing";
import type { OrderDoc } from "@/lib/orders/document-data";
import { InvoiceDocument, OrderFormDocument } from "./documents";

/** PDF bytes for the customer invoice (in `locale`) and the Farsi warehouse order form. */
export async function renderInvoicePdf(doc: OrderDoc, locale: AppLocale): Promise<Buffer> {
  const messages = await loadMessages(locale);
  return renderToBuffer(<InvoiceDocument doc={doc} locale={locale} messages={messages} />);
}

export async function renderOrderFormPdf(doc: OrderDoc): Promise<Buffer> {
  const messages = await loadMessages("fa");
  return renderToBuffer(<OrderFormDocument doc={doc} messages={messages} />);
}

export const invoiceFilename = (doc: OrderDoc) => `vortex-invoice-${doc.orderNumber}.pdf`;
export const orderFormFilename = (doc: OrderDoc) => `vortex-order-form-${doc.orderNumber}.pdf`;
