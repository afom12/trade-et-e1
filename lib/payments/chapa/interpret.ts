import type { Prisma } from "@/app/generated/prisma/client";
import { assertChapaPaymentMatches, ChapaPaymentMismatchError } from "./matching";
import type { ChapaMode } from "./mode";
import type { ChapaVerifyResponse } from "./schemas";

export type ChapaVerificationOutcome =
  | { kind: "paid"; providerReference: string; mode: string | null; fee: string | null }
  | { kind: "refunded"; providerReference: string | null; reason: string }
  | { kind: "pending" }
  | { kind: "failed"; reason: string }
  | { kind: "cancelled"; reason: string };

function feeOf(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return null;
  const fee = Number(value);
  return Number.isFinite(fee) && fee >= 0 ? fee.toFixed(2) : null;
}

/**
 * Pure interpretation of a Chapa verify response for a stored intent. Identity,
 * currency, amount and, when required, test/live mode must match before any
 * status is trusted; a mismatch throws ChapaPaymentMismatchError.
 */
export function interpretChapaVerification(
  intent: { transactionReference: string; amount: Prisma.Decimal | string | number; currency: string },
  verified: ChapaVerifyResponse,
  options: { expectedMode?: ChapaMode } = {},
): ChapaVerificationOutcome {
  const data = verified.data;
  if (!data) return { kind: "pending" };

  assertChapaPaymentMatches({
    expectedReference: intent.transactionReference,
    expectedAmount: intent.amount,
    expectedCurrency: intent.currency,
    actualReference: data.tx_ref,
    actualAmount: data.amount,
    actualCurrency: data.currency,
  });

  if (verified.status !== "success") return { kind: "pending" };

  const status = data.status.toLowerCase();
  const mode = data.mode?.toLowerCase() ?? null;
  if (options.expectedMode && (status === "success" || status === "refunded" || status === "reversed")) {
    // A live-only environment must see an explicit "live"; elsewhere a reported
    // mode must agree with the configured key.
    const mismatch = options.expectedMode === "live" ? mode !== "live" : mode !== null && mode !== options.expectedMode;
    if (mismatch) {
      throw new ChapaPaymentMismatchError(
        `Chapa reported a ${mode ?? "unknown"}-mode payment, but this environment accepts ${options.expectedMode} payments only.`,
      );
    }
  }

  switch (status) {
    case "success":
      return {
        kind: "paid",
        providerReference: data.reference || intent.transactionReference,
        mode,
        fee: feeOf(data.charge),
      };
    case "refunded":
    case "reversed":
      return {
        kind: "refunded",
        providerReference: data.reference ?? null,
        reason: status === "refunded" ? "Chapa refunded the payment." : "Chapa reversed the payment.",
      };
    case "failed":
    case "failure":
      return { kind: "failed", reason: "Chapa reported the payment as failed." };
    case "cancelled":
    case "canceled":
      return { kind: "cancelled", reason: "The customer cancelled the Chapa payment." };
    default:
      return { kind: "pending" };
  }
}
