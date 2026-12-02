import { z } from "zod";

export const businessTrackSchema = z.enum([
  "local_ecommerce",
  "international_b2b",
  "global",
]);

const requiredText = (message: string, minimum = 2) =>
  z.string({ error: message }).trim().min(minimum, message);

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

export const companyIdentitySchema = z.object({
  legalName: requiredText("Legal company name is required."),
  displayName: requiredText("Display name is required."),
  registrationNo: optionalText,
  tinNumber: requiredText("TIN number is required."),
  countryCode: z.string().trim().length(2).transform((value) => value.toUpperCase()).default("ET"),
});

export const companyLocationContactSchema = z.object({
  region: optionalText,
  city: requiredText("City is required."),
  addressLine1: optionalText,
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
  onboardingMode: z.enum(["local", "global", "combined"]),
  selectedMarkets: z.array(z.enum(["local_market", "local_b2b", "africa_regional", "international_b2b", "global_market"])).min(1).max(5),
  ...companyIdentitySchema.shape,
  ...companyLocationContactSchema.shape,
  ...companyVerificationPreferencesSchema.shape,
}).superRefine((input, context) => {
  if (new Set(input.selectedMarkets).size !== input.selectedMarkets.length) {
    context.addIssue({ code: "custom", path: ["selectedMarkets"], message: "Each marketplace can be selected only once." });
  }
  const hasLocal = input.selectedMarkets.some(market => market === "local_market" || market === "local_b2b");
  if (hasLocal && input.countryCode !== "ET") {
    context.addIssue({ code: "custom", path: ["selectedMarkets"], message: "Local Market and Local B2B are only available to businesses registered in Ethiopia." });
  }
  const hasGlobal = input.selectedMarkets.some(market => market === "africa_regional" || market === "international_b2b" || market === "global_market");
  const expectedMode = hasLocal && hasGlobal ? "combined" : hasGlobal ? "global" : "local";
  const expectedTrack = expectedMode === "local" ? "local_ecommerce" : expectedMode === "global" ? "international_b2b" : "global";
  if (input.onboardingMode !== expectedMode) context.addIssue({ code: "custom", path: ["onboardingMode"], message: "Onboarding mode does not match the selected marketplaces." });
  if (input.businessTrack !== expectedTrack) context.addIssue({ code: "custom", path: ["businessTrack"], message: "Business track does not match the selected marketplaces." });
});

export type CompanyOnboardingInput = z.infer<typeof companyOnboardingInputSchema>;
