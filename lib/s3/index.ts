import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Product image storage (brief §2: S3-compatible, Cloudflare R2 or AWS S3).
 *
 * With S3_BUCKET / S3_ACCESS_KEY_ID / S3_SECRET_ACCESS_KEY / S3_PUBLIC_BASE_URL
 * (+ S3_ENDPOINT for R2, S3_REGION) set, files go to the bucket. Without them
 * in development they're written to public/uploads (gitignored); in
 * production that's refused, because the server filesystem isn't durable.
 */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type UploadError = "image_type" | "image_size" | "upload_failed";

const SIGNATURES: { ext: "jpg" | "png" | "webp"; type: string; test: (b: Uint8Array) => boolean }[] = [
  { ext: "jpg", type: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: "png", type: "image/png", test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  {
    ext: "webp",
    type: "image/webp",
    test: (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
];

function s3Config() {
  const { S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_BASE_URL, S3_ENDPOINT, S3_REGION } = process.env;
  if (!S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY || !S3_PUBLIC_BASE_URL) return null;
  return {
    bucket: S3_BUCKET,
    publicBase: S3_PUBLIC_BASE_URL.replace(/\/+$/, ""),
    client: new S3Client({
      region: S3_REGION || "auto",
      endpoint: S3_ENDPOINT || undefined,
      credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY },
    }),
  };
}

/** Where uploaded image URLs may point; used to validate image lists sent back by forms. */
export function isAllowedImageUrl(url: string): boolean {
  if (url.startsWith("/uploads/products/")) return process.env.NODE_ENV !== "production";
  const base = process.env.S3_PUBLIC_BASE_URL?.replace(/\/+$/, "");
  return Boolean(base && url.startsWith(`${base}/products/`));
}

export async function storeProductImage(file: File): Promise<{ ok: true; url: string } | { ok: false; error: UploadError }> {
  if (file.size === 0 || file.size > MAX_IMAGE_BYTES) return { ok: false, error: "image_size" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  // Trust the bytes, not the browser-declared type or the file name.
  const kind = SIGNATURES.find((s) => s.test(bytes));
  if (!kind) return { ok: false, error: "image_type" };

  const key = `products/${new Date().getUTCFullYear()}/${randomUUID()}.${kind.ext}`;
  const s3 = s3Config();
  if (s3) {
    await s3.client.send(
      new PutObjectCommand({ Bucket: s3.bucket, Key: key, Body: bytes, ContentType: kind.type, CacheControl: "public, max-age=31536000, immutable" }),
    );
    return { ok: true, url: `${s3.publicBase}/${key}` };
  }
  if (process.env.NODE_ENV === "production") return { ok: false, error: "upload_failed" };
  const target = path.join(process.cwd(), "public", "uploads", key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
  return { ok: true, url: `/uploads/${key}` };
}
