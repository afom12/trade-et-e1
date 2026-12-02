import { z } from "zod";

import { lockReasonSchema } from "@/lib/company-lock";

/** The most companies one bulk action may change. Keeps each request short and reviewable. */
export const BULK_COMPANY_LIMIT = 50;

export const BULK_COMPANY_ACTIONS = ["IN_REVIEW", "ESCALATED", "APPROVED", "REJECTED", "LOCK", "UNLOCK"] as const;
export type BulkCompanyAction = (typeof BULK_COMPANY_ACTIONS)[number];

/**
 * Bulk company action. Rejecting and locking must say why: the reason is
 * shown to every company it affects. Nothing here deletes data; "LOCK" is
 * the reversible way to take a seller off the marketplace.
 */
export const bulkCompanyActionSchema = z
  .object({
    action: z.enum(BULK_COMPANY_ACTIONS),
    companyIds: z
      .array(z.string().trim().min(1))
      .min(1, "Select at least one company.")
      .max(BULK_COMPANY_LIMIT, `Select at most ${BULK_COMPANY_LIMIT} companies at a time.`)
      .refine((ids) => new Set(ids).size === ids.length, "Each company may appear only once."),
    reason: z.string().trim().max(500, "Keep the reason under 500 characters.").optional(),
  })
  .superRefine((value, ctx) => {
    if (value.action === "LOCK") {
      const result = lockReasonSchema.safeParse(value.reason ?? "");
      if (!result.success) {
        ctx.addIssue({ code: "custom", path: ["reason"], message: result.error.issues[0]?.message ?? "A reason is required." });
      }
    }
    if (value.action === "REJECTED" && (value.reason ?? "").trim().length < 5) {
      ctx.addIssue({
        code: "custom",
        path: ["reason"],
        message: "Tell the companies what to fix (at least 5 characters).",
      });
    }
  });

export type BulkCompanyActionInput = z.infer<typeof bulkCompanyActionSchema>;
