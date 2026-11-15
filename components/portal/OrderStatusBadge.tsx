import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import type { OrderStatus } from "@/lib/generated/prisma/enums";

const VARIANT: Record<OrderStatus, "warning" | "info" | "success" | "destructive" | "secondary"> = {
  PENDING: "warning",
  CONFIRMED: "info",
  PROCESSING: "info",
  SHIPPED: "info",
  DELIVERED: "success",
  CANCELLED: "destructive",
};

export async function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const t = await getTranslations("Orders.statuses");
  return <Badge variant={VARIANT[status]}>{t(status)}</Badge>;
}
