import test from "node:test";
import assert from "node:assert/strict";
import { getPostingAccessFor, isTrialActive } from "../lib/marketplace-posting-access";
import { postingBlock } from "../lib/marketplace-allowance";
import {
  DEFAULT_TRIAL_DAYS as TRIAL_DAYS,
  DEFAULT_TRIAL_POSTS as TRIAL_POSTS,
  DEFAULT_TRIAL_SETTINGS,
  enabledTrialMarketplaces,
  normalizeTrialSettings,
  trialEndsAt,
  trialLengthLabel,
  trialState,
  type TrialSettings,
} from "../lib/seller-trial";
import { isTrialStream, marketplacesForStreams, trialCardSummary, trialRuleForStream } from "../lib/seller-onboarding-trial";

const DAY = 86_400_000;
const now = new Date("2026-11-10T12:00:00Z");

type Client = Parameters<typeof getPostingAccessFor>[3];

/** Fake client: company creation date, package history, an optional live package and used posts. */
function fakeClient(opts: {
  createdDaysAgo: number;
  hadPackageOn?: string[];
  livePackageOn?: string[];
  usedSince?: Date[];
  /** Legacy package tracks the company had (pre Package Manager). */
  legacyTracks?: string[];
}): Client {
  const createdAt = new Date(now.getTime() - opts.createdDaysAgo * DAY);
  const live = (opts.livePackageOn ?? []).map((marketplace) => ({
    status: "ACTIVE",
    startDate: new Date(now.getTime() - DAY),
    endDate: new Date(now.getTime() + 30 * DAY),
    marketplaces: [marketplace],
    services: ["POST_PRODUCTS"],
    maxListings: 5,
    replacesSubscriptionIds: [],
  }));
  const client = {
    company: { findUnique: async () => ({ createdAt }) },
    newPkgSubscription: {
      findMany: async () => live,
      findFirst: async ({ where }: { where: { marketplaces: { has: string } } }) =>
        (opts.hadPackageOn ?? []).includes(where.marketplaces.has) ? { id: "old" } : null,
    },
    userSubscription: {
      findMany: async () => [],
      findFirst: async ({ where }: { where: { package: { track: { in: string[] } } } }) =>
        where.package.track.in.some((track) => (opts.legacyTracks ?? []).includes(track)) ? { id: "legacy" } : null,
    },
    sellerPostUsage: {
      count: async ({ where }: { where: { createdAt: { gte: Date } } }) =>
        (opts.usedSince ?? []).filter((at) => at >= where.createdAt.gte).length,
    },
  };
  return client as unknown as Client;
}

const intl = (client: Client) => getPostingAccessFor("company-1", "INTERNATIONAL_B2B", now, client);

test("free trial for new sellers", async (t) => {
  await t.test("by default covers International B2B, Africa, Local B2B and Local Market: 5 posts over 1 year", () => {
    assert.deepEqual([...enabledTrialMarketplaces()].sort(), ["AFRICA_B2B", "INTERNATIONAL_B2B", "LOCAL_B2B", "LOCAL_SHOP"]);
    assert.equal(DEFAULT_TRIAL_SETTINGS.GLOBAL_MARKET.enabled, false);
    assert.equal(TRIAL_POSTS, 5);
    assert.equal(TRIAL_DAYS, 365);
    assert.equal(trialLengthLabel(TRIAL_DAYS), "1 year");
  });

  await t.test("the trial length reads naturally in seller-facing text", () => {
    assert.equal(trialLengthLabel(365), "1 year");
    assert.equal(trialLengthLabel(730), "2 years");
    assert.equal(trialLengthLabel(7), "7 days");
    assert.equal(trialLengthLabel(1), "1 day");
  });

  await t.test("a company created 300 days ago still has its free post", async () => {
    const access = await intl(fakeClient({ createdDaysAgo: 300 }));
    assert.equal(access.trial?.status, "ACTIVE");
    assert.equal(access.canPost, true);
  });

  await t.test("a company created 2 days ago can make 5 free posts, no payment needed", async () => {
    const access = await intl(fakeClient({ createdDaysAgo: 2 }));
    assert.equal(access.trial?.status, "ACTIVE");
    assert.equal(access.canPost, true);
    assert.equal(access.remaining, 5);
    assert.equal(postingBlock("INTERNATIONAL_B2B", access), null);
  });

  await t.test("the year starts at seller account creation", async () => {
    const access = await intl(fakeClient({ createdDaysAgo: 2 }));
    const createdAt = now.getTime() - 2 * DAY;
    assert.equal(access.trial?.startedAt.getTime(), createdAt);
    assert.equal(access.trial?.endsAt.getTime(), createdAt + TRIAL_DAYS * DAY);
    assert.equal(access.expiresAt?.getTime(), createdAt + TRIAL_DAYS * DAY);
  });

  await t.test("after 4 trial posts, 1 is left and posting still works", async () => {
    const postedAt = new Date(now.getTime() - DAY);
    const access = await intl(fakeClient({ createdDaysAgo: 2, usedSince: Array(4).fill(postedAt) }));
    assert.equal(access.remaining, 1);
    assert.equal(access.canPost, true);
    assert.equal(postingBlock("INTERNATIONAL_B2B", access), null);
  });

  await t.test("after all 5 trial posts, posting is blocked with a buy-a-package message", async () => {
    const postedAt = new Date(now.getTime() - DAY);
    const access = await intl(fakeClient({ createdDaysAgo: 2, usedSince: Array(5).fill(postedAt) }));
    assert.equal(access.remaining, 0);
    const blocked = postingBlock("INTERNATIONAL_B2B", access);
    assert.equal(blocked?.code, "PACKAGE_REQUIRED");
    assert.match(blocked!.message, /used your free International B2B trial posts/);
    assert.match(blocked!.message, /posts stay on the marketplace/);
  });

  await t.test("after 1 year the trial is gone, even if never used", async () => {
    const access = await intl(fakeClient({ createdDaysAgo: TRIAL_DAYS + 1 }));
    assert.equal(access.trial?.status, "ENDED");
    assert.equal(access.canPost, false);
    const blocked = postingBlock("INTERNATIONAL_B2B", access);
    assert.equal(blocked?.code, "PACKAGE_REQUIRED");
    assert.match(blocked!.message, /trial has ended/);
  });

  await t.test("Africa has its own separate trial", async () => {
    const usedOnInternational = new Date(now.getTime() - DAY);
    const client = fakeClient({ createdDaysAgo: 2 });
    const africa = await getPostingAccessFor("company-1", "AFRICA_B2B", now, client);
    assert.equal(africa.trial?.status, "ACTIVE");
    assert.equal(africa.remaining, 5);
    // A used International trial does not use up Africa (usage is counted per marketplace).
    const intlUsed = await intl(fakeClient({ createdDaysAgo: 2, usedSince: Array(5).fill(usedOnInternational) }));
    assert.equal(intlUsed.remaining, 0);
    assert.match(postingBlock("AFRICA_B2B", { ...africa, canPost: false })!.message, /Africa Regional/);
  });

  await t.test("no trial on a marketplace the company already had a package for", async () => {
    const client = fakeClient({ createdDaysAgo: 2, hadPackageOn: ["INTERNATIONAL_B2B"] });
    const international = await intl(client);
    const africa = await getPostingAccessFor("company-1", "AFRICA_B2B", now, client);
    assert.equal(international.trial, null);
    assert.equal(international.canPost, false);
    assert.match(postingBlock("INTERNATIONAL_B2B", international)!.message, /package is required/);
    assert.equal(africa.trial?.status, "ACTIVE");
  });

  await t.test("a live package takes over: no trial, the package's own limit applies", async () => {
    const access = await intl(fakeClient({ createdDaysAgo: 2, livePackageOn: ["INTERNATIONAL_B2B"] }));
    assert.equal(access.trial, null);
    assert.equal(access.maxListings, 5);
  });

  await t.test("Local B2B and Local Market each get their own 5-post trial", async () => {
    const client = fakeClient({ createdDaysAgo: 1 });
    for (const marketplace of ["LOCAL_B2B", "LOCAL_SHOP"] as const) {
      const access = await getPostingAccessFor("company-1", marketplace, now, client);
      assert.equal(access.trial?.status, "ACTIVE", marketplace);
      assert.equal(access.canPost, true, marketplace);
      assert.equal(access.remaining, 5, marketplace);
    }
    const used = await getPostingAccessFor("company-1", "LOCAL_SHOP", now, fakeClient({ createdDaysAgo: 1, usedSince: Array(5).fill(now) }));
    assert.match(postingBlock("LOCAL_SHOP", used)!.message, /used your free Local Market trial posts/);
  });

  await t.test("no trial on Global Market", async () => {
    const access = await getPostingAccessFor("company-1", "GLOBAL_MARKET", now, fakeClient({ createdDaysAgo: 1 }));
    assert.equal(access.trial, null);
    assert.equal(access.canPost, false);
  });

  await t.test("no Local B2B trial for a company that had a legacy Local B2B or All Access package", async () => {
    for (const legacyTracks of [["LOCAL_B2B"], ["ALL_ACCESS"]]) {
      const access = await getPostingAccessFor("company-1", "LOCAL_B2B", now, fakeClient({ createdDaysAgo: 1, legacyTracks }));
      assert.equal(access.trial, null, legacyTracks[0]);
    }
  });

  await t.test("the trial post can be edited only while the trial runs", async () => {
    assert.equal(await isTrialActive("company-1", "INTERNATIONAL_B2B", now, fakeClient({ createdDaysAgo: 2 })), true);
    assert.equal(await isTrialActive("company-1", "INTERNATIONAL_B2B", now, fakeClient({ createdDaysAgo: TRIAL_DAYS + 2 })), false);
    assert.equal(await isTrialActive("company-1", "LOCAL_B2B", now, fakeClient({ createdDaysAgo: 2 })), true);
    assert.equal(await isTrialActive("company-1", "GLOBAL_MARKET", now, fakeClient({ createdDaysAgo: 2 })), false);
  });

  await t.test("trialState: ACTIVE until the year ends, ENDED from then, none when not eligible", () => {
    const created = new Date(now.getTime() - DAY);
    const rule = DEFAULT_TRIAL_SETTINGS.INTERNATIONAL_B2B;
    assert.equal(trialState(created, true, now, rule)?.status, "ACTIVE");
    assert.equal(trialState(created, true, trialEndsAt(created, rule.days), rule)?.status, "ENDED");
    assert.equal(trialState(created, false, now, rule), null);
    assert.equal(trialState(created, true, now, { ...rule, enabled: false }), null);
  });
});

/** Settings with one marketplace changed. */
const withRule = (marketplace: keyof TrialSettings, rule: Partial<TrialSettings[keyof TrialSettings]>): TrialSettings => ({
  ...DEFAULT_TRIAL_SETTINGS,
  [marketplace]: { ...DEFAULT_TRIAL_SETTINGS[marketplace], ...rule },
});

test("admin-managed trial settings", async (t) => {
  await t.test("custom length and posts apply to the marketplace", async () => {
    const settings = withRule("LOCAL_SHOP", { days: 30, posts: 2 });
    const access = await getPostingAccessFor("company-1", "LOCAL_SHOP", now, fakeClient({ createdDaysAgo: 10 }), settings);
    assert.equal(access.trial?.status, "ACTIVE");
    assert.equal(access.maxListings, 2);
    assert.equal(access.trial?.endsAt.getTime(), now.getTime() - 10 * DAY + 30 * DAY);
    // Other marketplaces keep their own settings.
    const intlAccess = await getPostingAccessFor("company-1", "INTERNATIONAL_B2B", now, fakeClient({ createdDaysAgo: 10 }), settings);
    assert.equal(intlAccess.maxListings, 5);
  });

  await t.test("changes reach sellers already in their trial: shortening ends it", async () => {
    const shortened = withRule("LOCAL_B2B", { days: 30 });
    const access = await getPostingAccessFor("company-1", "LOCAL_B2B", now, fakeClient({ createdDaysAgo: 60 }), shortened);
    assert.equal(access.trial?.status, "ENDED");
    assert.equal(access.canPost, false);
    assert.match(postingBlock("LOCAL_B2B", access)!.message, /trial has ended/);
  });

  await t.test("fewer posts than already used blocks posting with the trial message", async () => {
    const fewer = withRule("LOCAL_SHOP", { posts: 2 });
    const used = Array(3).fill(new Date(now.getTime() - DAY));
    const access = await getPostingAccessFor("company-1", "LOCAL_SHOP", now, fakeClient({ createdDaysAgo: 5, usedSince: used }), fewer);
    assert.equal(access.remaining, 0);
    assert.match(postingBlock("LOCAL_SHOP", access)!.message, /used your free Local Market trial posts/);
  });

  await t.test("a trial switched off gives nothing", async () => {
    const off = withRule("AFRICA_B2B", { enabled: false });
    const access = await getPostingAccessFor("company-1", "AFRICA_B2B", now, fakeClient({ createdDaysAgo: 1 }), off);
    assert.equal(access.trial, null);
    assert.equal(access.canPost, false);
    assert.equal(await isTrialActive("company-1", "AFRICA_B2B", now, fakeClient({ createdDaysAgo: 1 }), off), false);
  });

  await t.test("an admin can turn on a Global Market trial", async () => {
    const on = withRule("GLOBAL_MARKET", { enabled: true, posts: 3 });
    const access = await getPostingAccessFor("company-1", "GLOBAL_MARKET", now, fakeClient({ createdDaysAgo: 1 }), on);
    assert.equal(access.trial?.status, "ACTIVE");
    assert.equal(access.maxListings, 3);
    // Global has no legacy track: only an old All Access package rules it out.
    const hadAllAccess = await getPostingAccessFor("company-1", "GLOBAL_MARKET", now, fakeClient({ createdDaysAgo: 1, legacyTracks: ["ALL_ACCESS"] }), on);
    assert.equal(hadAllAccess.trial, null);
  });

  await t.test("saved rows override the defaults; invalid or unknown rows are ignored", () => {
    const settings = normalizeTrialSettings([
      { marketplace: "LOCAL_SHOP", enabled: false, days: 30, posts: 2 },
      { marketplace: "AFRICA_B2B", enabled: true, days: 0, posts: 5 },
      { marketplace: "AFRICA_B2B_TYPO", enabled: true, days: 30, posts: 5 },
      { marketplace: "GLOBAL_MARKET", enabled: true, days: 90, posts: 1.5 },
    ]);
    assert.deepEqual(settings.LOCAL_SHOP, { enabled: false, days: 30, posts: 2 });
    assert.deepEqual(settings.AFRICA_B2B, DEFAULT_TRIAL_SETTINGS.AFRICA_B2B);
    assert.deepEqual(settings.GLOBAL_MARKET, DEFAULT_TRIAL_SETTINGS.GLOBAL_MARKET);
    assert.deepEqual(normalizeTrialSettings([]), DEFAULT_TRIAL_SETTINGS);
  });

  await t.test("the Sell journey follows the settings", () => {
    const settings = withRule("LOCAL_SHOP", { days: 30, posts: 1 });
    assert.equal(trialCardSummary(trialRuleForStream("local_market", settings)!), "1 free post · 30 days · no payment needed");
    assert.equal(isTrialStream("global_market"), false);
    assert.equal(isTrialStream("global_market", withRule("GLOBAL_MARKET", { enabled: true })), true);
    assert.equal(isTrialStream("local_b2b", withRule("LOCAL_B2B", { enabled: false })), false);
    assert.deepEqual(marketplacesForStreams(["local_market", "nope", "africa_regional"]), ["LOCAL_SHOP", "AFRICA_B2B"]);
  });
});
