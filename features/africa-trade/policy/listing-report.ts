import { z } from "zod";

/**
 * "Report this listing" (audit P0): what a buyer may submit and what an admin
 * may decide. Pure — shared by the API routes and unit tests.
 */

export const LISTING_REPORT_REASONS = [
  "SCAM_OR_FRAUD",
  "MISLEADING_INFORMATION",
  "PROHIBITED_ITEM",
  "WRONG_PRICE_OR_DETAILS",
  "DUPLICATE_LISTING",
  "OTHER",
] as const;
export type ListingReportReason = (typeof LISTING_REPORT_REASONS)[number];

export const LISTING_REPORT_REASON_LABELS: Record<ListingReportReason, string> = {
  SCAM_OR_FRAUD: "Scam or fraud",
  MISLEADING_INFORMATION: "Misleading information",
  PROHIBITED_ITEM: "Prohibited or illegal item",
  WRONG_PRICE_OR_DETAILS: "Wrong price or details",
  DUPLICATE_LISTING: "Duplicate listing",
  OTHER: "Something else",
};

export const listingReportSchema = z
  .object({
    source: z.enum(["catalog", "seller"]),
    reason: z.enum(LISTING_REPORT_REASONS),
    details: z.string().trim().max(1000, "Please keep details under 1000 characters.").optional().default(""),
  })
  .strict()
  .superRefine((value, ctx) => {
    // "Something else" is meaningless without an explanation.
    if (value.reason === "OTHER" && value.details.length < 10) {
      ctx.addIssue({ code: "custom", path: ["details"], message: "Please describe the problem (at least 10 characters)." });
    }
  });
export type ListingReportInput = z.infer<typeof listingReportSchema>;

export const LISTING_REPORT_DECISIONS = ["ACTION_TAKEN", "DISMISSED"] as const;

export const listingReportDecisionSchema = z
  .object({
    id: z.string().trim().min(1).max(64),
    status: z.enum(LISTING_REPORT_DECISIONS),
    resolutionNote: z.string().trim().max(1000).optional().default(""),
  })
  .strict();

/** Listing ids are cuids; anything else is refused before touching the database. */
export function isListingId(id: string): boolean {
  return /^[A-Za-z0-9_-]{1,64}$/.test(id);
}
