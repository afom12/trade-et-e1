import { z } from "zod";

export const updateUserSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(160, "Name is too long."),
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(160, "Name is too long."),
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  roleId: z.string().optional(),
  emailVerified: z.boolean().default(true),
});

export const resetPasswordSchema = z.object({
  newPassword: z.string().min(8, "New password must be at least 8 characters."),
});

export const sendUserEmailSchema = z.object({
  subject: z.string().trim().min(1, "Subject is required.").max(200, "Subject is too long."),
  message: z.string().trim().min(1, "Message is required.").max(5000, "Message is too long."),
});

export const bulkUserActionSchema = z.object({
  userIds: z.array(z.string().min(1)).min(1, "Select at least one user."),
  action: z.enum(["activate", "deactivate", "delete"]),
});


