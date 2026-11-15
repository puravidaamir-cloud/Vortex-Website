import { getSessionUser, type SessionUser } from "@/lib/auth/session";
import { isStaff } from "@/lib/auth/routes";

/**
 * Admin permissions (brief §5, §8):
 *   EMPLOYEE + ADMIN → dashboard, orders, products, pricing
 *   ADMIN only       → customers, settings
 * Pages check these, and every admin Server Action re-checks before mutating.
 */
export type AdminArea = "dashboard" | "orders" | "products" | "pricing" | "customers" | "settings";

const ADMIN_ONLY: ReadonlySet<AdminArea> = new Set(["customers", "settings"]);

export const canAccessArea = (role: SessionUser["role"], area: AdminArea) =>
  isStaff(role) && (!ADMIN_ONLY.has(area) || role === "ADMIN");

export class AdminForbidden extends Error {
  constructor() {
    super("forbidden");
  }
}

/** For Server Actions: the signed-in staff user allowed into `area`, or throws. */
export async function requireArea(area: AdminArea): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || !canAccessArea(user.role, area)) throw new AdminForbidden();
  return user;
}
