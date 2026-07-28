import { z } from "zod";
import { businessTrackSchema } from "./company-onboarding";

export const phoneRegex = /^(\+251|0)[97]\d{8}$/;

export const leadCaptureSchema = z
  .object({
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
    // Routing: which company is asking (buyer side, if acting as a company) and
    // which company/listing this RFQ targets (seller side, for their leads inbox).
    requesterCompanyId: z.string().optional(),
    targetCompanyId: z.string().optional(),
    b2bProductId: z.string().optional(),
    localProductId: z.string().optional(),
  })
  .refine((data) => !(data.b2bProductId && data.localProductId), {
    message: "A lead can target at most one of b2bProductId or localProductId, not both.",
    path: ["localProductId"],
  });

export type LeadCaptureInput = z.infer<typeof leadCaptureSchema>;

export const updateLeadStatusSchema = z
  .object({
    status: z.enum(["NEW", "CONTACTED", "IN_PROGRESS", "CONVERTED", "CLOSED"]).optional(),
    notes: z.string().optional(),
    pinned: z.boolean().optional(),
  })
  .refine((data) => data.status !== undefined || data.notes !== undefined || data.pinned !== undefined, {
    message: "At least one of status, notes, or pinned must be provided.",
  });

export type UpdateLeadStatusInput = z.infer<typeof updateLeadStatusSchema>;

export const replyLeadSchema = z.object({
  message: z.string().min(1, "Message is required."),
});

export type ReplyLeadInput = z.infer<typeof replyLeadSchema>;

/** A message posted into a lead's conversation thread (buyer or seller side). */
export const leadThreadReplySchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(5000, "Message is too long (5000 characters maximum)."),
});

export type LeadThreadReplyInput = z.infer<typeof leadThreadReplySchema>;
