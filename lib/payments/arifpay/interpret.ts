import type { Prisma } from "@/app/generated/prisma/client";
import { assertArifpayPaymentMatches, ArifpayPaymentMismatchError } from "./matching";
import type { ArifpayMode } from "./mode";
import type { ArifpaySessionFetchResponse } from "./schemas";

export type ArifpayVerificationOutcome =
  | { kind: "paid"; providerReference: string; mode: string | null; fee: string | null }
  | { kind: "refunded"; providerReference: string | null; reason: string }
  | { kind: "pending" }
  | { kind: "failed"; reason: string }
  | { kind: "cancelled"; reason: string };

function parseFee(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined || value === "") return null;
  const fee = Number(value);
  return Number.isFinite(fee) && fee >= 0 ? fee.toFixed(2) : null;
}

export function interpretArifpayVerification(
  intent: { nonce: string; amount: Prisma.Decimal | string | number; currency: string },
  sessionData: ArifpaySessionFetchResponse["data"],
  options: { expectedMode?: ArifpayMode } = {},
): ArifpayVerificationOutcome {
  if (!sessionData) return { kind: "pending" };

  const rawStatus = (
    sessionData.paymentStatus ||
    sessionData.transactionStatus ||
    sessionData.transaction?.transactionStatus ||
    sessionData.status ||
    ""
  ).toUpperCase();

  const paidStatus = rawStatus === "SUCCESS" || rawStatus === "PAID" || rawStatus === "COMPLETED";
  if (paidStatus && !sessionData.nonce) {
    throw new ArifpayPaymentMismatchError("ArifPay successful verification did not include the merchant nonce.");
  }
  if (paidStatus && sessionData.totalAmount === undefined && sessionData.amount === undefined) {
    throw new ArifpayPaymentMismatchError("ArifPay successful verification did not include the paid amount.");
  }
  const actualNonce = sessionData.nonce ?? intent.nonce;
  const actualAmount = sessionData.totalAmount ?? sessionData.amount ?? intent.amount.toString();
  const actualCurrency = sessionData.currency ?? intent.currency;

  // Validate amount, nonce, and currency
  assertArifpayPaymentMatches({
    expectedNonce: intent.nonce,
    expectedAmount: intent.amount,
    expectedCurrency: intent.currency,
    actualNonce,
    actualAmount,
    actualCurrency,
  });

  const mode = sessionData.mode?.toLowerCase() ?? (sessionData.test === true ? "test" : sessionData.test === false ? "live" : null);
  if (options.expectedMode && paidStatus) {
    const mismatch =
      options.expectedMode === "live"
        ? mode !== "live"
        : mode !== null && mode !== options.expectedMode;
    if (mismatch) {
      throw new ArifpayPaymentMismatchError(
        `ArifPay reported a ${mode ?? "unknown"}-mode payment, but this environment accepts ${options.expectedMode} payments only.`,
      );
    }
  }

  const providerReference =
    sessionData.transactionReference ||
    sessionData.transaction?.transactionId ||
    sessionData.reference ||
    sessionData.uuid ||
    sessionData.sessionId ||
    intent.nonce;

  switch (rawStatus) {
    case "SUCCESS":
    case "PAID":
    case "COMPLETED":
      return {
        kind: "paid",
        providerReference,
        mode,
        fee: parseFee(sessionData.fee),
      };
    case "REFUNDED":
    case "REVERSED":
      return {
        kind: "refunded",
        providerReference,
        reason: "ArifPay refunded or reversed the payment.",
      };
    case "FAILED":
    case "FAILURE":
    case "ERROR":
      return { kind: "failed", reason: "ArifPay reported the transaction as failed." };
    case "CANCELLED":
    case "CANCELED":
    case "EXPIRED":
      return { kind: "cancelled", reason: "The ArifPay payment session was cancelled or expired." };
    default:
      return { kind: "pending" };
  }
}
