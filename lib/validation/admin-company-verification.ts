import { z } from "zod";

export const updateCompanyVerificationSchema = z.object({
  status: z.enum(["NOT_SUBMITTED", "IN_REVIEW", "APPROVED", "REJECTED", "ESCALATED"]),
  rejectionReason: z
    .string()
    .trim()
    .max(500, "Rejection reason must be 500 characters or fewer.")
    .optional()
    .or(z.literal("")),
});

export type UpdateCompanyVerificationInput = z.infer<typeof updateCompanyVerificationSchema>;
