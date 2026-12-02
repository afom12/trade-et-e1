import test from "node:test";
import assert from "node:assert/strict";
import {
  chapaReturnPath,
  chapaVerifyPath,
  clearStartedChapaCheckout,
  readStartedChapaCheckout,
  rememberStartedChapaCheckout,
  STARTED_CHECKOUT_TTL_MS,
} from "../lib/payments/chapa/checkout-tab";

// Minimal browser stand-in for this tab's sessionStorage.
const store = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  sessionStorage: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  },
};

test("a checkout started from a page is checked when the payer comes back to it", async (t) => {
  t.afterEach(() => store.clear());

  await t.test("remembered for the page it started from", () => {
    rememberStartedChapaCheckout("te-onboard-1", "/seller-package-checkout", 1_000);
    assert.deepEqual(readStartedChapaCheckout("/seller-package-checkout", 2_000), {
      reference: "te-onboard-1", page: "/seller-package-checkout", startedAt: 1_000,
    });
  });

  await t.test("not checked on another page", () => {
    rememberStartedChapaCheckout("te-onboard-1", "/seller-package-checkout");
    assert.equal(readStartedChapaCheckout("/packages"), null);
  });

  await t.test("forgotten after a while and once handled", () => {
    rememberStartedChapaCheckout("te-onboard-1", "/packages", 0);
    assert.equal(readStartedChapaCheckout("/packages", STARTED_CHECKOUT_TTL_MS + 1), null);
    rememberStartedChapaCheckout("te-onboard-1", "/packages");
    clearStartedChapaCheckout();
    assert.equal(readStartedChapaCheckout("/packages"), null);
  });
});

test("builds verify and return paths with an encoded reference", () => {
  assert.equal(chapaVerifyPath("te-onboard-1"), "/api/payments/chapa/verify/te-onboard-1");
  assert.equal(chapaReturnPath("a/b"), "/api/payments/chapa/return/a%2Fb");
});
