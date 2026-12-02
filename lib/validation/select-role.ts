import { z } from "zod";

export const selectRoleSchema = z.object({
  role: z.enum(["BUYER", "SUPPLIER"]),
  countryCode: z.string().trim().length(2).toUpperCase().optional(),
});
