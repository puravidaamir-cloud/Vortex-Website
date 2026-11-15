"use client";

import Image from "next/image";
import { m, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { ChevronsDown } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { ShaftArtDefs, ShaftPartArt, type ShaftArtKind } from "@/components/home/ShaftPartArt";
import { cn } from "@/lib/utils";

/**
 * Homepage hero: a drive shaft that comes apart as the page scrolls.
 *
 * The section is taller than the screen and its content is pinned (sticky), so
 * scrolling through it drives `explode` from 0 (assembled) to 1 (exploded).
 * Each part slides along the shaft axis by its own distance while the whole
 * drawing scales down to keep everything in view, then the labels fade in.
 *
 * Geometry is in "stage units": the stage is 1000 wide and 260 tall, with the
 * shaft axis along its middle. To use real photos, add the transparent PNGs listed in
 * lib/images/site.ts; a part with a `src` renders that image instead of the
 * placeholder drawing. Tune `x`, `w`, `h` and `dx` here if a cut-out's
 * proportions differ.
 */
export type ShaftPartId = "heroOuterJoint" | "heroOuterCage" | "heroOuterBoot" | "heroShaft" | "heroInnerBoot" | "heroInnerTripod" | "heroInnerJoint";

type Geometry = {
  /** Left edge and size when assembled, in stage units. */
  x: number;
  w: number;
  h: number;
  /** How far the part travels along the axis when exploded. */
  dx: number;
  /** Stacking: boots sit over the housings, internals hide inside them. */
  z: number;
  label: "top" | "bottom";
  art: ShaftArtKind;
  flip?: boolean;
};

const STAGE = { w: 1000, h: 260 };
/** The exploded drawing is 1430 units wide; this scale brings it back inside the stage. */
const EXPLODED_SCALE = 0.68;

const GEOMETRY: Record<ShaftPartId, Geometry> = {
  heroOuterJoint: { x: 40, w: 230, h: 200, dx: -255, z: 3, label: "top", art: "housing" },
  heroOuterCage: { x: 190, w: 80, h: 130, dx: -145, z: 2, label: "bottom", art: "cage" },
  heroOuterBoot: { x: 255, w: 135, h: 150, dx: -100, z: 4, label: "top", art: "boot" },
  heroShaft: { x: 320, w: 360, h: 40, dx: 0, z: 1, label: "bottom", art: "shaft" },
  heroInnerBoot: { x: 610, w: 135, h: 150, dx: 100, z: 4, label: "top", art: "boot", flip: true },
  heroInnerTripod: { x: 730, w: 80, h: 130, dx: 145, z: 2, label: "bottom", art: "tripod" },
  heroInnerJoint: { x: 730, w: 230, h: 190, dx: 255, z: 3, label: "top", art: "housing", flip: true },
};

export type ShaftPart = { id: ShaftPartId; label: string; /** Real cut-out, once the file exists. */ src: string | null };

export function DriveShaftHero({
  parts,
  stageLabel,
  scrollHint,
  caption,
  children,
}: {
  parts: ShaftPart[];
  /** Describes the drawing for screen readers. */
  stageLabel: string;
  scrollHint: string;
  caption: string;
  /** Headline, intro and buttons, rendered on the server. */
  children: ReactNode;
}) {
  const section = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  // Explode over the first three quarters of the scroll, then hold the exploded view.
  const raw = useTransform(scrollYProgress, [0.02, 0.75], [0, 1], { clamp: true });
  const smooth = useSpring(raw, { stiffness: 140, damping: 26, mass: 0.6 });
  const exploded = useMotionValue(1);
  // With "reduce motion" on there is no pinned scroll: show the exploded view as a still.
  const explode = reduce ? exploded : smooth;

  const scale = useTransform(explode, [0, 1], [1, EXPLODED_SCALE]);
  const labelScale = useTransform(scale, (s) => 1 / s);
  const labelOpacity = useTransform(explode, [0.72, 1], [0, 1]);
  const hintOpacity = useTransform(explode, [0, 0.15], [1, 0]);
  const captionOpacity = useTransform(explode, [0.8, 1], [0, 1]);
  const shadowOpacity = useTransform(explode, [0, 0.5], [1, 0]);

  return (
    <section ref={section} className={cn("relative bg-white", !reduce && "h-[240svh]")}>
      <div
        className={cn(
          // pb-16 offsets the site header above the hero, so the first screen shows everything.
          "flex flex-col items-center justify-center gap-6 overflow-hidden px-4 pt-8 pb-16 sm:px-6 lg:px-8",
          "bg-[radial-gradient(70%_55%_at_50%_68%,#e8f0f8_0%,#ffffff_72%)]",
          !reduce && "sticky top-0 h-svh",
        )}
      >
        <div className="flex max-w-3xl flex-col items-center gap-5 text-center">{children}</div>

        {/* The drawing reads left to right in both languages. Width is capped by height so it always fits. */}
        <div dir="ltr" role="img" aria-label={stageLabel} className="relative w-full max-w-[min(1100px,calc((100svh-30rem)*3.85))] min-w-[min(100%,300px)]">
          <ShaftArtDefs />
          <div className="relative w-full" style={{ aspectRatio: `${STAGE.w} / ${STAGE.h}` }}>
            <m.div aria-hidden style={{ opacity: shadowOpacity }} className="absolute inset-x-[12%] bottom-[4%] h-[12%] rounded-[100%] bg-navy/20 blur-xl" />
            <m.div className="absolute inset-0" style={{ scale }}>
              {parts.map((part) => (
                <Part key={part.id} part={part} explode={explode} labelScale={labelScale} labelOpacity={labelOpacity} />
              ))}
            </m.div>
          </div>
        </div>

        <div className="relative h-6 w-full text-sm font-medium text-muted-foreground" aria-hidden={reduce ? true : undefined}>
          {!reduce && (
            <m.p style={{ opacity: hintOpacity }} className="absolute inset-0 flex items-center justify-center gap-2">
              <ChevronsDown className="size-4 animate-bounce" aria-hidden />
              {scrollHint}
            </m.p>
          )}
          <m.p style={{ opacity: captionOpacity }} className="eyebrow absolute inset-0 flex items-center justify-center">
            {caption}
          </m.p>
        </div>
      </div>
    </section>
  );
}

function Part({ part, explode, labelScale, labelOpacity }: { part: ShaftPart; explode: MotionValue<number>; labelScale: MotionValue<number>; labelOpacity: MotionValue<number> }) {
  const g = GEOMETRY[part.id];
  // translateX in % is relative to the part's own width, so convert the travel distance.
  const x = useTransform(explode, [0, 1], ["0%", `${(g.dx / g.w) * 100}%`]);
  return (
    <m.div
      className="absolute"
      style={{
        left: `${(g.x / STAGE.w) * 100}%`,
        top: `${((STAGE.h - g.h) / 2 / STAGE.h) * 100}%`,
        width: `${(g.w / STAGE.w) * 100}%`,
        height: `${(g.h / STAGE.h) * 100}%`,
        zIndex: g.z,
        x,
      }}
    >
      {part.src ? (
        <Image src={part.src} alt="" fill priority sizes="(min-width: 1100px) 400px, 40vw" className="object-contain" />
      ) : (
        <ShaftPartArt kind={g.art} flip={g.flip} />
      )}

      {/* Label and leader line; counter-scaled so the text keeps its size while the drawing shrinks. */}
      <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 flex justify-center", g.label === "top" ? "bottom-full" : "top-full")}>
        <m.div
          style={{ scale: labelScale, opacity: labelOpacity, transformOrigin: g.label === "top" ? "50% 100%" : "50% 0%" }}
          className={cn("flex items-center gap-1", g.label === "top" ? "flex-col pb-1" : "flex-col-reverse pt-1")}
        >
          <span className="max-w-20 text-center text-[10px] leading-tight font-semibold text-navy sm:max-w-none sm:text-xs sm:whitespace-nowrap">{part.label}</span>
          <span className="h-3 w-px bg-steel sm:h-5" />
        </m.div>
      </div>
    </m.div>
  );
}
