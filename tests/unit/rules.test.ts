import { describe, expect, it } from "vitest";
import { TRANSITIONS } from "@/lib/admin/order-status";
import { LIMITS, rateLimit, rateLimitBackend, resetRateLimit } from "@/lib/rate-limit";
import { loginSchema, registerSchema } from "@/lib/validation/auth";

describe("order status workflow", () => {
  it("ends at DELIVERED and CANCELLED", () => {
    expect(TRANSITIONS.DELIVERED).toEqual([]);
    expect(TRANSITIONS.CANCELLED).toEqual([]);
  });

  it("allows cancelling until the order ships, and never moves backwards", () => {
    for (const s of ["PENDING", "CONFIRMED", "PROCESSING"] as const) expect(TRANSITIONS[s]).toContain("CANCELLED");
    expect(TRANSITIONS.SHIPPED).not.toContain("CANCELLED");
    expect(TRANSITIONS.CONFIRMED).not.toContain("PENDING");
  });
});

describe("rate limiting (in-memory backend)", () => {
  it("uses memory when Upstash is not configured", () => {
    expect(rateLimitBackend()).toBe("memory");
  });

  it("allows 5 sign-in attempts per window, then blocks; reset clears it", async () => {
    const { limit, windowMs } = LIMITS.login;
    const key = `test:${crypto.randomUUID()}`;
    for (let i = 0; i < limit; i++) expect((await rateLimit(key, limit, windowMs)).ok).toBe(true);
    expect((await rateLimit(key, limit, windowMs)).ok).toBe(false);
    expect((await rateLimit(`${key}:other`, limit, windowMs)).ok).toBe(true);
    await resetRateLimit(key, limit, windowMs);
    expect((await rateLimit(key, limit, windowMs)).ok).toBe(true);
  });
});

describe("auth validation", () => {
  it("normalizes email case and whitespace", () => {
    expect(loginSchema.parse({ email: "  Buyer@Vortex.TEST ", password: "x" }).email).toBe("buyer@vortex.test");
  });

  it("rejects passwords over bcrypt's 72-byte limit, counting Persian as 2 bytes", () => {
    const base = { name: "A", email: "a@b.co" };
    const persian = "ر".repeat(37); // 74 bytes
    const r = registerSchema.safeParse({ ...base, password: persian, confirmPassword: persian });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("passwordTooLong");
  });

  it("requires matching passwords", () => {
    const r = registerSchema.safeParse({ name: "A", email: "a@b.co", password: "long-enough-1", confirmPassword: "long-enough-2" });
    expect(r.error?.issues.map((i) => i.path.join("."))).toEqual(["confirmPassword"]);
  });
});
