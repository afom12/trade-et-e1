import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  PUBLIC_READY_COMPANY_WHERE,
  getCompanyReadiness,
  isEditorStep,
  type CompanyReadinessInput,
} from "../lib/company-readiness";

const empty: CompanyReadinessInput = {
  status: "VERIFIED",
  tagline: null,
  description: null,
  logoUrl: null,
  bannerUrl: null,
  aboutImageUrl: null,
  yearEstablished: null,
  employeeCount: null,
  operatingHours: null,
  whyBuyReasons: null,
  exportMarkets: null,
  exportCapabilities: null,
  shippingTerms: null,
  paymentTerms: null,
  certifications: null,
  phone: null,
  email: null,
  city: null,
  addressLine1: null,
  activeOwners: 0,
  approvedProducts: 0,
};

const publicReady: CompanyReadinessInput = {
  ...empty,
  tagline: "Organic coffee exporter",
  description: "We export washed Arabica.",
  logoUrl: "https://example.com/logo.png",
  city: "Addis Ababa",
  email: "sales@example.com",
  approvedProducts: 1,
};

describe("company readiness", () => {
  it("hides an empty verified company and lists every required gap", () => {
    const r = getCompanyReadiness(empty);
    assert.equal(r.publicReady, false);
    assert.deepEqual(
      r.missingRequired.map((item) => item.key),
      ["tagline", "description", "logoUrl", "contact", "city", "approvedProduct"],
    );
    assert.equal(r.percent, 5); // only "verified" of 20 items
  });

  it("is public-ready once the required items are filled, even with optional gaps", () => {
    const r = getCompanyReadiness(publicReady);
    assert.equal(r.publicReady, true);
    assert.deepEqual(r.missingRequired, []);
    assert.ok(r.percent < 100);
  });

  it("accepts a phone instead of an email for contact", () => {
    const r = getCompanyReadiness({ ...publicReady, email: null, phone: "+251911000000" });
    assert.equal(r.publicReady, true);
  });

  it("treats blank text as empty", () => {
    const r = getCompanyReadiness({ ...publicReady, tagline: "   ", logoUrl: "" });
    assert.deepEqual(r.missingRequired.map((item) => item.key), ["tagline", "logoUrl"]);
  });

  it("requires verification and an approved product", () => {
    assert.equal(getCompanyReadiness({ ...publicReady, status: "PENDING_VERIFICATION" }).publicReady, false);
    assert.equal(getCompanyReadiness({ ...publicReady, approvedProducts: 0 }).publicReady, false);
  });

  it("reaches 100% only when every item is done", () => {
    const r = getCompanyReadiness({
      ...publicReady,
      bannerUrl: "b",
      aboutImageUrl: "a",
      yearEstablished: 2010,
      employeeCount: "50",
      operatingHours: "Mon-Fri",
      whyBuyReasons: "Fast",
      exportMarkets: "Germany",
      exportCapabilities: "FOB",
      shippingTerms: "FOB",
      paymentTerms: "T/T",
      certifications: "ISO|SGS",
      phone: "+251911000000",
      addressLine1: "Bole",
      activeOwners: 1,
    });
    assert.equal(r.percent, 100);
    assert.ok(r.steps.every((step) => step.done));
  });

  it("maps profile steps to editor sections only", () => {
    assert.equal(isEditorStep("media"), true);
    assert.equal(isEditorStep("owner"), false);
    assert.equal(isEditorStep("products"), false);
  });

  it("public query requires verification, the required fields and an approved listing", () => {
    assert.equal(PUBLIC_READY_COMPANY_WHERE.status, "VERIFIED");
    const json = JSON.stringify(PUBLIC_READY_COMPANY_WHERE);
    for (const field of ["tagline", "description", "logoUrl", "city", "phone", "email", "b2bProducts", "localProducts"]) {
      assert.ok(json.includes(`"${field}"`), `missing ${field}`);
    }
  });
});
