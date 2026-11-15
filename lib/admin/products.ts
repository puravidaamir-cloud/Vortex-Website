"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { requireArea } from "@/lib/admin/guard";
import { parseAmount } from "@/lib/admin/format";
import { applyPriceChanges } from "@/lib/admin/price";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import { db } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";
import { logger } from "@/lib/logger";
import { isAllowedImageUrl, storeProductImage } from "@/lib/s3";

const text = (max: number) => z.string().trim().max(max);

const productSchema = z.object({
  id: z.string().max(40).optional(),
  sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9-]{1,38}[A-Z0-9]$/),
  slug: z.string().trim().toLowerCase().regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/).max(80),
  categoryId: z.string().min(1).max(40),
  nameEn: text(160).min(1),
  nameFa: text(160).min(1),
  descEn: text(2000),
  descFa: text(2000),
  price: z.string().max(40),
  stock: z.number().int().min(0).max(100_000_000),
  active: z.boolean(),
  featured: z.boolean(),
  certifications: text(300),
  specs: z.array(z.object({ key: z.string().trim().regex(/^[A-Za-z][A-Za-z0-9]{0,39}$/), value: text(100).min(1) })).max(30),
  fitment: z.array(z.object({ make: text(60).min(1), model: text(60).min(1), years: text(40) })).max(50),
  images: z.array(z.string().max(500)).max(12),
});

export type ProductInput = z.input<typeof productSchema>;
export type ProductError = "invalid" | "sku_taken" | "slug_taken" | "unknown";
export type ProductResult = { ok: true; id: string } | { ok: false; error: ProductError; fields?: string[] };

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

/** Creates or updates a product (brief §8: product CRUD, multilingual fields, spec editor). */
export async function saveProductAction(input: ProductInput): Promise<ProductResult> {
  const parsed = productSchema.safeParse(input);
  const price = parsed.success ? parseAmount(parsed.data.price) : null;
  if (!parsed.success || price === null) {
    const fields = parsed.success ? ["price"] : [...new Set(parsed.error.issues.map((i) => String(i.path[0])))];
    return { ok: false, error: "invalid", fields };
  }
  const user = await requireArea("products");
  const d = parsed.data;
  if (d.images.some((u) => !isAllowedImageUrl(u))) return { ok: false, error: "invalid", fields: ["images"] };

  const slug = d.slug || slugify(d.nameEn) || slugify(d.sku);
  // Numbers stay numbers (formatted per locale on the site); everything else is text.
  const specs = Object.fromEntries(d.specs.map((s) => [s.key, /^\d+(\.\d+)?$/.test(s.value) ? Number(s.value) : s.value]));
  const data = {
    sku: d.sku,
    slug,
    categoryId: d.categoryId,
    name: d.nameEn,
    description: d.descEn || null,
    specs,
    fitment: d.fitment,
    certifications: d.certifications.split(/[,،]/).map((c) => c.trim()).filter(Boolean),
    images: d.images,
    stock: d.stock,
    active: d.active,
    featured: d.featured,
  };
  const newPrice = price === "" ? null : price;

  try {
    const id = await db.$transaction(async (tx) => {
      if (!d.id) {
        const created = await tx.product.create({ data: { ...data, price: newPrice, currency: "IRR" }, select: { id: true } });
        await tx.productTranslation.create({ data: { productId: created.id, locale: "fa", name: d.nameFa, description: d.descFa || null } });
        await tx.auditLog.create({ data: { actorUserId: user.id, action: "product.create", entity: "Product", entityId: created.id, diff: { sku: d.sku } } });
        if (newPrice !== null) {
          await tx.priceHistory.create({ data: { productId: created.id, oldPrice: null, newPrice, changedByUserId: user.id } });
        }
        return created.id;
      }
      const before = await tx.product.findUniqueOrThrow({ where: { id: d.id } });
      await tx.product.update({ where: { id: d.id }, data });
      await tx.productTranslation.upsert({
        where: { productId_locale: { productId: d.id, locale: "fa" } },
        create: { productId: d.id, locale: "fa", name: d.nameFa, description: d.descFa || null },
        update: { name: d.nameFa, description: d.descFa || null },
      });
      const changedFields = (Object.keys(data) as (keyof typeof data)[]).filter(
        (k) => JSON.stringify(before[k] ?? null) !== JSON.stringify(data[k] ?? null),
      );
      if (changedFields.length > 0) {
        await tx.auditLog.create({
          data: { actorUserId: user.id, action: "product.update", entity: "Product", entityId: d.id, diff: { fields: changedFields } },
        });
      }
      const oldPriceStr = before.price?.toFixed(2) ?? null;
      const newPriceStr = newPrice === null ? null : new Prisma.Decimal(newPrice).toFixed(2);
      if (oldPriceStr !== newPriceStr) {
        if (newPrice === null) {
          // Removing a price takes the product out of ordering; recorded in the audit log.
          await tx.product.update({ where: { id: d.id }, data: { price: null } });
          await tx.auditLog.create({
            data: { actorUserId: user.id, action: "product.price.update", entity: "Product", entityId: d.id, diff: { sku: d.sku, from: oldPriceStr, to: null, source: "product_form" } },
          });
        } else {
          await applyPriceChanges(tx, user.id, [{ productId: d.id, sku: d.sku, oldPrice: before.price, newPrice }], "product_form");
        }
      }
      return d.id;
    });
    updateTag(CATALOG_TAG);
    refresh();
    return { ok: true, id };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const target = String(error.meta?.target ?? "");
      return { ok: false, error: target.includes("slug") ? "slug_taken" : "sku_taken" };
    }
    logger.error("admin.product.save_failed", { error: error instanceof Error ? error : String(error) });
    return { ok: false, error: "unknown" };
  }
}

/** Uploads one product image; the form adds the returned URL to the product's image list. */
export async function uploadProductImageAction(formData: FormData): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  await requireArea("products");
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: "image_type" };
  try {
    return await storeProductImage(file);
  } catch (error) {
    logger.error("admin.product.upload_failed", { error: error instanceof Error ? error : String(error) });
    return { ok: false, error: "upload_failed" };
  }
}
