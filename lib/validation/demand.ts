import { z } from "zod";
import { CONTACT_PHONE_ERROR, isValidContactPhone } from "./phone";
import { DEMAND_DEFAULT_DURATION_DAYS, DEMAND_MAX_DURATION_DAYS } from "@/lib/demand-access";

export const demandCreateSchema = z.object({
  title: z.string().trim().min(3, "Give your demand a clear title.").max(140),
  description: z.string().trim().min(2, "Describe what you need in a little more detail.").max(4000),
  category: z.string().trim().max(80).optional(),
  quantity: z.string().trim().min(1, "Quantity or volume is required.").max(120),
  budget: z.string().trim().max(120).optional(),
  destination: z.string().trim().max(160).optional(),
  track: z.enum(["international_b2b", "local_ecommerce"]).default("international_b2b"),
  contactName: z.string().trim().min(2, "Contact name is required.").max(120),
  contactPhone: z
    .string()
    .trim()
    .min(7, "Phone number is required.")
    .max(32, "Phone number is too long.")
    // International buyers post RFQs too (Africa Trade, international B2B).
    .refine((val) => isValidContactPhone(val), CONTACT_PHONE_ERROR),
  contactEmail: z
    .string()
    .trim()
    .optional()
    .transform((val) => val || undefined)
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), "Invalid email address format."),
  durationDays: z.coerce
    .number()
    .int()
    .min(1)
    .max(DEMAND_MAX_DURATION_DAYS)
    .default(DEMAND_DEFAULT_DURATION_DAYS),
  companyId: z.string().optional(),
});

export type DemandCreateInput = z.infer<typeof demandCreateSchema>;

/** Buyers may only close their own demand; everything else is admin-driven. */
export const demandUpdateSchema = z.object({
  action: z.literal("CLOSE"),
});

export const demandContactRequestSchema = z.object({
  message: z.string().trim().max(1000).optional(),
});

export const demandContactResponseSchema = z.object({
  requestId: z.string().min(1),
  action: z.enum(["ACCEPT", "DECLINE"]),
});

export const adminDemandActionSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["APPROVE", "REJECT", "CLOSE"]),
  moderationNote: z.string().trim().max(500).optional(),
  maxResponders: z.coerce.number().int().min(1).max(50).optional(),
});
