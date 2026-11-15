import type { MetadataRoute } from "next";
import { localizedUrl } from "@/i18n/paths";
import { routing } from "@/i18n/routing";
import { getProductSlugs } from "@/lib/catalog/queries";

const STATIC_PAGES = ["/", "/products", "/quality", "/about", "/contact"] as const;
const LEGAL_PAGES = ["/legal/terms", "/legal/privacy", "/legal/trademarks"] as const;

/** Every public page in both languages, each entry listing its hreflang alternates. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getProductSlugs();
  const entry = (path: `/${string}`, lastModified?: string, priority?: number): MetadataRoute.Sitemap =>
    routing.locales.map((locale) => ({
      url: localizedUrl(locale, path),
      lastModified,
      priority,
      alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, localizedUrl(l, path)])) },
    }));
  return [
    ...STATIC_PAGES.flatMap((p) => entry(p, undefined, p === "/" ? 1 : 0.8)),
    ...LEGAL_PAGES.flatMap((p) => entry(p, undefined, 0.3)),
    ...products.flatMap((p) => entry(`/products/${p.slug}`, p.updatedAt, 0.6)),
  ];
}
