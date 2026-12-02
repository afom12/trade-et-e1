import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { africaListingCreateSchema, africaListingPatchSchema } from "../features/africa-trade/policy/admin-listing";
import {
  africaAdminDetailsFromProduct,
  africaAdminDetailsToPayload,
  EMPTY_AFRICA_ADMIN_DETAILS,
  parseTierLines,
} from "../features/africa-trade/components/admin/africa-admin-details";
import { buildInquiriesWithQuotes, quotePriceToMinor } from "../features/africa-trade/lib/quote-comparison";
import { serializeQuotation } from "../features/leads/lib/quotation-card";
import { buildListingJsonLd } from "../features/africa-trade/lib/structured-data";
import type { AfricaListingDetail } from "../features/africa-trade/types";

describe("admin Africa listing validation (audit H4)", () => {
  const valid = { title: "Raw shea butter", category: "Agriculture", country: "Ghana", seller: "Tamale Co-op" };

  it("accepts a complete listing and normalises the country to a code", () => {
    const parsed = africaListingCreateSchema.safeParse(valid);
    assert.equal(parsed.success, true);
    assert.equal(parsed.data!.country, "gh");
  });

  it("rejects unknown countries instead of defaulting to Nigeria", () => {
    const parsed = africaListingCreateSchema.safeParse({ ...valid, country: "Narnia" });
    assert.equal(parsed.success, false);
  });

  it("requires a linked company or a 'listed by' label", () => {
    assert.equal(africaListingCreateSchema.safeParse({ ...valid, seller: undefined }).success, false);
    assert.equal(africaListingCreateSchema.safeParse({ ...valid, seller: undefined, companyId: "co1" }).success, true);
  });

  it("rejects unsafe image URLs and malformed trade data", () => {
    assert.equal(africaListingCreateSchema.safeParse({ ...valid, image: "javascript:alert(1)" }).success, false);
    assert.equal(africaListingCreateSchema.safeParse({ ...valid, image: "http://insecure.example/x.png" }).success, false);
    assert.equal(africaListingCreateSchema.safeParse({ ...valid, hsCode: "coffee" }).success, false);
    assert.equal(africaListingCreateSchema.safeParse({ ...valid, incoterms: ["FOB", "XYZ"] }).success, false);
    assert.equal(africaListingCreateSchema.safeParse({ ...valid, priceTiers: [{ minQuantity: 10, maxQuantity: 5, price: "1" }] }).success, false);
    assert.equal(africaListingCreateSchema.safeParse({ ...valid, leadTimeDays: 0 }).success, false);
  });

  it("accepts trade details and allows archiving via status", () => {
    const parsed = africaListingPatchSchema.safeParse({
      id: "p1",
      status: "archived",
      currency: "USD",
      hsCode: "1515.90",
      incoterms: ["FOB", "FOB", "CIF"],
      priceTiers: [{ minQuantity: 50, price: "4.20" }],
      certifications: [{ name: "Organic", issuer: "Ecocert" }],
    });
    assert.equal(parsed.success, true);
    assert.equal(parsed.data!.status, "ARCHIVED");
    assert.deepEqual(parsed.data!.incoterms, ["FOB", "CIF"]);
    assert.equal(parsed.data!.certifications![0].status, "SELF_DECLARED");
  });
});

describe("admin details form round trip", () => {
  it("parses tier lines and reports unreadable ones", () => {
    const result = parseTierLines("500-1999: 2.45\n2000+: 2.10\nbad line\n10-5: 1");
    assert.deepEqual(result.tiers, [
      { minQuantity: 500, maxQuantity: 1999, price: "2.45" },
      { minQuantity: 2000, maxQuantity: null, price: "2.10" },
    ]);
    assert.deepEqual(result.invalidLines, [3, 4]);
  });

  it("clears empty fields and survives a round trip", () => {
    const empty = africaAdminDetailsToPayload(EMPTY_AFRICA_ADMIN_DETAILS);
    assert.equal(empty.currency, null);
    assert.equal(empty.samplesAvailable, null);
    assert.deepEqual(empty.incoterms, []);

    const payload = africaAdminDetailsToPayload({
      ...EMPTY_AFRICA_ADMIN_DETAILS,
      currency: "USD",
      priceTiers: "500-1999: 2.45",
      incoterms: "fob, cif",
      samplesAvailable: "yes",
      certifications: "HACCP | SGS | verified",
      leadTimeDays: "14",
    });
    const restored = africaAdminDetailsFromProduct(payload as unknown as Record<string, unknown>);
    assert.equal(restored.priceTiers, "500-1999: 2.45");
    assert.equal(restored.incoterms, "FOB, CIF");
    assert.equal(restored.samplesAvailable, "yes");
    assert.equal(restored.certifications, "HACCP | SGS | verified");
    assert.equal(restored.leadTimeDays, "14");
  });
});

describe("quotation comparison", () => {
  const quote = (supplier: string, price: string, currency = "USD", unit = "kg", type: "QUOTATION" | "COUNTER_OFFER" = "QUOTATION") =>
    serializeQuotation({
      type,
      quoteId: `Q-${supplier}-${price}`,
      pricePerUnit: price,
      currency,
      unit,
      quantity: "1000",
      incoterm: "FOB",
      leadTimeDays: 14,
      status: "PENDING",
    });

  it("parses quote prices without float maths", () => {
    assert.equal(quotePriceToMinor("2,450.50"), 245050);
    assert.equal(quotePriceToMinor("0.29"), 29);
    assert.equal(quotePriceToMinor("ask"), null);
  });

  it("ranks only comparable offers and ignores buyer counter-offers", () => {
    const [inquiry] = buildInquiriesWithQuotes([
      {
        id: "lead1",
        itemRequested: "Cocoa beans",
        requestedAmount: "1,000 kg",
        createdAt: new Date("2026-11-01T00:00:00Z"),
        status: "IN_PROGRESS",
        supplierName: "Ashanti Cocoa Ltd",
        deliveredTo: "SUPPLIER_INBOX",
        replies: [
          { id: "r1", body: quote("A", "2.45"), authorType: "SELLER", createdAt: new Date(), supplierName: "Ashanti Cocoa Ltd" },
          { id: "r2", body: quote("A", "2.30"), authorType: "SELLER", createdAt: new Date(), supplierName: "Ashanti Cocoa Ltd" },
          { id: "r3", body: quote("A", "300", "GHS"), authorType: "SELLER", createdAt: new Date(), supplierName: "Ashanti Cocoa Ltd" },
          { id: "r4", body: quote("B", "1.00", "USD", "kg", "COUNTER_OFFER"), authorType: "BUYER", createdAt: new Date(), supplierName: null },
          { id: "r5", body: "Plain message, no quote", authorType: "SELLER", createdAt: new Date(), supplierName: "Ashanti Cocoa Ltd" },
        ],
      },
    ]);
    assert.equal(inquiry.quotes.length, 3);
    const usd = inquiry.quotes.filter((q) => q.currency === "USD");
    assert.deepEqual(usd.map((q) => [q.replyId, q.lowestInGroup]), [["r2", true], ["r1", false]]);
    // A lone GHS offer is not "lowest" of anything.
    assert.equal(inquiry.quotes.find((q) => q.currency === "GHS")!.lowestInGroup, false);
    assert.equal(inquiry.replyCount, 5);
  });
});

describe("structured data", () => {
  const listing: AfricaListingDetail = {
    id: "p1",
    source: "catalog",
    href: "/marketplace/africa/product/p1",
    title: "Shea butter",
    categoryKey: "agriculture",
    categoryLabel: "Agriculture & Agro-commodities",
    countryCode: "gh",
    countryName: "Ghana",
    image: null,
    price: { display: "Price on request", amountMinor: null, currency: null, unit: null },
    moq: null,
    availability: null,
    supplier: null,
    sellerLabel: "Tamale Co-op",
    isSample: false,
    createdAt: "2026-11-01T00:00:00.000Z",
    description: null,
    media: ["/images/shea.png"],
    priceTiers: [],
    leadTimeDays: null,
    supplyCapacity: null,
    packaging: null,
    hsCode: null,
    incoterms: [],
    loadingPort: null,
    samplesAvailable: null,
    certifications: [],
    quality: null,
    paymentTerms: null,
  };

  it("omits offers without a known price and never includes ratings", () => {
    const product = buildListingJsonLd(listing, "https://example.test")[0] as Record<string, unknown>;
    assert.equal("offers" in product, false);
    assert.equal("aggregateRating" in product, false);
    assert.deepEqual(product.image, ["https://example.test/images/shea.png"]);
  });

  it("adds an Offer when price and currency are known", () => {
    const product = buildListingJsonLd(
      { ...listing, availability: "IN_STOCK", price: { display: "4.2 USD", amountMinor: 420, currency: "USD", unit: "kg" } },
      "https://example.test",
    )[0] as Record<string, unknown>;
    assert.deepEqual(product.offers, {
      "@type": "Offer",
      price: "4.20",
      priceCurrency: "USD",
      url: "https://example.test/marketplace/africa/product/p1",
      availability: "https://schema.org/InStock",
      seller: { "@type": "Organization", name: "Tamale Co-op" },
    });
  });
});
