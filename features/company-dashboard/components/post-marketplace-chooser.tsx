"use client";

import { type ReactNode, useState } from "react";
import { ArrowLeft, ArrowRight, LockKeyhole } from "lucide-react";
import {
  MARKETPLACE_TAB,
  SELLER_MARKETPLACES,
  type SellerMarketplace,
  type SellerMarketplaceOverview,
} from "@/lib/seller-package-display";
import { MARKETPLACE_DISPLAY, SellerPackagesPanel } from "@/features/company-dashboard/components/seller-packages-panel";

const CARD_COPY: Record<SellerMarketplace, { title: string; badge: string; description: string }> = {
  INTERNATIONAL_B2B: { title: "International B2B", badge: "Export • USD", description: "Export listings for verified international buyers." },
  AFRICA_B2B: { title: "Africa Regional", badge: "AfCFTA", description: "Listed on the Africa marketplace for buyers across the continent." },
  GLOBAL_MARKET: { title: "Global Market", badge: "Worldwide", description: "Listed on the Global Market for buyers worldwide." },
  LOCAL_B2B: { title: "Local B2B Wholesale", badge: "Wholesale • ETB", description: "Wholesale listings for Ethiopian businesses and institutions." },
  LOCAL_SHOP: { title: "Local Market", badge: "Retail • ETB", description: "Retail ads for consumers across Ethiopia." },
};

/** Short posting state for a marketplace: posts left, or why it is locked. */
function postingStatus(overview: SellerMarketplaceOverview | undefined): { canPost: boolean; text: string } {
  if (!overview) return { canPost: false, text: "Package required" };
  if (overview.trial?.status === "ACTIVE") {
    return overview.remaining > 0
      ? { canPost: true, text: `Free trial until ${overview.trial.endsOn}` }
      : { canPost: false, text: overview.trial.posts === 1 ? "Trial post used" : "Trial posts used" };
  }
  if (overview.trial?.status === "ENDED") return { canPost: false, text: "Trial ended" };
  if (overview.canPost) {
    return {
      canPost: true,
      text: overview.remaining === 0 ? "Listing limit reached" : `${overview.remaining} ${overview.remaining === 1 ? "post" : "posts"} left`,
    };
  }
  if (overview.packages.some((pkg) => pkg.status === "PENDING")) return { canPost: false, text: "Awaiting payment confirmation" };
  if (overview.packages.some((pkg) => pkg.status === "EXPIRED")) return { canPost: false, text: "Package expired" };
  return { canPost: false, text: "Package required" };
}

/**
 * Post Product: the seller first chooses one of the five marketplaces; its
 * form renders only after that choice. "My packages" sits beside the content
 * and highlights the chosen marketplace.
 */
export function PostMarketplaceChooser({
  companyId,
  initialMarketplace,
  marketplaces,
  content,
}: {
  companyId: string;
  /** Pre-selected marketplace from an explicit `?tab=` link; null shows the chooser. */
  initialMarketplace: SellerMarketplace | null;
  marketplaces: SellerMarketplaceOverview[];
  content: Record<SellerMarketplace, ReactNode>;
}) {
  const [selected, setSelected] = useState<SellerMarketplace | null>(initialMarketplace);
  const overviewFor = (marketplace: SellerMarketplace) => marketplaces.find((row) => row.marketplace === marketplace);

  const choose = (marketplace: SellerMarketplace | null) => {
    setSelected(marketplace);
    const url = new URL(window.location.href);
    if (marketplace) url.searchParams.set("tab", MARKETPLACE_TAB[marketplace]);
    else url.searchParams.delete("tab");
    window.history.replaceState(null, "", url.toString());
  };

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <div className="min-w-0">
        {selected ? (
          <SelectedMarketplace marketplace={selected} status={postingStatus(overviewFor(selected))} onChange={() => choose(null)}>
            {content[selected]}
          </SelectedMarketplace>
        ) : (
          <section aria-labelledby="choose-marketplace-heading" className="py-2 sm:py-4">
            <h1 id="choose-marketplace-heading" className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Where do you want to post?
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Choose a marketplace first. Your packages decide where you can post and how many posts you have.
            </p>
            <div className="mt-4 grid gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-4">
              {SELLER_MARKETPLACES.filter((marketplace) =>
                marketplaces.some((m) => m.marketplace === marketplace)
              ).map((marketplace) => {
                const { title, badge, description } = CARD_COPY[marketplace];
                const { icon: Icon, iconBg } = MARKETPLACE_DISPLAY[marketplace];
                return (
                  <button
                    key={marketplace}
                    type="button"
                    onClick={() => choose(marketplace)}
                    className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-emerald-400 active:scale-[0.99] sm:p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:border-white/10 dark:bg-white/5 dark:focus-visible:ring-offset-slate-900"
                  >
                    <span className="flex items-center gap-3">
                      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-base font-bold text-slate-900 dark:text-white">{title}</span>
                        <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">{badge}</span>
                      </span>
                    </span>
                    <span className="mb-3 mt-2.5 block text-[13px] leading-5 text-slate-600 dark:text-slate-300 sm:mb-4 sm:mt-3 sm:text-sm">{description}</span>
                    <span className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-white/10">
                      <StatusText {...postingStatus(overviewFor(marketplace))} />
                      <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <aside className="min-w-0 lg:sticky lg:top-4">
        <SellerPackagesPanel marketplaces={marketplaces} companyId={companyId} active={selected} onSelect={choose} />
      </aside>
    </div>
  );
}

function StatusText({ canPost, text }: { canPost: boolean; text: string }) {
  return canPost ? (
    <span className="font-semibold text-emerald-700 dark:text-emerald-300">{text}</span>
  ) : (
    <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-300">
      <LockKeyhole className="h-3.5 w-3.5" aria-hidden />
      {text}
    </span>
  );
}

function SelectedMarketplace({
  marketplace,
  status,
  onChange,
  children,
}: {
  marketplace: SellerMarketplace;
  status: { canPost: boolean; text: string };
  onChange: () => void;
  children: ReactNode;
}) {
  const { title } = CARD_COPY[marketplace];
  const { icon: Icon, iconBg } = MARKETPLACE_DISPLAY[marketplace];
  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 dark:border-white/10 dark:bg-white/5 sm:flex-wrap sm:px-4 sm:py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
            <Icon className="h-4 w-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm text-slate-600 dark:text-slate-300">
              Posting to <span className="font-bold text-slate-900 dark:text-white">{title}</span>
            </p>
            <p className="text-xs">
              <StatusText {...status} />
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onChange}
          aria-label="Change marketplace"
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          <span className="sm:hidden">Change</span>
          <span className="hidden sm:inline">Change marketplace</span>
        </button>
      </div>
      {children}
    </div>
  );
}
