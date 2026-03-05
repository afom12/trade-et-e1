import { z } from "zod";

export const createDocumentVerificationCheckSchema = z.object({
  result: z.enum(["PASS", "FAIL", "WARNING"]),
  score: z
    .number()
    .min(1, "Score must be at least 1.")
    .max(10, "Score must be at most 10.")
    .optional(),
  details: z.string().trim().max(2000, "Details must be 2000 characters or fewer.").optional(),
});

export type CreateDocumentVerificationCheckInput = z.infer<typeof createDocumentVerificationCheckSchema>;
