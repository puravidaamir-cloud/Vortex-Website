"use client";

import Image from "next/image";
import { m, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { ChevronsDown } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Homepage hero: a scroll-driven sequence of three drive shaft photos.
 *
 * The section is taller than the screen and its content is pinned (sticky), so
 * the scrollbar position (0 → 1 through the section) picks the frame:
 *
 *   1 assembled → 2 exploded → 3 close-up → 2 exploded → 1 assembled
 *
 * Each photo has its own opacity, scale and blur curve over that range, so one
 * shot crossfades into the next: the assembled shaft swells slightly as it
 * comes apart, the exploded view pushes in towards the close-up, and both
 * moves play back in reverse on the way out. The files live in
 * public/images/hero (see lib/images/site.ts); a missing file is skipped.
 *
 * Every frame is sized to the full stage width (not "contain" in a shared box),
 * so the shaft keeps the same length from shot to shot even though the canvases
 * have different shapes. Transparent margins above and below may run past the
 * stage; they are invisible and click-through.
 */
/** `width`/`height` are the file's pixel size; only their ratio is used (see Frame). */
export type HeroFrame = { src: string; width: number; height: number; exists: boolean };
export type HeroFrames = { assembled: HeroFrame; exploded: HeroFrame; closeup: HeroFrame };

/**
 * Keyframes on the section's scroll progress. Holds sit between the moves so each
 * shot rests on screen before the next transition starts.
 */
const T = {
  toExploded: [0.12, 0.26],
  toCloseup: [0.4, 0.52],
  backToExploded: [0.64, 0.76],
  backToAssembled: [0.82, 0.94],
} as const;

export function DriveShaftHero({
  frames,
  stageLabel,
  scrollHint,
  caption,
  children,
}: {
  frames: HeroFrames;
  /** Describes the photo sequence for screen readers. */
  stageLabel: string;
  scrollHint: string;
  caption: string;
  /** Headline, intro and buttons, rendered on the server. */
  children: ReactNode;
}) {
  const section = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  // A light spring takes the edge off wheel steps and keeps the sequence cinematic.
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.5 });
  const still = useMotionValue(0);
  // With "reduce motion" on there is no pinned scroll: the assembled shaft shows as a still.
  const p = reduce ? still : smooth;

  const [a0, a1] = T.toExploded;
  const [b0, b1] = T.toCloseup;
  const [c0, c1] = T.backToExploded;
  const [d0, d1] = T.backToAssembled;

  // 1 · Assembled: visible at both ends, grows a touch as it comes apart.
  const assembled = {
    opacity: useTransform(p, [0, a0, a1, d0, d1, 1], [1, 1, 0, 0, 1, 1]),
    scale: useTransform(p, [0, a0, a1, d0, d1, 1], [1, 1, 1.06, 1.06, 1, 1]),
    blur: useTransform(p, [a0, a1, d0, d1], [0, 4, 4, 0]),
  };
  // 2 · Exploded: settles in from slightly small, then pushes in towards the close-up and back.
  const exploded = {
    opacity: useTransform(p, [a0, a1, b0, b1, c0, c1, d0, d1], [0, 1, 1, 0, 0, 1, 1, 0]),
    scale: useTransform(p, [a0, a1, b0, b1, c0, c1, d0, d1], [0.94, 1, 1, 1.4, 1.4, 1, 1, 0.94]),
    blur: useTransform(p, [a0, a1, b0, b1, c0, c1, d0, d1], [4, 0, 0, 6, 6, 0, 0, 4]),
  };
  // 3 · Close-up: arrives from slightly small as the camera pushes in, leaves the same way.
  const closeup = {
    opacity: useTransform(p, [b0, b1, c0, c1], [0, 1, 1, 0]),
    scale: useTransform(p, [b0, b1, c0, c1], [0.86, 1, 1, 0.86]),
    blur: useTransform(p, [b0, b1, c0, c1], [6, 0, 0, 6]),
  };

  // The glow brightens and widens on the close-up, so the hero shot pops hardest.
  const glowOpacity = useTransform(p, [0, b1, c0, 1], [0.75, 1, 1, 0.75]);
  const glowScale = useTransform(p, [0, b1, c0, 1], [1, 1.15, 1.15, 1]);
  // Parallax: the glow drifts slower than the scroll, behind the pinned photos.
  const glowY = useTransform(p, [0, 1], ["-8%", "8%"]);
  const hintOpacity = useTransform(p, [0, 0.08], [1, 0]);
  const captionOpacity = useTransform(p, [a0, a1, d0, d1], [0, 1, 1, 0]);

  return (
    <section ref={section} className={cn("surface-navy relative", !reduce && "h-[400svh]")}>
      <div
        className={cn(
          // pb-10 offsets the site header above the hero, so the first screen shows everything.
          "relative flex flex-col items-center gap-6 overflow-hidden px-4 pt-8 pb-10 sm:px-6 lg:px-8",
          "bg-[radial-gradient(120%_80%_at_50%_100%,var(--color-navy-700)_0%,var(--color-navy)_55%,var(--color-navy-900)_100%)]",
          reduce ? "min-h-[min(100svh,56rem)]" : "sticky top-16 h-[calc(100svh-4rem)]",
        )}
      >
        <div className="flex max-w-3xl flex-col items-center gap-5 text-center">{children}</div>

        {/* Photo stage: fills the space left under the text, so it fits any screen. */}
        <div role="img" aria-label={stageLabel} className="relative min-h-56 w-full max-w-6xl flex-1">
          {/* Glow: a wide soft halo plus a brighter core, behind the photos. */}
          <m.div aria-hidden style={{ opacity: glowOpacity, scale: glowScale, y: glowY }} className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="absolute h-[70%] w-[85%] rounded-[100%] bg-brand-blue/35 blur-3xl sm:blur-[96px]" />
            <div className="absolute h-[38%] w-[55%] rounded-[100%] bg-brand-blue-200/25 blur-2xl sm:blur-[64px]" />
          </m.div>

          <Frame frame={frames.assembled} motion={assembled} first />
          <Frame frame={frames.exploded} motion={exploded} />
          <Frame frame={frames.closeup} motion={closeup} />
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

        {/* Thin progress line along the bottom edge, tracking the sequence. */}
        {!reduce && (
          <m.div aria-hidden style={{ scaleX: p }} className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-brand-blue-200/60 rtl:origin-right" />
        )}
      </div>
    </section>
  );
}

function Frame({
  frame,
  motion,
  first = false,
}: {
  frame: HeroFrame;
  motion: { opacity: MotionValue<number>; scale: MotionValue<number>; blur: MotionValue<number> };
  first?: boolean;
}) {
  const filter = useTransform(motion.blur, (b) => (b > 0.05 ? `blur(${b.toFixed(2)}px)` : "none"));
  if (!frame.exists) return null;
  return (
    <m.div
      aria-hidden
      className="pointer-events-none absolute inset-0 flex items-center justify-center will-change-transform"
      style={{ opacity: motion.opacity, scale: motion.scale, filter }}
    >
      <div className="relative w-full shrink-0" style={{ aspectRatio: `${frame.width} / ${frame.height}` }}>
        <Image
          src={frame.src}
          alt=""
          fill
          // The first frame is the LCP image. The others load straight away too, so they are ready before the scroll reaches them.
          preload={first}
          loading="eager"
          fetchPriority={first ? "high" : "low"}
          sizes="(min-width: 1152px) 1152px, 100vw"
          className="object-contain drop-shadow-[0_24px_48px_rgba(0,0,0,0.45)]"
        />
      </div>
    </m.div>
  );
}
