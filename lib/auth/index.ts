import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { clientIp, LIMITS, rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation/auth";
import { AccountDisabled, EmailNotVerified, InvalidCredentials, LoginRateLimited } from "./errors";
import { verifyPassword } from "./password";

const DAY = 24 * 60 * 60;
/** How often a live session is re-checked against the database. */
const RECHECK_MS = 5 * 60 * 1000;

/**
 * Auth.js v5: Credentials (email + password), JWT sessions (brief §5).
 *
 * The JWT carries the user id, role and `sessionVersion`. Every 5 minutes the
 * jwt callback re-reads the user. A deactivated account or a bumped
 * sessionVersion (password reset) ends the session. A role change takes effect
 * at that check too.
 *
 * Used by proxy.ts as well (Next 16 proxy runs on Node.js), so the rolling
 * refresh cookie is written on page navigations.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 7 * DAY, updateAge: DAY },
  pages: { signIn: "/login", error: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) throw new InvalidCredentials();
        const { email, password } = parsed.data;

        // 5 attempts / 15 min per IP + email (brief §5). Checked here, not just in
        // the action, so a direct POST to /api/auth/callback/credentials is limited too.
        const key = `login:${clientIp(request.headers)}:${email}`;
        if (!(await rateLimit(key, LIMITS.login.limit, LIMITS.login.windowMs)).ok) throw new LoginRateLimited();

        const user = await db.user.findUnique({
          where: { email },
          select: { id: true, email: true, name: true, role: true, passwordHash: true, active: true, emailVerified: true, sessionVersion: true },
        });
        // Always run bcrypt, even for unknown emails, so timing doesn't reveal accounts.
        const valid = await verifyPassword(password, user?.passwordHash);
        if (!user || !valid) throw new InvalidCredentials();
        // Only reveal these states to someone who knows the password.
        if (!user.active) throw new AccountDisabled();
        if (!user.emailVerified) throw new EmailNotVerified();

        await resetRateLimit(key, LIMITS.login.limit, LIMITS.login.windowMs);
        return { id: user.id, email: user.email, name: user.name, role: user.role, sessionVersion: user.sessionVersion };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        // Fresh sign-in.
        if (!user.id) return null;
        return { ...token, uid: user.id, role: user.role, sv: user.sessionVersion, checkedAt: Date.now() };
      }
      if (!token.uid) return null;
      if (Date.now() - (token.checkedAt ?? 0) < RECHECK_MS) return token;

      try {
        const current = await db.user.findUnique({
          where: { id: token.uid },
          select: { name: true, email: true, role: true, active: true, sessionVersion: true },
        });
        if (!current || !current.active || current.sessionVersion !== token.sv) return null; // sign out
        return { ...token, name: current.name, email: current.email, role: current.role, checkedAt: Date.now() };
      } catch (error) {
        // A DB hiccup shouldn't sign everyone out. Keep the token and retry on the next request.
        logger.warn("auth.session.recheck_failed", { error: error instanceof Error ? error : String(error) });
        return token;
      }
    },
    session({ session, token }) {
      session.user.id = token.uid;
      session.user.role = token.role;
      return session;
    },
  },
  logger: {
    error(error) {
      // Wrong passwords, unverified emails etc. are expected traffic, not errors.
      if (error instanceof CredentialsSignin) return;
      logger.error("auth.error", { error });
    },
    warn(code) {
      logger.warn("auth.warn", { code });
    },
  },
});
