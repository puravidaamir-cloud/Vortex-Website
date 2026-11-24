import Image from "next/image";
import { Parallax } from "@/components/motion/Parallax";
import type { ResolvedImage } from "@/lib/images/site";
import { cn } from "@/lib/utils";

/**
 * Used where a site photo hasn't been added yet: one of the real shaft photos on
 * a navy stage with a glow, drifting slightly with the scroll. The photo slot
 * itself stays; once its file exists, the real photo is shown instead.
 */
export function ShaftStage({ image, alt, className }: { image: ResolvedImage; alt: string; className?: string }): React.ReactNode {
  if (!image.exists) return null;
  return (
    <div className={cn("relative isolate overflow-hidden bg-[radial-gradient(90%_80%_at_50%_60%,var(--color-navy-700)_0%,var(--color-navy)_55%,var(--color-navy-900)_100%)]", className)}>
      <div aria-hidden className="pointer-events-none absolute inset-x-[10%] top-1/2 -z-10 h-1/2 -translate-y-1/2 rounded-[100%] bg-brand-blue/35 blur-[80px]" />
      <Parallax distance={5} className="absolute inset-0">
        <Image src={image.src} alt={alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-contain p-3 drop-shadow-[0_24px_40px_rgba(0,0,0,0.5)] sm:p-5" />
      </Parallax>
    </div>
  );
}
