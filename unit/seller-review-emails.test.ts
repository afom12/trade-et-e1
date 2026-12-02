import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  companyVerificationDecisionEmail,
  sellerAccountLockedEmail,
  sellerAccountUnlockedEmail,
} from "../lib/email/templates";

describe("seller review emails", () => {
  it("asks for changes without saying the account stopped", () => {
    const email = companyVerificationDecisionEmail({
      companyName: "Acme",
      status: "REJECTED",
      reason: "TIN certificate is blurry.",
      dashboardPath: "/mydashboard/seller/documents",
    });
    assert.equal(email.subject, "Please update your documents for Acme");
    assert.match(email.html, /Your account keeps working/);
    assert.match(email.html, /TIN certificate is blurry\./);
    assert.match(email.html, /\/mydashboard\/seller\/documents/);
    assert.doesNotMatch(email.html, /not approved|unsuccessful/i);
  });

  it("explains a lock with the admin's reason, escaped, and that nothing is deleted", () => {
    const email = sellerAccountLockedEmail({ companyName: "Acme", reason: "<b>Fake</b> license", dashboardPath: "/mydashboard/seller" });
    assert.match(email.subject, /locked/);
    assert.match(email.html, /Nothing has been deleted/);
    assert.match(email.html, /&lt;b&gt;Fake&lt;\/b&gt; license/);
    assert.doesNotMatch(email.html, /<b>Fake<\/b>/);
  });

  it("confirms an unlock", () => {
    const email = sellerAccountUnlockedEmail({ companyName: "Acme", dashboardPath: "/mydashboard/seller" });
    assert.match(email.subject, /active again/);
    assert.match(email.html, /visible to buyers again/);
  });
});
