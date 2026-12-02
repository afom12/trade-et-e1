"use client";

import Link from "next/link";
import { AlertTriangle, Anchor, Building2, Globe2, Network, Store } from "lucide-react";
import {
  EXPIRY_WARNING_DAYS,
  type SellerMarketplace,
  type SellerMarketplaceOverview,
  type SellerPackageEntry,
} from "@/lib/seller-package-display";

export const MARKETPLACE_DISPLAY: Record<
  SellerMarketplace,
  { label: string; icon: typeof Globe2; bar: string; iconBg: string; ring: string }
> = {
  INTERNATIONAL_B2B: {
    label: "International B2B",
    icon: Anchor,
    bar: "bg-emerald-500",
    iconBg: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    ring: "border-emerald-300 ring-1 ring-emerald-300 dark:border-emerald-700 dark:ring-emerald-700",
  },
  AFRICA_B2B: {
    label: "Africa Regional",
    icon: Globe2,
    bar: "bg-purple-500",
    iconBg: "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
    ring: "border-purple-300 ring-1 ring-purple-300 dark:border-purple-700 dark:ring-purple-700",
  },
  GLOBAL_MARKET: {
    label: "Global Market",
    icon: Network,
    bar: "bg-slate-500",
    iconBg: "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-200",
    ring: "border-slate-400 ring-1 ring-slate-400 dark:border-slate-500 dark:ring-slate-500",
  },
  LOCAL_B2B: {
    label: "Local B2B",
    icon: Building2,
    bar: "bg-blue-500",
    iconBg: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
    ring: "border-blue-300 ring-1 ring-blue-300 dark:border-blue-700 dark:ring-blue-700",
  },
  LOCAL_SHOP: {
    label: "Local Market",
    icon: Store,
    bar: "bg-teal-500",
    iconBg: "bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
    ring: "border-teal-300 ring-1 ring-teal-300 dark:border-teal-700 dark:ring-teal-700",
  },
};

/**
 * Post Product's "My packages" panel: per marketplace, posts remaining and
 * expiry, plus active, awaiting-payment and recently expired packages.
 * Display only — the create APIs enforce posting access.
 */
export function SellerPackagesPanel({
  marketplaces,
  companyId,
  active,
  onSelect,
}: {
  marketplaces: SellerMarketplaceOverview[];
  companyId: string;
  /** Marketplace currently being posted to; highlighted. */
  active: SellerMarketplace | null;
  onSelect: (marketplace: SellerMarketplace) => void;
}) {
  const query = `companyId=${encodeURIComponent(companyId)}`;
  return (
    <section
      aria-label="My packages"
      className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-white/10 dark:bg-white/5"
    >
      <div className="flex items-center justify-between px-1 pt-0.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">My packages</h2>
        <Link
          href={`/mydashboard/seller/packages?${query}`}
          className="rounded text-xs font-semibold text-emerald-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-emerald-300"
        >
          Manage packages
        </Link>
      </div>
      {marketplaces.map((overview) => (
        <MarketplaceCard
          key={overview.marketplace}
          overview={overview}
          query={query}
          active={overview.marketplace === active}
          onSelect={() => onSelect(overview.marketplace)}
        />
      ))}
    </section>
  );
}

function MarketplaceCard({
  overview,
  query,
  active,
  onSelect,
}: {
  overview: SellerMarketplaceOverview;
  query: string;
  active: boolean;
  onSelect: () => void;
}) {
  const { label, icon: Icon, bar, iconBg, ring } = MARKETPLACE_DISPLAY[overview.marketplace];
  const usedPercent = overview.maxListings > 0 ? Math.min(100, Math.round((overview.used / overview.maxListings) * 100)) : 0;
  const hasPending = overview.packages.some((pkg) => pkg.status === "PENDING");
  const limitReached = overview.canPost && overview.remaining === 0;
  const expiringSoon = overview.daysLeft !== null && overview.daysLeft <= EXPIRY_WARNING_DAYS;
  const packagesHref = `/mydashboard/seller/packages?${query}`;
  const expiryText = overview.expiresOn
    ? `Expires ${overview.expiresOn} · ${overview.daysLeft === 0 ? "ends today" : `${overview.daysLeft} ${overview.daysLeft === 1 ? "day" : "days"} left`}`
    : null;

  return (
    <div
      className={`rounded-xl border p-3 transition-colors ${
        active ? `bg-white dark:bg-slate-900/60 ${ring}` : "border-slate-100 bg-slate-50/70 dark:border-white/5 dark:bg-white/[0.03]"
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={active}
        className="flex w-full items-center gap-2 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      >
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-bold text-slate-900 dark:text-white">{label}</span>
        {active ? (
          <span className="shrink-0 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-white dark:text-slate-900">
            Posting here
          </span>
        ) : (
          <span className="shrink-0 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Post here</span>
        )}
      </button>

      {overview.canPost ? (
        <div className="mt-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            <span className={`text-lg font-extrabold ${limitReached ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-white"}`}>
              {overview.remaining}
            </span>{" "}
            of {overview.maxListings} posts left
          </p>
          <div
            className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10"
            role="progressbar"
            aria-label={`${label} listings used`}
            aria-valuemin={0}
            aria-valuemax={overview.maxListings}
            aria-valuenow={Math.min(overview.used, overview.maxListings)}
          >
            <div className={`h-full rounded-full ${limitReached ? "bg-rose-500" : bar}`} style={{ width: `${usedPercent}%` }} />
          </div>
          <p className={`mt-1.5 text-xs ${expiringSoon ? "font-semibold text-amber-700 dark:text-amber-300" : "text-slate-500 dark:text-slate-400"}`}>
            {expiryText ?? "No expiry"}
          </p>
          {(limitReached || expiringSoon) && (
            <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 p-2 text-[11px] leading-snug text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
              <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>
                {limitReached ? (
                  <>
                    All posts used. Deleting posts doesn&apos;t give them back.{" "}
                    <Link href={packagesHref} className="font-semibold underline">Upgrade or buy more posts</Link>.
                  </>
                ) : (
                  <>
                    Expires soon. <Link href={packagesHref} className="font-semibold underline">Renew</Link> to keep posting.
                  </>
                )}
              </span>
            </p>
          )}
        </div>
      ) : (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {hasPending
            ? "Awaiting payment confirmation. Posting unlocks once it is confirmed."
            : overview.packages.length
              ? "Package expired. Renew to post again."
              : "No package yet."}
        </p>
      )}

      {overview.packages.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-slate-200/70 pt-2.5 dark:border-white/10">
          {overview.packages.map((pkg) => (
            <PackageRow key={pkg.id} pkg={pkg} />
          ))}
        </ul>
      )}

      {!overview.canPost && !hasPending && (
        <Link
          href={packagesHref}
          className="mt-2.5 flex min-h-8 items-center justify-center rounded-lg border border-emerald-600 px-3 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-emerald-500 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
        >
          {overview.packages.length ? "Renew package" : "Get a package"}
        </Link>
      )}
    </div>
  );
}

const STATUS_BADGE: Record<SellerPackageEntry["status"], { label: string; className: string }> = {
  ACTIVE: { label: "Active", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" },
  PENDING: { label: "Pending", className: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300" },
  EXPIRED: { label: "Expired", className: "bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-400" },
};

function PackageRow({ pkg }: { pkg: SellerPackageEntry }) {
  const badge = STATUS_BADGE[pkg.status];
  const timing =
    pkg.status === "PENDING"
      ? "Awaiting payment"
      : pkg.status === "EXPIRED"
        ? pkg.endsOn ? `Ended ${pkg.endsOn}` : "Expired"
        : pkg.daysLeft !== null
          ? pkg.daysLeft === 0 ? "Ends today" : `${pkg.daysLeft} ${pkg.daysLeft === 1 ? "day" : "days"} left`
          : "No expiry";
  const endingSoon = pkg.daysLeft !== null && pkg.daysLeft <= EXPIRY_WARNING_DAYS;
  return (
    <li className="py-1 text-xs" title={pkg.name}>
      <div className="flex items-center gap-1.5">
        <span className={`shrink-0 rounded px-1.5 py-px text-[10px] font-bold uppercase ${badge.className}`}>{badge.label}</span>
        <span
          className={`min-w-0 flex-1 truncate ${
            pkg.status === "EXPIRED" ? "text-slate-400 dark:text-slate-500" : "font-semibold text-slate-800 dark:text-slate-100"
          }`}
        >
          {pkg.name}
        </span>
      </div>
      <p className="mt-0.5 flex justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span>
          {pkg.maxListings} {pkg.maxListings === 1 ? "post" : "posts"}
        </span>
        <span className={endingSoon ? "font-semibold text-amber-700 dark:text-amber-300" : undefined}>{timing}</span>
      </p>
    </li>
  );
}
