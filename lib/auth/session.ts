import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Role } from "@/lib/generated/prisma/enums";
import { auth } from "./index";
import { canAccessPortal, homeForRole, PORTAL_LOGIN, type Portal } from "./routes";

/**
 * Data Access Layer for the session. Server Components, Server Actions and
 * Route Handlers call these helpers instead of trusting the proxy alone.
 * Reading the session reads cookies, so call them inside a <Suspense> boundary.
 */
export type SessionUser = { id: string; email: string; name: string | null; role: Role };

export async function getSessionUser(): Promise<SessionUser | null> {
  // Auth.js mints random CSRF values while it reads the session. Runtime
  // prefetching resolves headers()/cookies() during prerender but not
  // connection(), so this marks the read as request-time and keeps
  // crypto.getRandomValues out of prerendering.
  await connection();
  const session = await auth();
  const user = session?.user;
  if (!user?.id || !user.email) return null;
  return { id: user.id, email: user.email, name: user.name ?? null, role: user.role };
}

/** Signed-in user allowed into `portal`; otherwise redirects (login or the role's own home). */
export async function requirePortalUser(portal: Portal): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(PORTAL_LOGIN);
  if (!canAccessPortal(user.role, portal)) redirect(homeForRole(user.role));
  return user;
}
