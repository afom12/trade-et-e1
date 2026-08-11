import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildPublicSupplierWhere } from "../lib/supplier-directory";
import { unlockableCompanyWhere } from "../lib/supplier-access";

describe("public supplier directory eligibility", () => {
  it("includes verified companies without requiring a subscription or member", () => {
    const where = buildPublicSupplierWhere({ businessTrack: "international_b2b" });

    assert.deepEqual(where, {
      businessTrack: "international_b2b",
      status: "VERIFIED",
    });
    assert.equal("subscriptions" in where, false);
    assert.equal("members" in where, false);
  });

  it("keeps search scoped to verified companies in the requested marketplace", () => {
    assert.deepEqual(
      buildPublicSupplierWhere({
        businessTrack: "local_ecommerce",
        search: "coffee",
      }),
      {
        businessTrack: "local_ecommerce",
        status: "VERIFIED",
        displayName: { contains: "coffee", mode: "insensitive" },
      }
    );
  });

  it("only permits contact unlocks for verified companies", () => {
    const where = unlockableCompanyWhere("international_b2b");

    assert.equal(where.status, "VERIFIED");
  });
});
