import { Text, View } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import type { AppLocale } from "@/i18n/routing";

/**
 * Text for react-pdf in both directions.
 *
 * react-pdf shapes Persian letters correctly but lays words out left-to-right.
 * For Farsi we split the text into words, keep runs of Latin words together
 * (SKUs, "Peugeot 405"), and lay the pieces out right-to-left with a wrapping
 * row-reverse flexbox. Verified visually against rendered PDFs.
 */
type Dir = "L" | "R" | "N";

const ARABIC = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;
const LATIN = /[A-Za-z]/;
// LRM/RLM and other bidi controls render as boxes in PDFs.
const CONTROLS = /[‎‏‪-‮⁦-⁩]/g;

const kind = (t: string): Dir => (ARABIC.test(t) ? "R" : LATIN.test(t) ? "L" : "N");

/** Exported for tests: the visual pieces of a Farsi line, in reading order. */
export function rtlChunks(text: string): string[] {
  const clean = text.replace(CONTROLS, "").trim();
  // No Persian at all (phone numbers, Latin addresses, SKUs): one left-to-right piece.
  if (!ARABIC.test(clean)) return clean ? [clean] : [];
  const tokens = clean.split(/\s+/).filter(Boolean);
  const kinds = tokens.map(kind);
  // Neutrals between two Latin tokens join the Latin run. Numbers right after
  // Latin text also join it ("Peugeot 405", Unicode bidi rule W7). Everything
  // else follows the Farsi context.
  const resolved = kinds.map((k, i) => {
    if (k !== "N") return k;
    const prev = kinds.slice(0, i).reverse().find((x) => x !== "N");
    const next = kinds.slice(i + 1).find((x) => x !== "N");
    return prev === "L" && (next === "L" || /[0-9]/.test(tokens[i])) ? "L" : "R";
  });
  const out: { text: string; dir: Dir }[] = [];
  tokens.forEach((tok, i) => {
    const last = out[out.length - 1];
    if (last && resolved[i] === "L" && last.dir === "L") last.text += ` ${tok}`;
    else out.push({ text: tok, dir: resolved[i] });
  });
  return out.map((c) => c.text);
}

export function PText({ locale, style, children }: { locale: AppLocale; style?: Style | Style[]; children: string | number | null | undefined }) {
  const text = children === null || children === undefined ? "" : String(children).replace(CONTROLS, "");
  if (locale !== "fa") return <Text style={style}>{text}</Text>;
  const flat = Array.isArray(style) ? Object.assign({}, ...style) : (style ?? {});
  const { textAlign, ...textStyle } = flat as Style;
  return (
    <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", justifyContent: textAlign === "left" ? "flex-end" : textAlign === "center" ? "center" : "flex-start" }}>
      {rtlChunks(text).map((chunk, i) => (
        <Text key={i} style={[textStyle, { marginLeft: 3 }]}>
          {chunk}
        </Text>
      ))}
    </View>
  );
}
