import { getTranslations } from "next-intl/server";
import { PartIcon, PART_ICON_ORDER } from "@/components/brand";
import { cn } from "@/lib/utils";

/** The six kit-content icons from the box side panel, with translated labels. */
export async function KitContents({ tone = "light", className }: { tone?: "light" | "navy"; className?: string }) {
  const t = await getTranslations("Home.parts");
  return (
    <ul className={cn("grid grid-cols-3 gap-4 sm:grid-cols-6", className)}>
      {PART_ICON_ORDER.map((name) => (
        <li key={name} className="flex flex-col items-center gap-2 text-center">
          <PartIcon name={name} title={null} className={cn("size-14", tone === "light" && "text-navy")} />
          <span className={cn("text-xs font-medium", tone === "navy" ? "text-steel-200" : "text-muted-foreground")}>{t(name)}</span>
        </li>
      ))}
    </ul>
  );
}
