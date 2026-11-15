import type { ReactNode } from "react";

/** White card that holds every auth form. */
export function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-foreground/10 sm:p-8">
      <h1 className="font-display text-3xl font-semibold text-navy">{title}</h1>
      {subtitle && <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>}
      <div className="mt-6">{children}</div>
      {footer && <div className="mt-6 border-t pt-4 text-sm text-muted-foreground">{footer}</div>}
    </div>
  );
}

/** Placeholder with the card's footprint while search params resolve. */
export function AuthCardSkeleton() {
  return <div className="h-96 animate-pulse rounded-xl bg-white ring-1 ring-foreground/10" aria-hidden />;
}
