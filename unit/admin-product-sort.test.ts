import test from "node:test";
import assert from "node:assert/strict";
import {
  ADMIN_PRODUCT_SORT_OPTIONS,
  postedLabel,
  priceNumber,
  sortAdminProducts,
  waitingDays,
  type SortableAdminProduct,
} from "../lib/admin-product-sort";

const now = Date.parse("2026-11-12T12:00:00Z");
const hoursAgo = (h: number) => new Date(now - h * 3_600_000).toISOString();

const rows: Array<SortableAdminProduct & { id: string }> = [
  { id: "approved-new", status: "Approved", productName: "Coffee beans", price: "ETB 1,200", createdAt: hoursAgo(1) },
  { id: "pending-old", status: "Pending", productName: "Sesame", price: "$12.50 / kg", createdAt: hoursAgo(80) },
  { id: "rejected", status: "Rejected", productName: "avocado", price: "Negotiable", createdAt: hoursAgo(2) },
  { id: "pending-new", status: "Pending", productName: "Teff", price: "ETB 2,850,000", createdAt: hoursAgo(3) },
  { id: "undated", status: "Approved", productName: "Honey", price: null, createdAt: null },
];
const ids = (list: Array<{ id: string }>) => list.map((row) => row.id);

test("admin product sorting", async (t) => {
  await t.test("needs review first: pending on top, newest first in each group, rejected last", () => {
    assert.deepEqual(ids(sortAdminProducts(rows, "review")), ["pending-new", "pending-old", "approved-new", "undated", "rejected"]);
  });

  await t.test("newest and oldest first keep undated rows at the end", () => {
    assert.deepEqual(ids(sortAdminProducts(rows, "newest")), ["approved-new", "rejected", "pending-new", "pending-old", "undated"]);
    assert.deepEqual(ids(sortAdminProducts(rows, "oldest")), ["pending-old", "pending-new", "rejected", "approved-new", "undated"]);
  });

  await t.test("name sorts A-Z ignoring case", () => {
    assert.deepEqual(ids(sortAdminProducts(rows, "name")), ["rejected", "approved-new", "undated", "pending-old", "pending-new"]);
  });

  await t.test("price sorts by the first number, rows without a price last", () => {
    assert.deepEqual(ids(sortAdminProducts(rows, "price-desc")), ["pending-new", "approved-new", "pending-old", "rejected", "undated"]);
    assert.deepEqual(ids(sortAdminProducts(rows, "price-asc")), ["pending-old", "approved-new", "pending-new", "rejected", "undated"]);
  });

  await t.test("sorting returns a copy and leaves the input alone", () => {
    const before = ids(rows);
    sortAdminProducts(rows, "name");
    assert.deepEqual(ids(rows), before);
  });

  await t.test("the default option is needs review first", () => {
    assert.equal(ADMIN_PRODUCT_SORT_OPTIONS[0].value, "review");
  });
});

test("admin product dates and prices", async (t) => {
  await t.test("priceNumber reads the first number in free text", () => {
    assert.equal(priceNumber("ETB 2,850,000"), 2_850_000);
    assert.equal(priceNumber("$12.50 / kg"), 12.5);
    assert.equal(priceNumber("Negotiable"), null);
    assert.equal(priceNumber(null), null);
  });

  await t.test("postedLabel reads naturally", () => {
    assert.equal(postedLabel(new Date(now - 20_000).toISOString(), now), "Just now");
    assert.equal(postedLabel(hoursAgo(0.5), now), "30 min ago");
    assert.equal(postedLabel(hoursAgo(3), now), "3 h ago");
    assert.equal(postedLabel(hoursAgo(30), now), "Yesterday");
    assert.equal(postedLabel(hoursAgo(80), now), "3 days ago");
    assert.equal(postedLabel("2026-10-01T09:00:00Z", now), "Oct 1, 2026");
    assert.equal(postedLabel(null, now), null);
    assert.equal(postedLabel("not a date", now), null);
  });

  await t.test("waitingDays flags listings waiting 2 days or more", () => {
    assert.equal(waitingDays(hoursAgo(80), now), 3);
    assert.equal(waitingDays(hoursAgo(30), now), null);
    assert.equal(waitingDays(null, now), null);
  });
});
