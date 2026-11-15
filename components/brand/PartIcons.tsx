import { cn } from "@/lib/utils";
import { PART_ICON_ART } from "./paths";

export type PartIconName = keyof typeof PART_ICON_ART;

/** Labels for the six kit-content icons printed on the CV joint box. */
export const PART_ICON_LABELS: Record<PartIconName, string> = {
  joint: "CV joint",
  boot: "Boot",
  clamp: "Clamp",
  grease: "Grease",
  snapRing: "Snap ring",
  nut: "Axle nut",
};

export const PART_ICON_ORDER: readonly PartIconName[] = ["clamp", "grease", "boot", "joint", "snapRing", "nut"];

type PartIconProps = {
  name: PartIconName;
  /** Draw the square frame around the icon, as on the box. */
  framed?: boolean;
  className?: string;
  /** Override the accessible name; `null` = decorative. Defaults to the label. */
  title?: string | null;
};

/** One kit-content icon (vector from the box artwork, `currentColor`). */
export function PartIcon({ name, framed = true, className, title }: PartIconProps) {
  const art = PART_ICON_ART[name];
  const label = title === undefined ? PART_ICON_LABELS[name] : title;
  const paths = framed ? [art.frame, ...art.paths] : art.paths;
  return (
    <svg
      viewBox={art.viewBox}
      className={cn("size-12 text-white", className)}
      fill="none"
      stroke="currentColor"
      strokeMiterlimit={10}
      role={label ? "img" : undefined}
      aria-label={label ?? undefined}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {paths.map((p, i) =>
        "fill" in p && p.fill ? (
          <path key={i} d={p.d} fill="currentColor" stroke="none" />
        ) : (
          <path key={i} d={p.d} strokeWidth={"sw" in p ? p.sw : undefined} />
        ),
      )}
    </svg>
  );
}

/** The 3 × 2 "what's in the box" grid from the box side panel, with optional captions. */
export function PartIconGrid({ className, captions = false }: { className?: string; captions?: boolean }) {
  return (
    <ul className={cn("grid grid-cols-3 gap-3 text-white", className)}>
      {PART_ICON_ORDER.map((name) => (
        <li key={name} className="flex flex-col items-center gap-1.5">
          <PartIcon name={name} title={captions ? null : undefined} className="size-full max-w-16" />
          {captions && <span className="text-xs tracking-wide text-steel-200">{PART_ICON_LABELS[name]}</span>}
        </li>
      ))}
    </ul>
  );
}
