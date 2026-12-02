import { Clock, Wallet } from "lucide-react";

import type { AdminDashboardData } from "@/lib/admin-dashboard-data";
import { formatMarketplaceLabel } from "@/lib/seller-package-cart";
import { ChangeBadge } from "./kpi-grid";
import { Panel } from "./panel";

const money = (amount: number, currency: string) =>
  `${amount.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${currency}`;

/**
 * Package revenue actually paid in the range (Package Manager `paidAt`,
 * voided payments excluded), per currency, never converted or summed across
 * currencies; plus the packages active right now.
 */
export function RevenuePanel({ revenue, range }: { revenue: AdminDashboardData["revenue"]; range: number }) {
  const { byCurrency, packageManager, legacyActiveCount } = revenue;
  const marketplaces = Object.entries(packageManager.activeByMarketplace).sort(([, a], [, b]) => b - a);

  return (
    <Panel
      title="Package revenue"
      description={`Paid in the last ${range} days`}
      action={{ href: "/dashboard/package-manager?tab=sales", label: "Sales report" }}
    >
      {byCurrency.length === 0 ? (
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4 dark:bg-white/[0.03]">
          <Wallet className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
          <p className="text-xs text-slate-600 dark:text-slate-300">No package payments in the last {range} days.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {byCurrency.map((row) => (
            <li key={row.currency} className="rounded-xl bg-slate-50 p-3.5 dark:bg-white/[0.03]">
              <p className="text-2xl font-black leading-none text-slate-900 dark:text-white">{money(row.current, row.currency)}</p>
              <ChangeBadge change={row.change} previous={row.previous} range={range} />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 dark:border-white/5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Active packages</p>
          <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">{packageManager.activeCount.toLocaleString()}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Package Manager</p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Service packages</p>
          <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">{legacyActiveCount.toLocaleString()}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Active subscriptions</p>
        </div>
      </div>

      {marketplaces.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {marketplaces.map(([marketplace, count]) => (
            <li key={marketplace} className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300">{formatMarketplaceLabel(marketplace)}</span>
              <span className="font-bold tabular-nums text-slate-900 dark:text-white">{count} active</span>
            </li>
          ))}
        </ul>
      )}

      {packageManager.pendingReviewCount > 0 && (
        <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-[11.5px] font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {packageManager.pendingReviewCount} bank-transfer or free request{packageManager.pendingReviewCount === 1 ? "" : "s"} to review
        </p>
      )}
    </Panel>
  );
}
