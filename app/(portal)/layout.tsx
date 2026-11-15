import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import "../globals.css";
import { dirFor, PORTAL_LOCALE } from "@/i18n/routing";
import { fontVariables } from "@/lib/fonts";
import { cn } from "@/lib/utils";

/**
 * Root layout for the buyer portal (/account) and admin portal (/admin).
 * Always Farsi and right-to-left, with no language switcher. i18n/request.ts
 * resolves the missing [locale] segment to Farsi.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: PORTAL_LOCALE, namespace: "Portal" });
  return {
    title: { default: t("brand"), template: "%s | Vortex" },
    robots: { index: false, follow: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#0B2545",
};

export default function PortalRootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={PORTAL_LOCALE} dir={dirFor(PORTAL_LOCALE)} className={cn("h-full font-sans antialiased", fontVariables)}>
      <body className="flex min-h-full flex-col bg-paper text-foreground">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
