import test from "node:test";
import assert from "node:assert/strict";
import { normalizeOrigin, resolveTrustedOrigins } from "../lib/trusted-origins";

test("trusted origins", async (t) => {
  await t.test("production: built-in domains plus the app's own address, no localhost", () => {
    const origins = resolveTrustedOrigins({ NODE_ENV: "production", NEXT_BASE_URL: "https://tradeet-dev.vercel.app/" });
    assert.deepEqual(origins, ["https://tradethiopia.com", "https://www.tradethiopia.com", "https://tradeet-dev.vercel.app"]);
  });

  await t.test("development also trusts local dev servers", () => {
    const origins = resolveTrustedOrigins({ NODE_ENV: "development" });
    assert.ok(origins.includes("http://localhost:3000"));
    assert.ok(origins.includes("http://127.0.0.1:3001"));
  });

  await t.test("TRUSTED_ORIGINS adds entries separated by commas, spaces or new lines, normalized and de-duplicated", () => {
    const origins = resolveTrustedOrigins({
      NODE_ENV: "production",
      TRUSTED_ORIGINS: "https://a.example.com, https://B.example.com:8443/\nhttps://a.example.com  https://tradethiopia.com",
    });
    assert.deepEqual(origins, [
      "https://tradethiopia.com",
      "https://www.tradethiopia.com",
      "https://a.example.com",
      "https://b.example.com:8443",
    ]);
  });

  await t.test("unsafe or malformed entries are ignored with a warning, never trusted", () => {
    const warnings: string[] = [];
    const origins = resolveTrustedOrigins(
      { NODE_ENV: "production", TRUSTED_ORIGINS: "*, https://*.vercel.app, http://evil.example.com, ftp://x.example.com, https://ok.example.com/path, not-a-url, https://user:pw@x.example.com" },
      message => warnings.push(message),
    );
    assert.deepEqual(origins, ["https://tradethiopia.com", "https://www.tradethiopia.com"]);
    assert.equal(warnings.length, 7);
  });

  await t.test("plain http is accepted only for localhost", () => {
    assert.deepEqual(normalizeOrigin("http://localhost:4000"), { origin: "http://localhost:4000" });
    assert.ok("error" in normalizeOrigin("http://tradethiopia.com"));
  });
});
