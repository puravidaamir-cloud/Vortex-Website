import { canAccessArea } from "@/lib/admin/guard";
import { getSessionUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

const cell = (v: string) => (/[",;\n\r\t]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** CSV export of current prices (brief §8). Same columns the import accepts: sku, price. */
export async function GET() {
  const user = await getSessionUser();
  if (!user || !canAccessArea(user.role, "pricing")) return new Response("Forbidden", { status: 403 });

  const products = await db.product.findMany({
    orderBy: [{ category: { sortOrder: "asc" } }, { sku: "asc" }],
    select: { sku: true, name: true, price: true, currency: true, stock: true, active: true, translations: { where: { locale: "fa" }, select: { name: true } } },
  });
  const rows = [
    ["sku", "price", "currency", "name_fa", "name_en", "stock", "active"],
    ...products.map((p) => [p.sku, p.price?.toFixed(2).replace(/\.00$/, "") ?? "", p.currency, p.translations[0]?.name ?? "", p.name, String(p.stock), p.active ? "1" : "0"]),
  ];
  // BOM so Excel reads the Farsi names as UTF-8.
  const body = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
  const date = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vortex-prices-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
