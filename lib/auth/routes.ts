import type { Role } from "@/lib/generated/prisma/enums";

/**
 * RBAC route map (brief §5, Phase 2 update):
 *   /admin/*   → EMPLOYEE or ADMIN, Farsi-only
 *   /account/* → CUSTOMER, Farsi-only. Staff are sent to /admin instead.
 * Edge-safe (no DB, no Node APIs): used by proxy.ts and server code alike.
 */
export const ACCOUNT_HOME = "/account";
export const ADMIN_HOME = "/admin";
/** Portal sign-in is Farsi, matching the portal itself. */
export const PORTAL_LOGIN = "/fa/login";

export type Portal = "account" | "admin";

export const isStaff = (role: Role) => role === "ADMIN" || role === "EMPLOYEE";

export const homeForRole = (role: Role) => (isStaff(role) ? ADMIN_HOME : ACCOUNT_HOME);

export function portalFor(pathname: string): Portal | null {
  if (pathname === ADMIN_HOME || pathname.startsWith(`${ADMIN_HOME}/`)) return "admin";
  if (pathname === ACCOUNT_HOME || pathname.startsWith(`${ACCOUNT_HOME}/`)) return "account";
  return null;
}

/** May this role open this portal? */
export function canAccessPortal(role: Role, portal: Portal): boolean {
  return portal === "admin" ? isStaff(role) : !isStaff(role);
}

/**
 * Where to send a user after sign-in. Honours `callbackUrl` only when it is a
 * same-origin path the role may open. Absolute URLs, protocol-relative `//x`
 * and backslash tricks are rejected (open-redirect protection).
 */
export function postLoginRedirect(role: Role, callbackUrl: string | null | undefined): string {
  const home = homeForRole(role);
  if (!callbackUrl || !callbackUrl.startsWith("/") || callbackUrl.startsWith("//") || callbackUrl.includes("\\")) {
    return home;
  }
  const portal = portalFor(new URL(callbackUrl, "http://x").pathname);
  if (portal) return canAccessPortal(role, portal) ? callbackUrl : home;
  // Staff always land in the Farsi admin dashboard, never on public pages.
  return isStaff(role) ? home : callbackUrl;
}
