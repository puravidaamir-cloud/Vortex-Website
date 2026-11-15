"use client";

import { useMemo, useState, useTransition } from "react";
import { FileUp } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Notice } from "@/components/auth/Notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { previewCsvAction, savePricesAction, type CsvRow } from "@/lib/admin/pricing";
import { cn } from "@/lib/utils";

export type PricingRow = { id: string; sku: string; name: string; price: string | null; currency: string; active: boolean };

/** Inline bulk price editing plus CSV import with a preview (brief §8). */
export function PricingTable({ rows }: { rows: PricingRow[] }) {
  const t = useTranslations("Admin.pricing");
  const tCommon = useTranslations("Admin.common");
  const format = useFormatter();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState("");
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [bad, setBad] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<CsvRow[] | null>(null);

  const money = (v: string | null, currency: string) => (v === null ? tCommon("notPriced") : format.number(Number(v), { style: "currency", currency }));
  const changed = useMemo(() => Object.entries(draft).filter(([id, v]) => v.trim() !== "" && v !== (rows.find((r) => r.id === id)?.price ?? "")), [draft, rows]);
  const visible = rows.filter((r) => !filter || r.sku.toLowerCase().includes(filter.toLowerCase()) || r.name.includes(filter));

  const save = (changes: { productId: string; price: string }[], source: "bulk" | "csv") =>
    startTransition(async () => {
      setNotice(null);
      try {
        const result = await savePricesAction(changes, source);
        if (result.ok) {
          setDraft({});
          setBad([]);
          setCsvRows(null);
          setNotice({ tone: "success", text: t("applied", { count: result.count }) });
        } else {
          setBad(result.productIds ?? []);
          setNotice({ tone: "error", text: tCommon("error") });
        }
      } catch {
        setNotice({ tone: "error", text: tCommon("error") });
      }
    });

  const readCsv = async (file: File | undefined) => {
    if (!file) return;
    setNotice(null);
    const text = await file.text();
    startTransition(async () => {
      const res = await previewCsvAction(text);
      if (res.ok) setCsvRows(res.rows);
      else setNotice({ tone: "error", text: t("csvError") });
    });
  };
  const csvReady = csvRows?.filter((r) => r.status === "ok" && r.productId) ?? [];

  return (
    <div className="flex flex-col gap-6">
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <section className="flex flex-col gap-3 rounded-xl bg-white p-5 ring-1 ring-foreground/10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-navy">{t("importCsv")}</h2>
          <label className={cn("inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold", pending && "pointer-events-none opacity-60")}>
            <FileUp className="size-4" aria-hidden />
            {t("chooseFile")}
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => readCsv(e.target.files?.[0]).then(() => (e.target.value = ""))} />
          </label>
        </div>
        {csvRows && (
          <>
            <h3 className="text-sm font-semibold">{t("preview")}</h3>
            <div className="max-h-80 overflow-auto rounded-lg ring-1 ring-foreground/10">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-paper text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-3 py-2 text-start font-medium">#</th>
                    <th scope="col" className="px-3 py-2 text-start font-medium">SKU</th>
                    <th scope="col" className="px-3 py-2 text-start font-medium">{tCommon("view")}</th>
                    <th scope="col" className="px-3 py-2 text-end font-medium">{t("current")}</th>
                    <th scope="col" className="px-3 py-2 text-end font-medium">{t("new")}</th>
                    <th scope="col" className="px-3 py-2 text-start font-medium">{tCommon("actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {csvRows.map((r) => (
                    <tr key={r.line}>
                      <td className="px-3 py-2 text-muted-foreground">{format.number(r.line)}</td>
                      <td className="px-3 py-2 font-mono" dir="ltr">{r.sku}</td>
                      <td className="px-3 py-2">{r.name ?? "—"}</td>
                      <td className="px-3 py-2 text-end">{r.currency ? money(r.oldPrice ?? null, r.currency) : "—"}</td>
                      <td className="px-3 py-2 text-end font-semibold" dir="ltr">{r.price}</td>
                      <td className="px-3 py-2">
                        <Badge variant={r.status === "ok" ? "success" : r.status === "unchanged" ? "secondary" : "destructive"}>{t(`rowStatus.${r.status}`)}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="cta" disabled={pending || csvReady.length === 0} onClick={() => save(csvReady.map((r) => ({ productId: r.productId as string, price: r.price })), "csv")}>
                {t("apply", { count: format.number(csvReady.length) })}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setCsvRows(null)}>
                {tCommon("cancel")}
              </Button>
            </div>
          </>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("filter")} aria-label={t("filter")} className="h-9 w-64 bg-white" />
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{t("changed", { count: changed.length })}</span>
            <Button type="button" variant="cta" disabled={pending || changed.length === 0} onClick={() => save(changed.map(([productId, price]) => ({ productId, price })), "bulk")}>
              {t("saveAll")}
            </Button>
          </div>
        </div>
        <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-foreground/10">
          <table className="w-full text-sm">
            <thead className="bg-paper text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 text-start font-medium">SKU</th>
                <th scope="col" className="px-4 py-3 text-start font-medium">{tCommon("view")}</th>
                <th scope="col" className="px-4 py-3 text-end font-medium">{t("current")}</th>
                <th scope="col" className="w-56 px-4 py-3 text-start font-medium">{t("new")}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {visible.map((r) => {
                const value = draft[r.id] ?? "";
                const isChanged = value.trim() !== "" && value !== (r.price ?? "");
                return (
                  <tr key={r.id} className={cn(!r.active && "text-muted-foreground", isChanged && "bg-amber-50/60")}>
                    <td className="px-4 py-2 font-mono" dir="ltr">{r.sku}</td>
                    <td className="px-4 py-2">{r.name}</td>
                    <td className={cn("px-4 py-2 text-end", r.price === null && "text-amber-700")}>{money(r.price, r.currency)}</td>
                    <td className="px-4 py-2">
                      <Input
                        dir="ltr"
                        inputMode="decimal"
                        value={value}
                        placeholder={r.price ?? ""}
                        aria-label={`${t("new")}: ${r.sku}`}
                        aria-invalid={bad.includes(r.id) ? true : undefined}
                        onChange={(e) => setDraft((d) => ({ ...d, [r.id]: e.target.value }))}
                        className="h-9 bg-white"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
