import test from "node:test";
import assert from "node:assert/strict";
import { chapaReceiptPath, parsePaymentReturnSearch, referenceFromReturnUrl } from "../lib/payments/chapa/return-search";

test("parses normal Chapa return parameters", () => {
  const params = parsePaymentReturnSearch("?companyId=company-1&payment=processing&payment_provider=chapa&tx_ref=te-123456");
  assert.equal(params.get("companyId"), "company-1");
  assert.equal(params.get("payment_provider"), "chapa");
  assert.equal(params.get("tx_ref"), "te-123456");
});

test("recovers Chapa return parameters with HTML-encoded separators", () => {
  const params = parsePaymentReturnSearch("?companyId=company-1&amp;payment=processing&amp;payment_provider=chapa&amp;tx_ref=te-123456");
  assert.equal(params.get("companyId"), "company-1");
  assert.equal(params.get("payment"), "processing");
  assert.equal(params.get("payment_provider"), "chapa");
  assert.equal(params.get("tx_ref"), "te-123456");
});

test("reads Chapa's reference from the dashboard Return URL", () => {
  const base = "https://tradeet-dev.vercel.app/api/payments/chapa/return";
  assert.equal(referenceFromReturnUrl(`${base}?trx_ref=te-onboard-1&ref_id=APabc&status=success`), "te-onboard-1");
  assert.equal(referenceFromReturnUrl(`${base}?status=success&amp;tx_ref=te-pkg-2`), "te-pkg-2");
  assert.equal(referenceFromReturnUrl(base), null);
  assert.equal(chapaReceiptPath("te-onboard-1"), "/payment/success?ref=te-onboard-1");
});
