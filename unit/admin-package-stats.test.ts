import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { summarizeNewPkgSubscriptions, type NewPkgStatsRow } from "../lib/admin-package-stats";

const NOW = new Date("2026-10-28T06:00:00Z");
const day = (n: number) => new Date(NOW.getTime() + n * 86_400_000);

function row(overrides: Partial<NewPkgStatsRow> = {}): NewPkgStatsRow {
  return {
    status: "ACTIVE",
    startDate: day(-10),
    endDate: day(20),
    marketplaces: ["LOCAL_SHOP"],
    paymentMethod: "CHAPA",
    price: 1000,
    paidAmount: 1000,
    currency: "ETB",
    paymentVoidedAt: null,
    ...overrides,
  };
}

describe("admin Package Manager stats", () => {
  it("keeps revenue per currency instead of mixing ETB and USD", () => {
    const stats = summarizeNewPkgSubscriptions(
      [row(), row({ paidAmount: 500 }), row({ paymentMethod: "STRIPE", currency: "usd", price: 40, paidAmount: 40 })],
      NOW,
    );
    assert.equal(stats.activeCount, 3);
    assert.deepEqual(stats.activeRevenueByCurrency, { ETB: 1500, USD: 40 });
  });

  it("uses the checkout price snapshot when no paid amount was recorded", () => {
    const stats = summarizeNewPkgSubscriptions([row({ paymentMethod: "MANUAL", paidAmount: null, price: 750 })], NOW);
    assert.deepEqual(stats.activeRevenueByCurrency, { ETB: 750 });
  });

  it("counts voided payments and free packages as active but unpaid", () => {
    const stats = summarizeNewPkgSubscriptions(
      [row({ paymentVoidedAt: day(-1) }), row({ price: 0, paidAmount: null, endDate: null })],
      NOW,
    );
    assert.equal(stats.activeCount, 2);
    assert.deepEqual(stats.activeRevenueByCurrency, {});
  });

  it("excludes expired packages and scheduled renewals that have not started", () => {
    const stats = summarizeNewPkgSubscriptions([row({ endDate: day(-1) }), row({ startDate: day(5), endDate: day(35) })], NOW);
    assert.equal(stats.activeCount, 0);
  });

  it("counts only bank-transfer and free requests as awaiting review", () => {
    const stats = summarizeNewPkgSubscriptions(
      [row({ status: "PENDING", paymentMethod: "MANUAL" }), row({ status: "PENDING", paymentMethod: "STRIPE" })],
      NOW,
    );
    assert.equal(stats.pendingReviewCount, 1);
    assert.equal(stats.activeCount, 0);
  });

  it("counts a multi-marketplace package under each marketplace", () => {
    const stats = summarizeNewPkgSubscriptions(
      [row({ marketplaces: ["LOCAL_SHOP", "LOCAL_B2B"] }), row({ marketplaces: ["LOCAL_SHOP"] })],
      NOW,
    );
    assert.deepEqual(stats.activeByMarketplace, { LOCAL_SHOP: 2, LOCAL_B2B: 1 });
  });
});
