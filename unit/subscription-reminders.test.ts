import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { packageExpirationReminderEmail } from "../lib/email/templates";
import {
  daysUntil,
  isCronRequestAuthorized,
  selectNewPkgReminderCandidates,
  selectSubscriptionReminderMilestone,
  type NewPkgReminderSubscription,
} from "../lib/subscription-reminders";

const NOW = new Date("2026-10-28T06:00:00Z");
const day = (n: number) => new Date(NOW.getTime() + n * 86_400_000);

function sub(overrides: Partial<NewPkgReminderSubscription> = {}): NewPkgReminderSubscription {
  return {
    id: "s1",
    companyId: "c1",
    status: "ACTIVE",
    marketplaces: ["LOCAL_SHOP"],
    startDate: day(-20),
    endDate: day(7),
    ...overrides,
  };
}

const ids = (rows: NewPkgReminderSubscription[]) => selectNewPkgReminderCandidates(rows, NOW).map((s) => s.id);

describe("Package Manager reminder candidates", () => {
  it("reminds a running package ending within 30 days", () => {
    assert.deepEqual(ids([sub()]), ["s1"]);
    assert.deepEqual(ids([sub({ endDate: day(30) })]), ["s1"]);
  });

  it("skips packages outside the window, without an end date, or not running", () => {
    assert.deepEqual(ids([sub({ endDate: day(31) })]), []);
    assert.deepEqual(ids([sub({ endDate: day(-1) })]), []);
    assert.deepEqual(ids([sub({ endDate: null })]), []);
    assert.deepEqual(ids([sub({ status: "REPLACED" })]), []);
    assert.deepEqual(ids([sub({ status: "PENDING" })]), []);
    // A scheduled renewal has not started yet.
    assert.deepEqual(ids([sub({ startDate: day(2) })]), []);
  });

  it("skips a package already continued by a renewal covering its marketplaces", () => {
    const renewal = sub({ id: "s2", startDate: day(7), endDate: day(37) });
    assert.deepEqual(ids([sub(), renewal]), []);
  });

  it("still reminds when the later package does not cover every marketplace", () => {
    const current = sub({ marketplaces: ["LOCAL_SHOP", "LOCAL_B2B"] });
    const partial = sub({ id: "s2", startDate: day(7), endDate: day(37), marketplaces: ["LOCAL_SHOP"] });
    assert.deepEqual(ids([current, partial]), ["s1"]);
  });

  it("still reminds when the only other package is a free plan with no end date", () => {
    const free = sub({ id: "free", startDate: day(-100), endDate: null });
    assert.deepEqual(ids([sub(), free]), ["s1"]);
  });

  it("does not let another company's package suppress the reminder", () => {
    const other = sub({ id: "s2", companyId: "c2", startDate: day(7), endDate: day(37) });
    assert.deepEqual(ids([sub(), other]).sort(), ["s1"]);
  });

  it("counts whole days remaining, never below zero", () => {
    assert.equal(daysUntil(day(7), NOW), 7);
    assert.equal(daysUntil(new Date(NOW.getTime() + 3_600_000), NOW), 1);
    assert.equal(daysUntil(day(-2), NOW), 0);
  });
});

describe("package expiration reminder email", () => {
  const base = { userName: "Acme", packageName: "Local Gold", expirationDate: "Nov 4, 2026" };

  it("words the subject naturally at each milestone", () => {
    assert.match(packageExpirationReminderEmail({ ...base, daysRemaining: 7 }).subject, /expires in 7 days$/);
    assert.match(packageExpirationReminderEmail({ ...base, daysRemaining: 1 }).subject, /expires tomorrow$/);
    assert.match(packageExpirationReminderEmail({ ...base, daysRemaining: 0 }).subject, /expires today$/);
  });

  it("links to the given renewal page, or the public catalog by default", () => {
    const own = packageExpirationReminderEmail({
      ...base,
      daysRemaining: 7,
      renewPath: "/mydashboard/seller/packages?companyId=c1&marketplace=LOCAL_SHOP",
    });
    assert.match(own.html, /\/mydashboard\/seller\/packages\?companyId=c1&(amp;)?marketplace=LOCAL_SHOP/);
    assert.match(packageExpirationReminderEmail({ ...base, daysRemaining: 7 }).html, /\/packages"/);
  });
});

describe("subscription reminder scheduling", () => {
  it("requires an exact bearer secret", () => {
    assert.equal(isCronRequestAuthorized("Bearer secret", "secret"), true);
    assert.equal(isCronRequestAuthorized("Bearer wrong", "secret"), false);
    assert.equal(isCronRequestAuthorized(null, "secret"), false);
    assert.equal(isCronRequestAuthorized("Bearer secret", undefined), false);
  });

  it("selects the nearest eligible reminder milestone", () => {
    assert.equal(selectSubscriptionReminderMilestone(30), 30);
    assert.equal(selectSubscriptionReminderMilestone(25), 30);
    assert.equal(selectSubscriptionReminderMilestone(7), 7);
    assert.equal(selectSubscriptionReminderMilestone(2), 7);
    assert.equal(selectSubscriptionReminderMilestone(1), 1);
    assert.equal(selectSubscriptionReminderMilestone(0), 0);
    assert.equal(selectSubscriptionReminderMilestone(31), undefined);
  });
});
