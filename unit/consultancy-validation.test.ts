import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  consultancyApplicationSchema,
  APPLICANT_TYPES,
  NEED_DESCRIPTIONS,
  PREFERRED_MODES,
  BUSINESS_SECTORS,
} from "../lib/validation/consultancy";
import {
  consultancyAdminNotificationEmail,
  consultancyApplicantConfirmationEmail,
} from "../lib/email/templates";

describe("consultancy validation schema", () => {
  const validPayload = {
    fullName: "Abebe Bikila",
    companyOrg: "Horn Trade PLC",
    phone: "+251911223344",
    email: "abebe@example.com",
    countryCity: "Addis Ababa, Ethiopia",
    applicantType: "Exporter",
    serviceInterested: "Export Market Entry & Readiness",
    needDescription: "Looking for buyers / suppliers",
    businessDetails: "We produce specialty grade washed coffee looking for direct buyers.",
    investmentSize: "$100k - $500k",
    timeline: "1-3 months",
    preferredMode: "Online (Google Meet / Zoom)",
    disclaimerAccepted: true,
  };

  it("accepts a fully valid payload", () => {
    const result = consultancyApplicationSchema.safeParse(validPayload);
    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.fullName, "Abebe Bikila");
      assert.equal(result.data.disclaimerAccepted, true);
    }
  });

  it("accepts international phone numbers", () => {
    const result = consultancyApplicationSchema.safeParse({
      ...validPayload,
      phone: "+1 (555) 234-5678",
    });
    assert.equal(result.success, true);
  });

  it("rejects invalid phone numbers", () => {
    const result = consultancyApplicationSchema.safeParse({
      ...validPayload,
      phone: "invalid-phone",
    });
    assert.equal(result.success, false);
  });

  it("rejects invalid email addresses", () => {
    const result = consultancyApplicationSchema.safeParse({
      ...validPayload,
      email: "not-an-email",
    });
    assert.equal(result.success, false);
  });

  it("requires disclaimerAccepted to be true", () => {
    const result = consultancyApplicationSchema.safeParse({
      ...validPayload,
      disclaimerAccepted: false,
    });
    assert.equal(result.success, false);
  });

  it("requires businessDetails to have at least 10 characters", () => {
    const result = consultancyApplicationSchema.safeParse({
      ...validPayload,
      businessDetails: "Too short",
    });
    assert.equal(result.success, false);
  });

  it("validates APPLICANT_TYPES, NEED_DESCRIPTIONS, PREFERRED_MODES, and BUSINESS_SECTORS non-empty", () => {
    assert.ok(APPLICANT_TYPES.length >= 8);
    assert.ok(NEED_DESCRIPTIONS.length >= 6);
    assert.ok(PREFERRED_MODES.length >= 3);
    assert.ok(BUSINESS_SECTORS.length >= 8);
  });
});

describe("consultancy email templates", () => {
  it("escapes user input in admin notification email", () => {
    const email = consultancyAdminNotificationEmail({
      applicationId: "consultancy-test-reference",
      fullName: "<script>alert('xss')</script>",
      companyOrg: "<b>Acme Corp</b>",
      phone: "+251911223344",
      email: "test@example.com",
      countryCity: "Addis Ababa",
      applicantType: "Investor",
      serviceInterested: "Investment Feasibility",
      needDescription: "Looking for suppliers",
      businessDetails: "Some details <img src=x onerror=alert(1)>",
      investmentSize: "$50k+",
      timeline: "Immediately",
      preferredMode: "In-Person",
      submittedAt: new Date().toISOString(),
      disclaimerAccepted: true,
    });

    assert.doesNotMatch(email.html, /<script>/);
    assert.match(email.html, /&lt;script&gt;alert\(&#39;xss&#39;\)&lt;\/script&gt;/);
    assert.doesNotMatch(email.html, /<img src=x/);
    assert.match(email.html, /consultancy-test-reference/);
    assert.match(email.html, /Disclaimer Accepted/);
  });

  it("renders applicant confirmation email with safe subject and name", () => {
    const email = consultancyApplicantConfirmationEmail({
      fullName: "Dawit Wolde",
      serviceInterested: "Import Advisory",
    });

    assert.match(email.subject, /TradeEthiopia Consultancy/);
    assert.match(email.html, /Dawit Wolde/);
    assert.match(email.html, /Import Advisory/);
  });
});
