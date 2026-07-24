"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { X, Store, Globe, Handshake, ChevronRight, ArrowUpRight, Building2 } from "lucide-react";
import {
  type MarketplaceKey,
  getMarketplaceCategories,
  getCategoryHref,
  MARKETPLACE_META,
} from "@/features/marketplaces/data/marketplace-categories";
import jijiProductsJson from "@/files/jiji-ethiopia-products.json";
import { FEATURED_PRODUCTS_DATABASE } from "@/features/marketplaces/data/b2b-products";
import { OLD_TRADETHIOPIA_LISTINGS } from "@/features/marketplaces/data/tradethiopia-listings";

const MARKETPLACE_TABS: { key: MarketplaceKey; label: string; icon: LucideIcon }[] = [
  { key: "local", label: "Local", icon: Store },
  { key: "local_b2b", label: "Local B2B", icon: Building2 },
  { key: "africa", label: "Africa", icon: Globe },
  { key: "global", label: "Global", icon: Globe },
  { key: "b2b", label: "Intl B2B", icon: Handshake },
];

function detectMarketplace(pathname: string | null): MarketplaceKey {
  if (!pathname) return "local";
  if (typeof window !== "undefined" && window.location.search.includes("scope=local")) return "local_b2b";
  if (pathname.startsWith("/marketplace/b2b") || pathname.startsWith("/b2b")) return "b2b";
  if (pathname.startsWith("/marketplace/africa")) return "africa";
  if (pathname.startsWith("/global")) return "global";
  return "local";
}

/** Mirrors the raw-category mapping used by /marketplace/local/products so counts stay accurate. */
function mapJijiCategory(raw: string): string {
  if (raw === "Vehicles") return "Vehicles";
  if (raw === "Mobile Phones" || raw === "Electronics") return "Electronics";
  if (raw === "Real Estate") return "Real Estate";
  if (raw === "Furniture") return "Furniture & Decor";
  if (raw === "Fashion") return "Fashion & Apparel";
  return "Electronics";
}

interface CategoriesSheetProps {
  open: boolean;
  onClose: () => void;
}

export function CategoriesSheet({ open, onClose }: CategoriesSheetProps) {
  const pathname = usePathname();
  const [activeMarketplace, setActiveMarketplace] = useState<MarketplaceKey>(() => detectMarketplace(pathname));
  const [trackedPathname, setTrackedPathname] = useState(pathname);

  // Re-sync the active tab to whatever marketplace the user is currently on whenever the page changes.
  if (pathname !== trackedPathname) {
    setTrackedPathname(pathname);
    setActiveMarketplace(detectMarketplace(pathname));
  }

  const localCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    (jijiProductsJson as { category: string }[]).forEach((item) => {
      const id = mapJijiCategory(item.category);
      counts[id] = (counts[id] || 0) + 1;
    });
    return counts;
  }, []);

  const b2bCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    [...OLD_TRADETHIOPIA_LISTINGS.map((i) => i.category), ...FEATURED_PRODUCTS_DATABASE.map((i) => i.category)].forEach(
      (cat) => {
        counts[cat] = (counts[cat] || 0) + 1;
      }
    );
    return counts;
  }, []);

  const categories = getMarketplaceCategories(activeMarketplace);
  const meta = MARKETPLACE_META[activeMarketplace];
  const countsFor = activeMarketplace === "local" ? localCounts : activeMarketplace === "b2b" ? b2bCounts : null;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-[95] bg-slate-950/50 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Rolling-up Sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Browse categories"
        className={`fixed inset-x-0 bottom-0 z-[96] flex max-h-[85vh] flex-col overflow-hidden rounded-t-[2rem] bg-white shadow-[0_-8px_40px_rgba(0,0,0,0.18)] transition-transform duration-300 ease-out lg:hidden ${
          open ? "translate-y-0" : "translate-y-full"
        }`}
      >
        {/* Drag handle */}
        <div className="flex flex-shrink-0 justify-center bg-white pt-2.5 pb-1">
          <span className="h-1.5 w-10 rounded-full bg-slate-200" />
        </div>

        {/* Header */}
        <div className="flex flex-shrink-0 items-center justify-between px-4 pb-3">
          <div>
            <h2 className="text-base font-black text-[#0c244b]">Browse Categories</h2>
            <p className="text-[11px] font-medium text-slate-400">Pick a marketplace, then a category</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close categories"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 active:scale-95 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Marketplace tab-switcher */}
        <div className="flex flex-shrink-0 gap-2 px-4 pb-3">
          {MARKETPLACE_TABS.map((tab) => {
            const isActive = activeMarketplace === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveMarketplace(tab.key)}
                className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-2xl border py-2.5 text-center active:scale-95 transition ${
                  isActive
                    ? "text-white border-transparent shadow-md"
                    : "text-slate-500 border-slate-200 bg-white hover:bg-slate-50"
                }`}
                style={isActive ? { backgroundColor: MARKETPLACE_META[tab.key].accent } : undefined}
              >
                <tab.icon className="h-4 w-4" />
                <span className="text-[9.5px] font-extrabold leading-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable category list */}
        <div className="flex-1 overflow-y-auto px-4 pb-6">
          <Link
            href={meta.rootHref}
            onClick={onClose}
            className="mb-2.5 flex items-center gap-3 rounded-2xl border p-3.5 active:scale-[0.98] transition"
            style={{ backgroundColor: `${meta.accent}0d`, borderColor: `${meta.accent}33` }}
          >
            <div
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: meta.accent }}
            >
              <ArrowUpRight className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-extrabold text-[#0c244b]">Visit {meta.label}</p>
              <p className="text-[10px] font-medium text-slate-500">Browse every category &amp; listing</p>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-300" />
          </Link>

          <p className="px-0.5 pb-1.5 pt-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
            {meta.label} Categories
          </p>

          <div className="space-y-1.5">
            {categories.map((cat) => {
              const count = countsFor ? countsFor[cat.id] ?? 0 : null;
              return (
                <Link
                  key={cat.id}
                  href={getCategoryHref(activeMarketplace, cat.id)}
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-3 active:scale-[0.98] hover:border-slate-300 hover:bg-white transition"
                >
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700">
                    <cat.icon className="h-4 w-4" style={{ color: meta.accent }} />
                  </div>
                  <span className="flex-1 text-xs font-bold text-slate-800 leading-tight">{cat.label}</span>
                  {count !== null && (
                    <span className="text-[9.5px] font-bold text-slate-400">
                      {count} listing{count === 1 ? "" : "s"}
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 text-slate-300 flex-shrink-0" />
                </Link>
              );
            })}
          </div>
        </div>

        {/* Safe area for iOS devices */}
        <div className="h-[env(safe-area-inset-bottom)] flex-shrink-0" />
      </div>
    </>
  );
}
