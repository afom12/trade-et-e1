import { z } from "zod";

export const businessTrackSchema = z.enum([
  "local_ecommerce",
  "international_b2b",
  "global",
]);

const requiredText = (message: string, minimum = 2) =>
  z.string().trim().min(minimum, message);

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

export const companyIdentitySchema = z.object({
  legalName: requiredText("Legal company name is required."),
  displayName: requiredText("Display name is required."),
  registrationNo: optionalText,
  tinNumber: optionalText,
  countryCode: z.string().trim().length(2).transform((value) => value.toUpperCase()).default("ET"),
});

export const companyLocationContactSchema = z.object({
  region: requiredText("Region is required."),
  city: requiredText("City is required."),
  addressLine1: requiredText("Address line 1 is required.", 4),
  addressLine2: optionalText,
  phone: requiredText("Phone is required.", 7),
  email: z.string().trim().email("Valid email is required.").toLowerCase(),
  website: z
    .string()
    .trim()
    .optional()
    .transform((value) => value || undefined)
    .refine((value) => !value || /^https?:\/\/.+/i.test(value), "Website must start with http:// or https://"),
});

export const companyVerificationPreferencesSchema = z.object({
  submitForVerification: z.boolean().default(true),
  applyTrustBadge: z.boolean().default(false),
});

export const companyOnboardingInputSchema = z.object({
  businessTrack: businessTrackSchema,
  ...companyIdentitySchema.shape,
  ...companyLocationContactSchema.shape,
  ...companyVerificationPreferencesSchema.shape,
});

export type CompanyOnboardingInput = z.infer<typeof companyOnboardingInputSchema>;
