import test from "node:test";
import assert from "node:assert/strict";
import { getPostingAccessFor } from "../lib/marketplace-posting-access";

const DAY = 86_400_000;
const now = new Date("2026-10-24T12:00:00Z");

type Row = {
  id: string;
  status: string;
  startDate: Date | null;
  endDate: Date | null;
  marketplaces: string[];
  services: string[];
  maxListings: number;
  replacesSubscriptionIds: string[];
};

/** Fake client: live subscriptions, replaced history, and the usage window it was asked about. */
function fakeClient(live: Row[], history: Row[] = []) {
  const asked: Date[] = [];
  const all = [...live, ...history];
  const client = {
    newPkgSubscription: {
      findMany: async ({ where }: { where: { id?: { in: string[] } } }) =>
        where.id ? all.filter(row => where.id!.in.includes(row.id)) : live,
    },
    userSubscription: { findMany: async () => [] },
    sellerPostUsage: {
      count: async ({ where }: { where: { createdAt: { gte: Date } } }) => { asked.push(where.createdAt.gte); return 1; },
    },
  };
  return { client: client as unknown as Parameters<typeof getPostingAccessFor>[3], asked };
}

const pkg = (id: string, startDaysAgo: number, maxListings: number, replaces: string[] = [], status = "ACTIVE"): Row => ({
  id,
  status,
  startDate: new Date(now.getTime() - startDaysAgo * DAY),
  endDate: new Date(now.getTime() + 20 * DAY),
  marketplaces: ["LOCAL_B2B"],
  services: ["POST_PRODUCTS"],
  maxListings,
  replacesSubscriptionIds: replaces,
});

test("posting allowance term start", async (t) => {
  await t.test("a package counts posts from its own start", async () => {
    const { client, asked } = fakeClient([pkg("a", 10, 5)]);
    const access = await getPostingAccessFor("company-1", "LOCAL_B2B", now, client);
    assert.equal(asked[0].getTime(), now.getTime() - 10 * DAY);
    assert.equal(access.maxListings, 5);
  });

  await t.test("an upgrade continues the replaced package's term, so earlier posts still count", async () => {
    const { client, asked } = fakeClient([pkg("up", 1, 10, ["old"])], [pkg("old", 12, 5, [], "REPLACED")]);
    await getPostingAccessFor("company-1", "LOCAL_B2B", now, client);
    assert.equal(asked[0].getTime(), now.getTime() - 12 * DAY);
  });

  await t.test("a chain of upgrades goes back to the first package", async () => {
    const { client, asked } = fakeClient(
      [pkg("up2", 1, 20, ["up1"])],
      [pkg("up1", 5, 10, ["first"], "REPLACED"), pkg("first", 25, 5, [], "REPLACED")],
    );
    await getPostingAccessFor("company-1", "LOCAL_B2B", now, client);
    assert.equal(asked[0].getTime(), now.getTime() - 25 * DAY);
  });
});
