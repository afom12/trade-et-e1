import { z } from "zod";

const moderationStatusSchema = z.preprocess(
  (value) => typeof value === "string" ? value.toUpperCase() : value,
  z.enum(["APPROVED", "PENDING", "REJECTED"]),
);

export const b2bProductPatchSchema = z.object({
  id: z.union([z.string().min(1), z.number()]).transform(String),
  status: moderationStatusSchema.optional(),
  productName: z.string().trim().min(1).max(300).optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  quality: z.string().trim().max(300).nullable().optional(),
  quantity: z.string().trim().max(200).optional(),
  contact: z.string().trim().max(100).optional(),
  email: z.string().trim().email().max(320).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  price: z.string().trim().max(100).optional(),
  destination: z.string().trim().max(300).optional(),
  location: z.string().trim().max(300).optional(),
  image: z.string().trim().max(2000).optional(),
  paymentTerm: z.string().trim().max(300).optional(),
  companyId: z.string().trim().min(1).nullable().optional(),
  transaction: z.enum(["Seller", "Buyer", "Leasing"]).optional(),
  isFeatured: z.boolean().optional(),
  isLatest: z.boolean().optional(),
  packageTier: z.string().trim().max(50).optional(),
});

export const localProductPatchSchema = z.object({
  id: z.union([z.string().min(1), z.number()]).transform(String),
  status: moderationStatusSchema.optional(),
  title: z.string().trim().min(1).max(300).optional(),
  price: z.string().trim().max(100).optional(),
  moq: z.string().trim().max(100).nullable().optional(),
  track: z.enum(["B2B_WHOLESALE", "B2C_RETAIL"]).optional(),
  contact: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  district: z.string().trim().max(100).optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  city: z.string().trim().max(100).optional(),
  region: z.string().trim().max(100).optional(),
  condition: z.string().trim().max(100).optional(),
  image: z.string().trim().max(2000).optional(),
  email: z.string().trim().email().max(320).nullable().optional(),
  companyId: z.string().trim().min(1).nullable().optional(),
  isLatest: z.boolean().optional(),
});

export const africaProductPatchSchema = z.object({
  id: z.string().min(1),
  status: moderationStatusSchema.optional(),
  title: z.string().trim().min(1).max(300).optional(),
  price: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  countryCode: z.string().trim().max(10).optional(),
  flag: z.string().trim().max(20).nullable().optional(),
  seller: z.string().trim().max(200).optional(),
  contact: z.string().trim().max(100).optional(),
  email: z.string().trim().email().max(320).nullable().optional().or(z.literal("")),
  moq: z.string().trim().max(100).nullable().optional(),
  image: z.string().trim().max(2000).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  productUrl: z.string().trim().max(2000).nullable().optional(),
  isLatest: z.boolean().optional(),
});
