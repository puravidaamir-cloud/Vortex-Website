import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { canAccessArea, type AdminArea } from "@/lib/admin/guard";
import { getSessionUser } from "@/lib/auth/session";

const ITEMS: { area: AdminArea; href: string }[] = [
  { area: "dashboard", href: "/admin" },
  { area: "orders", href: "/admin/orders" },
  { area: "products", href: "/admin/products" },
  { area: "pricing", href: "/admin/pricing" },
  { area: "customers", href: "/admin/customers" },
  { area: "settings", href: "/admin/settings" },
];

/** Admin sub-navigation; admin-only sections are hidden from employees. Reads the session (Suspense). */
export async function AdminNav({ active }: { active?: AdminArea }) {
  const [user, t] = await Promise.all([getSessionUser(), getTranslations("Admin.nav")]);
  if (!user) return null;
  return (
    <ul className="mx-auto flex w-full max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8">
      {ITEMS.filter((i) => canAccessArea(user.role, i.area)).map((i) => (
        <li key={i.area}>
          <Link
            href={i.href}
            aria-current={i.area === active ? "page" : undefined}
            className="block border-b-2 border-transparent px-3 py-3 text-sm font-semibold whitespace-nowrap text-navy/75 hover:text-navy aria-[current=page]:border-brand-red aria-[current=page]:text-navy"
          >
            {t(i.area)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
