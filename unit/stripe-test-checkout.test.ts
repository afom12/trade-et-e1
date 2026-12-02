import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import {
  createSellerTestCheckoutGrant,
  isSellerTestCheckoutEnabled,
  verifySellerTestCheckoutGrant,
} from "@/lib/stripe-test-checkout";

const originalEnv = {
  NODE_ENV: process.env.NODE_ENV,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
};

describe("isolated Stripe seller test checkout", () => {
  before(() => {
    Object.assign(process.env, {
      NODE_ENV: "test",
      BETTER_AUTH_SECRET: "unit-test-signing-secret-at-least-32-characters",
    });
  });

  after(() => {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it("is never enabled in production", () => {
    Object.assign(process.env, { NODE_ENV: "production" });
    assert.equal(isSellerTestCheckoutEnabled(), false);
    Object.assign(process.env, { NODE_ENV: "test" });
    assert.equal(isSellerTestCheckoutEnabled(), true);
  });

  it("accepts an intact, unexpired signed grant", () => {
    const token = createSellerTestCheckoutGrant({
      userId: "user-1",
      destination: "/onboarding/local-ecommerce",
      sessionId: "cs_test_123",
      expiresAt: Date.now() + 60_000,
    });
    assert.equal(verifySellerTestCheckoutGrant(token)?.userId, "user-1");
  });

  it("rejects tampered and expired grants", () => {
    const expired = createSellerTestCheckoutGrant({
      userId: "user-1",
      destination: "/onboarding/local-ecommerce",
      sessionId: "cs_test_123",
      expiresAt: Date.now() - 1,
    });
    assert.equal(verifySellerTestCheckoutGrant(expired), null);
    assert.equal(verifySellerTestCheckoutGrant(`${expired}tampered`), null);
  });
});
