import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { shouldRedirectAuthenticatedSignIn } from "../lib/sign-in-routing";

describe("sign-in redirect priority", () => {
  it("keeps an authenticated user on the reset form when a token is present", () => {
    assert.equal(
      shouldRedirectAuthenticatedSignIn({
        isAuthenticated: true,
        resetToken: "valid-reset-token",
      }),
      false,
    );
  });

  it("redirects an authenticated user when this is a normal sign-in visit", () => {
    assert.equal(
      shouldRedirectAuthenticatedSignIn({ isAuthenticated: true }),
      true,
    );
  });

  it("does not redirect a signed-out user", () => {
    assert.equal(
      shouldRedirectAuthenticatedSignIn({ isAuthenticated: false }),
      false,
    );
  });
});
