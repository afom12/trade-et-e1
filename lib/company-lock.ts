import { z } from "zod";
import type { CompanyStatus } from "@/app/generated/prisma/enums";

/**
 * Admin lock for a seller company (status SUSPENDED). Sellers work from day
 * one and are verified afterwards; a lock is the one thing that pauses them:
 * their listings disappear from public pages, they cannot post, and no new
 * messages reach or leave them. Nothing is deleted; unlocking restores it all.
 */

export type VerificationStatus = "NOT_SUBMITTED" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "ESCALATED";

/** Shown to buyers when a locked seller cannot be reached. */
export const LOCKED_SELLER_MESSAGE = "This seller is temporarily unavailable.";
/** Shown to a locked seller when an action is refused. */
export const LOCKED_ACCOUNT_MESSAGE =
  "Your seller account is locked by TradeEthiopia. See the notice on your dashboard for the reason and how to resolve it.";

export const lockReasonSchema = z
  .string()
  .trim()
  .min(5, "Write the reason the seller will see (at least 5 characters).")
  .max(500, "Keep the reason under 500 characters.");

/**
 * Public listing filter: hides products of locked sellers. Listings with no
 * company (classified ads) stay visible. Add it to the query's `AND` list.
 */
export const SELLER_NOT_LOCKED = { NOT: { company: { is: { status: "SUSPENDED" as const } } } };

/** Company status that follows from a verification decision. */
export function companyStatusForVerification(status: VerificationStatus): CompanyStatus {
  if (status === "APPROVED") return "VERIFIED";
  if (status === "REJECTED") return "REJECTED";
  if (status === "NOT_SUBMITTED") return "DRAFT";
  return "PENDING_VERIFICATION";
}

/**
 * Company status to store after a verification change: a lock always wins, so
 * approving documents or re-submitting them never unlocks an account.
 */
export function nextCompanyStatus(input: { suspendedAt: Date | null; verificationStatus: VerificationStatus }): CompanyStatus {
  return input.suspendedAt ? "SUSPENDED" : companyStatusForVerification(input.verificationStatus);
}

export function isCompanyLocked(company: { status: string } | null | undefined) {
  return company?.status === "SUSPENDED";
}
