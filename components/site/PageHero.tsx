import type { ReactNode } from "react";
import { CVJointLineArt, PatternBg, VortexAccent } from "@/components/brand";

/** Navy page header used by the content pages (About, Quality, Contact). */
export function PageHero({ title, lead, aside }: { title: string; lead: string; aside?: ReactNode }) {
  return (
    <>
      <section className="surface-navy relative overflow-hidden">
        <PatternBg tone="white" opacity={0.04} />
        <div className="relative mx-auto grid w-full max-w-7xl items-end gap-8 px-4 py-14 sm:px-6 md:grid-cols-[1fr_auto] lg:px-8">
          <div className="max-w-3xl">
            <h1 className="font-display text-4xl leading-tight font-semibold sm:text-5xl">{title}</h1>
            <p className="mt-4 text-lg text-steel-200">{lead}</p>
          </div>
          {aside ?? <CVJointLineArt className="-mb-20 hidden w-56 md:block" />}
        </div>
      </section>
      <VortexAccent size={8} />
    </>
  );
}

/** Titled prose block. */
export function ContentSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-2xl font-semibold text-navy">{title}</h2>
      <div className="flex flex-col gap-3 text-base leading-relaxed text-foreground/90">{children}</div>
    </section>
  );
}
