import { z } from "zod";
import type { ValidationKey } from "./auth";

const msg = (key: ValidationKey) => ({ error: key });
const required = (max: number) => z.string(msg("required")).trim().min(1, msg("required")).max(max, msg("tooLong"));
const optional = (max: number) => z.string().trim().max(max, msg("tooLong")).optional();

/** Countries offered at checkout (ISO 3166-1 alpha-2). Names come from Intl.DisplayNames per locale. */
export const COUNTRY_CODES = [
  "IR", "AE", "IQ", "AF", "TR", "AM", "AZ", "GE", "OM", "QA", "KW", "BH", "SA",
  "PK", "TM", "UZ", "TJ", "KZ", "RU", "DE", "GB", "US",
] as const;

export const addressSchema = z.object({
  fullName: required(120),
  company: optional(160),
  line1: required(200),
  line2: optional(200),
  city: required(100),
  region: optional(100),
  postalCode: optional(20),
  country: z.enum(COUNTRY_CODES, msg("required")),
  phone: z.string().trim().max(32, msg("tooLong")).regex(/^[+()\d\s-]*$/, msg("phoneInvalid")).optional(),
});

export const checkoutSchema = z
  .object({
    shipping: addressSchema,
    billingSameAsShipping: z.boolean(),
    billing: addressSchema.optional(),
    poNumber: optional(60),
    notes: optional(1000),
  })
  .superRefine((v, ctx) => {
    if (!v.billingSameAsShipping && !v.billing) ctx.addIssue({ code: "custom", path: ["billing"], message: "required" });
  });

export type AddressInput = z.input<typeof addressSchema>;
export type CheckoutInput = z.input<typeof checkoutSchema>;
export type AddressSnapshot = z.output<typeof addressSchema>;
