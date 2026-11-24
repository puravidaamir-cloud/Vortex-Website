import type { ReactNode } from "react";
import { CVJointLineArt, VortexAccent } from "@/components/brand";
import { BlurWords } from "@/components/motion/BlurWords";

/** Navy page header used by the content pages (About, Quality, Contact). */
export function PageHero({ title, lead, aside }: { title: string; lead: string; aside?: ReactNode }) {
  return (
    <>
      <section className="surface-navy relative isolate overflow-hidden">
        {/* Soft brand-blue glow and a fine grid, behind the title. */}
        <div aria-hidden className="pointer-events-none absolute -top-24 end-[-10%] -z-10 h-[140%] w-[60%] rounded-[100%] bg-brand-blue/30 blur-[110px]" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(70%_80%_at_70%_30%,#000_0%,transparent_75%)]"
        />
        <div className="relative mx-auto grid w-full max-w-7xl items-end gap-8 px-4 py-16 sm:px-6 md:grid-cols-[1fr_auto] lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <h1 className="font-display text-4xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-6xl">
              <BlurWords text={title} />
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-steel-200">{lead}</p>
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
      <h2 className="font-display text-3xl font-semibold tracking-tight text-navy">{title}</h2>
      <div className="flex flex-col gap-3 text-lg leading-relaxed text-foreground/85">{children}</div>
    </section>
  );
}
