import assert from "node:assert/strict";
import test from "node:test";
import { adminSubscriptionWhere, statusFilter } from "../lib/new-pkgcontroller/admin-filters";

const now = new Date("2026-10-20T08:00:00Z");
test("search keeps active expiration conditions and package/company constraints", () => {
  const where = adminSubscriptionWhere(new URLSearchParams({ status: "ACTIVE", search: " payer ", planId: "plan-1", companyId: "company-1" }), now);
  assert.deepEqual(where.AND, [statusFilter("ACTIVE", now)]);
  assert.equal(where.planId, "plan-1");
  assert.equal(where.companyId, "company-1");
  assert.equal(where.OR?.length, 4);
  assert.deepEqual(where.OR?.[0], { paymentReference: { contains: "payer", mode: "insensitive" } });
});
test("expired search preserves both stored and effective expiration cases", () => {
  const where = adminSubscriptionWhere(new URLSearchParams({ status: "EXPIRED", search: "customer" }), now);
  assert.deepEqual(where.AND, [{ OR: [{ status: "EXPIRED" }, { status: "ACTIVE", endDate: { lte: now } }] }]);
  assert.equal(where.OR?.length, 4);
});
test("reset removes restrictions and invalid status or oversized search is rejected", () => {
  assert.deepEqual(adminSubscriptionWhere(new URLSearchParams(), now), { AND: [{}] });
  assert.throws(() => adminSubscriptionWhere(new URLSearchParams({ status: "invalid" }), now));
  assert.throws(() => adminSubscriptionWhere(new URLSearchParams({ search: "x".repeat(201) }), now));
});
