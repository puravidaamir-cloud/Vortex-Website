import { toLatinDigits } from "@/lib/catalog/search";

/**
 * Parses a money amount typed by staff: Persian/Arabic digits, thousands
 * separators (, ٬ space) and Persian decimal (٫) accepted. Returns a
 * normalized decimal string with up to 2 places, "" for empty, or null if invalid.
 */
export function parseAmount(raw: string): string | null {
  const s = toLatinDigits(raw).replace(/[,\s٬]/g, "").replace(/٫/g, ".").trim();
  if (s === "") return "";
  if (!/^\d{1,16}(\.\d{1,2})?$/.test(s)) return null;
  return s.replace(/^0+(?=\d)/, "");
}

export function parseInteger(raw: string): number | null {
  const s = toLatinDigits(raw).replace(/[,\s٬]/g, "").trim();
  if (!/^\d{1,9}$/.test(s)) return null;
  return Number(s);
}
