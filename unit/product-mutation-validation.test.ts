import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { b2bProductPatchSchema } from "../lib/validation/product-mutation";

describe("b2b product mutation validation", () => {
  it("parses showInLatest and isFeatured flags correctly", () => {
    const parsed = b2bProductPatchSchema.parse({
      id: "cm12345",
      isFeatured: true,
      showInLatest: false,
      status: "APPROVED",
    });

    assert.equal(parsed.id, "cm12345");
    assert.equal(parsed.isFeatured, true);
    assert.equal(parsed.showInLatest, false);
    assert.equal(parsed.status, "APPROVED");
  });

  it("allows omitting showInLatest and isFeatured", () => {
    const parsed = b2bProductPatchSchema.parse({
      id: "cm67890",
      productName: "Ethiopian Yirgacheffe Coffee Grade 1",
    });

    assert.equal(parsed.id, "cm67890");
    assert.equal(parsed.showInLatest, undefined);
    assert.equal(parsed.isFeatured, undefined);
  });
});
