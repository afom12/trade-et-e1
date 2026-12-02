import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

// Customer-facing UI must not promise services the platform does not run
// (there is no escrow backend) or show invented activity and size numbers.
const ROOTS = ["app/(main)", "app/(auth)", "app/(userDashboard)", "features", "components"];

const BANNED: { pattern: RegExp; why: string }[] = [
  { pattern: /escrow protect|held in escrow|escrow locked|escrow settlement|escrow safeguard|secure escrow|100% (payment )?escrow|escrow trade assurance/i, why: "no escrow service exists" },
  { pattern: /DEMO_TRADE_THREADS|Load Sample Trade Threads/, why: "fake conversations in a real inbox" },
  { pattern: /Ethiopian Chamber Certified/, why: "unsupported certification claim" },
  { pattern: /VERIFIED_SUPPLIERS_DATABASE|Scanning [0-9,]+\+ Verified/, why: "fake supplier matching" },
  { pattern: /Live Trade Activity|Online Traders Now/, why: "hardcoded numbers shown as live activity" },
  { pattern: /logo\.clearbit\.com/, why: "third-party brand logos presented as partners" },
  { pattern: /[0-9]{1,3},[0-9]{3}\+ (Verified|Active|Users|Sellers|Buyers|Listings)|"[0-9]+[KM]\+"/, why: "invented platform-size number" },
  { pattern: /from 200\+ countries|across 200\+ countries/i, why: "invented reach claim" },
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(name) ? [full] : [];
  });
}

describe("customer-facing trust claims", () => {
  const files = ROOTS.flatMap((root) => sourceFiles(root));

  it("scans the customer-facing source tree", () => {
    assert.ok(files.length > 100, `expected the UI source tree, found ${files.length} files`);
  });

  for (const { pattern, why } of BANNED) {
    it(`has no ${why}`, () => {
      const hits = files.flatMap((file) =>
        readFileSync(file, "utf8")
          .split("\n")
          .flatMap((line, i) => (pattern.test(line) ? [`${file}:${i + 1}: ${line.trim().slice(0, 120)}`] : [])),
      );
      assert.deepEqual(hits, []);
    });
  }
});
