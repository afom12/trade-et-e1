import assert from "node:assert/strict";
import test from "node:test";
import { stripeChargeForPlan } from "../lib/new-pkgcontroller/stripe-checkout";

test("package provider currency", async t => {
  await t.test("converts an ETB catalog price to USD for Stripe", () => {
    assert.deepEqual(
      stripeChargeForPlan({ price: 1000, currency: "ETB" }, 125),
      { amount: 8, currency: "USD" },
    );
  });

  await t.test("keeps a USD catalog price unchanged for Stripe", () => {
    assert.deepEqual(
      stripeChargeForPlan({ price: "49.00", currency: "USD" }, 125),
      { amount: 49, currency: "USD" },
    );
  });
});
