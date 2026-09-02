import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildProductGallery } from "../lib/product-gallery";

describe("product gallery", () => {
  it("shows only the primary image when no additional images are stored", () => {
    assert.deepEqual(buildProductGallery("https://example.com/primary.webp"), [
      "https://example.com/primary.webp",
    ]);
  });

  it("removes empty and duplicate stored images", () => {
    assert.deepEqual(
      buildProductGallery("primary.webp", ["", "primary.webp", null, "second.webp"]),
      ["primary.webp", "second.webp"],
    );
  });
});
