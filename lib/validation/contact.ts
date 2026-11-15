import { z } from "zod";
import { emailSchema, type ValidationKey } from "./auth";

const msg = (key: ValidationKey) => ({ error: key });

/** Contact form, shared by the client form and the Server Action. */
export const contactSchema = z.object({
  name: z.string(msg("required")).trim().min(1, msg("required")).max(120, msg("tooLong")),
  company: z.string().trim().max(160, msg("tooLong")).optional(),
  email: emailSchema,
  phone: z.string().trim().max(32, msg("tooLong")).regex(/^[+()\d\s-]*$/, msg("phoneInvalid")).optional(),
  subject: z.string().trim().max(160, msg("tooLong")).optional(),
  message: z.string(msg("required")).trim().min(10, msg("messageTooShort")).max(5000, msg("tooLong")),
  /** Honeypot: hidden from people, filled in by naive bots. */
  website: z.string().max(200).optional(),
});

export type ContactInput = z.input<typeof contactSchema>;
