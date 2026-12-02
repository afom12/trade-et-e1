import { z } from "zod";

const featuresSchema = z.object({
  summary: z.array(z.string()).default([]),
  whatsIncluded: z.array(z.string()).default([]),
  whoItsFor: z.array(z.string()).default([]),
  requirements: z.array(z.string()).default([]),
});

/**
 * A package is either a SELLER package or a BUYER package, and the two read
 * completely different entitlement columns:
 *
 *   SELLER -> lib/company-access.ts  (listings, team, visibility, lead access)
 *   BUYER  -> lib/buyer-access.ts    (RFQ ceiling, wishlist, self-serve unlock)
 *
 * Both read `maxRequests`, but it means different things: verified buyer leads
 * for a seller, supplier contact unlocks for a buyer. Everything is kept on one
 * table, so the schemas below deliberately accept both sets and let the audience
 * decide which ones are actually consulted at runtime.
 */

const sellerEntitlements = {
  maxListings: z.coerce.number().int().min(1).max(9999).default(5),
  featuredListings: z.boolean().default(false),
  verifiedBadgeEligible: z.boolean().default(false),
  leadAccess: z.boolean().default(false),
  marketplaceVisibility: z.boolean().default(true),
  sellerCanPostProducts: z.boolean().default(false),
  sellerCanMessage: z.boolean().default(false),
  sellerCanViewProfiles: z.boolean().default(false),
  sellerCanAccessSupplierContacts: z.boolean().default(false),
  sellerCanReceiveInquiries: z.boolean().default(false),
  sellerCanRespondDemands: z.boolean().default(false),
  companyProfileVisibility: z.boolean().default(false),
  maxTeamMembers: z.coerce.number().int().min(1).max(9999).default(1),
};

const buyerEntitlements = {
  buyerMaxRfqs: z.coerce.number().int().min(1).max(9999).default(100),
  buyerMaxSavedProducts: z.coerce.number().int().min(1).max(9999).default(999),
  buyerCanPostRequests: z.boolean().default(false),
  buyerCanSaveProducts: z.boolean().default(false),
  buyerCanViewSupplierProfiles: z.boolean().default(false),
  buyerCanUnlockSupplierContacts: z.boolean().default(false),
  buyerSelfServeUnlock: z.boolean().default(false),
  buyerCanMessageSuppliers: z.boolean().default(false),
};

/** Consulted for both audiences. */
const sharedEntitlements = {
  analyticsAccess: z.boolean().default(false),
  prioritySupport: z.boolean().default(false),
};

export const servicePackageCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens."),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(500),
  price: z.coerce.number().min(0),
  currency: z.string().trim().min(2).max(10).default("ETB"),
  durationDays: z.coerce.number().int().min(1).max(3650).default(365),
  maxRequests: z.coerce.number().int().min(1).max(9999),
  ...sellerEntitlements,
  ...buyerEntitlements,
  ...sharedEntitlements,
  track: z.enum(["INTERNATIONAL_B2B", "LOCAL_B2B"]),
  audience: z.enum(["SELLER", "BUYER"]),
  isPopular: z.boolean().default(false),
  isActive: z.boolean().default(true),
  features: featuresSchema.default({ summary: [], whatsIncluded: [], whoItsFor: [], requirements: [] }),
});

export type ServicePackageCreateInput = z.infer<typeof servicePackageCreateSchema>;

export const servicePackageUpdateSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(2).max(500).optional(),
  price: z.coerce.number().min(0).optional(),
  currency: z.string().trim().min(2).max(10).optional(),
  durationDays: z.coerce.number().int().min(1).max(3650).optional(),
  maxRequests: z.coerce.number().int().min(1).max(9999).optional(),
  maxListings: z.coerce.number().int().min(1).max(9999).optional(),
  featuredListings: z.boolean().optional(),
  verifiedBadgeEligible: z.boolean().optional(),
  leadAccess: z.boolean().optional(),
  marketplaceVisibility: z.boolean().optional(),
  sellerCanPostProducts: z.boolean().optional(),
  sellerCanMessage: z.boolean().optional(),
  sellerCanViewProfiles: z.boolean().optional(),
  sellerCanAccessSupplierContacts: z.boolean().optional(),
  sellerCanReceiveInquiries: z.boolean().optional(),
  sellerCanRespondDemands: z.boolean().optional(),
  companyProfileVisibility: z.boolean().optional(),
  maxTeamMembers: z.coerce.number().int().min(1).max(9999).optional(),
  buyerMaxRfqs: z.coerce.number().int().min(1).max(9999).optional(),
  buyerMaxSavedProducts: z.coerce.number().int().min(1).max(9999).optional(),
  buyerCanPostRequests: z.boolean().optional(),
  buyerCanSaveProducts: z.boolean().optional(),
  buyerCanViewSupplierProfiles: z.boolean().optional(),
  buyerCanUnlockSupplierContacts: z.boolean().optional(),
  buyerSelfServeUnlock: z.boolean().optional(),
  buyerCanMessageSuppliers: z.boolean().optional(),
  analyticsAccess: z.boolean().optional(),
  prioritySupport: z.boolean().optional(),
  isPopular: z.boolean().optional(),
  isActive: z.boolean().optional(),
  features: featuresSchema.optional(),
});

export type ServicePackageUpdateInput = z.infer<typeof servicePackageUpdateSchema>;
