import { createHash } from "node:crypto";
import { z } from "zod";
import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { checkChapaWebhookSignature, requiredChapaPaymentMode, verifyChapaTransaction } from "./client";
import { interpretChapaVerification } from "./interpret";
import { assertChapaPaymentMatches, ChapaPaymentMismatchError } from "./matching";
import {
  applyChapaRefund,
  chapaPaymentAlert,
  reconcileChapaPackagePayment,
  recordChapaWebhookEvent,
} from "./package-payments";

const webhookSchema = z.object({
  event: z.string().optional(),
  type: z.string().optional(),
  status: z.string().optional(),
  tx_ref: z.string().optional(),
  amount: z.union([z.string(), z.number()]).optional(),
  currency: z.string().optional(),
  mode: z.string().nullable().optional(),
  data: z.object({ tx_ref: z.string().optional(), status: z.string().optional() }).passthrough().optional(),
}).passthrough();

export type ChapaWebhookResult = { status: number; body: string | null };

const ok = (body: string | null = null): ChapaWebhookResult => ({ status: 200, body });

function isRefundEvent(payload: z.infer<typeof webhookSchema>) {
  const event = payload.event?.toLowerCase() ?? "";
  const status = (payload.status ?? payload.data?.status ?? "").toLowerCase();
  return event === "charge.refunded" || event === "charge.reversed" || status === "refunded" || status === "reversed";
}

/**
 * Handles one Chapa webhook delivery. Returns 200 for anything that should not
 * be retried (handled, duplicate, not ours, mismatched) and 5xx only for
 * transient failures, so Chapa's 10 retries over 72 hours are spent usefully.
 */
export async function processChapaWebhook(rawBody: string, headers: Pick<Headers, "get">): Promise<ChapaWebhookResult> {
  let trust;
  try {
    trust = checkChapaWebhookSignature(rawBody, headers);
  } catch (error) {
    console.error("Chapa webhook configuration error:", error);
    return { status: 500, body: "Webhook is not configured" };
  }
  if (!trust) return { status: 401, body: "Invalid Chapa signature" };

  let decoded: unknown;
  try {
    decoded = JSON.parse(rawBody || "null");
  } catch {
    return { status: 400, body: "Invalid Chapa webhook payload" };
  }
  const parsed = webhookSchema.safeParse(decoded);
  if (!parsed.success) return { status: 400, body: "Invalid Chapa webhook payload" };
  const payload = parsed.data;

  // Payout (transfer) events are not package payments.
  if (payload.type?.toLowerCase() === "payout" || payload.event?.toLowerCase().startsWith("payout.")) {
    return ok("Ignored payout event");
  }

  const transactionReference = payload.tx_ref || payload.data?.tx_ref;
  if (!transactionReference) return { status: 400, body: "Missing Chapa transaction reference" };

  const eventKey = createHash("sha256").update(rawBody).digest("hex");
  try {
    const event = await recordChapaWebhookEvent({
      transactionReference,
      eventKey,
      eventType: payload.event || payload.type || "unknown",
      payload: decoded as Prisma.InputJsonValue,
    });
    if (!event) {
      console.warn(`Ignored Chapa webhook for unknown reference ${transactionReference}.`);
      return ok("Unknown transaction reference");
    }

    const intent = isRefundEvent(payload)
      ? await handleRefundNotice(transactionReference, payload, trust)
      : await reconcileChapaPackagePayment(transactionReference);

    await prisma.chapaPaymentEvent.update({
      where: { id: event.id },
      data: { outcome: intent.status, processedAt: new Date() },
    });
    return ok();
  } catch (error) {
    if (error instanceof ChapaPaymentMismatchError) {
      // Retrying cannot fix a mismatch; it is recorded for an operator instead.
      console.error("Rejected Chapa webhook:", error.message);
      return ok("Transaction does not match a known payment");
    }
    console.error("Chapa webhook transaction processing failed:", error);
    return { status: 502, body: "Transaction processing failed" };
  }
}

/**
 * Refunds cannot be confirmed through a payment verify, so a refund notice is
 * acted on only when its payload is signed (x-chapa-signature) and matches the
 * stored payment, or when Chapa's verify itself reports the refund.
 */
async function handleRefundNotice(
  transactionReference: string,
  payload: z.infer<typeof webhookSchema>,
  trust: "payload" | "secret",
) {
  const intent = await prisma.chapaPaymentIntent.findUniqueOrThrow({ where: { transactionReference } });
  const reason = payload.event?.toLowerCase() === "charge.reversed" || payload.status?.toLowerCase() === "reversed"
    ? "Chapa reversed the payment."
    : "Chapa refunded the payment.";

  let confirmed = false;
  if (trust === "payload" && payload.amount !== undefined && payload.currency) {
    assertChapaPaymentMatches({
      expectedReference: intent.transactionReference,
      expectedAmount: intent.amount,
      expectedCurrency: intent.currency,
      actualReference: transactionReference,
      actualAmount: payload.amount,
      actualCurrency: payload.currency,
    });
    const expectedMode = requiredChapaPaymentMode();
    confirmed = (payload.mode?.toLowerCase() ?? expectedMode) === expectedMode;
  }
  if (!confirmed) {
    const outcome = interpretChapaVerification(intent, await verifyChapaTransaction(transactionReference), {
      expectedMode: requiredChapaPaymentMode(),
    });
    confirmed = outcome.kind === "refunded";
  }

  if (!confirmed) {
    await chapaPaymentAlert(
      intent,
      "review",
      "Chapa sent a refund notice that could not be confirmed. Check the payment in the Chapa dashboard.",
    );
    return intent;
  }
  return applyChapaRefund(transactionReference, { actorId: "system:chapa", reason, revokeAccess: true });
}
