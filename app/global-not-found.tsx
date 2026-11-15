import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { Logo, VortexAccent } from "@/components/brand";
import { fontVariables } from "@/lib/fonts";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "404 | Vortex",
  robots: { index: false },
};

/**
 * App-wide 404 for unmatched URLs. Two root layouts (public site + portal)
 * means no single layout to compose it from, so it carries its own <html>
 * and shows both languages.
 */
export default function GlobalNotFound() {
  return (
    <html lang="en" className={cn("h-full font-sans antialiased", fontVariables)}>
      <body className="flex min-h-full flex-col bg-paper text-foreground">
        <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-16 text-center">
          <Logo className="h-12 w-auto" />
          <div className="grid gap-8 sm:grid-cols-2 sm:gap-12">
            <section lang="en" dir="ltr">
              <h1 className="font-display text-3xl font-semibold text-navy">Page not found</h1>
              <p className="mt-2 text-muted-foreground">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
              <Link href="/" className="mt-4 inline-block font-semibold text-brand-blue hover:underline">
                Back to home
              </Link>
            </section>
            <section lang="fa" dir="rtl">
              <h2 className="font-display text-3xl font-semibold text-navy">صفحه یافت نشد</h2>
              <p className="mt-2 text-muted-foreground">صفحه‌ای که به دنبال آن هستید وجود ندارد یا جابه‌جا شده است.</p>
              <Link href="/fa" className="mt-4 inline-block font-semibold text-brand-blue hover:underline">
                بازگشت به صفحه اصلی
              </Link>
            </section>
          </div>
        </main>
        <VortexAccent size={8} />
      </body>
    </html>
  );
}
