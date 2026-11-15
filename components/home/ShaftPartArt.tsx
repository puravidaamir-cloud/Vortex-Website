/**
 * Placeholder drawings for the exploded drive shaft on the homepage. Each one
 * fills its part's box and is replaced by the real transparent PNG as soon as
 * that file exists (see lib/images/site.ts). Side view, shaft axis horizontal.
 * Parts on the inner (gearbox) side reuse a drawing, mirrored.
 */
export type ShaftArtKind = "housing" | "cage" | "boot" | "shaft" | "tripod";

const STEEL = "url(#vx-steel)";
const STEEL_DARK = "url(#vx-steel-dark)";
const EDGE = "#0b2545";

/** Shared gradients, rendered once per page. */
export function ShaftArtDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
      <defs>
        {/* Top-lit cylinder: the axis runs left to right, so the shading runs top to bottom. */}
        <linearGradient id="vx-steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6f8fa" />
          <stop offset="0.3" stopColor="#d3dbe3" />
          <stop offset="0.62" stopColor="#8f9daa" />
          <stop offset="1" stopColor="#566371" />
        </linearGradient>
        <linearGradient id="vx-steel-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#aab5c0" />
          <stop offset="0.5" stopColor="#66737f" />
          <stop offset="1" stopColor="#333d47" />
        </linearGradient>
        <linearGradient id="vx-rubber" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a4654" />
          <stop offset="0.45" stopColor="#1b2430" />
          <stop offset="1" stopColor="#0d131a" />
        </linearGradient>
        <radialGradient id="vx-ball" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#b9c4ce" />
          <stop offset="1" stopColor="#5b6875" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function ShaftPartArt({ kind, flip = false }: { kind: ShaftArtKind; flip?: boolean }) {
  return (
    <div className="size-full" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      {ART[kind]}
    </div>
  );
}

const svg = "block size-full overflow-visible";
const lines = (xs: number[], y1: number, y2: number) => xs.map((x) => <line key={x} x1={x} x2={x} y1={y1} y2={y2} />);

const ART: Record<ShaftArtKind, React.ReactNode> = {
  // Joint housing: splined stub axle on the left, bell opening to the right.
  housing: (
    <svg viewBox="0 0 230 200" className={svg} preserveAspectRatio="none">
      <rect x="0" y="84" width="74" height="32" rx="3" fill={STEEL} />
      <g stroke={EDGE} strokeOpacity="0.25" strokeWidth="1.5">
        {lines([8, 14, 20, 26, 32, 38, 44, 50], 86, 114)}
      </g>
      <rect x="62" y="68" width="34" height="64" rx="5" fill={STEEL_DARK} />
      <path d="M92 58 C122 22 166 8 228 4 L228 196 C166 192 122 178 92 142 Z" fill={STEEL} stroke={EDGE} strokeOpacity="0.18" strokeWidth="1.5" />
      <path d="M128 40 C150 26 180 18 222 15" fill="none" stroke="#ffffff" strokeOpacity="0.75" strokeWidth="3" strokeLinecap="round" />
      <rect x="214" y="4" width="14" height="192" rx="3" fill={STEEL_DARK} />
    </svg>
  ),
  // Ball cage: outer ring, inner race and six balls.
  cage: (
    <svg viewBox="0 0 80 130" className={svg} preserveAspectRatio="none">
      <ellipse cx="40" cy="65" rx="31" ry="60" fill={STEEL} stroke={EDGE} strokeOpacity="0.2" strokeWidth="1.5" />
      <ellipse cx="40" cy="65" rx="17" ry="40" fill={STEEL_DARK} />
      <ellipse cx="40" cy="65" rx="8" ry="18" fill="#1b2430" />
      {[
        [40, 13],
        [40, 117],
        [15, 38],
        [65, 38],
        [15, 92],
        [65, 92],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="9.5" fill="url(#vx-ball)" stroke={EDGE} strokeOpacity="0.25" />
      ))}
    </svg>
  ),
  // Rubber boot: wide end on the left (over the joint), narrow end on the shaft.
  boot: (
    <svg viewBox="0 0 135 150" className={svg} preserveAspectRatio="none">
      <path
        d="M0 8 L12 0 L24 14 L38 10 L50 26 L64 22 L76 38 L90 34 L100 48 L112 46 L135 53 L135 97 L112 104 L100 102 L90 116 L76 112 L64 128 L50 124 L38 140 L24 136 L12 150 L0 142 Z"
        fill="url(#vx-rubber)"
      />
      <g stroke="#ffffff" strokeOpacity="0.12" strokeWidth="2">
        {lines([24, 50, 76, 100], 30, 120)}
      </g>
      <rect x="0" y="6" width="9" height="138" rx="2" fill={STEEL} />
      <rect x="123" y="51" width="12" height="48" rx="2" fill={STEEL} />
    </svg>
  ),
  // Shaft bar with splined ends and snap-ring grooves.
  shaft: (
    <svg viewBox="0 0 360 40" className={svg} preserveAspectRatio="none">
      <rect x="0" y="7" width="360" height="26" rx="4" fill={STEEL} stroke={EDGE} strokeOpacity="0.15" />
      <g stroke={EDGE} strokeOpacity="0.28" strokeWidth="1.5">
        {lines([8, 14, 20, 26, 32, 38, 44], 9, 31)}
        {lines([316, 322, 328, 334, 340, 346, 352], 9, 31)}
      </g>
      <rect x="54" y="5" width="5" height="30" rx="1" fill={STEEL_DARK} />
      <rect x="301" y="5" width="5" height="30" rx="1" fill={STEEL_DARK} />
      <line x1="70" x2="290" y1="13" y2="13" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  // Tripod: splined hub with three trunnions and rollers.
  tripod: (
    <svg viewBox="0 0 80 130" className={svg} preserveAspectRatio="none">
      <g stroke={EDGE} strokeOpacity="0.2" strokeWidth="1.5">
        <rect x="33" y="14" width="14" height="40" fill={STEEL_DARK} />
        <rect x="8" y="78" width="28" height="13" transform="rotate(-32 22 84)" fill={STEEL_DARK} />
        <rect x="44" y="78" width="28" height="13" transform="rotate(32 58 84)" fill={STEEL_DARK} />
        <rect x="24" y="2" width="32" height="22" rx="6" fill={STEEL} />
        <rect x="-2" y="88" width="32" height="22" rx="6" transform="rotate(-32 14 99)" fill={STEEL} />
        <rect x="50" y="88" width="32" height="22" rx="6" transform="rotate(32 66 99)" fill={STEEL} />
        <circle cx="40" cy="68" r="23" fill={STEEL} />
      </g>
      <circle cx="40" cy="68" r="10" fill="#1b2430" />
    </svg>
  ),
};
