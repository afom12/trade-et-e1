"use client";

import { type ReactNode, useState } from "react";
import Link from "next/link";
import { ArrowRight, Store } from "lucide-react";
import { marketplaces, type Marketplace } from "@/lib/new-pkgcontroller/policy";
import { formatMarketplaceLabel } from "@/lib/seller-package-cart";
import { packagesHrefFrom } from "@/lib/seller-return-to";

interface ListingsMarketplaceFilterProps {
  /** Listings for each marketplace that has a company listing store. */
  content: Partial<Record<Marketplace, ReactNode>>;
  defaultMarketplace?: Marketplace;
  allowedMarketplaces?: readonly Marketplace[];
  /** Lets "View packages" open that marketplace and come back here after payment. */
  companyId?: string;
  /** The seller's products per marketplace: shown on the tabs and used to point to them. */
  productCounts?: Partial<Record<Marketplace, number>>;
}

/**
 * Filters My Listings by the marketplaces defined in the Package Manager.
 * Only marketplaces with company listings render a panel; the rest explain
 * where their products are managed.
 */
export function ListingsMarketplaceFilter({
  content,
  defaultMarketplace = "INTERNATIONAL_B2B",
  allowedMarketplaces,
  companyId,
  productCounts = {},
}: ListingsMarketplaceFilterProps) {
  const displayedMarketplaces = allowedMarketplaces ?? marketplaces;
  const initialActive = displayedMarketplaces.includes(defaultMarketplace)
    ? defaultMarketplace
    : displayedMarketplaces[0] ?? defaultMarketplace;
  const [active, setActive] = useState<Marketplace>(initialActive);

  const select = (marketplace: Marketplace) => {
    setActive(marketplace);
    const url = new URL(window.location.href);
    url.searchParams.set("marketplace", marketplace);
    url.searchParams.delete("tab");
    window.history.replaceState(null, "", url.toString());
  };

  // This tab is empty but others have products: point the seller to them.
  const elsewhere = (productCounts[active] ?? 0) > 0
    ? []
    : displayedMarketplaces.filter((marketplace) => (productCounts[marketplace] ?? 0) > 0);

  return (
    <div className="space-y-4 sm:space-y-6">
      <nav aria-label="Filter listings by marketplace" className="-mx-3 overflow-x-auto px-3 sm:-mx-5 sm:px-5 md:mx-0 md:px-0">
        <div className="flex w-max gap-2 pb-1">
          {displayedMarketplaces.map((marketplace) => (
            <button
              key={marketplace}
              type="button"
              aria-pressed={active === marketplace}
              aria-label={`${formatMarketplaceLabel(marketplace)}${productCounts[marketplace] ? `, ${productCounts[marketplace]} products` : ""}`}
              onClick={() => select(marketplace)}
              className={`min-h-9 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                active === marketplace
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
              }`}
            >
              {formatMarketplaceLabel(marketplace)}
              {productCounts[marketplace] ? (
                <span
                  aria-hidden
                  className={`ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold tabular-nums ${
                    active === marketplace ? "bg-white/25 text-white" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                  }`}
                >
                  {productCounts[marketplace]}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </nav>

      {elsewhere.length > 0 && (
        <div
          role="status"
          className="flex flex-col gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-500/25 dark:bg-emerald-500/10"
        >
          <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
            No products on {formatMarketplaceLabel(active)} yet. Your products are here:
          </p>
          <div className="flex flex-wrap gap-2">
            {elsewhere.map((marketplace) => (
              <button
                key={marketplace}
                type="button"
                onClick={() => select(marketplace)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-semibold text-emerald-800 shadow-xs ring-1 ring-emerald-200 transition-colors hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:bg-white/10 dark:text-emerald-200 dark:ring-emerald-500/30"
              >
                {formatMarketplaceLabel(marketplace)} · {productCounts[marketplace]}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="min-h-0">{content[active] ?? <NoCompanyListings marketplace={active} companyId={companyId} />}</div>
    </div>
  );
}

function NoCompanyListings({ marketplace, companyId }: { marketplace: Marketplace; companyId?: string }) {
  const label = formatMarketplaceLabel(marketplace);
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 px-4 py-12 text-center dark:border-white/10">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400">
        <Store className="h-5 w-5" />
      </div>
      {/* Shown while no live package covers the marketplace. */}
      <p className="text-sm font-semibold text-slate-900 dark:text-white">No active {label} package</p>
      <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">
        With an active {label} package, the products you post show on the {label} marketplace and are listed here.
      </p>
      <Link
        href={
          companyId
            ? packagesHrefFrom(companyId, `/mydashboard/seller/listings?companyId=${companyId}&marketplace=${marketplace}`, { marketplace })
            : "/mydashboard/seller/packages"
        }
        className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
      >
        View packages
      </Link>
    </div>
  );
}
