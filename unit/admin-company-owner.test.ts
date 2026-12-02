import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { adminAssignCompanyOwnerSchema } from "../lib/validation/admin-company";

describe("admin company owner access validation", () => {
  it("accepts assignment of an existing account", () => {
    const result = adminAssignCompanyOwnerSchema.safeParse({
      email: "owner@example.com",
      sendAccessLink: true,
    });

    assert.equal(result.success, true);
    if (result.success) assert.equal(result.data.createAccount, false);
  });

  it("accepts secure provisioning details for a new owner", () => {
    const result = adminAssignCompanyOwnerSchema.safeParse({
      name: "Supplier Owner",
      email: "owner@example.com",
      createAccount: true,
      sendAccessLink: true,
    });

    assert.equal(result.success, true);
  });

  it("rejects malformed owner identity data", () => {
    assert.equal(
      adminAssignCompanyOwnerSchema.safeParse({
        name: "S",
        email: "not-an-email",
        createAccount: true,
      }).success,
      false,
    );
  });
});
