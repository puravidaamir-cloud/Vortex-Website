import { getTranslations } from "next-intl/server";
import { CVJointLineArt, IATFBadge, Logo, PatternBg, VortexAccent, VWatermark } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

// Phase 1 placeholder, now bilingual. The real marketing home page (hero,
// featured products, certifications strip) is built in Phase 3.
export default async function Home() {
  const t = await getTranslations("Home");
  const isDev = process.env.NODE_ENV !== "production";
  return (
    <main className="flex flex-1 flex-col">
      <div className="relative flex h-40 items-end overflow-hidden bg-white sm:h-56">
        <VWatermark className="absolute top-0 start-0 w-36 sm:w-56" />
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
          <Logo className="ms-auto block h-14 sm:h-20" />
        </div>
      </div>
      <VortexAccent size={14} />
      <section className="surface-navy relative flex flex-1 overflow-hidden">
        <PatternBg tone="white" opacity={0.04} />
        <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1fr_auto] lg:px-8">
          <div className="flex max-w-2xl flex-col justify-center gap-6">
            <p className="eyebrow text-steel">{t("eyebrow")}</p>
            <h1 className="font-display text-4xl leading-tight font-semibold sm:text-6xl">{t("title")}</h1>
            <p className="text-lg text-steel-200">{t("body")}</p>
            <div className="flex flex-wrap items-center gap-6">
              <IATFBadge className="size-24" />
              {isDev && (
                <Link href="/design-system" className={buttonVariants({ variant: "outline-inverse" })}>
                  {t("viewDesignSystem")}
                </Link>
              )}
            </div>
          </div>
          {/* Negative margin lets the art bleed off the panel's bottom edge, like the box. */}
          <CVJointLineArt className="-mb-16 hidden w-64 self-end justify-self-end md:block" />
        </div>
      </section>
    </main>
  );
}
