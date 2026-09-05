import assert from "node:assert/strict";
import test from "node:test";
import {
  parseQuotation,
  serializeQuotation,
  type QuotationData,
} from "../features/leads/lib/quotation-card";

test("serializes and parses a quotation offer correctly", () => {
  const quote: QuotationData = {
    type: "QUOTATION",
    quoteId: "Q-12345",
    pricePerUnit: "2.45",
    currency: "USD",
    unit: "kg",
    quantity: "500",
    incoterm: "FOB Djibouti Port",
    leadTimeDays: 14,
    totalEstimatedValue: "1,225",
    notes: "Grade 1 washed, bagged",
    status: "PENDING",
  };

  const serialized = serializeQuotation(quote);
  assert.ok(serialized.includes("<!--TRADE_ETHIOPIA_QUOTATION:"));
  assert.ok(serialized.includes("OFFICIAL SUPPLIER QUOTATION"));
  assert.ok(serialized.includes("2.45 USD per kg"));

  const parsed = parseQuotation(serialized);
  assert.notEqual(parsed, null);
  assert.equal(parsed?.type, "QUOTATION");
  assert.equal(parsed?.quoteId, "Q-12345");
  assert.equal(parsed?.pricePerUnit, "2.45");
  assert.equal(parsed?.currency, "USD");
  assert.equal(parsed?.quantity, "500");
  assert.equal(parsed?.incoterm, "FOB Djibouti Port");
});

test("returns null when parsing standard plain text replies", () => {
  const plain = "Hello, when can you deliver the sesame seeds to Djibouti?";
  assert.equal(parseQuotation(plain), null);
});

test("serializes and parses an accepted offer correctly", () => {
  const accepted: QuotationData = {
    type: "ACCEPTED_OFFER",
    quoteId: "Q-99999",
    pricePerUnit: "2.40",
    currency: "USD",
    unit: "kg",
    quantity: "1000",
    incoterm: "FOB Djibouti Port",
    status: "ACCEPTED",
  };

  const serialized = serializeQuotation(accepted);
  assert.ok(serialized.includes("DEAL AGREED / QUOTATION ACCEPTED"));

  const parsed = parseQuotation(serialized);
  assert.notEqual(parsed, null);
  assert.equal(parsed?.type, "ACCEPTED_OFFER");
  assert.equal(parsed?.status, "ACCEPTED");
});
