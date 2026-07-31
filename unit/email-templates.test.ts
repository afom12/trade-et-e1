import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  escapeEmailHtml,
  packageAccessRemovedEmail,
  safeEmailSubject,
  sellerNewLeadEmail,
} from "../lib/email/templates";

describe("transactional email safety", () => {
  it("escapes user-controlled HTML", () => {
    assert.equal(
      escapeEmailHtml(`<img src=x onerror="alert('x')">`),
      "&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;"
    );
  });

  it("removes line breaks from dynamic subjects", () => {
    assert.equal(safeEmailSubject("Normal\r\nBcc: attacker@example.test"), "Normal Bcc: attacker@example.test");
  });

  it("escapes lead values in generated email markup", () => {
    const email = sellerNewLeadEmail({
      companyName: "Supplier",
      dashboardPath: "/mydashboard",
      buyerName: "<script>alert(1)</script>",
      buyerPhone: "+251900000000",
      itemRequested: "Coffee",
      requestedAmount: "10 bags",
    });

    assert.doesNotMatch(email.html, /<script>/);
    assert.match(email.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  });

  it("clearly marks removed subscription access as inactive", () => {
    const email = packageAccessRemovedEmail({
      userName: "<Buyer>",
      packageName: "Sourcing Growth",
    });

    assert.match(email.subject, /inactive/i);
    assert.match(email.html, /INACTIVE/);
    assert.match(email.html, /Access/);
    assert.doesNotMatch(email.html, /<Buyer>/);
  });
});
