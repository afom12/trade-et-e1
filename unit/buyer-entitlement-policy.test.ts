import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isBuyerSubscriptionActive, resolveUserBuyerStatus } from "../lib/buyer-entitlement-policy";

const now = new Date("2026-07-31T12:00:00.000Z");

describe("buyer subscription activation policy", () => {
  it("activates features only for an active, unexpired package", () => {
    assert.equal(
      isBuyerSubscriptionActive(
        {
          status: "ACTIVE",
          endDate: new Date("2026-08-31T12:00:00.000Z"),
          package: { isActive: true },
        },
        now
      ),
      true
    );
  });

  it("deactivates features for pending, cancelled, expired, or disabled packages", () => {
    for (const subscription of [
      { status: "PENDING", endDate: new Date("2026-08-31T12:00:00.000Z"), package: { isActive: true } },
      { status: "CANCELLED", endDate: new Date("2026-08-31T12:00:00.000Z"), package: { isActive: true } },
      { status: "ACTIVE", endDate: new Date("2026-07-30T12:00:00.000Z"), package: { isActive: true } },
      { status: "ACTIVE", endDate: new Date("2026-08-31T12:00:00.000Z"), package: { isActive: false } },
    ]) {
      assert.equal(isBuyerSubscriptionActive(subscription, now), false);
    }
  });

  describe("resolveUserBuyerStatus", () => {
    it("returns false for unauthenticated guests", () => {
      assert.equal(
        resolveUserBuyerStatus({ authenticated: false }),
        false
      );
    });

    it("returns false for sellers, suppliers, and admins", () => {
      assert.equal(
        resolveUserBuyerStatus({ authenticated: true, isSeller: true }),
        false
      );
      assert.equal(
        resolveUserBuyerStatus({ authenticated: true, userRole: "ADMIN" }),
        false
      );
      assert.equal(
        resolveUserBuyerStatus({ authenticated: true, userRole: "SUPPLIER" }),
        false
      );
      assert.equal(
        resolveUserBuyerStatus({ authenticated: true, userRole: "SELLER" }),
        false
      );
    });

    it("returns true for explicit buyer role, buyer role record, or buyer subscription", () => {
      assert.equal(
        resolveUserBuyerStatus({ authenticated: true, userRole: "BUYER" }),
        true
      );
      assert.equal(
        resolveUserBuyerStatus({ authenticated: true, hasBuyerRoleRecord: true }),
        true
      );
      assert.equal(
        resolveUserBuyerStatus({ authenticated: true, hasBuyerSubscription: true }),
        true
      );
    });

    it("returns true for standard authenticated user without seller role", () => {
      assert.equal(
        resolveUserBuyerStatus({ authenticated: true, userRole: "USER", isSeller: false }),
        true
      );
    });
  });
});

