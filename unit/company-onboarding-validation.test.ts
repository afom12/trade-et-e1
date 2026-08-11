import assert from "node:assert/strict";
import test from "node:test";
import { companyOnboardingInputSchema } from "../lib/validation/company-onboarding";

const validInput = {
  businessTrack: "international_b2b",
  legalName: "  Example Trading PLC  ",
  displayName: "  Example Trading  ",
  registrationNo: "  ",
  tinNumber: "",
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
  assert.equal(result.tinNumber, undefined);
  assert.equal(result.countryCode, "ET");
  assert.equal(result.email, "owner@example.com");
  assert.equal(result.addressLine2, undefined);
});

test("rejects whitespace-only required company information", () => {
  const result = companyOnboardingInputSchema.safeParse({ ...validInput, legalName: "   " });
  assert.equal(result.success, false);
});
