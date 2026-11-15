import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import "../globals.css";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { dirFor, isAppLocale, routing } from "@/i18n/routing";
import { fontVariables } from "@/lib/fonts";
import { cn } from "@/lib/utils";

/** Root layout for the public, bilingual site (English at /, Farsi at /fa). */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    title: { default: t("title"), template: "%s | Vortex" },
    description: t("description"),
    applicationName: "Vortex",
    alternates: { languages: { en: "/", fa: "/fa" } },
  };
}

export const viewport: Viewport = {
  themeColor: "#0B2545",
};

export default async function PublicRootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();

  return (
    <html lang={locale} dir={dirFor(locale)} className={cn("h-full font-sans antialiased", fontVariables)}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        {/* Scroll-reveal content starts hidden; without JavaScript, show it. */}
        <noscript>
          <style>{"[data-reveal]{opacity:1!important;transform:none!important}"}</style>
        </noscript>
        <NextIntlClientProvider>
          <MotionProvider>
            <SiteHeader />
            <div id="main" className="flex flex-1 flex-col">
              {children}
            </div>
            <SiteFooter />
          </MotionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
