import { getTranslations } from "next-intl/server";
import { CVJointLineArt, IATFBadge, PatternBg, VortexAccent } from "@/components/brand";

/**
 * Auth pages: navy brand panel (from the box artwork) beside the form. The
 * panel sits on the inline-start side, so it moves to the right in Farsi.
 */
export default async function AuthLayout({ children }: LayoutProps<"/[locale]">) {
  const t = await getTranslations("Auth.panel");
  return (
    <main className="grid flex-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="surface-navy relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between">
        <PatternBg tone="white" opacity={0.04} />
        <div className="relative flex flex-col gap-4 p-10 xl:p-14">
          <h2 className="font-display text-4xl leading-tight font-semibold">{t("title")}</h2>
          <p className="max-w-md text-lg text-steel-200">{t("body")}</p>
          <div className="mt-4 flex items-center gap-4">
            <IATFBadge className="size-20" />
            <span className="eyebrow">{t("badge")}</span>
          </div>
        </div>
        <div className="relative">
          <CVJointLineArt className="ms-auto -mb-6 w-72 opacity-90" />
          <VortexAccent size={10} />
        </div>
      </aside>
      <div className="flex items-start justify-center bg-paper px-4 py-10 sm:items-center sm:px-6 lg:py-16">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </main>
  );
}
