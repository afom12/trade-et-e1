import { createHmac, timingSafeEqual } from "node:crypto";
import { getArifpayConfig, ARIFPAY_REQUEST_TIMEOUT_MS } from "./config";
import {
  arifpaySessionCreateResponseSchema,
  arifpaySessionFetchResponseSchema,
  type ArifpayItem,
  type ArifpaySessionCreateResponse,
  type ArifpaySessionFetchResponse,
} from "./schemas";

export class ArifpayApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ArifpayApiError";
  }
}

export function isUnknownArifpayReference(error: unknown): boolean {
  if (!(error instanceof ArifpayApiError)) return false;
  return (error.status === 400 || error.status === 404) && /not found|invalid session|unknown/i.test(error.message);
}

function signaturesMatch(a: string | null | undefined, b: string): boolean {
  if (!a) return false;
  const bufA = Buffer.from(a.trim(), "hex");
  const bufB = Buffer.from(b.trim(), "hex");
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

export async function createArifpaySession(input: {
  nonce: string;
  amount: number;
  currency: string;
  email: string;
  phone?: string;
  items: ArifpayItem[];
  cancelUrl: string;
  errorUrl: string;
  notifyUrl: string;
  successUrl: string;
  paymentMethods?: string[];
  expireDate?: string;
}): Promise<ArifpaySessionCreateResponse["data"]> {
  const config = getArifpayConfig();

  const expireDate =
    input.expireDate ||
    new Date(Date.now() + config.expireHours * 60 * 60 * 1000).toISOString();
  const payload = {
    cancelUrl: input.cancelUrl,
    errorUrl: input.errorUrl,
    notifyUrl: input.notifyUrl,
    successUrl: input.successUrl,
    expireDate,
    nonce: input.nonce,
    paymentMethods: input.paymentMethods ?? [],
    items: input.items,
    ...(config.mode === "test" ? { amount: input.amount } : {}),
    email: input.email,
    lang: "EN",
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), ARIFPAY_REQUEST_TIMEOUT_MS);

  try {
    const createPath = config.mode === "test" ? "/api/sandbox/c2b/session" : "/api/checkout/session";
    const res = await fetch(`${config.apiUrl}${createPath}`, {
      method: "POST",
      headers: {
        "x-arifpay-key": config.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;

    if (!res.ok || body.error) {
      const msg = typeof body.msg === "string" ? body.msg : "Failed to create ArifPay checkout session.";
      throw new ArifpayApiError(msg, res.status);
    }

    const parsed = arifpaySessionCreateResponseSchema.parse(body);
    return parsed.data;
  } catch (err: unknown) {
    if (err instanceof ArifpayApiError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new ArifpayApiError("ArifPay request timed out.", 504);
    }
    throw new ArifpayApiError(
      err instanceof Error ? err.message : "ArifPay checkout initialization failed.",
      502,
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function fetchArifpaySession(sessionId: string): Promise<ArifpaySessionFetchResponse["data"]> {
  const config = getArifpayConfig();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), ARIFPAY_REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${config.apiUrl}/api/verify/transaction?uuid=${encodeURIComponent(sessionId)}`, {
      method: "GET",
      headers: {
        "x-arifpay-key": config.apiKey,
      },
      signal: controller.signal,
    });

    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;

    if (!res.ok || body.error) {
      const msg = typeof body.msg === "string" ? body.msg : `ArifPay session lookup failed (${res.status}).`;
      throw new ArifpayApiError(msg, res.status);
    }

    const parsed = arifpaySessionFetchResponseSchema.parse(body);
    return parsed.data;
  } catch (err: unknown) {
    if (err instanceof ArifpayApiError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new ArifpayApiError("ArifPay request timed out.", 504);
    }
    throw new ArifpayApiError(
      err instanceof Error ? err.message : "ArifPay session fetch failed.",
      502,
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export function checkArifpayWebhookSignature(
  rawBody: string,
  headers: Pick<Headers, "get">,
): boolean {
  const secret = process.env.ARIFPAY_WEBHOOK_SECRET?.trim();
  if (!secret) return true; // If no signature secret configured, webhook still acts on verified server-to-server fetch

  const signature =
    headers.get("x-arifpay-signature") ||
    headers.get("x-signature") ||
    headers.get("signature");

  if (!signature) return false;

  const expectedHex = createHmac("sha256", secret).update(rawBody).digest("hex");
  return signaturesMatch(signature, expectedHex);
}
