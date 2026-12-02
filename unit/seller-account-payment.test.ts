import test from "node:test";
import assert from "node:assert/strict";
import { canCreateSellerAccount } from "../lib/seller-onboarding-journey";

const free = { price: "0", currency: "ETB", isActive: true };
const paidEtb = { price: "1500", currency: "ETB", isActive: true };
const paidUsd = { price: 49, currency: "USD", isActive: true };

test("a seller account needs a confirmed payment or a free package", async (t) => {
  await t.test("confirmed payment: allowed", () => {
    assert.equal(canCreateSellerAccount({ paid: true, requestedPlans: [] }), true);
  });
  await t.test("nothing chosen and nothing paid: refused", () => {
    assert.equal(canCreateSellerAccount({ paid: false, requestedPlans: [] }), false);
  });
  await t.test("paid packages chosen but not paid: refused", () => {
    assert.equal(canCreateSellerAccount({ paid: false, requestedPlans: [paidEtb, paidUsd] }), false);
  });
  await t.test("an active free package: allowed", () => {
    assert.equal(canCreateSellerAccount({ paid: false, requestedPlans: [paidEtb, free] }), true);
  });
  await t.test("a free package no longer offered: refused", () => {
    assert.equal(canCreateSellerAccount({ paid: false, requestedPlans: [{ ...free, isActive: false }] }), false);
  });
});

test("the free trial lets a new seller create an account without paying", async (t) => {
  await t.test("trial chosen, nothing paid: allowed", () => {
    assert.equal(canCreateSellerAccount({ paid: false, requestedPlans: [], freeTrial: true }), true);
  });
  await t.test("trial not chosen: the payment rule still applies", () => {
    assert.equal(canCreateSellerAccount({ paid: false, requestedPlans: [], freeTrial: false }), false);
  });
});
