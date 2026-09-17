import assert from "node:assert/strict";
import test from "node:test";

import { productTransferSchema } from "../lib/validation/product-transfer";

test("accepts a validated marketplace move", () => {
  const result = productTransferSchema.safeParse({
    mode: "MOVE",
    sourceMarketplace: "LOCAL_B2B",
    sourceProductId: "listing-1",
    destinationMarketplace: "INTERNATIONAL_B2B",
    overrides: { contact: "+251911000000", categoryId: "2" },
  });
  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.overrides?.categoryId, 2);
});

test("rejects a transfer to the same marketplace", () => {
  const result = productTransferSchema.safeParse({
    mode: "COPY",
    sourceMarketplace: "AFRICA",
    sourceProductId: "listing-2",
    destinationMarketplace: "AFRICA",
  });
  assert.equal(result.success, false);
});

test("rejects unrecognized override fields", () => {
  const result = productTransferSchema.safeParse({
    mode: "MOVE",
    sourceMarketplace: "LOCAL_B2C",
    sourceProductId: "listing-3",
    destinationMarketplace: "LOCAL_B2B",
    overrides: { status: "APPROVED" },
  });
  assert.equal(result.success, false);
});
