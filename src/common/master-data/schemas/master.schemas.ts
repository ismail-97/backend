import { z } from 'zod';

export const idParamSchema = z.uuid();

/** Which rows a list shows: active (default), archived only, or both. */
export const archivedFilter = z.enum(['active', 'archived', 'all']).default('active');
export type ArchivedFilter = z.infer<typeof archivedFilter>;

export const nameField = z.string().trim().min(1).max(100);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);
export { optionalText };

export const phoneSchema = z.object({
  number: z.string().trim().min(4).max(30),
  label: optionalText(40),
  isWhatsapp: z.boolean().default(false),
  isDefault: z.boolean().default(false),
});
export type PhoneInput = z.infer<typeof phoneSchema>;

export const addressSchema = z.object({
  label: optionalText(40),
  countryCode: z
    .string()
    .trim()
    .length(2)
    .transform((v) => v.toUpperCase()),
  city: optionalText(100),
  line: z.string().trim().min(1).max(300),
  notes: optionalText(500),
  isDefault: z.boolean().default(false),
});
export type AddressInput = z.infer<typeof addressSchema>;
