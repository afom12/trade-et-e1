import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getRequestIdentity, rateLimitWindowStart } from "../lib/api-rate-limit";

describe("API rate-limit helpers", () => {
  it("prefers an authenticated user identity", () => {
    const request = new Request("https://example.test", {
      headers: { "x-forwarded-for": "198.51.100.10" },
    });
    assert.equal(getRequestIdentity(request, "user-1"), "user:user-1");
  });

  it("uses the first forwarded client address", () => {
    const request = new Request("https://example.test", {
      headers: { "x-forwarded-for": "198.51.100.10, 10.0.0.2" },
    });
    assert.equal(getRequestIdentity(request), "ip:198.51.100.10");
  });

  it("calculates a stable fixed window", () => {
    const start = rateLimitWindowStart(new Date("2026-07-30T10:07:31.000Z"), 10 * 60 * 1000);
    assert.equal(start.toISOString(), "2026-07-30T10:00:00.000Z");
  });
});
