import { getFormatter } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** KPI tile. Numbers use the locale's digits (Persian digits in the portal). */
export async function StatCard({ label, value, hint, tone }: { label: string; value: number; hint?: string; tone?: "warning" }) {
  const format = await getFormatter();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className={cn("font-display text-4xl font-semibold text-navy", tone === "warning" && "text-brand-red-600")}>
          {format.number(value)}
        </p>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}
