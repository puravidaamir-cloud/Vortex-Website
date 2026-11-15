import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import fa from "@/messages/fa.json";
import { LEGAL_DOCS, legalContent } from "@/lib/legal/content";

type Tree = { [k: string]: string | Tree };

/** Every leaf key path with its ICU arguments ({name}, <tag>). */
function leaves(tree: Tree, prefix = ""): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const [k, v] of Object.entries(tree)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") {
      // `{name}` or `{count, plural, …}`; not plural branch text like `=0 {No products}`.
      const args = [...v.matchAll(/\{(\w+)(?=\}|\s*,\s*(?:plural|select|selectordinal|number|date|time)\b)|<(\w+)>/g)].map((m) => m[1] ?? `<${m[2]}>`);
      out.set(key, [...new Set(args)].sort());
    } else for (const [kk, vv] of leaves(v, key)) out.set(kk, vv);
  }
  return out;
}

describe("messages", () => {
  const enKeys = leaves(en as Tree);
  const faKeys = leaves(fa as Tree);

  it("fa.json has exactly the keys of en.json", () => {
    expect([...faKeys.keys()].sort()).toEqual([...enKeys.keys()].sort());
  });

  it("both languages use the same placeholders and rich-text tags", () => {
    const mismatched = [...enKeys].filter(([k, args]) => JSON.stringify(faKeys.get(k)) !== JSON.stringify(args)).map(([k]) => k);
    expect(mismatched).toEqual([]);
  });

  it("no key contains a dot (next-intl reads dots as nesting)", () => {
    const dotted = (t: Tree): string[] => Object.entries(t).flatMap(([k, v]) => (k.includes(".") ? [k] : typeof v === "string" ? [] : dotted(v)));
    expect(dotted(en as Tree)).toEqual([]);
  });
});

describe("legal pages", () => {
  it.each(LEGAL_DOCS)("%s has the same sections and paragraphs in English and Farsi", (doc) => {
    const shape = (locale: "en" | "fa") => legalContent(locale, doc).sections.map((s) => s.paragraphs.length);
    expect(shape("fa")).toEqual(shape("en"));
  });
});
