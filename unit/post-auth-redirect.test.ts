import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { resolvePostAuthRedirect } from "../lib/post-auth-redirect";

describe("post-auth redirect resolver", () => {
  it("uses the dashboard resolver when no meaningful callback is supplied", () => {
    assert.equal(resolvePostAuthRedirect(undefined), "/mydashboard");
    assert.equal(resolvePostAuthRedirect("/"), "/mydashboard");
    assert.equal(resolvePostAuthRedirect(["/dashboard"]), "/mydashboard");
  });

  it("preserves safe same-origin application paths", () => {
    assert.equal(
      resolvePostAuthRedirect("/marketplace/local/product/123?from=saved"),
      "/marketplace/local/product/123?from=saved",
    );
  });

  it("rejects external and protocol-relative callback values", () => {
    assert.equal(resolvePostAuthRedirect("https://example.com"), "/mydashboard");
    assert.equal(resolvePostAuthRedirect("//example.com"), "/mydashboard");
    assert.equal(resolvePostAuthRedirect("javascript:alert(1)"), "/mydashboard");
  });

  it("does not redirect an authenticated user back into an auth screen", () => {
    assert.equal(resolvePostAuthRedirect("/sign-in"), "/mydashboard");
    assert.equal(resolvePostAuthRedirect("/sign-in?callbackUrl=/sign-in"), "/mydashboard");
    assert.equal(resolvePostAuthRedirect("/admin/login"), "/mydashboard");
  });
});
