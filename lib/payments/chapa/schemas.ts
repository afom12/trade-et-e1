import { z } from "zod";

export const chapaCurrencySchema = z.literal("ETB");

/** Chapa's documented single-transaction maximum ("must not exceed 9,999,999.99"). */
export const CHAPA_MAX_AMOUNT = 9_999_999.99;
/** Chapa rejects customer emails longer than 50 characters. */
export const CHAPA_MAX_EMAIL_LENGTH = 50;

export const chapaTransactionReferenceSchema = z
  .string()
  .trim()
  .min(6)
  .max(100)
  .regex(/^[A-Za-z0-9_-]+$/, "Transaction reference contains invalid characters.");

export const chapaInitializeInputSchema = z
  .object({
    amount: z.coerce.number().finite().positive().max(CHAPA_MAX_AMOUNT),
    currency: chapaCurrencySchema.default("ETB"),
    email: z.email().max(CHAPA_MAX_EMAIL_LENGTH),
    firstName: z.string().trim().min(1).max(100),
    lastName: z.string().trim().min(1).max(100),
    phoneNumber: z
      .string()
      .trim()
      .regex(/^0[79]\d{8}$/, "Phone number must use 09xxxxxxxx or 07xxxxxxxx format.")
      .optional(),
    title: z.string().trim().min(1).max(16),
    description: z.string().trim().min(1).max(500),
    returnPath: z.string().trim().max(512).default("/"),
  })
  .strict();

export type ChapaInitializeInput = z.infer<typeof chapaInitializeInputSchema>;

export const chapaInitializeResponseSchema = z.object({
  status: z.string(),
  message: z.string().optional(),
  data: z
    .object({
      checkout_url: z.url(),
    })
    .nullable()
    .optional(),
});

const chapaVerificationDataSchema = z
  .object({
    amount: z.union([z.string(), z.number()]),
    currency: z.string(),
    status: z.string(),
    tx_ref: z.string(),
    reference: z.string().nullable().optional(),
    method: z.string().nullable().optional(),
    mode: z.string().nullable().optional(),
    /** Chapa's processing fee. */
    charge: z.union([z.string(), z.number()]).nullable().optional(),
  })
  .passthrough();

export const chapaVerifyResponseSchema = z.object({
  status: z.string(),
  message: z.string().optional(),
  data: chapaVerificationDataSchema.nullable().optional(),
});

export const chapaRefundResponseSchema = z.object({
  status: z.string(),
  message: z.string().optional(),
  data: z.object({ ref_id: z.string().min(1) }).passthrough().nullable().optional(),
});

export type ChapaInitializeResponse = z.infer<typeof chapaInitializeResponseSchema>;
export type ChapaVerifyResponse = z.infer<typeof chapaVerifyResponseSchema>;
