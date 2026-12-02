import assert from "node:assert/strict";
import test from "node:test";
import { companyOnboardingInputSchema } from "../lib/validation/company-onboarding";

const validInput = {
  businessTrack: "international_b2b",
  onboardingMode: "global",
  selectedMarkets: ["international_b2b"],
  legalName: "  Example Trading PLC  ",
  displayName: "  Example Trading  ",
  registrationNo: "  ",
  tinNumber: "  0012345678 ",
  countryCode: "et",
  region: "  Addis Ababa ",
  city: " Addis Ababa ",
  addressLine1: "  Bole Road  ",
  addressLine2: " ",
  phone: " +251911000000 ",
  email: "  OWNER@EXAMPLE.COM ",
  website: "",
  submitForVerification: true,
  applyTrustBadge: false,
} as const;

test("normalizes company onboarding data before persistence", () => {
  const result = companyOnboardingInputSchema.parse(validInput);
  assert.equal(result.legalName, "Example Trading PLC");
  assert.equal(result.registrationNo, undefined);
  assert.equal(result.tinNumber, "0012345678");
  assert.equal(result.countryCode, "ET");
  assert.equal(result.email, "owner@example.com");
  assert.equal(result.addressLine2, undefined);
});

test("rejects whitespace-only required company information", () => {
  const result = companyOnboardingInputSchema.safeParse({ ...validInput, legalName: "   " });
  assert.equal(result.success, false);
});

test("requires a TIN number", () => {
  for (const tinNumber of [undefined, "", "   "]) {
    const result = companyOnboardingInputSchema.safeParse({ ...validInput, tinNumber });
    assert.equal(result.success, false);
    assert.equal(result.error!.issues[0].message, "TIN number is required.");
  }
});

test("rejects a client-supplied mode or track that does not match selected marketplaces", () => {
  assert.equal(companyOnboardingInputSchema.safeParse({ ...validInput, onboardingMode: "local" }).success, false);
  assert.equal(companyOnboardingInputSchema.safeParse({ ...validInput, businessTrack: "local_ecommerce" }).success, false);
});

test("rejects duplicate marketplace selections", () => {
  assert.equal(companyOnboardingInputSchema.safeParse({ ...validInput, selectedMarkets: ["international_b2b", "international_b2b"] }).success, false);
});
