import { cn } from "@/lib/utils";
import { CV_JOINT_ART } from "./paths";

type CVJointLineArtProps = {
  className?: string;
  /** Accessible name; omit (default) for decorative use. */
  title?: string;
};

/**
 * White line-art CV joint from the product box (vector, `currentColor`). The drawing is
 * cropped where the box panel ends, so place it flush against the bottom/right edge of a
 * navy section to reproduce the packaging's "bleeding off the panel" look.
 */
export function CVJointLineArt({ className, title }: CVJointLineArtProps) {
  return (
    <svg
      viewBox={CV_JOINT_ART.viewBox}
      className={cn("h-auto w-40 text-white", className)}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeMiterlimit={10}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {CV_JOINT_ART.paths.map((p, i) =>
        p.fill ? (
          <path key={i} d={p.d} fill="currentColor" stroke="none" />
        ) : (
          <path key={i} d={p.d} strokeWidth={p.sw} />
        ),
      )}
    </svg>
  );
}
