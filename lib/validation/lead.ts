import { z } from "zod";
import { businessTrackSchema } from "./company-onboarding";

export const phoneRegex = /^(\+251|0)[97]\d{8}$/;

export const leadCaptureSchema = z.object({
  name: z.string().min(2, "Full name is required (minimum 2 characters)."),
  phone: z
    .string()
    .min(9, "Phone number is required.")
    .refine(
      (val) => phoneRegex.test(val.replace(/\s+/g, "")),
      "Please enter a valid Ethiopian phone number (e.g., +251911223344 or 0911223344)."
    ),
  email: z
    .string()
    .trim()
    .optional()
    .transform((val) => val || undefined)
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), "Invalid email address format."),
  itemRequested: z.string().min(2, "Item or product requested is required."),
  requestedAmount: z.string().min(1, "Desired quantity or amount is required."),
  budget: z.string().optional(),
  track: businessTrackSchema.default("local_ecommerce"),
  notes: z.string().optional(),
  source: z.enum(["PRODUCT_INQUIRY", "SERVICE_REQUEST", "PACKAGE_UPGRADE", "DIRECT_CONTACT"]).default("PRODUCT_INQUIRY"),
});

export type LeadCaptureInput = z.infer<typeof leadCaptureSchema>;

export const updateLeadStatusSchema = z.object({
  status: z.enum(["NEW", "CONTACTED", "IN_PROGRESS", "CONVERTED", "CLOSED"]),
  notes: z.string().optional(),
});

export type UpdateLeadStatusInput = z.infer<typeof updateLeadStatusSchema>;
