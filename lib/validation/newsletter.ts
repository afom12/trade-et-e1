import { z } from "zod";

export const newsletterSubscriptionSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(5, "Email address is required")
    .max(255, "Email address is too long")
    .email("Please provide a valid email address"),
});

export type NewsletterSubscriptionInput = z.infer<typeof newsletterSubscriptionSchema>;
