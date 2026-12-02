import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  countByDay,
  dashboardWindow,
  dayKey,
  parseDashboardRange,
  percentChange,
  revenueByCurrency,
  splitWindows,
  timeAgo,
} from "../lib/admin-dashboard-metrics";

// 2026-11-16 09:00 in Addis Ababa (UTC+3).
const NOW = new Date("2026-11-16T06:00:00Z");
const DAY = 86_400_000;

describe("admin dashboard metrics", () => {
  it("accepts only the offered ranges and defaults to 30 days", () => {
    assert.equal(parseDashboardRange("7"), 7);
    assert.equal(parseDashboardRange("90"), 90);
    assert.equal(parseDashboardRange(["7", "30"]), 7);
    assert.equal(parseDashboardRange("365"), 30);
    assert.equal(parseDashboardRange(undefined), 30);
    assert.equal(parseDashboardRange("abc"), 30);
  });

  it("uses Addis Ababa calendar days", () => {
    // 22:30 UTC on the 15th is already the 16th in Addis Ababa.
    assert.equal(dayKey(new Date("2026-11-15T22:30:00Z")), "2026-11-16");
    assert.equal(dayKey(new Date("2026-11-15T20:30:00Z")), "2026-11-15");
  });

  it("builds a window ending today with one key per day", () => {
    const w = dashboardWindow(7, NOW);
    assert.equal(w.dayKeys.length, 7);
    assert.equal(w.dayKeys[6], "2026-11-16");
    assert.equal(w.dayKeys[0], "2026-11-10");
    assert.equal(w.start.getTime(), NOW.getTime() - 7 * DAY);
    assert.equal(w.previousStart.getTime(), NOW.getTime() - 14 * DAY);
  });

  it("counts dates per day and ignores dates outside the window", () => {
    const w = dashboardWindow(3, NOW);
    const counts = countByDay(
      [
        new Date("2026-11-16T05:00:00Z"),
        new Date("2026-11-16T01:00:00Z"),
        new Date("2026-11-14T10:00:00Z"),
        new Date("2026-11-01T10:00:00Z"),
      ],
      w.dayKeys,
    );
    assert.deepEqual(counts, [1, 0, 2]);
  });

  it("splits dates into the current and previous windows", () => {
    const w = dashboardWindow(7, NOW);
    const dates = [
      new Date(NOW.getTime() - 1 * DAY),
      new Date(NOW.getTime() - 6 * DAY),
      new Date(NOW.getTime() - 8 * DAY),
      new Date(NOW.getTime() - 20 * DAY),
    ];
    assert.deepEqual(splitWindows(dates, w), { current: 2, previous: 1 });
  });

  it("reports percent change, or null without a baseline", () => {
    assert.equal(percentChange(15, 10), 50);
    assert.equal(percentChange(5, 10), -50);
    assert.equal(percentChange(10, 10), 0);
    assert.equal(percentChange(3, 0), null);
  });

  it("sums revenue per currency without mixing currencies or counting zero rows", () => {
    const w = dashboardWindow(30, NOW);
    const rows = [
      { paidAt: new Date(NOW.getTime() - 2 * DAY), amount: 100, currency: "usd" },
      { paidAt: new Date(NOW.getTime() - 3 * DAY), amount: 5000, currency: "ETB" },
      { paidAt: new Date(NOW.getTime() - 40 * DAY), amount: 50, currency: "USD" },
      { paidAt: new Date(NOW.getTime() - 4 * DAY), amount: 0, currency: "USD" },
      { paidAt: new Date(NOW.getTime() - 90 * DAY), amount: 999, currency: "USD" },
    ];
    assert.deepEqual(revenueByCurrency(rows, w), [
      { currency: "ETB", current: 5000, previous: 0 },
      { currency: "USD", current: 100, previous: 50 },
    ]);
  });

  it("formats short relative times", () => {
    assert.equal(timeAgo(new Date(NOW.getTime() - 20_000), NOW), "just now");
    assert.equal(timeAgo(new Date(NOW.getTime() - 5 * 60_000), NOW), "5 min ago");
    assert.equal(timeAgo(new Date(NOW.getTime() - 3 * 3_600_000), NOW), "3 h ago");
    assert.equal(timeAgo(new Date(NOW.getTime() - 2 * DAY), NOW), "2 d ago");
    assert.equal(timeAgo(new Date("2026-10-01T10:00:00Z"), NOW), "1 Oct");
  });
});
