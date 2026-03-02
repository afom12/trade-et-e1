import { z } from "zod";

export const assignRoleSchema = z.object({
  roleId: z.string().trim().min(1, "Role is required."),
});
