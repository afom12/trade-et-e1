/**
 * Pure helpers for the admin dashboard: time windows, day buckets and
 * comparisons. Days are calendar days in Ethiopia (Africa/Addis_Ababa), the
 * team's working time zone, so "today" means the same thing for every admin.
 *
 * Client-safe: no Prisma imports.
 */

export const DASHBOARD_RANGES = [7, 30, 90] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];
export const DEFAULT_DASHBOARD_RANGE: DashboardRange = 30;
export const DASHBOARD_TIME_ZONE = "Africa/Addis_Ababa";

const DAY_MS = 86_400_000;

export function parseDashboardRange(value: string | string[] | undefined): DashboardRange {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return (DASHBOARD_RANGES as readonly number[]).includes(n) ? (n as DashboardRange) : DEFAULT_DASHBOARD_RANGE;
}

const dayKeyFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: DASHBOARD_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "YYYY-MM-DD" of the date in Ethiopia. */
export function dayKey(date: Date): string {
  return dayKeyFormat.format(date);
}

export type DashboardWindow = {
  days: number;
  /** Start of the current window (inclusive). */
  start: Date;
  /** Start of the equally long window before it. */
  previousStart: Date;
  end: Date;
  /** Day keys of the current window, oldest first; the last one is today. */
  dayKeys: string[];
};

/** A rolling window of `days` days ending now, plus the window before it for comparison. */
export function dashboardWindow(days: number, now = new Date()): DashboardWindow {
  const start = new Date(now.getTime() - days * DAY_MS);
  return {
    days,
    start,
    previousStart: new Date(start.getTime() - days * DAY_MS),
    end: now,
    dayKeys: Array.from({ length: days }, (_, i) => dayKey(new Date(now.getTime() - (days - 1 - i) * DAY_MS))),
  };
}

/** Count of dates per day key, aligned to `keys`. Dates outside the keys are ignored. */
export function countByDay(dates: Date[], keys: string[]): number[] {
  const index = new Map(keys.map((key, i) => [key, i]));
  const counts = new Array<number>(keys.length).fill(0);
  for (const date of dates) {
    const i = index.get(dayKey(date));
    if (i !== undefined) counts[i]++;
  }
  return counts;
}

/** How many dates fall in the current window and in the previous one. */
export function splitWindows(dates: Date[], window: DashboardWindow): { current: number; previous: number } {
  let current = 0;
  let previous = 0;
  for (const date of dates) {
    const t = date.getTime();
    if (t >= window.start.getTime() && t <= window.end.getTime()) current++;
    else if (t >= window.previousStart.getTime() && t < window.start.getTime()) previous++;
  }
  return { current, previous };
}

/**
 * Percent change from `previous` to `current`, rounded to a whole number.
 * Null when there is nothing to compare against (previous is 0).
 */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** Short relative time, e.g. "just now", "5 min ago", "3 h ago", "2 d ago", else the date. */
export function timeAgo(at: Date, now: Date): string {
  const seconds = Math.max(0, Math.round((now.getTime() - at.getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} d ago`;
  return at.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: DASHBOARD_TIME_ZONE });
}

export type PaidRow = { paidAt: Date; amount: number; currency: string };

/** Paid amounts per currency in the current and previous windows. Currencies are never mixed. */
export function revenueByCurrency(
  rows: PaidRow[],
  window: DashboardWindow,
): Array<{ currency: string; current: number; previous: number }> {
  const totals = new Map<string, { current: number; previous: number }>();
  for (const row of rows) {
    if (!(row.amount > 0)) continue;
    const t = row.paidAt.getTime();
    const bucket =
      t >= window.start.getTime() && t <= window.end.getTime()
        ? "current"
        : t >= window.previousStart.getTime() && t < window.start.getTime()
          ? "previous"
          : null;
    if (!bucket) continue;
    const currency = row.currency.toUpperCase();
    const entry = totals.get(currency) ?? { current: 0, previous: 0 };
    entry[bucket] += row.amount;
    totals.set(currency, entry);
  }
  return [...totals.entries()]
    .map(([currency, t]) => ({ currency, ...t }))
    .sort((a, b) => b.current - a.current || a.currency.localeCompare(b.currency));
}
