"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { GitCompareArrows, Package, X } from "lucide-react";
import {
  COMPARE_KEY,
  COMPARE_LIMIT,
  clearCompare,
  removeFromCompare,
  toggleCompare,
  useListingStore,
  type ListingSnapshot,
} from "../lib/browser-store";

/** Small "Compare" toggle shown on product cards (max 4 products). */
export function CompareToggle({ snapshot, className = "" }: { snapshot: ListingSnapshot; className?: string }) {
  const items = useListingStore(COMPARE_KEY);
  const active = items.some((item) => item.key === snapshot.key);
  const [full, setFull] = useState(false);

  useEffect(() => {
    if (!full) return;
    const timer = window.setTimeout(() => setFull(false), 2200);
    return () => window.clearTimeout(timer);
  }, [full]);

  return (
    // Callers position it (e.g. "absolute bottom-2 right-2"); default to relative so the
    // "max 4" bubble has an anchor. Never both: "relative" would override "absolute".
    <span className={className.includes("absolute") ? className : `relative ${className}`}>
      <button
        type="button"
        aria-pressed={active}
        aria-label={active ? `Remove ${snapshot.title} from comparison` : `Add ${snapshot.title} to comparison`}
        title={active ? "Remove from comparison" : "Compare"}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (!toggleCompare(snapshot)) setFull(true);
        }}
        className={`flex h-8 items-center gap-1 rounded-full px-2.5 text-[10px] font-black shadow-sm backdrop-blur-md transition ${
          active ? "bg-[#15803d] text-white" : "bg-white/90 text-slate-700 hover:bg-white"
        }`}
      >
        <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{active ? "Added" : "Compare"}</span>
      </button>
      {full ? (
        <span role="status" className="absolute bottom-full right-0 mb-1 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[10px] font-bold text-white shadow">
          Compare up to {COMPARE_LIMIT} products
        </span>
      ) : null}
    </span>
  );
}

/**
 * Floating comparison tray. Sits above the platform's mobile tab bar and is
 * centred on desktop so it never covers the global chat button.
 */
export function CompareTray({ raised = false }: { raised?: boolean }) {
  const items = useListingStore(COMPARE_KEY);
  if (!items.length) return null;
  const href = `/marketplace/africa/compare?items=${encodeURIComponent(items.map((item) => item.key).join(","))}`;
  // `raised` clears the product page's sticky action bar on mobile.
  const bottom = raised ? "bottom-[calc(8rem+env(safe-area-inset-bottom))]" : "bottom-[calc(4.25rem+env(safe-area-inset-bottom))]";

  return (
    <>
    {/* In-flow spacer: the tray floats over the page, so reserve its height at the end
        of the content — otherwise the last row (e.g. gallery thumbnails) can never be uncovered. */}
    <div aria-hidden="true" className="h-20" />
    <div className={`pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 lg:bottom-5 ${bottom}`}>
      <div
        role="region"
        aria-label="Products selected for comparison"
        className="pointer-events-auto flex w-full max-w-2xl items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 p-2.5 shadow-[0_18px_40px_-16px_rgba(15,23,42,0.45)] backdrop-blur-md dark:border-border dark:bg-card/95"
      >
        <ul className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto [scrollbar-width:none]">
          {items.map((item: ListingSnapshot) => (
            <li key={item.key} className="relative shrink-0">
              <div title={item.title} className="relative h-11 w-11 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                {item.image ?? item.sampleImage ? (
                  <Image src={(item.image ?? item.sampleImage)!} alt="" fill sizes="44px" className="object-cover" />
                ) : (
                  <Package className="absolute inset-0 m-auto h-4 w-4 text-slate-300" aria-hidden="true" />
                )}
              </div>
              <button
                type="button"
                onClick={() => removeFromCompare(item.key)}
                aria-label={`Remove ${item.title} from comparison`}
                className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white shadow"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </li>
          ))}
          {Array.from({ length: COMPARE_LIMIT - items.length }, (_, index) => (
            <li key={`slot-${index}`} aria-hidden="true" className="hidden h-11 w-11 shrink-0 rounded-lg border border-dashed border-slate-200 sm:block" />
          ))}
        </ul>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={clearCompare} className="hidden text-[11px] font-bold text-slate-500 hover:text-slate-900 sm:inline">
            Clear
          </button>
          {items.length >= 2 ? (
            <Link href={href} className="flex h-10 items-center gap-1.5 rounded-xl bg-[#15803d] px-4 text-xs font-black text-white shadow-sm hover:bg-[#166534]">
              <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
              Compare ({items.length})
            </Link>
          ) : (
            <span className="flex h-10 items-center rounded-xl bg-slate-100 px-3 text-[11px] font-bold text-slate-500">Select 1 more to compare</span>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
