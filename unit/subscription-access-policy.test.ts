import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  effectiveSubscriptionStatus,
  isSubscriptionCurrentlyActive,
} from "../lib/subscription-access-policy";

const now = new Date("2026-07-31T12:00:00.000Z");

describe("subscription access policy", () => {
  it("unlocks features only for active, unexpired access", () => {
    assert.equal(
      isSubscriptionCurrentlyActive(
        { status: "ACTIVE", endDate: "2026-08-01T12:00:00.000Z" },
        now
      ),
      true
    );
  });

  it("rejects cancelled, pending, and expired access", () => {
    for (const status of ["CANCELLED", "PENDING", "EXPIRED"] as const) {
      assert.equal(
        isSubscriptionCurrentlyActive(
          { status, endDate: "2026-08-01T12:00:00.000Z" },
          now
        ),
        false
      );
    }
    assert.equal(
      isSubscriptionCurrentlyActive(
        { status: "ACTIVE", endDate: "2026-07-30T12:00:00.000Z" },
        now
      ),
      false
    );
  });

  it("presents an active record with a past end date as expired", () => {
    assert.equal(
      effectiveSubscriptionStatus(
        { status: "ACTIVE", endDate: "2026-07-30T12:00:00.000Z" },
        now
      ),
      "EXPIRED"
    );
  });
});
