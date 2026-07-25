import { z } from "zod";

export const packageRequestSchema = z.object({
  companyId: z.string().min(1, "companyId is required."),
  packageId: z.string().min(1, "packageId is required."),
});

export type PackageRequestInput = z.infer<typeof packageRequestSchema>;

export const adminSubscriptionActionSchema = z.object({
  id: z.string().min(1, "id is required."),
  action: z.enum(["APPROVE", "REJECT"]),
  paymentReference: z.string().trim().max(200).optional(),
});

export type AdminSubscriptionActionInput = z.infer<typeof adminSubscriptionActionSchema>;
