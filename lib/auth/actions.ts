"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError, CredentialsSignin } from "next-auth";
import type { z } from "zod";
import { buildAuthEmail } from "@/emails/auth";
import { isAppLocale, type AppLocale } from "@/i18n/routing";
import { db } from "@/lib/db";
import { localizedPath, localizedUrl, siteUrl } from "@/lib/email/links";
import { sendEmail } from "@/lib/email/send";
import { logger } from "@/lib/logger";
import { clientIp, LIMITS, rateLimit } from "@/lib/rate-limit";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
  type ValidationKey,
} from "@/lib/validation/auth";
import { toLoginErrorCode, type LoginErrorCode } from "./errors";
import { signIn, signOut } from "./index";
import { hashPassword } from "./password";
import { PORTAL_LOGIN, postLoginRedirect } from "./routes";
import { createToken, hashToken, RESET_TOKEN_TTL_MS, VERIFY_TOKEN_TTL_MS } from "./tokens";

/*
 * Auth Server Actions. Each one validates with Zod, rate-limits, then mutates
 * (brief §5). Flows that take an email address always answer the same way,
 * whether or not an account exists, so they can't be used to discover accounts.
 */

export type FieldErrors = Partial<Record<string, ValidationKey>>;
export type ActionResult<E extends string = never> = { ok: true } | { ok: false; error?: E; fieldErrors?: FieldErrors };

function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message as ValidationKey;
  }
  return out;
}

const localeOf = (value: unknown): AppLocale => (isAppLocale(value) ? value : "en");
const requestIp = async () => clientIp(await headers());

// ─── Login ──────────────────────────────────────────────────────────────────

export async function loginAction(input: LoginInput): Promise<ActionResult<LoginErrorCode>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };
  const { email, password, callbackUrl } = parsed.data;

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (error) {
    if (error instanceof CredentialsSignin) return { ok: false, error: toLoginErrorCode(error.code) };
    if (error instanceof AuthError) {
      logger.error("auth.login.failed", { error });
      return { ok: false, error: "unknown" };
    }
    throw error;
  }

  // Role decides the landing page: staff → /admin (Farsi), customers → /account.
  const user = await db.user.findUnique({ where: { email }, select: { role: true } });
  redirect(postLoginRedirect(user?.role ?? "CUSTOMER", callbackUrl));
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: PORTAL_LOGIN });
}

// ─── Registration & email verification ─────────────────────────────────────

export async function registerAction(input: RegisterInput, locale: string): Promise<ActionResult<"rate_limited" | "unknown">> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };
  const data = parsed.data;
  const userLocale = localeOf(locale);

  if (!(await rateLimit(`register:${await requestIp()}`, LIMITS.register.limit, LIMITS.register.windowMs)).ok) {
    return { ok: false, error: "rate_limited" };
  }

  const existing = await db.user.findUnique({ where: { email: data.email }, select: { id: true, emailVerified: true } });
  if (existing) {
    // Same response as a new sign-up. If the earlier sign-up was never
    // verified, send a fresh link so the owner can finish it.
    if (!existing.emailVerified) await sendVerificationEmail(data.email);
    return { ok: true };
  }

  try {
    await db.user.create({
      data: {
        email: data.email,
        name: data.name,
        company: data.company || null,
        phone: data.phone || null,
        passwordHash: await hashPassword(data.password),
        role: "CUSTOMER",
        locale: userLocale,
      },
    });
  } catch (error) {
    // Unique violation from a concurrent duplicate sign-up: treat as existing.
    if (error instanceof Error && "code" in error && error.code === "P2002") return { ok: true };
    logger.error("auth.register.failed", { error: error instanceof Error ? error : String(error) });
    return { ok: false, error: "unknown" };
  }

  await sendVerificationEmail(data.email);
  return { ok: true };
}

/** Issues a new 24h verification token (replacing older ones) and emails it. */
async function sendVerificationEmail(email: string): Promise<void> {
  const user = await db.user.findUnique({ where: { email }, select: { name: true, locale: true, emailVerified: true, active: true } });
  if (!user || user.emailVerified || !user.active) return;

  const token = createToken();
  await db.$transaction([
    db.verificationToken.deleteMany({ where: { identifier: email } }),
    db.verificationToken.create({ data: { identifier: email, token: token.hash, expires: new Date(Date.now() + VERIFY_TOKEN_TTL_MS) } }),
  ]);

  const actionUrl = localizedUrl(user.locale, "/verify-email", { token: token.raw });
  const message = await buildAuthEmail({ kind: "verify", locale: user.locale, name: user.name, actionUrl, siteUrl: siteUrl() });
  await sendEmail({
    type: "VERIFY_EMAIL",
    to: email,
    ...message,
    idempotencyKey: `verify-email:${token.hash.slice(0, 32)}`,
    devLink: actionUrl,
  });
}

export async function resendVerificationAction(input: ForgotPasswordInput): Promise<ActionResult<"rate_limited">> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };
  const { email } = parsed.data;
  if (!(await rateLimit(`verify-send:${await requestIp()}:${email}`, LIMITS.emailSend.limit, LIMITS.emailSend.windowMs)).ok) {
    return { ok: false, error: "rate_limited" };
  }
  await sendVerificationEmail(email);
  return { ok: true };
}

export async function verifyEmailAction(input: { token: string }): Promise<ActionResult<"invalid" | "expired" | "unknown">> {
  const parsed = verifyEmailSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  if (!(await rateLimit(`verify:${await requestIp()}`, LIMITS.tokenSubmit.limit, LIMITS.tokenSubmit.windowMs)).ok) {
    return { ok: false, error: "invalid" };
  }

  const record = await db.verificationToken.findFirst({ where: { token: hashToken(parsed.data.token) } });
  if (!record) return { ok: false, error: "invalid" };
  if (record.expires.getTime() < Date.now()) {
    await db.verificationToken.deleteMany({ where: { identifier: record.identifier, token: record.token } });
    return { ok: false, error: "expired" };
  }

  await db.$transaction([
    db.user.updateMany({ where: { email: record.identifier, emailVerified: null }, data: { emailVerified: new Date() } }),
    db.verificationToken.deleteMany({ where: { identifier: record.identifier } }),
  ]);
  return { ok: true };
}

// ─── Password reset ─────────────────────────────────────────────────────────

export async function forgotPasswordAction(input: ForgotPasswordInput): Promise<ActionResult<"rate_limited">> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };
  const { email } = parsed.data;
  if (!(await rateLimit(`reset-send:${await requestIp()}:${email}`, LIMITS.emailSend.limit, LIMITS.emailSend.windowMs)).ok) {
    return { ok: false, error: "rate_limited" };
  }

  const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true, locale: true, active: true } });
  if (!user || !user.active) return { ok: true }; // same answer either way

  const token = createToken();
  const record = await db.$transaction(async (tx) => {
    // One live reset link at a time: requesting a new one revokes the old.
    await tx.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
    return tx.passwordResetToken.create({
      data: { userId: user.id, tokenHash: token.hash, expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS) },
    });
  });

  const actionUrl = localizedUrl(user.locale, "/reset-password", { token: token.raw });
  const message = await buildAuthEmail({ kind: "reset", locale: user.locale, name: user.name, actionUrl, siteUrl: siteUrl() });
  await sendEmail({ type: "PASSWORD_RESET", to: email, ...message, idempotencyKey: `password-reset:${record.id}`, devLink: actionUrl });
  return { ok: true };
}

export async function resetPasswordAction(input: ResetPasswordInput, locale: string): Promise<ActionResult<"invalid" | "unknown">> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    const errors = fieldErrors(parsed.error);
    return errors.token ? { ok: false, error: "invalid" } : { ok: false, fieldErrors: errors };
  }
  if (!(await rateLimit(`reset:${await requestIp()}`, LIMITS.tokenSubmit.limit, LIMITS.tokenSubmit.windowMs)).ok) {
    return { ok: false, error: "invalid" };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const tokenHash = hashToken(parsed.data.token);

  const ok = await db.$transaction(async (tx) => {
    const record = await tx.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) return false;
    // Single use, even under concurrent submits: only one update can flip usedAt.
    const claimed = await tx.passwordResetToken.updateMany({ where: { id: record.id, usedAt: null }, data: { usedAt: new Date() } });
    if (claimed.count !== 1) return false;

    const user = await tx.user.findUnique({ where: { id: record.userId }, select: { emailVerified: true } });
    await tx.user.update({
      where: { id: record.userId },
      data: {
        passwordHash,
        // Signs the user out on every other device at the next session check.
        sessionVersion: { increment: 1 },
        // The reset link proves the user owns the inbox.
        emailVerified: user?.emailVerified ?? new Date(),
      },
    });
    await tx.passwordResetToken.deleteMany({ where: { userId: record.userId, id: { not: record.id } } });
    return true;
  });

  if (!ok) return { ok: false, error: "invalid" };
  redirect(localizedPath(localeOf(locale), "/login", { notice: "reset" }));
}
