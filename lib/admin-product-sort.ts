/**
 * Ordering and date labels for the admin Products page
 * (app/(dashboard)/dashboard/products). The page merges three APIs
 * (International B2B, Local, Africa), so the merged rows are sorted here.
 */

export type AdminProductSortKey = "review" | "newest" | "oldest" | "name" | "price-desc" | "price-asc";

export const ADMIN_PRODUCT_SORT_OPTIONS: ReadonlyArray<{ value: AdminProductSortKey; label: string }> = [
  { value: "review", label: "Needs review first" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name (A–Z)" },
  { value: "price-desc", label: "Price (high to low)" },
  { value: "price-asc", label: "Price (low to high)" },
];

export type SortableAdminProduct = {
  status: "Approved" | "Pending" | "Rejected";
  createdAt?: string | null;
  productName: string;
  price?: string | null;
};

/** Pending listings need a moderator, so they lead; rejected ones trail. */
const STATUS_RANK: Record<SortableAdminProduct["status"], number> = { Pending: 0, Approved: 1, Rejected: 2 };

const DAY_MS = 86_400_000;

/** Milliseconds since epoch, or null when the date is missing or invalid. */
export function postedTime(createdAt?: string | null): number | null {
  if (!createdAt) return null;
  const time = Date.parse(createdAt);
  return Number.isFinite(time) ? time : null;
}

/** First number in a free-text price ("ETB 2,850,000", "$12.50 / kg"), or null. */
export function priceNumber(price?: string | null): number | null {
  const match = String(price ?? "").match(/\d[\d,]*(?:\.\d+)?/);
  if (!match) return null;
  const value = Number(match[0].replace(/,/g, ""));
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** Dated rows before undated ones; then newest or oldest first. */
function byDate(a: SortableAdminProduct, b: SortableAdminProduct, newestFirst: boolean): number {
  const ta = postedTime(a.createdAt);
  const tb = postedTime(b.createdAt);
  if (ta === null && tb === null) return 0;
  if (ta === null) return 1;
  if (tb === null) return -1;
  return newestFirst ? tb - ta : ta - tb;
}

/** Rows with a price before rows without one; ties fall back to newest first. */
function byPrice(a: SortableAdminProduct, b: SortableAdminProduct, highFirst: boolean): number {
  const pa = priceNumber(a.price);
  const pb = priceNumber(b.price);
  if (pa === null && pb === null) return byDate(a, b, true);
  if (pa === null) return 1;
  if (pb === null) return -1;
  return (highFirst ? pb - pa : pa - pb) || byDate(a, b, true);
}

export function compareAdminProducts(a: SortableAdminProduct, b: SortableAdminProduct, key: AdminProductSortKey): number {
  switch (key) {
    case "review":
      return STATUS_RANK[a.status] - STATUS_RANK[b.status] || byDate(a, b, true);
    case "newest":
      return byDate(a, b, true);
    case "oldest":
      return byDate(a, b, false);
    case "name":
      return a.productName.localeCompare(b.productName, undefined, { sensitivity: "base" }) || byDate(a, b, true);
    case "price-desc":
      return byPrice(a, b, true);
    case "price-asc":
      return byPrice(a, b, false);
  }
}

/** A sorted copy; the input is not changed. */
export function sortAdminProducts<T extends SortableAdminProduct>(items: readonly T[], key: AdminProductSortKey): T[] {
  return [...items].sort((a, b) => compareAdminProducts(a, b, key));
}

/** "Just now", "5 min ago", "3 h ago", "Yesterday", "4 days ago", then the date. */
export function postedLabel(createdAt?: string | null, now: number = Date.now()): string | null {
  const time = postedTime(createdAt);
  if (time === null) return null;
  const minutes = Math.max(0, Math.floor((now - time) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(time).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** Whole days a listing has waited, when it is 2 days or more; otherwise null. */
export function waitingDays(createdAt?: string | null, now: number = Date.now()): number | null {
  const time = postedTime(createdAt);
  if (time === null) return null;
  const days = Math.floor((now - time) / DAY_MS);
  return days >= 2 ? days : null;
}
