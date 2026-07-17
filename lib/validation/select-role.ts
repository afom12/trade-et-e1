import { z } from "zod";

export const selectRoleSchema = z.object({
  role: z.enum(["BUYER", "SUPPLIER"]),
});
