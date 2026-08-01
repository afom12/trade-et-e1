import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isBuyerSubscriptionActive } from "../lib/buyer-entitlement-policy";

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
});
