import { effectiveStatus } from "@/lib/new-pkgcontroller/policy";

export type NewPkgStatsRow = {
  status: string;
  startDate: Date | null;
  endDate: Date | null;
  marketplaces: string[];
  paymentMethod: string;
  price: { toString(): string } | number;
  paidAmount: { toString(): string } | number | null;
  currency: string;
  paymentVoidedAt: Date | null;
};

export type NewPkgStats = {
  /** Packages granting access right now (scheduled renewals excluded). */
  activeCount: number;
  /** Bank-transfer and free requests waiting for an admin decision. */
  pendingReviewCount: number;
  /** Amount actually paid for the active packages, per currency. Never mixed. */
  activeRevenueByCurrency: Record<string, number>;
  /** Active packages per marketplace; a multi-marketplace package counts in each. */
  activeByMarketplace: Record<string, number>;
};

/**
 * Admin overview figures for Package Manager subscriptions. Revenue is what
 * was paid (the recorded `paidAmount`, else the price snapshot taken at
 * checkout), kept per currency because card payments are USD and Chapa or
 * bank transfers are ETB. Voided payments count as unpaid.
 */
export function summarizeNewPkgSubscriptions(rows: NewPkgStatsRow[], now = new Date()): NewPkgStats {
  const stats: NewPkgStats = {
    activeCount: 0,
    pendingReviewCount: 0,
    activeRevenueByCurrency: {},
    activeByMarketplace: {},
  };

  for (const row of rows) {
    if (row.status === "PENDING" && row.paymentMethod === "MANUAL") {
      stats.pendingReviewCount++;
      continue;
    }
    if (effectiveStatus(row, now) !== "ACTIVE") continue;

    stats.activeCount++;
    for (const marketplace of row.marketplaces) {
      stats.activeByMarketplace[marketplace] = (stats.activeByMarketplace[marketplace] ?? 0) + 1;
    }
    const paid = row.paymentVoidedAt ? 0 : Number(row.paidAmount ?? row.price);
    if (paid > 0) {
      const currency = row.currency.toUpperCase();
      stats.activeRevenueByCurrency[currency] = (stats.activeRevenueByCurrency[currency] ?? 0) + paid;
    }
  }

  return stats;
}
