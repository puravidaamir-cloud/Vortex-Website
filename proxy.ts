import { NextResponse } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";
import { auth } from "@/lib/auth";
import { canAccessPortal, homeForRole, PORTAL_LOGIN, portalFor } from "@/lib/auth/routes";

const intl = createIntlMiddleware(routing);

/** Public pages that make no sense once signed in. */
const GUEST_ONLY = new Set(["/login", "/register"]);

/** `/fa/login` → `/login`, `/fa` → `/`. */
function stripLocale(pathname: string): string {
  for (const locale of routing.locales) {
    if (pathname === `/${locale}`) return "/";
    if (pathname.startsWith(`/${locale}/`)) return pathname.slice(locale.length + 1);
  }
  return pathname;
}

/**
 * 1. Portal (/account, /admin): RBAC only. These routes are Farsi-only and never
 *    pass through locale routing, so no language prefix or switcher applies.
 * 2. Everything else: next-intl locale routing (English at /, Farsi at /fa).
 *
 * Pages and Server Actions re-check the session themselves (lib/auth/session.ts).
 * The proxy is the first gate, not the only one.
 */
export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const user = req.auth?.user;
  const portal = portalFor(pathname);

  if (portal) {
    if (!user) {
      const login = new URL(PORTAL_LOGIN, req.nextUrl);
      login.searchParams.set("callbackUrl", pathname + search);
      return NextResponse.redirect(login);
    }
    // Customers can't open /admin; staff are always sent to the Farsi admin dashboard.
    if (!canAccessPortal(user.role, portal)) {
      return NextResponse.redirect(new URL(homeForRole(user.role), req.nextUrl));
    }
    return NextResponse.next();
  }

  if (user && GUEST_ONLY.has(stripLocale(pathname))) {
    return NextResponse.redirect(new URL(homeForRole(user.role), req.nextUrl));
  }

  return intl(req);
});

export const config = {
  // Everything except API routes, Next internals and files with an extension.
  // Generated share images (opengraph-image) are served as-is: no locale redirect, so crawlers get the PNG directly.
  matcher: ["/((?!api|_next|_vercel|.*opengraph-image|.*\\..*).*)"],
};
