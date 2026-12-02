import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  b2bProductPatchSchema,
  localProductPatchSchema,
} from "../lib/validation/product-mutation";

describe("admin product mutation validation", () => {
  it("accepts full B2B product edits and company assignment", () => {
    const result = b2bProductPatchSchema.safeParse({
      id: "product-1",
      productName: "Updated coffee",
      description: "Updated product details",
      categoryId: 3,
      price: "1250 USD",
      destination: "Djibouti",
      location: "Addis Ababa",
      image: "https://example.com/coffee.jpg",
      paymentTerm: "LC",
      companyId: "company-1",
    });

    assert.equal(result.success, true);
  });

  it("accepts full local product edits and removal of company assignment", () => {
    const result = localProductPatchSchema.safeParse({
      id: "product-2",
      title: "Updated local product",
      category: "Construction Materials",
      description: "Updated details",
      city: "Adama",
      region: "Oromia",
      condition: "Brand New",
      image: "https://example.com/product.jpg",
      companyId: null,
      isLatest: true,
    });

    assert.equal(result.success, true);
    if (result.success) assert.equal(result.data.isLatest, true);
  });

  it("rejects invalid company assignments and image URLs that exceed the boundary", () => {
    assert.equal(
      b2bProductPatchSchema.safeParse({ id: "product-1", companyId: "" }).success,
      false,
    );
    assert.equal(
      localProductPatchSchema.safeParse({ id: "product-2", image: "x".repeat(2001) })
        .success,
      false,
    );
  });
});
