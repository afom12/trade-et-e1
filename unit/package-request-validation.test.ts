import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { adminSubscriptionActionSchema } from "../lib/validation/package-request";

describe("admin subscription action validation", () => {
  it("accepts every supported lifecycle action", () => {
    for (const action of ["APPROVE", "REJECT", "CANCEL", "REACTIVATE"]) {
      assert.equal(
        adminSubscriptionActionSchema.safeParse({ id: "subscription-1", action }).success,
        true
      );
    }
  });

  it("rejects physical deletion and unknown actions", () => {
    assert.equal(
      adminSubscriptionActionSchema.safeParse({
        id: "subscription-1",
        action: "DELETE",
      }).success,
      false
    );
  });

  it("requires a package id for package reassignment", () => {
    assert.equal(
      adminSubscriptionActionSchema.safeParse({
        id: "subscription-1",
        action: "CHANGE_PACKAGE",
        packageId: "package-2",
      }).success,
      true
    );
    assert.equal(
      adminSubscriptionActionSchema.safeParse({
        id: "subscription-1",
        action: "CHANGE_PACKAGE",
      }).success,
      false
    );
  });
});
