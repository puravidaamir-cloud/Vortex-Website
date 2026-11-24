"use client";

import { useId, useState } from "react";
import { Menu, X } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type NavItem = { href: "/products" | "/quality" | "/about" | "/contact"; label: string };

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** Desktop navigation. Marks the current section with aria-current. */
export function NavLinks({ items, label }: { items: NavItem[]; label: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="hidden md:block">
      <ul className="flex items-center gap-1">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative rounded-sm px-3 py-2 text-sm font-semibold text-navy/80 transition-colors hover:text-navy",
                  "after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:bg-brand-red after:opacity-0 aria-[current=page]:text-navy aria-[current=page]:after:opacity-100",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Small-screen menu: a disclosure button and a panel below the header. */
export function MobileMenu({
  items,
  label,
  openLabel,
  closeLabel,
  children,
}: {
  items: NavItem[];
  label: string;
  openLabel: string;
  closeLabel: string;
  /** Server-rendered account link (sign in, or the user's portal). */
  children?: React.ReactNode;
}) {
  const pathname = usePathname();
  // Remember which page the menu was opened on: navigating elsewhere closes it
  // with no effect needed.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (fn: (v: boolean) => boolean) => setOpenOn(fn(open) ? pathname : null);
  const panelId = useId();

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? closeLabel : openLabel}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-10 items-center justify-center rounded-md text-navy hover:bg-secondary"
      >
        {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
      </button>
      <nav id={panelId} aria-label={label} hidden={!open} className="absolute inset-x-0 top-full z-40 border-b bg-white shadow-md">
        <ul className="mx-auto flex max-w-7xl flex-col px-4 py-2">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
                onClick={() => setOpenOn(null)}
                className="block rounded-sm px-2 py-3 text-base font-semibold text-navy aria-[current=page]:text-brand-red"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        {children && <div className="mx-auto max-w-7xl border-t px-4 py-3">{children}</div>}
      </nav>
    </div>
  );
}
