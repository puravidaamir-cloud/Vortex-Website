/**
 * Search-term normalization for a bilingual catalog. Farsi users type Persian
 * digits ("۴۰۵") and sometimes Arabic letter forms (ي/ك) from Arabic keyboards.
 * SKUs and English names use Latin digits, so each query is matched in both forms.
 */
const PERSIAN = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";

export function toLatinDigits(s: string): string {
  return s.replace(/[۰-۹٠-٩]/g, (d) => String(Math.max(PERSIAN.indexOf(d), ARABIC_INDIC.indexOf(d))));
}

export function toPersianDigits(s: string): string {
  return s.replace(/[0-9]/g, (d) => PERSIAN[Number(d)]);
}

/** Trim, collapse whitespace, unify Arabic ي/ك to Persian ی/ک, cap length. */
export function normalizeQuery(raw: string | undefined | null): string {
  return (raw ?? "")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

/** Distinct variants of a query to OR together: as typed, Latin digits, Persian digits. */
export function queryVariants(q: string): string[] {
  return [...new Set([q, toLatinDigits(q), toPersianDigits(q)])];
}
