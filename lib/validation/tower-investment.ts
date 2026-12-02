import { z } from "zod";

export const towerInvestmentCategories = [
  "Equity investment",
  "Joint venture",
  "Real estate development",
  "Project financing",
  "Leasing / tenancy",
] as const;

export const towerPartnershipPreferences = [
  "Strategic investor",
  "Development partner",
  "Financing partner",
  "Anchor tenant",
  "Other",
] as const;

export const towerInvestmentCapacities = [
  "Under USD 100,000",
  "USD 100,000–500,000",
  "USD 500,000–1 million",
  "USD 1–5 million",
  "Above USD 5 million",
  "Prefer to discuss",
] as const;

const clean = (max: number) => z.string().trim().min(1, "This field is required.").max(max);

export const towerInvestorEnquirySchema = z.object({
  fullName: clean(120),
  email: z.email("Enter a valid email address.").max(254).transform((value) => value.toLowerCase()),
  phone: z.string().trim().max(40).optional().default(""),
  country: clean(100),
  organization: clean(160),
  jobTitle: z.string().trim().max(120).optional().default(""),
  investmentCategory: z.enum(towerInvestmentCategories),
  partnershipPreference: z.enum(towerPartnershipPreferences),
  investmentCapacity: z.enum(towerInvestmentCapacities),
  message: clean(3000),
  consentAccepted: z.literal(true, { error: "Please accept the privacy notice." }),
});

export const towerEnquiryStatusSchema = z.enum(["NEW", "REVIEWING", "CONTACTED", "QUALIFIED", "CLOSED", "DECLINED"]);

export const towerEnquiryUpdateSchema = z.object({
  status: towerEnquiryStatusSchema.optional(),
  assignedTo: z.string().trim().max(120).nullable().optional(),
  nextFollowUpAt: z.iso.datetime().nullable().optional(),
  adminNotes: z.string().trim().max(5000).nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, "No changes supplied.");
