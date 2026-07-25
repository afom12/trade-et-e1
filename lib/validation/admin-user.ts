import { z } from "zod";

export const updateUserSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(160, "Name is too long."),
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
});
