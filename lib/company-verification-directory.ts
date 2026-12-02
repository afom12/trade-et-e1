import type { Prisma } from "@/app/generated/prisma/client";

/**
 * Filters, sorting and paging for the admin verification directory, read
 * from and written to the URL so every view can be bookmarked and shared.
 * Pure: builds Prisma inputs but never queries.
 */

export const VERIFICATION_STATUSES = ["IN_REVIEW", "ESCALATED", "APPROVED", "REJECTED", "NOT_SUBMITTED"] as const;
export type DirectoryStatus = (typeof VERIFICATION_STATUSES)[number];

export const DIRECTORY_TRACKS = ["international_b2b", "local_ecommerce", "global"] as const;
export type DirectoryTrack = (typeof DIRECTORY_TRACKS)[number];

export const DIRECTORY_SORTS = ["submitted", "name", "created", "reviewed", "documents", "risk", "status", "track"] as const;
export type DirectorySort = (typeof DIRECTORY_SORTS)[number];
export type SortDirection = "asc" | "desc";

export const PAGE_SIZES = [20, 50, 100] as const;
export type PageSize = (typeof PAGE_SIZES)[number];

/** Preset sort orders offered in the sort menu, in the order shown. */
export const SORT_PRESETS: Array<{ id: string; label: string; sort: DirectorySort; dir: SortDirection }> = [
  { id: "submitted-desc", label: "Newest submissions", sort: "submitted", dir: "desc" },
  { id: "submitted-asc", label: "Oldest submissions (queue order)", sort: "submitted", dir: "asc" },
  { id: "name-asc", label: "Name A → Z", sort: "name", dir: "asc" },
  { id: "name-desc", label: "Name Z → A", sort: "name", dir: "desc" },
  { id: "created-desc", label: "Newest companies", sort: "created", dir: "desc" },
  { id: "reviewed-desc", label: "Recently reviewed", sort: "reviewed", dir: "desc" },
  { id: "documents-desc", label: "Most documents", sort: "documents", dir: "desc" },
  { id: "risk-desc", label: "Highest risk score", sort: "risk", dir: "desc" },
];

export type DirectoryFilters = {
  q: string;
  /** Empty means every status. */
  statuses: DirectoryStatus[];
  track: DirectoryTrack | "";
  documents: "with" | "without" | "";
  lock: "locked" | "active" | "";
  /** YYYY-MM-DD, inclusive, Addis Ababa days. Applies to the submitted date (or created date if never submitted). */
  from: string;
  to: string;
  sort: DirectorySort;
  dir: SortDirection;
  page: number;
  perPage: PageSize;
};

export const DEFAULT_FILTERS: DirectoryFilters = {
  q: "",
  statuses: [],
  track: "",
  documents: "",
  lock: "",
  from: "",
  to: "",
  sort: "submitted",
  dir: "desc",
  page: 1,
  perPage: 20,
};

type RawParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const oneOf = <T extends string>(value: string, allowed: readonly T[], fallback: T | ""): T | "" =>
  (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

/** Reads directory filters from URL search params; anything unknown falls back to the default. */
export function parseDirectoryParams(params: RawParams): DirectoryFilters {
  // `sort=company` is the column key used before 2026-11-16; keep old links working.
  const rawSort = first(params.sort) === "company" ? "name" : first(params.sort);
  const page = Math.floor(Number(first(params.page)));
  const perPage = Number(first(params.perPage));
  const statuses = first(params.status)
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s): s is DirectoryStatus => (VERIFICATION_STATUSES as readonly string[]).includes(s));

  return {
    q: first(params.q).trim().slice(0, 100),
    statuses: [...new Set(statuses)],
    track: oneOf(first(params.track), DIRECTORY_TRACKS, ""),
    documents: oneOf(first(params.documents), ["with", "without"] as const, ""),
    lock: oneOf(first(params.lock), ["locked", "active"] as const, ""),
    from: isDay(first(params.from)) ? first(params.from) : "",
    to: isDay(first(params.to)) ? first(params.to) : "",
    sort: (oneOf(rawSort, DIRECTORY_SORTS, "") || DEFAULT_FILTERS.sort) as DirectorySort,
    dir: first(params.dir) === "asc" ? "asc" : first(params.dir) === "desc" ? "desc" : DEFAULT_FILTERS.dir,
    page: Number.isFinite(page) && page > 0 ? page : 1,
    perPage: (PAGE_SIZES as readonly number[]).includes(perPage) ? (perPage as PageSize) : DEFAULT_FILTERS.perPage,
  };
}

/** Query string for the filters (defaults omitted), with optional overrides. Resets to page 1 unless a page is given. */
export function directoryQuery(filters: DirectoryFilters, overrides: Partial<DirectoryFilters> = {}): string {
  const f = { ...filters, page: 1, ...overrides };
  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  if (f.statuses.length) params.set("status", f.statuses.join(","));
  if (f.track) params.set("track", f.track);
  if (f.documents) params.set("documents", f.documents);
  if (f.lock) params.set("lock", f.lock);
  if (f.from) params.set("from", f.from);
  if (f.to) params.set("to", f.to);
  if (f.sort !== DEFAULT_FILTERS.sort || f.dir !== DEFAULT_FILTERS.dir) {
    params.set("sort", f.sort);
    params.set("dir", f.dir);
  }
  if (f.perPage !== DEFAULT_FILTERS.perPage) params.set("perPage", String(f.perPage));
  if (f.page > 1) params.set("page", String(f.page));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

/** How many filters (not sorting or paging) are active. */
export function activeFilterCount(f: DirectoryFilters): number {
  return [f.q, f.statuses.length > 0, f.track, f.documents, f.lock, f.from || f.to].filter(Boolean).length;
}

/** Start or end of an Addis Ababa (UTC+3, no daylight saving) calendar day. */
const addisDay = (day: string, end: boolean) => new Date(`${day}T${end ? "23:59:59.999" : "00:00:00.000"}+03:00`);

export function directoryWhere(f: DirectoryFilters): Prisma.CompanyWhereInput {
  const and: Prisma.CompanyWhereInput[] = [];

  if (f.q) {
    const contains = { contains: f.q, mode: "insensitive" as const };
    and.push({
      OR: [
        { displayName: contains },
        { legalName: contains },
        { email: contains },
        { city: contains },
        { registrationNo: contains },
        { tinNumber: contains },
      ],
    });
  }

  if (f.statuses.length) {
    const reviewed = f.statuses.filter((s) => s !== "NOT_SUBMITTED");
    const or: Prisma.CompanyWhereInput[] = [];
    if (reviewed.length) or.push({ verification: { is: { status: { in: reviewed } } } });
    // A company with no verification record has not submitted yet.
    if (f.statuses.includes("NOT_SUBMITTED")) {
      or.push({ verification: { is: null } }, { verification: { is: { status: "NOT_SUBMITTED" } } });
    }
    and.push({ OR: or });
  }

  if (f.track) and.push({ businessTrack: f.track });
  if (f.documents === "with") and.push({ documents: { some: {} } });
  if (f.documents === "without") and.push({ documents: { none: {} } });
  if (f.lock === "locked") and.push({ status: "SUSPENDED" });
  if (f.lock === "active") and.push({ NOT: { status: "SUSPENDED" } });

  if (f.from || f.to) {
    const range = {
      ...(f.from ? { gte: addisDay(f.from, false) } : {}),
      ...(f.to ? { lte: addisDay(f.to, true) } : {}),
    };
    // Same date the table shows: submitted date, or created date if never submitted.
    and.push({
      OR: [
        { verification: { is: { submittedAt: range } } },
        {
          AND: [
            { OR: [{ verification: { is: null } }, { verification: { is: { submittedAt: null } } }] },
            { createdAt: range },
          ],
        },
      ],
    });
  }

  return and.length ? { AND: and } : {};
}

export function directoryOrderBy(f: DirectoryFilters): Prisma.CompanyOrderByWithRelationInput[] {
  const dir = f.dir;
  const last = { sort: dir, nulls: "last" as const };
  const tieBreak: Prisma.CompanyOrderByWithRelationInput[] = [{ createdAt: "desc" }, { id: "asc" }];
  switch (f.sort) {
    case "name":
      return [{ displayName: dir }, { legalName: dir }, { id: "asc" }];
    case "created":
      return [{ createdAt: dir }, { id: "asc" }];
    case "reviewed":
      return [{ verification: { reviewedAt: last } }, ...tieBreak];
    case "documents":
      return [{ documents: { _count: dir } }, ...tieBreak];
    case "risk":
      return [{ verification: { riskScore: last } }, ...tieBreak];
    case "status":
      return [{ verification: { status: dir } }, ...tieBreak];
    case "track":
      return [{ businessTrack: dir }, ...tieBreak];
    case "submitted":
    default:
      return [{ verification: { submittedAt: last } }, ...tieBreak];
  }
}
