/**
 * Fixed-window rate limiter, in memory.
 *
 * Fine for development and a single server. On serverless each instance has its
 * own memory, so Phase 7 swaps the store for Upstash Redis
 * (UPSTASH_REDIS_REST_URL) behind this same interface.
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
let lastSweep = 0;

export type RateLimitResult = { ok: boolean; remaining: number; resetAt: number };

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  if (now - lastSweep > 60_000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    lastSweep = now;
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, resetAt: now + windowMs };
  }
  bucket.count += 1;
  return { ok: bucket.count <= limit, remaining: Math.max(0, limit - bucket.count), resetAt: bucket.resetAt };
}

/** Clear a key, e.g. after a successful sign-in. */
export const resetRateLimit = (key: string) => void buckets.delete(key);

/** Best-effort client IP from proxy headers (Vercel sets x-forwarded-for). */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
}

const MIN = 60_000;
/** Limits from brief §5: login 5 per 15 min per IP + email. */
export const LIMITS = {
  login: { limit: 5, windowMs: 15 * MIN },
  register: { limit: 5, windowMs: 60 * MIN },
  emailSend: { limit: 3, windowMs: 15 * MIN },
  tokenSubmit: { limit: 10, windowMs: 15 * MIN },
} as const;
