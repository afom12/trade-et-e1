import { z } from "zod";

export const businessTrackSchema = z.enum([
  "local_ecommerce",
  "international_b2b",
  "global",
]);

export const companyIdentitySchema = z.object({
  legalName: z.string().min(2, "Legal company name is required."),
  displayName: z.string().min(2, "Display name is required."),
  registrationNo: z.string().optional(),
  tinNumber: z.string().optional(),
  countryCode: z.string().min(2).max(2).default("ET"),
});

export const companyLocationContactSchema = z.object({
  region: z.string().min(2, "Region is required."),
  city: z.string().min(2, "City is required."),
  addressLine1: z.string().min(4, "Address line 1 is required."),
  addressLine2: z.string().optional(),
  phone: z.string().min(7, "Phone is required."),
  email: z.email("Valid email is required."),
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
