import assert from "node:assert/strict";
import test from "node:test";

import { getInquiryAuthUrl } from "../lib/inquiry-auth";

test("preserves the product page when inquiry authentication is required", () => {
  assert.equal(
    getInquiryAuthUrl("sign-in", "/marketplace/b2b/product/coffee?ref=featured"),
    "/sign-in?callbackUrl=%2Fmarketplace%2Fb2b%2Fproduct%2Fcoffee%3Fref%3Dfeatured"
  );
});

test("supports account creation and rejects unsafe callback URLs", () => {
  assert.equal(getInquiryAuthUrl("sign-up", "//outside.example"), "/sign-up?callbackUrl=%2F");
});
