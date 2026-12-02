import assert from "node:assert/strict";
import { test } from "node:test";
import { checkoutSchema, paymentChannel, paymentEditSchema, paymentVoidSchema, isCardPayment } from "../lib/new-pkgcontroller/policy";
import { minorUnits, stripePaymentReference } from "../lib/new-pkgcontroller/stripe-checkout";

test("local ETB packages need admin approval, international USD packages use Stripe", () => {
  assert.equal(paymentChannel({ price: 1500, currency: "ETB" }), "LOCAL");
  assert.equal(paymentChannel({ price: "49.00", currency: "USD" }), "STRIPE");
  assert.equal(paymentChannel({ price: 0, currency: "ETB" }), "FREE");
  assert.equal(paymentChannel({ price: "0.00", currency: "USD" }), "FREE");
  // Prisma Decimal values expose toString(), not a numeric primitive.
  assert.equal(paymentChannel({ price: { toString: () => "699.00" }, currency: "USD" }), "STRIPE");
});

test("Stripe amounts are integer minor units of the snapshot price", () => {
  assert.equal(minorUnits("49.00"), 4900);
  assert.equal(minorUnits(1099.99), 109999);
  assert.equal(minorUnits({ toString: () => "0.29" }), 29);
});

test("checkout input is strict", () => {
  const input = { companyId: "c1", planIds: ["p1", "p2"], returnTo: "/mydashboard/seller/packages" };
  assert.deepEqual(checkoutSchema.parse(input).planIds, ["p1", "p2"]);
  assert.equal(checkoutSchema.safeParse({ ...input, price: 1 }).success, false);
  assert.equal(checkoutSchema.safeParse({ ...input, planIds: [] }).success, false);
  assert.equal(checkoutSchema.safeParse({ ...input, planIds: ["p1", "p1"] }).success, false);
  assert.equal(checkoutSchema.safeParse({ companyId: "c1" }).success, false);
});

test("multi-package card payments get one unique reference per subscription", () => {
  assert.equal(stripePaymentReference("pi_1", 0, 1), "stripe:pi_1");
  assert.deepEqual([0, 1].map(i => stripePaymentReference("pi_1", i, 2)), ["stripe:pi_1:1", "stripe:pi_1:2"]);
});
test("payment edits need a reason and a reference or time change, never an amount", () => {
  const base = { id: "s1", note: "Bank reference was mistyped" };
  assert.equal(paymentEditSchema.safeParse({ ...base, paymentReference: "TRX-12345" }).success, true);
  assert.equal(paymentEditSchema.safeParse({ ...base, paidAt: "2026-10-01T09:30:00.000Z" }).success, true);
  assert.equal(paymentEditSchema.safeParse(base).success, false);
  assert.equal(paymentEditSchema.safeParse({ id: "s1", note: " ", paymentReference: "TRX-12345" }).success, false);
  assert.equal(paymentEditSchema.safeParse({ ...base, paymentReference: "TRX-12345", paidAmount: 10 }).success, false);
  assert.equal(paymentEditSchema.safeParse({ ...base, paidAt: "yesterday" }).success, false);
});
test("deleting a payment requires a reason and accepts nothing else", () => {
  assert.equal(paymentVoidSchema.safeParse({ id: "s1", note: "Recorded on the wrong company" }).success, true);
  assert.equal(paymentVoidSchema.safeParse({ id: "s1", note: "  " }).success, false);
  assert.equal(paymentVoidSchema.safeParse({ id: "s1" }).success, false);
  assert.equal(paymentVoidSchema.safeParse({ id: "s1", note: "x", hard: true }).success, false);
});
test("card payments are detected by method or by a legacy stripe: reference", () => {
  assert.equal(isCardPayment({ paymentMethod: "STRIPE", paymentReference: null }), true);
  // Recorded before paymentMethod existed, so it defaulted to MANUAL.
  assert.equal(isCardPayment({ paymentMethod: "MANUAL", paymentReference: "stripe:pi_3UNZ:cmupj78s9" }), true);
  assert.equal(isCardPayment({ paymentMethod: "MANUAL", paymentReference: "CBE-778812" }), false);
  assert.equal(isCardPayment({ paymentMethod: "MANUAL", paymentReference: null }), false);
});