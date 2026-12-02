import { z } from "zod";

export const adminCreateCompanySchema = z.object({
  displayName: z.string().trim().min(2, "Company name must be at least 2 characters."),
  legalName: z.string().trim().optional().or(z.literal("")),
  businessTrack: z.enum(["international_b2b", "local_ecommerce"]).default("international_b2b"),
  city: z.string().trim().optional().or(z.literal("")),
  region: z.string().trim().optional().or(z.literal("")),
  countryCode: z.string().trim().length(2, "Country code must be 2 letters (e.g. ET).").default("ET"),
  phone: z.string().trim().optional().or(z.literal("")),
  email: z.string().trim().email("Invalid email address.").optional().or(z.literal("")),
  status: z.enum(["VERIFIED", "PENDING_VERIFICATION", "DRAFT", "REJECTED"]).default("VERIFIED"),
  isTrustBadge: z.boolean().default(false),
});

export type AdminCreateCompanyInput = z.infer<typeof adminCreateCompanySchema>;

export const adminUpdateCompanySchema = adminCreateCompanySchema.partial();
export type AdminUpdateCompanyInput = z.infer<typeof adminUpdateCompanySchema>;

export const adminAssignCompanyOwnerSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(2).max(160).optional(),
  createAccount: z.boolean().default(false),
  sendAccessLink: z.boolean().default(false),
});
