import { z } from "zod";

/**
 * Auth schemas, shared by the client forms (react-hook-form + zodResolver) and
 * the Server Actions. Error messages are keys into the `Validation`
 * message namespace, so each side renders them in the active language.
 */
export type ValidationKey =
  | "required"
  | "emailInvalid"
  | "passwordTooShort"
  | "passwordTooLong"
  | "passwordsDontMatch"
  | "tooLong"
  | "phoneInvalid"
  | "messageTooShort";

const msg = (key: ValidationKey) => ({ error: key });

// bcrypt only reads the first 72 bytes. Persian characters take 2 bytes in
// UTF-8, so the cap is on bytes, not characters.
const bcryptSafe = (s: string) => new TextEncoder().encode(s).length <= 72;

export const emailSchema = z
  .string(msg("required"))
  .trim()
  .min(1, msg("required"))
  .max(254, msg("tooLong"))
  .pipe(z.email(msg("emailInvalid")))
  .transform((e) => e.toLowerCase());

const newPassword = z
  .string(msg("required"))
  .min(10, msg("passwordTooShort"))
  .refine(bcryptSafe, msg("passwordTooLong"));

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string(msg("required")).min(1, msg("required")).max(200, msg("passwordTooLong")),
  callbackUrl: z.string().max(2048).optional(),
});

export const registerSchema = z
  .object({
    name: z.string(msg("required")).trim().min(1, msg("required")).max(120, msg("tooLong")),
    company: z.string().trim().max(160, msg("tooLong")).optional(),
    phone: z
      .string()
      .trim()
      .max(32, msg("tooLong"))
      .regex(/^[+()\d\s-]*$/, msg("phoneInvalid"))
      .optional(),
    email: emailSchema,
    password: newPassword,
    confirmPassword: z.string(msg("required")),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], ...msg("passwordsDontMatch") });

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(20).max(200),
    password: newPassword,
    confirmPassword: z.string(msg("required")),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], ...msg("passwordsDontMatch") });

export const verifyEmailSchema = z.object({ token: z.string().min(20).max(200) });

export type LoginInput = z.input<typeof loginSchema>;
export type RegisterInput = z.input<typeof registerSchema>;
export type ForgotPasswordInput = z.input<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>;
