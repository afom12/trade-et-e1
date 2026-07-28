import { z } from "zod";

/**
 * Fields a company owner/admin may change from their dashboard.
 *
 * Deliberately excluded:
 *  - `businessTrack`  — decides which dashboard and marketplace the company
 *                       belongs to; changing it would strand their listings.
 *  - `status`, `isTrustBadge`, `trustBadgeLevel` — admin-controlled.
 *
 * `legalName`, `registrationNo` and `tinNumber` are accepted here but the API
 * only applies them while verification is still pending — see the route.
 */
export const companyProfileUpdateSchema = z.object({
  companyId: z.string().min(1, "companyId is required."),

  // Always editable — contact and address details.
  displayName: z.string().trim().min(2, "Display name is required.").optional(),
  phone: z.string().trim().min(7, "Phone number looks too short.").optional(),
  email: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email address."),
  website: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || undefined)
    .refine((v) => !v || /^https?:\/\/.+/i.test(v), "Website must start with http:// or https://"),
  region: z.string().trim().optional(),
  city: z.string().trim().optional(),
  addressLine1: z.string().trim().optional(),
  addressLine2: z.string().trim().optional(),

  // Identity fields — only applied before the company is approved.
  legalName: z.string().trim().min(2, "Legal name is required.").optional(),
  registrationNo: z.string().trim().optional(),
  tinNumber: z.string().trim().optional(),
});

export type CompanyProfileUpdateInput = z.infer<typeof companyProfileUpdateSchema>;

/** Identity fields that lock once verification has been approved. */
export const LOCKED_AFTER_APPROVAL = ["legalName", "registrationNo", "tinNumber"] as const;
