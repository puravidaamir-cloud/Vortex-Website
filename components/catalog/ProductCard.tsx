import { getFormatter, getTranslations } from "next-intl/server";
import { AvailabilityBadge } from "@/components/catalog/AvailabilityBadge";
import { ProductVisual } from "@/components/catalog/ProductVisual";
import { Link } from "@/i18n/navigation";
import type { CatalogProduct } from "@/lib/catalog/queries";

export async function ProductCard({ product, headingLevel = "h3" }: { product: CatalogProduct; headingLevel?: "h2" | "h3" }) {
  const [t, tProduct, format] = await Promise.all([getTranslations("Catalog"), getTranslations("Product"), getFormatter()]);
  const makes = [...new Set(product.fitment.map((f) => f.make))];
  const Heading = headingLevel;
  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-foreground/10 transition-[box-shadow,translate] duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-navy/10 focus-within:ring-2 focus-within:ring-ring motion-reduce:hover:translate-y-0">
      <ProductVisual sku={product.sku} image={product.images[0]} alt={product.images[0] ? product.name : tProduct("imageAlt", { name: product.name })} />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="eyebrow">{product.category.name}</p>
        <Heading className="font-display text-lg leading-snug font-semibold text-navy">
          {/* The whole card is clickable through this link's ::after overlay. */}
          <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {product.name}
          </Link>
        </Heading>
        {makes.length > 0 && <p className="text-sm text-muted-foreground">{t("fits", { makes: format.list(makes, { type: "unit" }) })}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className="text-xs text-muted-foreground">
            {t("partNo")}{" "}
            <span dir="ltr" className="font-mono text-foreground">
              {product.sku}
            </span>
          </span>
          <AvailabilityBadge availability={product.availability} />
        </div>
      </div>
    </article>
  );
}
