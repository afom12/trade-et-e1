import { z } from "zod";

export const marketplaceProductTypeSchema = z.enum([
  "INTERNATIONAL_B2B",
  "LOCAL_B2B",
  "LOCAL_B2C",
  "AFRICA",
]);

export const productTransferSchema = z
  .object({
    mode: z.enum(["MOVE", "COPY"]),
    sourceMarketplace: marketplaceProductTypeSchema,
    sourceProductId: z.string().trim().min(1).max(191),
    destinationMarketplace: marketplaceProductTypeSchema,
    overrides: z
      .object({
        title: z.string().trim().min(1).max(180).optional(),
        category: z.string().trim().min(1).max(120).optional(),
        categoryId: z.coerce.number().int().positive().optional(),
        contact: z.string().trim().min(5).max(80).optional(),
        country: z.string().trim().min(2).max(100).optional(),
        countryCode: z.string().trim().min(2).max(3).optional(),
        seller: z.string().trim().min(1).max(160).optional(),
        location: z.string().trim().min(1).max(160).optional(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .refine((value) => value.sourceMarketplace !== value.destinationMarketplace, {
    message: "Source and destination marketplaces must be different.",
    path: ["destinationMarketplace"],
  });

export type ProductTransferInput = z.infer<typeof productTransferSchema>;
