"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { parseAmount } from "@/lib/admin/format";
import { requireArea } from "@/lib/admin/guard";
import { applyPriceChanges, type PriceChange } from "@/lib/admin/price";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import { db } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";
import { logger } from "@/lib/logger";

const changesSchema = z.array(z.object({ productId: z.string().min(1).max(40), price: z.string().max(40) })).max(5000);

export type SavePricesResult = { ok: true; count: number } | { ok: false; error: "invalid" | "unknown"; productIds?: string[] };

/**
 * Bulk price update (brief §8). Only real changes are written; each goes to
 * PriceHistory + AuditLog in one transaction, then the catalog cache refreshes.
 */
export async function savePricesAction(input: { productId: string; price: string }[], source: "bulk" | "csv" = "bulk"): Promise<SavePricesResult> {
  const parsed = changesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const user = await requireArea("pricing");

  const bad: string[] = [];
  const wanted = new Map<string, string>();
  for (const c of parsed.data) {
    const amount = parseAmount(c.price);
    if (!amount) bad.push(c.productId); // empty or invalid; bulk pricing only sets prices
    else wanted.set(c.productId, amount);
  }
  if (bad.length > 0) return { ok: false, error: "invalid", productIds: bad };

  const products = await db.product.findMany({ where: { id: { in: [...wanted.keys()] } }, select: { id: true, sku: true, price: true } });
  const changes: PriceChange[] = products.flatMap((p) => {
    const next = new Prisma.Decimal(wanted.get(p.id) as string);
    return p.price?.equals(next) ? [] : [{ productId: p.id, sku: p.sku, oldPrice: p.price, newPrice: next.toFixed(2) }];
  });
  if (changes.length === 0) return { ok: true, count: 0 };

  try {
    await db.$transaction((tx) => applyPriceChanges(tx, user.id, changes, source), { timeout: 60_000, maxWait: 10_000 });
  } catch (error) {
    logger.error("admin.pricing.save_failed", { error: error instanceof Error ? error : String(error) });
    return { ok: false, error: "unknown" };
  }
  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true, count: changes.length };
}

export type CsvRow = {
  line: number;
  sku: string;
  price: string;
  productId?: string;
  name?: string;
  oldPrice?: string | null;
  currency?: string;
  status: "ok" | "unchanged" | "unknown_sku" | "invalid_price";
};

/** Parses an uploaded CSV (columns sku, price; comma, semicolon or tab) and matches it against the catalog. */
export async function previewCsvAction(csv: string): Promise<{ ok: true; rows: CsvRow[] } | { ok: false; error: "csv" }> {
  await requireArea("pricing");
  if (typeof csv !== "string" || csv.length > 500_000) return { ok: false, error: "csv" };
  const lines = csv.replace(/^﻿/, "").split(/\r?\n/);
  const split = (l: string) => l.split(/[,;\t]/).map((c) => c.trim().replace(/^"(.*)"$/, "$1").trim());
  const header = split(lines[0] ?? "").map((h) => h.toLowerCase());
  const skuCol = header.indexOf("sku");
  const priceCol = header.indexOf("price");
  if (skuCol < 0 || priceCol < 0) return { ok: false, error: "csv" };

  const raw = lines
    .slice(1)
    .map((l, i) => ({ line: i + 2, cells: split(l) }))
    .filter((r) => r.cells.some(Boolean))
    .slice(0, 5000)
    .map((r) => ({ line: r.line, sku: (r.cells[skuCol] ?? "").toUpperCase(), price: r.cells[priceCol] ?? "" }));

  const products = await db.product.findMany({
    where: { sku: { in: raw.map((r) => r.sku) } },
    select: { id: true, sku: true, price: true, currency: true, name: true, translations: { where: { locale: "fa" }, select: { name: true } } },
  });
  const bySku = new Map(products.map((p) => [p.sku, p]));
  const rows: CsvRow[] = raw.map((r) => {
    const p = bySku.get(r.sku);
    if (!p) return { ...r, status: "unknown_sku" };
    const amount = parseAmount(r.price);
    const base = { ...r, productId: p.id, name: p.translations[0]?.name ?? p.name, oldPrice: p.price?.toFixed(2) ?? null, currency: p.currency };
    if (!amount) return { ...base, status: "invalid_price" };
    const unchanged = p.price?.equals(new Prisma.Decimal(amount)) ?? false;
    return { ...base, price: amount, status: unchanged ? "unchanged" : "ok" };
  });
  return { ok: true, rows };
}
