import { z } from "zod";

export const arifpayCurrencySchema = z.literal("ETB");

/** Single transaction limit for ETB digital payment gateways */
export const ARIFPAY_MAX_AMOUNT = 10_000_000.00;

export const arifpayNonceSchema = z
  .string()
  .trim()
  .min(6)
  .max(100)
  .regex(/^[A-Za-z0-9_-]+$/, "Nonce contains invalid characters.");

export const arifpayBeneficiarySchema = z.object({
  accountNumber: z.string().trim().min(3).max(64),
  bank: z.string().trim().min(2).max(32),
  amount: z.coerce.number().finite().positive(),
});

export type ArifpayBeneficiary = z.infer<typeof arifpayBeneficiarySchema>;

export const arifpayItemSchema = z.object({
  name: z.string().trim().min(1).max(256),
  price: z.coerce.number().finite().positive(),
  quantity: z.coerce.number().int().positive().default(1),
  description: z.string().trim().max(500).optional(),
  image: z.string().url().max(1024).optional(),
});

export type ArifpayItem = z.infer<typeof arifpayItemSchema>;

export const arifpayInitializeInputSchema = z
  .object({
    amount: z.coerce.number().finite().positive().max(ARIFPAY_MAX_AMOUNT),
    currency: arifpayCurrencySchema.default("ETB"),
    email: z.string().email().max(120),
    phone: z
      .string()
      .trim()
      .regex(/^(\+251|0)[79]\d{8}$/, "Phone number must use Ethiopian format (+251... or 09... / 07...).")
      .optional(),
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().min(1).max(500),
    returnPath: z.string().trim().max(512).default("/"),
    paymentMethods: z.array(z.string().trim()).default([]),
  })
  .strict();

export type ArifpayInitializeInput = z.infer<typeof arifpayInitializeInputSchema>;

export const arifpaySessionCreateResponseSchema = z.object({
  error: z.boolean().optional(),
  msg: z.string().optional(),
  data: z
    .object({
      sessionId: z.string().min(1),
      paymentUrl: z.string().url(),
      cancelUrl: z.string().optional(),
      successUrl: z.string().optional(),
      totalAmount: z.union([z.string(), z.number()]).optional(),
    })
    .passthrough(),
});

export type ArifpaySessionCreateResponse = z.infer<typeof arifpaySessionCreateResponseSchema>;

export const arifpaySessionFetchResponseSchema = z.object({
  error: z.boolean().optional(),
  msg: z.string().optional(),
  data: z
    .object({
      sessionId: z.string().optional(),
      nonce: z.string().optional(),
      status: z.string().optional(),
      paymentStatus: z.string().optional(),
      transactionStatus: z.string().optional(),
      totalAmount: z.union([z.string(), z.number()]).optional(),
      amount: z.union([z.string(), z.number()]).optional(),
      currency: z.string().optional(),
      paymentMethod: z.string().nullable().optional(),
      mode: z.string().nullable().optional(),
      test: z.boolean().optional(),
      transactionReference: z.string().nullable().optional(),
      reference: z.string().nullable().optional(),
      uuid: z.string().nullable().optional(),
      fee: z.union([z.string(), z.number()]).nullable().optional(),
      transaction: z.object({
        transactionId: z.string().nullable().optional(),
        transactionStatus: z.string().optional(),
      }).passthrough().optional(),
    })
    .passthrough()
    .optional(),
});

export type ArifpaySessionFetchResponse = z.infer<typeof arifpaySessionFetchResponseSchema>;

export const arifpayWebhookPayloadSchema = z
  .object({
    sessionId: z.string().optional(),
    session_id: z.string().optional(),
    nonce: z.string().optional(),
    status: z.string().optional(),
    paymentStatus: z.string().optional(),
    transactionStatus: z.string().optional(),
    totalAmount: z.union([z.string(), z.number()]).optional(),
    amount: z.union([z.string(), z.number()]).optional(),
    currency: z.string().optional(),
    transactionReference: z.string().optional(),
    reference: z.string().optional(),
    uuid: z.string().optional(),
    paymentMethod: z.string().optional(),
    mode: z.string().optional(),
    data: z.record(z.string(), z.unknown()).optional(),
    transaction: z.object({
      transactionId: z.string().optional(),
      transactionStatus: z.string().optional(),
    }).passthrough().optional(),
  })
  .passthrough();

export type ArifpayWebhookPayload = z.infer<typeof arifpayWebhookPayloadSchema>;
