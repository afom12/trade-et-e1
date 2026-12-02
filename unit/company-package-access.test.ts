import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import prisma from "../lib/prisma";
import { getCompanyAccessLevel } from "../lib/company-access";

const originalFindMany = prisma.newPkgSubscription.findMany;
const originalFindFirst = prisma.userSubscription.findFirst;
afterEach(() => {
  prisma.newPkgSubscription.findMany = originalFindMany;
  prisma.userSubscription.findFirst = originalFindFirst;
});

test("approved repeat packages take precedence over legacy access", async () => {
  const future = new Date(Date.now() + 86400000);
  const subscription = { planName: "Repeat", marketplaces: ["LOCAL_B2B"], services: ["POST_PRODUCTS"], maxListings: 1, status: "ACTIVE", startDate: new Date(0), endDate: future };
  prisma.newPkgSubscription.findMany = (async () => [subscription, subscription]) as unknown as typeof originalFindMany;
  prisma.userSubscription.findFirst = (async () => { throw new Error("Legacy must not mask Package Manager access"); }) as unknown as typeof originalFindFirst;
  const access = await getCompanyAccessLevel("company", "LOCAL_B2B");
  assert.equal(access.maxListings, 2);
  assert.equal(access.canPostProducts, true);
});

test("expired and pending packages grant no posting and fallback remains scoped to the track", async () => {
  const subscription = { planName: "Old", marketplaces: ["LOCAL_B2B"], services: ["POST_PRODUCTS"], maxListings: 1, status: "ACTIVE", startDate: new Date(0), endDate: new Date(0) };
  prisma.newPkgSubscription.findMany = (async () => [subscription, { ...subscription, status: "PENDING", endDate: null }]) as unknown as typeof originalFindMany;
  let calls = 0;
  prisma.userSubscription.findFirst = (async (query: { where: { package: { track: string } } }) => {
    calls++;
    assert.equal(query.where.package.track, "LOCAL_B2B");
    return null;
  }) as unknown as typeof originalFindFirst;
  const access = await getCompanyAccessLevel("company", "LOCAL_B2B");
  assert.equal(access.canPostProducts, false);
  assert.equal(access.maxListings, 0);
  assert.equal(calls, 1);
});
