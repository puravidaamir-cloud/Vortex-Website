"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useForm, useWatch, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { FormField } from "@/components/auth/FormField";
import { Notice } from "@/components/auth/Notice";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { placeOrderAction, type CheckoutError } from "@/lib/orders/actions";
import type { ValidationKey } from "@/lib/validation/auth";
import { checkoutSchema, type AddressInput, type CheckoutInput } from "@/lib/validation/checkout";

type Country = { code: string; name: string };

export function CheckoutForm({
  defaults,
  countries,
  clientRequestId,
  expectedTotal,
}: {
  defaults: { shipping?: AddressInput; billing?: AddressInput };
  countries: Country[];
  clientRequestId: string;
  expectedTotal: string;
}) {
  const t = useTranslations("Checkout");
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<{ code: CheckoutError; skus?: string[] } | null>(null);

  const blank: AddressInput = { fullName: "", company: "", line1: "", line2: "", city: "", region: "", postalCode: "", country: "IR", phone: "" };
  const sameDefault = !defaults.billing || JSON.stringify(defaults.billing) === JSON.stringify(defaults.shipping);
  const form = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      shipping: { ...blank, ...defaults.shipping },
      billingSameAsShipping: sameDefault,
      billing: sameDefault ? undefined : { ...blank, ...defaults.billing },
      poNumber: "",
      notes: "",
    } satisfies CheckoutInput,
    shouldUnregister: true,
  });
  const same = useWatch({ control: form.control, name: "billingSameAsShipping" });

  const onSubmit = form.handleSubmit((values) => {
    setError(null);
    startTransition(async () => {
      try {
        // Success redirects to the confirmation page.
        const result = await placeOrderAction(values, { clientRequestId, expectedTotal, locale });
        setError({ code: result.error, skus: result.skus });
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (e) {
        // redirect() is delivered as a thrown navigation signal; let it through.
        if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw e;
        setError({ code: "unknown" });
      }
    });
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {error && (
        <Notice tone="error">
          {error.code === "insufficient_stock" ? t("errors.insufficient_stock", { skus: (error.skus ?? []).join(", ") }) : t(`errors.${error.code}`)}
        </Notice>
      )}

      <fieldset className="flex flex-col gap-4 rounded-xl bg-white p-5 ring-1 ring-foreground/10">
        <legend className="sr-only">{t("shipping")}</legend>
        <h2 className="font-display text-xl font-semibold text-navy" aria-hidden>
          {t("shipping")}
        </h2>
        <AddressFields prefix="shipping" register={form.register} errors={form.formState.errors.shipping} countries={countries} />
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-xl bg-white p-5 ring-1 ring-foreground/10">
        <legend className="sr-only">{t("billing")}</legend>
        <h2 className="font-display text-xl font-semibold text-navy" aria-hidden>
          {t("billing")}
        </h2>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="size-4 accent-navy" {...form.register("billingSameAsShipping")} />
          {t("sameAsShipping")}
        </label>
        {!same && <AddressFields prefix="billing" register={form.register} errors={form.formState.errors.billing} countries={countries} />}
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-xl bg-white p-5 ring-1 ring-foreground/10">
        <legend className="sr-only">{t("details")}</legend>
        <h2 className="font-display text-xl font-semibold text-navy" aria-hidden>
          {t("details")}
        </h2>
        <FormField label={t("poNumber")} optionalLabel={t("fields.optional")} dir="auto" error={form.formState.errors.poNumber} {...form.register("poNumber")} />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="order-notes">
            {t("notes")} <span className="font-normal text-muted-foreground">({t("fields.optional")})</span>
          </Label>
          <textarea
            id="order-notes"
            rows={3}
            dir="auto"
            aria-describedby="order-notes-hint"
            className="w-full rounded-lg border border-input bg-white px-2.5 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
            {...form.register("notes")}
          />
          <p id="order-notes-hint" className="text-xs text-muted-foreground">
            {t("notesHint")}
          </p>
        </div>
      </fieldset>

      <Button type="submit" variant="cta" size="lg" disabled={pending} className="self-stretch sm:self-end sm:px-10">
        {t("place")}
      </Button>
    </form>
  );
}

function AddressFields({
  prefix,
  register,
  errors,
  countries,
}: {
  prefix: "shipping" | "billing";
  register: UseFormRegister<CheckoutInput>;
  errors?: FieldErrors<AddressInput>;
  countries: Country[];
}) {
  const t = useTranslations("Checkout.fields");
  const tValidation = useTranslations("Validation");
  const id = `${prefix}-country`;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField label={t("fullName")} autoComplete={`${prefix} name`} error={errors?.fullName} {...register(`${prefix}.fullName`)} />
      <FormField label={t("company")} optionalLabel={t("optional")} autoComplete={`${prefix} organization`} error={errors?.company} {...register(`${prefix}.company`)} />
      <div className="sm:col-span-2">
        <FormField label={t("line1")} autoComplete={`${prefix} address-line1`} error={errors?.line1} {...register(`${prefix}.line1`)} />
      </div>
      <div className="sm:col-span-2">
        <FormField label={t("line2")} optionalLabel={t("optional")} autoComplete={`${prefix} address-line2`} error={errors?.line2} {...register(`${prefix}.line2`)} />
      </div>
      <FormField label={t("city")} autoComplete={`${prefix} address-level2`} error={errors?.city} {...register(`${prefix}.city`)} />
      <FormField label={t("region")} optionalLabel={t("optional")} autoComplete={`${prefix} address-level1`} error={errors?.region} {...register(`${prefix}.region`)} />
      <FormField label={t("postalCode")} optionalLabel={t("optional")} dir="ltr" autoComplete={`${prefix} postal-code`} error={errors?.postalCode} {...register(`${prefix}.postalCode`)} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id}>{t("country")}</Label>
        <select id={id} autoComplete={`${prefix} country`} className="h-10 w-full rounded-lg border border-input bg-white px-2.5 text-sm" {...register(`${prefix}.country`)}>
          {countries.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
        {errors?.country?.message && <p className="text-xs font-medium text-destructive">{tValidation(errors.country.message as ValidationKey)}</p>}
      </div>
      <FormField label={t("phone")} optionalLabel={t("optional")} type="tel" dir="ltr" autoComplete={`${prefix} tel`} error={errors?.phone} {...register(`${prefix}.phone`)} />
    </div>
  );
}
