"use client";

import { useId, type ComponentProps } from "react";
import { useTranslations } from "next-intl";
import type { FieldError } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { ValidationKey } from "@/lib/validation/auth";

type Props = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  error?: FieldError;
  hint?: string;
  optionalLabel?: string;
};

/**
 * Label + input + hint + error, wired for screen readers (aria-invalid and
 * aria-describedby). Error messages are Validation keys, rendered in the page's language.
 */
export function FormField({ label, error, hint, optionalLabel, className, ...input }: Props) {
  const id = useId();
  const t = useTranslations("Validation");
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        {label}
        {optionalLabel && <span className="font-normal text-muted-foreground">({optionalLabel})</span>}
      </Label>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn("h-10 bg-white", className)}
        {...input}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error?.message && (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {t(error.message as ValidationKey)}
        </p>
      )}
    </div>
  );
}
