import { z } from "zod";

const featuresSchema = z.object({
  summary: z.array(z.string()).default([]),
  whatsIncluded: z.array(z.string()).default([]),
  whoItsFor: z.array(z.string()).default([]),
  requirements: z.array(z.string()).default([]),
});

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
  isPopular: z.boolean().optional(),
  isActive: z.boolean().optional(),
  features: featuresSchema.optional(),
});

export type ServicePackageUpdateInput = z.infer<typeof servicePackageUpdateSchema>;
