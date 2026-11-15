"use client";

import { useId, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, Plus, Star, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Notice } from "@/components/auth/Notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveProductAction, uploadProductImageAction, type ProductError, type ProductInput } from "@/lib/admin/products";
import { cn } from "@/lib/utils";

const KNOWN_SPEC_KEYS = [
  "position", "side", "splines", "abs", "diameterMm", "lengthMm", "outerSplines", "innerSplines",
  "absTeeth", "sealDiameterMm", "threadSize", "rollerDiameterMm", "boreDiameterMm",
];

type Category = { id: string; name: string };

export function ProductForm({ initial, categories }: { initial: ProductInput; categories: Category[] }) {
  const t = useTranslations("Admin.products");
  const tCommon = useTranslations("Admin.common");
  const router = useRouter();
  const ids = useId();
  const [form, setForm] = useState<ProductInput>(initial);
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [badFields, setBadFields] = useState<string[]>([]);

  const set = <K extends keyof ProductInput>(key: K, value: ProductInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const field = (name: string) => `${ids}-${name}`;
  const invalid = (name: string) => (badFields.includes(name) ? true : undefined);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await saveProductAction(form);
        if (result.ok) {
          setBadFields([]);
          if (!form.id) router.push(`/admin/products/${result.id}`);
          else setMessage({ tone: "success", text: tCommon("saved") });
          return;
        }
        setBadFields(result.fields ?? []);
        setMessage({ tone: "error", text: t(`errors.${result.error === "unknown" ? "invalid" : (result.error as Exclude<ProductError, "unknown">)}`) });
      } catch {
        setMessage({ tone: "error", text: tCommon("error") });
      }
    });
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setMessage(null);
    for (const file of Array.from(files)) {
      const body = new FormData();
      body.append("file", file);
      try {
        const res = await uploadProductImageAction(body);
        if (res.ok) setForm((f) => ({ ...f, images: [...f.images, res.url].slice(0, 12) }));
        else setMessage({ tone: "error", text: t(`errors.${res.error as "image_type" | "image_size" | "upload_failed"}`) });
      } catch {
        setMessage({ tone: "error", text: t("errors.upload_failed") });
      }
    }
    setUploading(false);
  };

  const section = "flex flex-col gap-4 rounded-xl bg-white p-5 ring-1 ring-foreground/10";
  const h2 = "font-display text-lg font-semibold text-navy";
  const textarea =
    "w-full rounded-lg border border-input bg-white px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <form method="post" onSubmit={submit} noValidate className="flex flex-col gap-6">
      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      <section className={section}>
        <h2 className={h2}>{t("sections.basics")}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Row id={field("sku")} label={t("fields.sku")}>
            <Input id={field("sku")} dir="ltr" value={form.sku} aria-invalid={invalid("sku")} onChange={(e) => set("sku", e.target.value)} className="h-10 bg-white font-mono" />
          </Row>
          <Row id={field("category")} label={t("fields.category")}>
            <select id={field("category")} value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)} className="h-10 w-full rounded-lg border border-input bg-white px-2.5 text-sm">
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Row>
          <Row id={field("slug")} label={t("fields.slug")} hint={t("fields.slugHint")}>
            <Input id={field("slug")} dir="ltr" value={form.slug} aria-invalid={invalid("slug")} onChange={(e) => set("slug", e.target.value)} className="h-10 bg-white font-mono" />
          </Row>
        </div>
      </section>

      <section className={section}>
        <h2 className={h2}>{t("sections.content")}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Row id={field("nameFa")} label={t("fields.nameFa")}>
            <Input id={field("nameFa")} value={form.nameFa} aria-invalid={invalid("nameFa")} onChange={(e) => set("nameFa", e.target.value)} className="h-10 bg-white" />
          </Row>
          <Row id={field("nameEn")} label={t("fields.nameEn")}>
            <Input id={field("nameEn")} dir="ltr" value={form.nameEn} aria-invalid={invalid("nameEn")} onChange={(e) => set("nameEn", e.target.value)} className="h-10 bg-white" />
          </Row>
          <Row id={field("descFa")} label={t("fields.descFa")}>
            <textarea id={field("descFa")} rows={3} value={form.descFa} onChange={(e) => set("descFa", e.target.value)} className={textarea} />
          </Row>
          <Row id={field("descEn")} label={t("fields.descEn")}>
            <textarea id={field("descEn")} rows={3} dir="ltr" value={form.descEn} onChange={(e) => set("descEn", e.target.value)} className={textarea} />
          </Row>
        </div>
      </section>

      <section className={section}>
        <h2 className={h2}>{t("sections.stockPrice")}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Row id={field("price")} label={t("fields.price")} hint={t("fields.priceHint")}>
            <Input id={field("price")} dir="ltr" inputMode="decimal" value={form.price} aria-invalid={invalid("price")} onChange={(e) => set("price", e.target.value)} className="h-10 bg-white" />
          </Row>
          <Row id={field("stock")} label={t("fields.stock")}>
            <Input
              id={field("stock")}
              type="number"
              min={0}
              dir="ltr"
              value={form.stock}
              aria-invalid={invalid("stock")}
              onChange={(e) => set("stock", Math.max(0, Math.floor(Number(e.target.value) || 0)))}
              className="h-10 bg-white"
            />
          </Row>
          <Row id={field("certs")} label={t("fields.certifications")} hint={t("fields.certificationsHint")}>
            <Input id={field("certs")} dir="ltr" value={form.certifications} onChange={(e) => set("certifications", e.target.value)} className="h-10 bg-white" />
          </Row>
        </div>
        <div className="flex flex-wrap gap-6 text-sm font-medium">
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-4 accent-navy" checked={form.active} onChange={(e) => set("active", e.target.checked)} />
            {t("fields.active")}
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-4 accent-navy" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} />
            {t("fields.featured")}
          </label>
        </div>
      </section>

      <section className={section}>
        <h2 className={h2}>{t("sections.specs")}</h2>
        <datalist id={field("spec-keys")}>
          {KNOWN_SPEC_KEYS.map((k) => (
            <option key={k} value={k} />
          ))}
        </datalist>
        {form.specs.map((s, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
            <Row id={field(`spec-k-${i}`)} label={t("specKey")} compact={i > 0}>
              <Input
                id={field(`spec-k-${i}`)}
                dir="ltr"
                list={field("spec-keys")}
                value={s.key}
                aria-invalid={invalid("specs")}
                onChange={(e) => set("specs", form.specs.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))}
                className="h-10 bg-white font-mono"
              />
            </Row>
            <Row id={field(`spec-v-${i}`)} label={t("specValue")} compact={i > 0}>
              <Input
                id={field(`spec-v-${i}`)}
                dir="auto"
                value={s.value}
                onChange={(e) => set("specs", form.specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
                className="h-10 bg-white"
              />
            </Row>
            <Button type="button" variant="ghost" size="icon" aria-label={t("remove")} onClick={() => set("specs", form.specs.filter((_, j) => j !== i))}>
              <Trash2 className="text-destructive" aria-hidden />
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => set("specs", [...form.specs, { key: "", value: "" }])}>
          <Plus aria-hidden />
          {t("addSpec")}
        </Button>
      </section>

      <section className={section}>
        <h2 className={h2}>{t("sections.fitment")}</h2>
        {form.fitment.map((f, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-2">
            {(["make", "model", "years"] as const).map((k) => (
              <Row key={k} id={field(`fit-${k}-${i}`)} label={t(k)} compact={i > 0}>
                <Input
                  id={field(`fit-${k}-${i}`)}
                  dir="auto"
                  value={f[k]}
                  aria-invalid={k !== "years" ? invalid("fitment") : undefined}
                  onChange={(e) => set("fitment", form.fitment.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))}
                  className="h-10 bg-white"
                />
              </Row>
            ))}
            <Button type="button" variant="ghost" size="icon" aria-label={t("remove")} onClick={() => set("fitment", form.fitment.filter((_, j) => j !== i))}>
              <Trash2 className="text-destructive" aria-hidden />
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => set("fitment", [...form.fitment, { make: "", model: "", years: "" }])}>
          <Plus aria-hidden />
          {t("addFitment")}
        </Button>
      </section>

      <section className={section}>
        <h2 className={h2}>{t("sections.images")}</h2>
        {form.images.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noImages")}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {form.images.map((url, i) => (
              <li key={url} className={cn("relative overflow-hidden rounded-lg ring-1 ring-foreground/10", i === 0 && "ring-2 ring-brand-blue")}>
                <div className="relative aspect-square bg-paper">
                  <Image src={url} alt="" fill unoptimized sizes="200px" className="object-contain" />
                </div>
                <div className="flex justify-between gap-1 p-1">
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={t("makePrimary")} disabled={i === 0} onClick={() => set("images", [url, ...form.images.filter((u) => u !== url)])}>
                    <Star aria-hidden className={i === 0 ? "fill-brand-blue text-brand-blue" : undefined} />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={t("remove")} onClick={() => set("images", form.images.filter((u) => u !== url))}>
                    <Trash2 className="text-destructive" aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <label className={cn("inline-flex cursor-pointer items-center gap-2 self-start rounded-md border px-3 py-2 text-sm font-semibold", uploading && "pointer-events-none opacity-60")}>
          <ImagePlus className="size-4" aria-hidden />
          {uploading ? t("uploading") : t("upload")}
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => upload(e.target.files).then(() => (e.target.value = ""))} />
        </label>
        <p className="text-xs text-muted-foreground">{t("uploadHint")}</p>
      </section>

      <div className="flex justify-end">
        <Button type="submit" variant="cta" size="lg" disabled={pending || uploading}>
          {tCommon("save")}
        </Button>
      </div>
    </form>
  );
}

function Row({ id, label, hint, compact, children }: { id: string; label: string; hint?: string; compact?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className={compact ? "sr-only" : undefined}>
        {label}
      </Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
