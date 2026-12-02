import test from "node:test";
import assert from "node:assert/strict";
import { classifyPaymentError, paymentErrorFromResponse } from "../components/payment-guidance-dialog";

test("payment guidance classification", async (t) => {
  await t.test("uses the structured Chapa limit code and amount", () => {
    const details = paymentErrorFromResponse(
      { error: "Over the cap.", code: "CHAPA_LIMIT_EXCEEDED", amountEtb: 1_388_888_875, limitEtb: 10_000_000 },
      "fallback",
    );
    const info = classifyPaymentError(details);
    assert.equal(info.type, "CHAPA_LIMIT_EXCEEDED");
    assert.equal(info.amountEtb, 1_388_888_875);
    assert.equal(info.limitEtb, 10_000_000);
  });

  await t.test("still recognises the limit message from older responses", () => {
    const info = classifyPaymentError(
      "This package costs 12,500,000 ETB, which exceeds the Chapa transaction limit of 10,000,000 ETB. Please use Stripe for this purchase.",
    );
    assert.equal(info.type, "CHAPA_LIMIT_EXCEEDED");
    assert.equal(info.amountEtb, 12_500_000);
  });

  await t.test("routes permission, pending and network failures to their own guidance", () => {
    assert.equal(classifyPaymentError("Only a company owner or admin can purchase this package.").type, "PERMISSION_REQUIRED");
    assert.equal(classifyPaymentError("An overlapping package request is already pending.").type, "DUPLICATE_OR_PENDING");
    assert.equal(classifyPaymentError("The payment server took too long to respond.").type, "PROVIDER_UNAVAILABLE");
    assert.equal(classifyPaymentError("Package price is invalid.").type, "GENERIC_ERROR");
  });

  await t.test("falls back to the caller's message for unreadable responses", () => {
    assert.deepEqual(paymentErrorFromResponse(null, "Chapa checkout could not be initialized."), {
      message: "Chapa checkout could not be initialized.",
      code: undefined,
      amountEtb: undefined,
      limitEtb: undefined,
    });
  });
});
