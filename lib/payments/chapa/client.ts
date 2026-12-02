import { createHmac, timingSafeEqual } from "node:crypto";
import {
  chapaInitializeInputSchema,
  chapaInitializeResponseSchema,
  chapaRefundResponseSchema,
  chapaTransactionReferenceSchema,
  chapaVerifyResponseSchema,
  type ChapaInitializeInput,
  type ChapaVerifyResponse,
} from "./schemas";
import { toChapaCustomizationText } from "./sanitize";
import { assertChapaKeyAllowed, expectedChapaMode, type ChapaMode } from "./mode";

const DEFAULT_CHAPA_API_URL = "https://api.chapa.co/v1";
/** Bounds every Chapa call so a slow gateway cannot hold a request open. */
const CHAPA_REQUEST_TIMEOUT_MS = 15_000;

export class ChapaApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ChapaApiError";
  }
}

/**
 * Chapa's answer when a reference can never be paid under the configured key:
 * it has no record of it, or it belongs to the other mode ("Secret key mode
 * mismatch with transaction mode", 401), e.g. a checkout opened in test mode
 * before the switch to live keys. Matched by message: a bare 401 can also mean
 * a bad API key, which must not close any payment.
 */
export function isUnknownChapaReference(error: unknown): boolean {
  if (!(error instanceof ChapaApiError)) return false;
  if (error.status === 401) return /mode mismatch/i.test(error.message);
  return (error.status === 400 || error.status === 404) && /invalid transaction|not found/i.test(error.message);
}

function getConfig() {
  const secretKey = process.env.CHAPA_SECRET_KEY?.trim();
  if (!secretKey) throw new Error("CHAPA_SECRET_KEY is required for Chapa payments.");
  assertChapaKeyAllowed(secretKey);

  return {
    secretKey,
    apiUrl: (process.env.CHAPA_API_URL || DEFAULT_CHAPA_API_URL).replace(/\/$/, ""),
  };
}

/** Mode ("test" | "live") a verified payment must report in this environment. */
export function requiredChapaPaymentMode(): ChapaMode {
  return expectedChapaMode(getConfig().secretKey);
}

async function parseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new ChapaApiError("Chapa returned an invalid response.", response.status);
  }
}

export async function initializeChapaTransaction(
  input: ChapaInitializeInput & {
    transactionReference: string;
    callbackUrl: string;
    returnUrl: string;
  },
): Promise<{ checkoutUrl: string; transactionReference: string }> {
  const config = getConfig();
  const parsed = chapaInitializeInputSchema.parse({
    amount: input.amount,
    currency: input.currency,
    email: input.email,
    firstName: input.firstName,
    lastName: input.lastName,
    phoneNumber: input.phoneNumber,
    title: toChapaCustomizationText(input.title, 16, "TradeEthiopia"),
    description: toChapaCustomizationText(input.description, 500, "TradeEthiopia package"),
    returnPath: input.returnPath,
  });
  const transactionReference = chapaTransactionReferenceSchema.parse(input.transactionReference);

  const response = await fetch(`${config.apiUrl}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: parsed.amount.toFixed(2),
      currency: parsed.currency,
      email: parsed.email,
      first_name: parsed.firstName,
      last_name: parsed.lastName,
      ...(parsed.phoneNumber ? { phone_number: parsed.phoneNumber } : {}),
      tx_ref: transactionReference,
      callback_url: input.callbackUrl,
      return_url: input.returnUrl,
      customization: {
        title: parsed.title,
        description: parsed.description,
      },
      // Shown on Chapa's receipt so the buyer can tell what they paid for.
      meta: {
        payment_reason: parsed.description,
        invoices: [{ key: parsed.description, value: `1 x ${parsed.amount.toFixed(2)} ${parsed.currency}` }],
      },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(CHAPA_REQUEST_TIMEOUT_MS),
  });

  const body = chapaInitializeResponseSchema.safeParse(await parseJson(response));
  if (!response.ok || !body.success || body.data.status !== "success" || !body.data.data?.checkout_url) {
    const message = body.success ? body.data.message : undefined;
    throw new ChapaApiError(message || "Chapa checkout could not be initialized.", response.status);
  }

  return { checkoutUrl: body.data.data.checkout_url, transactionReference };
}

export async function verifyChapaTransaction(
  transactionReference: string,
): Promise<ChapaVerifyResponse> {
  const config = getConfig();
  const reference = chapaTransactionReferenceSchema.parse(transactionReference);
  const response = await fetch(
    `${config.apiUrl}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${config.secretKey}` },
      cache: "no-store",
      signal: AbortSignal.timeout(CHAPA_REQUEST_TIMEOUT_MS),
    },
  );
  const body = chapaVerifyResponseSchema.safeParse(await parseJson(response));
  if (!response.ok || !body.success) {
    const message = body.success ? body.data.message : undefined;
    throw new ChapaApiError(message || "Chapa transaction verification failed.", response.status);
  }
  return body.data;
}

/**
 * Cancels an unpaid hosted checkout so its link stops accepting payment.
 * Chapa only cancels active transactions; returns false when it refuses.
 */
export async function cancelChapaTransaction(transactionReference: string): Promise<boolean> {
  const config = getConfig();
  const reference = chapaTransactionReferenceSchema.parse(transactionReference);
  const response = await fetch(
    `${config.apiUrl}/transaction/cancel/${encodeURIComponent(reference)}`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${config.secretKey}` },
      cache: "no-store",
      signal: AbortSignal.timeout(CHAPA_REQUEST_TIMEOUT_MS),
    },
  );
  const body = (await response.json().catch(() => null)) as { status?: string } | null;
  return response.ok && body?.status === "success";
}

/**
 * Starts a refund for a settled payment. Omitting `amount` refunds in full.
 * Chapa's processing fee is not returned to the merchant.
 */
export async function refundChapaTransaction(
  transactionReference: string,
  input: { amount?: string; reason?: string; reference: string },
): Promise<{ refundReference: string }> {
  const config = getConfig();
  const reference = chapaTransactionReferenceSchema.parse(transactionReference);
  const response = await fetch(`${config.apiUrl}/refund/${encodeURIComponent(reference)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...(input.amount ? { amount: input.amount } : {}),
      ...(input.reason ? { reason: input.reason.slice(0, 250) } : {}),
      reference: input.reference,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(CHAPA_REQUEST_TIMEOUT_MS),
  });
  const body = chapaRefundResponseSchema.safeParse(await parseJson(response));
  if (!response.ok || !body.success || body.data.status !== "success" || !body.data.data?.ref_id) {
    const message = body.success ? body.data.message : undefined;
    throw new ChapaApiError(message || "Chapa refund could not be started.", response.status);
  }
  return { refundReference: body.data.data.ref_id };
}

function signaturesMatch(actual: string | null, expected: string) {
  if (!actual) return false;
  const actualBuffer = Buffer.from(actual.trim(), "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

/**
 * How a webhook proved it came from Chapa:
 * - "payload": `x-chapa-signature`, an HMAC of the body. The payload is trustworthy.
 * - "secret": only `chapa-signature`, an HMAC of the secret itself. It is the same
 *   on every delivery, so it proves nothing about the payload; callers must
 *   re-verify with Chapa before acting.
 * - null: invalid. A present but wrong `x-chapa-signature` is always rejected,
 *   even when `chapa-signature` matches, because the body was altered.
 */
export type ChapaWebhookTrust = "payload" | "secret" | null;

export function checkChapaWebhookSignature(rawBody: string, headers: Pick<Headers, "get">): ChapaWebhookTrust {
  const secret = process.env.CHAPA_WEBHOOK_SECRET?.trim();
  if (!secret) throw new Error("CHAPA_WEBHOOK_SECRET is required for Chapa webhooks.");

  const payloadHeader = headers.get("x-chapa-signature");
  if (payloadHeader) {
    // Chapa's reference implementation signs JSON.stringify(body); hash the raw
    // bytes and that canonical form so either serialization verifies.
    const candidates = [rawBody];
    try {
      candidates.push(JSON.stringify(JSON.parse(rawBody)));
    } catch {
      // Not JSON: only the raw body can match.
    }
    return candidates.some(body => signaturesMatch(payloadHeader, createHmac("sha256", secret).update(body).digest("hex")))
      ? "payload"
      : null;
  }

  const secretHash = createHmac("sha256", secret).update(secret).digest("hex");
  return signaturesMatch(headers.get("chapa-signature"), secretHash) ? "secret" : null;
}

export function verifyChapaWebhookSignature(rawBody: string, headers: Pick<Headers, "get">): boolean {
  return checkChapaWebhookSignature(rawBody, headers) !== null;
}
