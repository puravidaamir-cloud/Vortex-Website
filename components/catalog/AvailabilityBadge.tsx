import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import type { Availability } from "@/lib/catalog/queries";

const VARIANT = { in_stock: "success", low_stock: "warning", out_of_stock: "destructive" } as const;

/** Stock as a band (in stock / low / out), never the exact count. */
export async function AvailabilityBadge({ availability }: { availability: Availability }) {
  const t = await getTranslations("Catalog.availability");
  return <Badge variant={VARIANT[availability]}>{t(availability)}</Badge>;
}
