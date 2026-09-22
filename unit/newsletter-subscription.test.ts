import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { newsletterSubscriptionSchema } from "../lib/validation/newsletter";
import { newsletterSubscriptionConfirmationEmail } from "../lib/email/templates";

describe("newsletter subscription validation", () => {
  it("accepts a valid standard email address", () => {
    const res = newsletterSubscriptionSchema.safeParse({ email: "trader@ethiopia.com" });
    assert.equal(res.success, true);
    if (res.success) {
      assert.equal(res.data.email, "trader@ethiopia.com");
    }
  });

  it("trims and lowercases input emails", () => {
    const res = newsletterSubscriptionSchema.safeParse({ email: "   Buyer.Test@Company.Org  " });
    assert.equal(res.success, true);
    if (res.success) {
      assert.equal(res.data.email, "buyer.test@company.org");
    }
  });

  it("rejects malformed email addresses", () => {
    const invalidInputs = ["not-an-email", "@no-user.com", "missing-domain@", "", "   "];
    for (const email of invalidInputs) {
      const res = newsletterSubscriptionSchema.safeParse({ email });
      assert.equal(res.success, false, `Expected ${email} to be rejected`);
    }
  });
});

describe("newsletter email confirmation template", () => {
  it("creates a confirmation email marking user status as subscribed", () => {
    const template = newsletterSubscriptionConfirmationEmail({ email: "subscriber@tradethiopia.com" });
    assert.match(template.subject, /Subscribed/i);
    assert.match(template.subject, /TradeEthiopia Market Intelligence/i);
    assert.match(template.html, /subscriber@tradethiopia\.com/);
    assert.match(template.html, /Subscribed/);
    assert.match(template.html, /Market Intelligence/);
  });

  it("escapes user-controlled email content in the markup", () => {
    const template = newsletterSubscriptionConfirmationEmail({
      email: `<script>alert('hack')</script>@test.com`,
    });
    assert.doesNotMatch(template.html, /<script>/);
    assert.match(template.html, /&lt;script&gt;/);
  });
});
