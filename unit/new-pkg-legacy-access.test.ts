import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { resolveNewPkgTrackAccess } from "../lib/new-pkgcontroller/legacy-access";

const intl = { planName: "International B2B", marketplaces: ["INTERNATIONAL_B2B"], services: ["POST_PRODUCTS", "RFQ_ACCESS"], maxListings: 300, endDate: new Date("2027-04-06T00:00:00.000Z") };
const africa = { planName: "Africa B2B", marketplaces: ["AFRICA_B2B"], services: ["POST_PRODUCTS", "FEATURED_PRODUCTS"], maxListings: 150, endDate: new Date("2026-11-06T00:00:00.000Z") };
const localShop = { planName: "Local Shop", marketplaces: ["LOCAL_SHOP"], services: ["POST_PRODUCTS"], maxListings: 200, endDate: null };

describe("Package Manager access for legacy seller tracks", () => {
  it("unlocks the International track from International, Africa or Global plans", () => {
    const access = resolveNewPkgTrackAccess([intl, africa], "INTERNATIONAL_B2B");
    assert.ok(access);
    assert.equal(access.packageName, "International B2B + 1 more");
    // Paid packages stack: 300 + 150.
    assert.equal(access.maxListings, 450);
    assert.equal(access.expiresAt?.toISOString(), "2027-04-06T00:00:00.000Z");
    assert.ok(access.services.has("POST_PRODUCTS"));
    assert.ok(access.services.has("FEATURED_PRODUCTS"));
  });

  it("shows the longer-lasting package when listing caps tie", () => {
    const global = { ...intl, planName: "global", marketplaces: ["GLOBAL_MARKET"], endDate: new Date("2026-11-06T00:00:00.000Z") };
    const access = resolveNewPkgTrackAccess([global, intl], "INTERNATIONAL_B2B");
    assert.equal(access?.packageName, "International B2B + 1 more");
    assert.equal(access?.expiresAt?.toISOString(), "2027-04-06T00:00:00.000Z");
  });

  it("adds the posts of a package bought again, until each one ends", () => {
    const first = { planName: "ethio123", marketplaces: ["LOCAL_B2B"], services: ["POST_PRODUCTS"], maxListings: 1, endDate: new Date("2026-11-12T00:00:00.000Z") };
    const again = { ...first, endDate: new Date("2026-12-12T00:00:00.000Z") };
    const both = resolveNewPkgTrackAccess([first, again], "LOCAL_B2B");
    assert.equal(both?.maxListings, 2);
    assert.equal(both?.expiresAt?.toISOString(), "2026-12-12T00:00:00.000Z");
    // After the first one ends, only the second one's post counts.
    assert.equal(resolveNewPkgTrackAccess([again], "LOCAL_B2B")?.maxListings, 1);
  });

  it("has no expiry when any covering package has none", () => {
    const local = { planName: "Local B2B", marketplaces: ["LOCAL_B2B"], services: ["POST_PRODUCTS"], maxListings: 5, endDate: new Date("2026-11-12T00:00:00.000Z") };
    assert.equal(resolveNewPkgTrackAccess([local, localShop], "LOCAL_B2B")?.expiresAt, null);
  });

  it("does not let a plan unlock the other track", () => {
    assert.equal(resolveNewPkgTrackAccess([intl], "LOCAL_B2B"), null);
    assert.equal(resolveNewPkgTrackAccess([localShop], "INTERNATIONAL_B2B"), null);
  });

  it("unlocks the Local track from Local B2B or Local Shop plans", () => {
    const access = resolveNewPkgTrackAccess([localShop], "LOCAL_B2B");
    assert.equal(access?.maxListings, 200);
    assert.equal(access?.expiresAt, null);
  });

  it("matches any seller marketplace when no track is given", () => {
    assert.equal(resolveNewPkgTrackAccess([localShop])?.packageName, "Local Shop");
    assert.equal(resolveNewPkgTrackAccess([]), null);
  });
});
