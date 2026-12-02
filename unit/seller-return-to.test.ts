import test from "node:test";
import assert from "node:assert/strict";
import { packagesHrefFrom, returnToLabel, safeReturnTo } from "../lib/seller-return-to";

test("seller return-to after buying a package", async (t) => {
  await t.test("accepts in-app pages the seller came from", () => {
    assert.equal(
      safeReturnTo("/mydashboard/seller/post-product?companyId=c1&tab=africa"),
      "/mydashboard/seller/post-product?companyId=c1&tab=africa",
    );
    assert.equal(safeReturnTo("/mydashboard/seller/leads-inbox?tab=local#top"), "/mydashboard/seller/leads-inbox?tab=local");
    assert.equal(safeReturnTo("/marketplace/b2b/products"), "/marketplace/b2b/products");
  });

  await t.test("never sends the seller to another site or back into Packages", () => {
    for (const value of [
      "https://evil.example/mydashboard/",
      "//evil.example/mydashboard/",
      "/\\evil.example",
      "javascript:alert(1)",
      "/mydashboard/seller/x\r\nSet-Cookie: a=b",
      "/mydashboard/seller/packages?companyId=c1",
      "/packages",
      "/admin/settings",
      "",
      null,
      undefined,
      "/mydashboard/" + "a".repeat(400),
    ]) {
      assert.equal(safeReturnTo(value), null, String(value));
    }
  });

  await t.test("names the destination for the Back and Continue buttons", () => {
    assert.equal(returnToLabel("/mydashboard/seller/post-product?tab=africa"), "Post a product");
    assert.equal(returnToLabel("/mydashboard/seller/listings?marketplace=LOCAL_B2B"), "My listings");
    assert.equal(returnToLabel("/mydashboard/seller/leads-inbox"), "Leads inbox");
    assert.equal(returnToLabel("/mydashboard/seller"), "your dashboard");
    assert.equal(returnToLabel("/marketplace/local"), "the marketplace");
  });

  await t.test("builds a Packages link that opens the marketplace and remembers the page", () => {
    const href = packagesHrefFrom("c1", "/mydashboard/seller/post-product?companyId=c1&tab=africa", { marketplace: "AFRICA_B2B" });
    const url = new URL(href, "https://trade.example");
    assert.equal(url.pathname, "/mydashboard/seller/packages");
    assert.equal(url.searchParams.get("companyId"), "c1");
    assert.equal(url.searchParams.get("marketplace"), "AFRICA_B2B");
    assert.equal(url.searchParams.get("returnTo"), "/mydashboard/seller/post-product?companyId=c1&tab=africa");
    // An unsafe origin is simply left out.
    assert.equal(new URL(packagesHrefFrom("c1", "https://evil.example"), "https://trade.example").searchParams.has("returnTo"), false);
  });
});
