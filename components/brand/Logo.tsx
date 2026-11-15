import { cn } from "@/lib/utils";
import { LOGO } from "./paths";

type LogoProps = {
  /** `default` = navy wordmark (light surfaces); `inverse` = white wordmark (navy surfaces). */
  tone?: "default" | "inverse";
  /** Show the red/blue underline bands. */
  bands?: boolean;
  className?: string;
  /** Accessible name. Pass `null` when the logo is purely decorative (e.g. next to visible text). */
  title?: string | null;
};

/**
 * Vortex wordmark, path data lifted 1:1 from "VORTEX LOGO FINAL.pdf".
 * The wordmark uses `currentColor`, so `tone` simply sets the text colour.
 */
export function Logo({ tone = "default", bands = true, className, title = "Vortex" }: LogoProps) {
  const decorative = title === null;
  return (
    <svg
      viewBox={bands ? LOGO.viewBox : "0 0 533 141"}
      className={cn("h-10 w-auto", tone === "inverse" ? "text-white" : "text-navy", className)}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : title}
      aria-hidden={decorative || undefined}
      focusable="false"
    >
      {bands && (
        <>
          <path fill="var(--color-brand-red)" d={LOGO.redBand} />
          <path fill="var(--color-brand-blue)" d={LOGO.blueBand} />
        </>
      )}
      <g fill="currentColor">
        {LOGO.wordFills.map((d) => (
          <path key={d.slice(0, 24)} d={d} />
        ))}
      </g>
      <g fill="none" stroke="currentColor" strokeWidth={LOGO.vStrokeWidth} strokeMiterlimit={10}>
        {LOGO.vStrokes.map((d) => (
          <path key={d.slice(0, 24)} d={d} />
        ))}
      </g>
    </svg>
  );
}

/** The stylised "V" on its own — favicon, avatar, compact headers. */
export function LogoMark({ className, title = "Vortex" }: Pick<LogoProps, "className" | "title">) {
  const decorative = title === null;
  return (
    <svg
      viewBox="0 0 166 140"
      className={cn("h-8 w-auto text-navy", className)}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : title}
      aria-hidden={decorative || undefined}
      focusable="false"
    >
      <g fill="none" stroke="currentColor" strokeWidth={LOGO.vStrokeWidth} strokeMiterlimit={10}>
        {LOGO.vStrokes.map((d) => (
          <path key={d.slice(0, 24)} d={d} />
        ))}
      </g>
    </svg>
  );
}
