import assert from "node:assert/strict";
import test from "node:test";
import { parseRenewPlanId, pickRenewablePackage } from "../lib/seller-package-renewal";

const row = (planId: string, effectiveStatus: string, marketplaces = ["LOCAL_B2B"], price: number | string = 1500) => ({
  planId, planName: `Plan ${planId}`, marketplaces, effectiveStatus, price,
});

test("renews the newest expired paid package of the marketplace", () => {
  const picked = pickRenewablePackage(
    [row("other", "EXPIRED", ["INTERNATIONAL_B2B"]), row("latest", "EXPIRED"), row("older", "EXPIRED")],
    "LOCAL_B2B",
  );
  assert.deepEqual(picked, { planId: "latest", planName: "Plan latest", status: "EXPIRED" });
});

test("an open payment comes before an expired package", () => {
  assert.equal(pickRenewablePackage([row("old", "EXPIRED"), row("open", "PENDING")], "LOCAL_B2B")?.status, "PENDING");
});

test("free, cancelled and replaced packages are not renewed", () => {
  assert.equal(
    pickRenewablePackage([row("free", "EXPIRED", ["LOCAL_B2B"], "0"), row("x", "CANCELLED"), row("y", "REPLACED")], "LOCAL_B2B"),
    null,
  );
});

test("only well-formed plan ids are read from the URL", () => {
  assert.equal(parseRenewPlanId("cm9abc_DEF-123"), "cm9abc_DEF-123");
  assert.equal(parseRenewPlanId("../x"), null);
  assert.equal(parseRenewPlanId(undefined), null);
});
