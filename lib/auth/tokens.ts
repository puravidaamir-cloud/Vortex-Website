import { createHash, randomBytes } from "node:crypto";

export const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24h (brief §5)
export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1h, single use (brief §5)

/** SHA-256 of an emailed token. Only the hash is stored, so a DB leak can't be replayed. */
export const hashToken = (raw: string) => createHash("sha256").update(raw).digest("hex");

/** 256-bit random token for an email link, plus the hash to store. */
export function createToken(): { raw: string; hash: string } {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: hashToken(raw) };
}
