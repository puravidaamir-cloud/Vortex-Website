import { Ratelimit, type Duration } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { logger } from "@/lib/logger";

/**
 * Fixed-window rate limiter (brief §5).
 *
 * - With Upstash Redis configured (UPSTASH_REDIS_REST_URL + _TOKEN, or the
 *   KV_REST_API_* names the Vercel Marketplace integration sets), limits are
 *   shared by every server instance. Needed on Vercel, where each function
 *   instance has its own memory.
 * - Without it (local development, one server) an in-memory store is used.
 *
 * If Redis is unreachable the check falls back to memory rather than locking
 * everyone out.
 */
export type RateLimitResult = { ok: boolean; remaining: number; resetAt: number };

// --- In-memory store -------------------------------------------------------
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();
let lastSweep = 0;

function memoryLimit(key: string, limit: number, windowMs: number): RateLimitResult {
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

// --- Upstash Redis ---------------------------------------------------------
const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const redis = redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;

/** One limiter per (limit, window) pair; keys carry the action name. */
const limiters = new Map<string, Ratelimit>();
function limiterFor(limit: number, windowMs: number): Ratelimit | null {
  if (!redis) return null;
  const id = `${limit}:${windowMs}`;
  let rl = limiters.get(id);
  if (!rl) {
    rl = new Ratelimit({
      redis,
      limiter: Ratelimit.fixedWindow(limit, `${windowMs} ms` as Duration),
      prefix: `vx:rl:${id}`,
      analytics: false,
      timeout: 1500,
    });
    limiters.set(id, rl);
  }
  return rl;
}

export const rateLimitBackend = () => (redis ? "upstash" : "memory");

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const rl = limiterFor(limit, windowMs);
  if (rl) {
    try {
      const r = await rl.limit(key);
      return { ok: r.success, remaining: r.remaining, resetAt: r.reset };
    } catch (error) {
      logger.warn("rate_limit.redis_failed", { error: error instanceof Error ? error.message : String(error) });
    }
  }
  return memoryLimit(key, limit, windowMs);
}

/** Clear a key, e.g. after a successful sign-in. Never throws. */
export async function resetRateLimit(key: string, limit: number, windowMs: number): Promise<void> {
  buckets.delete(key);
  const rl = limiterFor(limit, windowMs);
  if (!rl) return;
  try {
    await rl.resetUsedTokens(key);
  } catch (error) {
    logger.warn("rate_limit.reset_failed", { error: error instanceof Error ? error.message : String(error) });
  }
}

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
  contact: { limit: 5, windowMs: 60 * MIN },
  order: { limit: 10, windowMs: 60 * MIN },
} as const;
