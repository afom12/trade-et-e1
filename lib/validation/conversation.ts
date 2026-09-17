import { z } from "zod";

export const conversationVisibilitySchema = z.object({
  action: z.enum(["HIDE", "RESTORE"]),
});

export const adminConversationReviewSchema = z.object({
  reason: z.string().trim().min(10, "Please provide a meaningful review reason.").max(500),
});

export const editMessageSchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty.").max(5000, "Message is too long."),
});
