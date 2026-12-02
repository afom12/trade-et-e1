import test from "node:test";
import assert from "node:assert/strict";
import { companyStatusForVerification, isCompanyLocked, lockReasonSchema, nextCompanyStatus, SELLER_NOT_LOCKED } from "../lib/company-lock";

test("a lock always wins over verification changes", () => {
  const lockedAt = new Date("2026-10-29T10:00:00Z");
  for (const verificationStatus of ["APPROVED", "IN_REVIEW", "REJECTED", "NOT_SUBMITTED", "ESCALATED"] as const) {
    assert.equal(nextCompanyStatus({ suspendedAt: lockedAt, verificationStatus }), "SUSPENDED", verificationStatus);
  }
});

test("without a lock, the company status follows verification (used on unlock)", () => {
  assert.equal(nextCompanyStatus({ suspendedAt: null, verificationStatus: "APPROVED" }), "VERIFIED");
  assert.equal(companyStatusForVerification("IN_REVIEW"), "PENDING_VERIFICATION");
  assert.equal(companyStatusForVerification("ESCALATED"), "PENDING_VERIFICATION");
  assert.equal(companyStatusForVerification("REJECTED"), "REJECTED");
  assert.equal(companyStatusForVerification("NOT_SUBMITTED"), "DRAFT");
});

test("only SUSPENDED counts as locked; a rejection does not stop a seller", () => {
  assert.equal(isCompanyLocked({ status: "SUSPENDED" }), true);
  assert.equal(isCompanyLocked({ status: "REJECTED" }), false);
  assert.equal(isCompanyLocked(null), false);
});

test("a lock needs a reason the seller can read", () => {
  assert.equal(lockReasonSchema.safeParse("   ").success, false);
  assert.equal(lockReasonSchema.safeParse("Fake trade license.").success, true);
  assert.equal(lockReasonSchema.safeParse("x".repeat(501)).success, false);
});

test("public listings exclude locked sellers but keep listings without a company", () => {
  assert.deepEqual(SELLER_NOT_LOCKED, { NOT: { company: { is: { status: "SUSPENDED" } } } });
});
