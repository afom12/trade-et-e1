import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { serializeQuotation, type QuotationData } from "../features/leads/lib/quotation-card";
import { checkCommercialMessage, trustedQuotation, withoutQuotationMarker } from "../features/leads/lib/quotation-policy";
import { listingReportDecisionSchema, listingReportSchema } from "../features/africa-trade/policy/listing-report";

const quote = (overrides: Partial<QuotationData> = {}): QuotationData => ({
  type: "QUOTATION",
  quoteId: "Q-12345",
  pricePerUnit: "4.20",
  currency: "USD",
  unit: "kg",
  quantity: "1000",
  incoterm: "FOB",
  leadTimeDays: "21",
  status: "PENDING",
  ...overrides,
});
const none = new Set<string>();

describe("quotation authorship (audit D2)", () => {
  it("lets plain messages through untouched", () => {
    assert.deepEqual(checkCommercialMessage("Hello, is FOB Tema possible?", "BUYER", none), { ok: true, quote: null });
  });

  it("allows the supplier and the trade desk to quote", () => {
    assert.equal(checkCommercialMessage(serializeQuotation(quote()), "SELLER", none).ok, true);
    assert.equal(checkCommercialMessage(serializeQuotation(quote()), "ADMIN", none).ok, true);
  });

  it("refuses a buyer posting an 'official supplier quotation'", () => {
    const result = checkCommercialMessage(serializeQuotation(quote()), "BUYER", none);
    assert.equal(result.ok, false);
    assert.equal(!result.ok && result.code, "QUOTATION_ROLE_NOT_ALLOWED");
  });

  it("refuses a supplier faking the buyer's acceptance or counter-offer", () => {
    const accept = serializeQuotation(quote({ type: "ACCEPTED_OFFER", status: "ACCEPTED" }));
    const counter = serializeQuotation(quote({ type: "COUNTER_OFFER", quoteId: "C-11111", status: "COUNTERED" }));
    assert.equal(checkCommercialMessage(accept, "SELLER", new Set(["Q-12345"])).ok, false);
    assert.equal(checkCommercialMessage(counter, "SELLER", none).ok, false);
  });

  it("lets the buyer accept only a quotation that exists in the thread", () => {
    const accept = serializeQuotation(quote({ type: "ACCEPTED_OFFER", status: "ACCEPTED" }));
    assert.equal(checkCommercialMessage(accept, "BUYER", new Set(["Q-12345"])).ok, true);
    const missing = checkCommercialMessage(accept, "BUYER", new Set(["Q-99999"]));
    assert.equal(!missing.ok && missing.code, "QUOTATION_NOT_FOUND");
  });

  it("refuses malformed or doubled markers", () => {
    const bad = '<!--TRADE_ETHIOPIA_QUOTATION:{"type":"QUOTATION","quoteId":"x"}-->';
    assert.equal(checkCommercialMessage(bad, "SELLER", none).ok, false);
    const twice = serializeQuotation(quote()) + "\n" + serializeQuotation(quote({ quoteId: "Q-22222" }));
    assert.equal(checkCommercialMessage(twice, "SELLER", none).ok, false);
    const extraField = serializeQuotation({ ...quote(), injected: true } as unknown as QuotationData);
    assert.equal(checkCommercialMessage(extraField, "SELLER", none).ok, false);
  });

  it("renders cards only from the allowed author; others become plain text", () => {
    const body = serializeQuotation(quote());
    assert.equal(trustedQuotation(body, "SELLER")?.quoteId, "Q-12345");
    assert.equal(trustedQuotation(body, "BUYER"), null);
    assert.equal(trustedQuotation("just text", "SELLER"), null);
    assert.ok(!withoutQuotationMarker(body).includes("<!--"));
    assert.match(withoutQuotationMarker(body), /OFFICIAL SUPPLIER QUOTATION/);
  });
});

describe("listing reports (audit P0)", () => {
  it("accepts a valid report and trims details", () => {
    const parsed = listingReportSchema.parse({ source: "catalog", reason: "SCAM_OR_FRAUD", details: "  asked for payment off-platform  " });
    assert.equal(parsed.details, "asked for payment off-platform");
  });

  it("requires an explanation for 'Something else'", () => {
    assert.equal(listingReportSchema.safeParse({ source: "seller", reason: "OTHER" }).success, false);
    assert.equal(listingReportSchema.safeParse({ source: "seller", reason: "OTHER", details: "Photos are from another company" }).success, true);
  });

  it("rejects unknown reasons, sources, extra fields and over-long details", () => {
    assert.equal(listingReportSchema.safeParse({ source: "catalog", reason: "SPAM" }).success, false);
    assert.equal(listingReportSchema.safeParse({ source: "local", reason: "SCAM_OR_FRAUD" }).success, false);
    assert.equal(listingReportSchema.safeParse({ source: "catalog", reason: "SCAM_OR_FRAUD", reporterUserId: "x" }).success, false);
    assert.equal(listingReportSchema.safeParse({ source: "catalog", reason: "SCAM_OR_FRAUD", details: "x".repeat(1001) }).success, false);
  });

  it("admins can only take action or dismiss", () => {
    assert.equal(listingReportDecisionSchema.safeParse({ id: "r1", status: "OPEN" }).success, false);
    assert.equal(listingReportDecisionSchema.safeParse({ id: "r1", status: "DISMISSED" }).success, true);
  });
});
