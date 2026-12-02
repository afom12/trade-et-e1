import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildAfricaCatalogHref,
  parseAfricaCatalogQuery,
  AFRICA_CATALOG_MAX_PAGE,
} from "../features/africa-trade/lib/catalog-query";
import { buildCatalogWhere, buildSellerWhere } from "../features/africa-trade/server/listing-filters";
import {
  DEMO_LEGACY_ID_PREFIX,
  excludeSampleListingsWhere,
  isDemoLegacyId,
  publicCatalogListingWhere,
} from "../features/africa-trade/policy/listing-visibility";
import { buildWhatsAppUrl, resolveListingContact } from "../features/africa-trade/policy/contact-policy";

describe("catalogue query parsing (audit M2)", () => {
  it("never produces NaN or negative pages", () => {
    for (const page of ["abc", "-5", "0", "1.5", ""]) {
      assert.equal(parseAfricaCatalogQuery({ page }).page, 1, page);
    }
    assert.equal(parseAfricaCatalogQuery({ page: "3" }).page, 3);
    assert.equal(parseAfricaCatalogQuery({ page: "99999" }).page, AFRICA_CATALOG_MAX_PAGE);
  });

  it("normalises countries, categories, availability and sort", () => {
    const query = parseAfricaCatalogQuery({ country: "Kenya", category: "machinery", availability: "in_stock", sort: "price_asc" });
    assert.equal(query.country, "ke");
    assert.equal(query.category, "machinery");
    assert.equal(query.availability, "IN_STOCK");
    assert.equal(query.sort, "price_asc");
    const junk = parseAfricaCatalogQuery({ country: "Atlantis", category: "weapons", availability: "soon", sort: "random" });
    assert.equal(junk.country, null);
    assert.equal(junk.category, null);
    assert.equal(junk.availability, null);
    assert.equal(junk.sort, "relevance");
  });

  it("ignores price bounds without a currency and orders them", () => {
    assert.equal(parseAfricaCatalogQuery({ minPrice: "10" }).minPrice, null);
    const query = parseAfricaCatalogQuery({ currency: "usd", minPrice: "50", maxPrice: "10" });
    assert.equal(query.currency, "USD");
    assert.equal(query.minPrice, 1000);
    assert.equal(query.maxPrice, 5000);
  });

  it("caps and collapses the search text", () => {
    assert.equal(parseAfricaCatalogQuery({ q: `  cocoa   beans ${"x".repeat(200)}` }).q!.length, 100);
    assert.equal(parseAfricaCatalogQuery({ q: "  cocoa   beans " }).q, "cocoa beans");
  });

  it("builds short canonical URLs and resets the page on filter changes", () => {
    const query = parseAfricaCatalogQuery({ q: "tea", country: "ke", page: "4" });
    assert.equal(buildAfricaCatalogHref(query, { page: 5 }), "/marketplace/africa/products?q=tea&country=ke&page=5");
    assert.equal(buildAfricaCatalogHref(query, { country: null }), "/marketplace/africa/products?q=tea");
  });
});

/** Collects every leaf clause in a Prisma where object, for structural assertions. */
function flatten(where: unknown): string {
  return JSON.stringify(where);
}

describe("listing visibility (audit C2, H2)", () => {
  it("detects the auto-seeded demo rows without deleting them", () => {
    assert.equal(isDemoLegacyId("africa-seed-3"), true);
    assert.equal(isDemoLegacyId("legacy-42"), false);
    assert.equal(isDemoLegacyId(null), false);
  });

  it("public catalogue filter requires APPROVED and excludes locked suppliers; samples stay visible", () => {
    const where = flatten(publicCatalogListingWhere({ id: "x" }));
    assert.match(where, /"status":"APPROVED"/);
    assert.match(where, /SUSPENDED/);
    assert.match(where, /"id":"x"/);
    // Product-owner decision: sample rows are shown (labelled), not filtered out.
    assert.doesNotMatch(where, new RegExp(DEMO_LEGACY_ID_PREFIX));
  });

  it("can exclude sample rows where they cannot be labelled (sitemap, homepage strip)", () => {
    const where = flatten(excludeSampleListingsWhere);
    assert.match(where, new RegExp(DEMO_LEGACY_ID_PREFIX));
    assert.match(where, /"legacyId":null/);
  });

  it("search never matches a sample row by its hidden seller name", () => {
    const where = flatten(buildCatalogWhere(parseAfricaCatalogQuery({ q: "Dangote" })));
    assert.match(where, /"seller":{"contains":"Dangote".*africa-seed-/);
  });
});

describe("catalogue filters (audit H3)", () => {
  it("keeps the search term when a country is chosen", () => {
    const where = flatten(buildCatalogWhere(parseAfricaCatalogQuery({ q: "cocoa", country: "gh" })));
    assert.match(where, /"contains":"cocoa"/);
    assert.match(where, /"countryCode":\{"equals":"gh"/);
  });

  it("verified-only requires a VERIFIED company", () => {
    assert.match(flatten(buildCatalogWhere(parseAfricaCatalogQuery({ verified: "1" }))), /"company":\{"is":\{"status":"VERIFIED"\}\}/);
  });

  it("seller posts cannot satisfy an availability filter", () => {
    assert.equal(buildSellerWhere(parseAfricaCatalogQuery({ availability: "in_stock" })), null);
  });

  it("seller filter keeps package gating, approval and search together", () => {
    const where = flatten(buildSellerWhere(parseAfricaCatalogQuery({ q: "sesame", country: "et" }), new Date("2026-11-20T00:00:00Z")));
    assert.match(where, /AFRICA_B2B/);
    assert.match(where, /"status":"APPROVED"/);
    assert.match(where, /"contains":"sesame"/);
    assert.match(where, /"countryCode":\{"equals":"et"/);
  });
});

const supplier = {
  companyId: "co1",
  displayName: "Ashanti Cocoa Ltd",
  phone: "+233 24 123 4567",
  email: "sales@ashanti.example",
  status: "VERIFIED",
};
const anonymous = { signedIn: false, hasSupplierGrant: false, isSupplierMember: false };
const buyer = { signedIn: true, hasSupplierGrant: false, isSupplierMember: false };

describe("contact policy (audit C4)", () => {
  it("routes listings without a supplier to the labelled trade desk", () => {
    const result = resolveListingContact(null, buyer);
    assert.deepEqual(result.channel, { kind: "TRADE_DESK" });
    assert.equal(result.direct, null);
  });

  it("never releases direct details to anonymous or unauthorized viewers", () => {
    for (const viewer of [anonymous, buyer]) {
      const result = resolveListingContact(supplier, viewer);
      assert.deepEqual(result.channel, { kind: "SUPPLIER_INBOX", supplierName: "Ashanti Cocoa Ltd" });
      assert.equal(result.direct, null);
    }
    assert.equal(resolveListingContact(supplier, buyer).canRequestUnlock, true);
  });

  it("releases genuine details to a granted buyer or a supplier member", () => {
    for (const viewer of [{ ...buyer, hasSupplierGrant: true }, { ...buyer, isSupplierMember: true }]) {
      const result = resolveListingContact(supplier, viewer);
      assert.equal(result.direct?.phone, "+233 24 123 4567");
      assert.equal(result.direct?.email, "sales@ashanti.example");
      assert.equal(result.direct?.whatsappUrl, "https://wa.me/233241234567");
    }
  });

  it("never releases an unverified supplier's details, or an invalid phone", () => {
    const granted = { ...buyer, hasSupplierGrant: true };
    assert.equal(resolveListingContact({ ...supplier, status: "PENDING_VERIFICATION" }, granted).direct, null);
    const noPhone = resolveListingContact({ ...supplier, phone: "call us" }, granted);
    assert.equal(noPhone.direct?.phone, null);
    assert.equal(noPhone.direct?.whatsappUrl, null);
  });

  it("builds WhatsApp links only from valid numbers (audit H5)", () => {
    assert.equal(buildWhatsAppUrl("0911223344"), "https://wa.me/251911223344");
    assert.equal(buildWhatsAppUrl("+254 712 345 678"), "https://wa.me/254712345678");
    assert.equal(buildWhatsAppUrl("https://supplier.example/products/1"), null);
    assert.equal(buildWhatsAppUrl(null), null);
  });
});
