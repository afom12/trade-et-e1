import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  activeFilterCount,
  DEFAULT_FILTERS,
  directoryOrderBy,
  directoryQuery,
  directoryWhere,
  parseDirectoryParams,
} from "../lib/company-verification-directory";
import { bulkCompanyActionSchema } from "../lib/validation/admin-company-bulk";

describe("verification directory filters", () => {
  it("falls back to defaults for missing or unknown values", () => {
    assert.deepEqual(parseDirectoryParams({}), DEFAULT_FILTERS);
    const f = parseDirectoryParams({ sort: "nope", dir: "sideways", perPage: "7", page: "-3", track: "mars", documents: "x", from: "2026-13-45" });
    assert.equal(f.sort, "submitted");
    assert.equal(f.dir, "desc");
    assert.equal(f.perPage, 20);
    assert.equal(f.page, 1);
    assert.equal(f.track, "");
    assert.equal(f.documents, "");
    assert.equal(f.from, "");
  });

  it("reads several statuses, ignoring unknown and duplicate ones", () => {
    const f = parseDirectoryParams({ status: "in_review,ESCALATED,bogus,ESCALATED" });
    assert.deepEqual(f.statuses, ["IN_REVIEW", "ESCALATED"]);
  });

  it("keeps old `sort=company` links working as name sorting", () => {
    assert.equal(parseDirectoryParams({ sort: "company", dir: "asc" }).sort, "name");
  });

  it("round-trips filters through the URL and omits defaults", () => {
    assert.equal(directoryQuery(DEFAULT_FILTERS), "");
    const f = parseDirectoryParams({
      q: "coffee",
      status: "IN_REVIEW,REJECTED",
      track: "local_ecommerce",
      documents: "without",
      lock: "locked",
      from: "2026-11-01",
      to: "2026-11-15",
      sort: "name",
      dir: "asc",
      perPage: "50",
      page: "3",
    });
    const again = parseDirectoryParams(Object.fromEntries(new URLSearchParams(directoryQuery(f, { page: 3 }))));
    assert.deepEqual(again, f);
    assert.equal(activeFilterCount(f), 6);
  });

  it("resets to the first page whenever a filter changes", () => {
    const f = { ...DEFAULT_FILTERS, page: 4 };
    assert.equal(directoryQuery(f, { track: "global" }), "?track=global");
  });

  it("treats companies without a verification record as not submitted", () => {
    const where = directoryWhere({ ...DEFAULT_FILTERS, statuses: ["NOT_SUBMITTED", "APPROVED"] });
    assert.deepEqual(where, {
      AND: [
        {
          OR: [
            { verification: { is: { status: { in: ["APPROVED"] } } } },
            { verification: { is: null } },
            { verification: { is: { status: "NOT_SUBMITTED" } } },
          ],
        },
      ],
    });
  });

  it("filters dates by whole Addis Ababa days", () => {
    const where = directoryWhere({ ...DEFAULT_FILTERS, from: "2026-11-01", to: "2026-11-01" }) as {
      AND: Array<{ OR: Array<{ verification?: { is: { submittedAt: { gte: Date; lte: Date } } } }> }>;
    };
    const range = where.AND[0].OR[0].verification!.is.submittedAt;
    assert.equal(range.gte.toISOString(), "2026-10-31T21:00:00.000Z");
    assert.equal(range.lte.toISOString(), "2026-11-01T20:59:59.999Z");
  });

  it("sorts names by display name and keeps a stable tie-breaker", () => {
    assert.deepEqual(directoryOrderBy({ ...DEFAULT_FILTERS, sort: "name", dir: "asc" }), [
      { displayName: "asc" },
      { legalName: "asc" },
      { id: "asc" },
    ]);
    const submitted = directoryOrderBy(DEFAULT_FILTERS);
    assert.deepEqual(submitted[0], { verification: { submittedAt: { sort: "desc", nulls: "last" } } });
    assert.deepEqual(submitted.at(-1), { id: "asc" });
  });
});

describe("bulk company actions", () => {
  const ids = ["a", "b"];

  it("accepts a plain status change without a reason", () => {
    assert.equal(bulkCompanyActionSchema.safeParse({ action: "IN_REVIEW", companyIds: ids }).success, true);
  });

  it("requires a reason to reject or lock", () => {
    assert.equal(bulkCompanyActionSchema.safeParse({ action: "REJECTED", companyIds: ids }).success, false);
    assert.equal(bulkCompanyActionSchema.safeParse({ action: "LOCK", companyIds: ids, reason: "no" }).success, false);
    assert.equal(bulkCompanyActionSchema.safeParse({ action: "LOCK", companyIds: ids, reason: "Counterfeit listings" }).success, true);
  });

  it("refuses empty, duplicate and oversized selections and unknown actions", () => {
    assert.equal(bulkCompanyActionSchema.safeParse({ action: "APPROVED", companyIds: [] }).success, false);
    assert.equal(bulkCompanyActionSchema.safeParse({ action: "APPROVED", companyIds: ["a", "a"] }).success, false);
    const many = Array.from({ length: 51 }, (_, i) => `c${i}`);
    assert.equal(bulkCompanyActionSchema.safeParse({ action: "APPROVED", companyIds: many }).success, false);
    assert.equal(bulkCompanyActionSchema.safeParse({ action: "DELETE", companyIds: ids }).success, false);
  });
});
