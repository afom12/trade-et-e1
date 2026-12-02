import { z } from "zod";
import { businessTrackSchema } from "./company-onboarding";
import { CONTACT_PHONE_ERROR, ETHIOPIAN_PHONE_REGEX, isValidContactPhone } from "./phone";

/**
 * Ethiopian-only mobile pattern. Kept as an export for existing importers;
 * lead and RFQ forms now validate with `isValidContactPhone`, which also
 * accepts international E.164 numbers (see lib/validation/phone.ts).
 */
export const phoneRegex = ETHIOPIAN_PHONE_REGEX;

/** Marketplaces that record their context on a lead. */
export const LEAD_MARKETPLACES = ["AFRICA_TRADE"] as const;

/** Incoterms 2020 codes accepted on structured inquiries. */
export const INCOTERMS = ["EXW", "FCA", "CPT", "CIP", "DAP", "DPU", "DDP", "FAS", "FOB", "CFR", "CIF"] as const;

const optionalId = z.string().trim().min(1).max(64).optional();

export const leadCaptureSchema = z
  .object({
    name: z.string().trim().min(2, "Full name is required (minimum 2 characters).").max(120),
    phone: z
      .string()
      .trim()
      .min(7, "Phone number is required.")
      .max(32, "Phone number is too long.")
      .refine((val) => isValidContactPhone(val), CONTACT_PHONE_ERROR),
    email: z
      .string()
      .trim()
      .max(320)
      .optional()
      .transform((val) => val || undefined)
      .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), "Invalid email address format."),
    itemRequested: z.string().trim().min(2, "Item or product requested is required.").max(300),
    requestedAmount: z.string().trim().min(1, "Desired quantity or amount is required.").max(120),
    budget: z.string().trim().max(200).optional(),
    track: businessTrackSchema.default("local_ecommerce"),
    notes: z.string().trim().max(4000, "Message is too long (4000 characters maximum).").optional(),
    source: z.enum(["PRODUCT_INQUIRY", "SERVICE_REQUEST", "PACKAGE_UPGRADE", "DIRECT_CONTACT"]).default("PRODUCT_INQUIRY"),
    // Routing: which company is asking (buyer side, if acting as a company) and
    // which company/listing this RFQ targets (seller side, for their leads inbox).
    // The server verifies membership of requesterCompanyId and derives the
    // target from the listing — neither is trusted as sent.
    requesterCompanyId: optionalId,
    targetCompanyId: optionalId,
    b2bProductId: optionalId,
    localProductId: optionalId,
    africaProductId: optionalId,
    // Optional marketplace context and structured trade terms.
    marketplace: z.enum(LEAD_MARKETPLACES).optional(),
    quantityUnit: z.string().trim().max(40).optional(),
    incoterm: z.enum(INCOTERMS).optional(),
    destinationCountry: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{2}$/, "Destination country must be a two-letter country code.")
      .transform((val) => val.toUpperCase())
      .optional(),
  })
  .refine(
    (data) => [data.b2bProductId, data.localProductId, data.africaProductId].filter(Boolean).length <= 1,
    {
      message: "A lead can target at most one of b2bProductId, localProductId or africaProductId.",
      path: ["localProductId"],
    },
  );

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
