"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { History } from "lucide-react";
import { CountryFlag } from "@/components/country-flag";
import { RECENT_KEY, clearRecentlyViewed, recordRecentlyViewed, useListingStore, type ListingSnapshot } from "../lib/browser-store";
import { Carousel } from "./carousel";

/** Records the current product in this browser's "Recently viewed" list (public facts only). */
export function RecordRecentlyViewed({ snapshot }: { snapshot: ListingSnapshot }) {
  useEffect(() => {
    recordRecentlyViewed(snapshot);
    // Record once per product.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot.key]);
  return null;
}

/**
 * "Recently viewed" strip. Rendered only in the browser (localStorage) and
 * only when there is something to show; `excludeKey` hides the product the
 * buyer is currently looking at.
 */
export function RecentlyViewed({ excludeKey, className = "" }: { excludeKey?: string; className?: string }) {
  const items = useListingStore(RECENT_KEY).filter((item) => item.key !== excludeKey);
  if (!items.length) return null;

  return (
    <section aria-labelledby="recently-viewed-heading" className={className}>
      <Carousel
        title="Recently viewed"
        titleId="recently-viewed-heading"
        icon={<History className="h-4 w-4 text-[#15803d]" aria-hidden="true" />}
        action={
          <button type="button" onClick={clearRecentlyViewed} className="text-[11px] font-bold text-slate-400 hover:text-slate-700">
            Clear history
          </button>
        }
      >
        {items.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className="group flex w-44 shrink-0 snap-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-2 shadow-2xs transition hover:border-emerald-300 dark:border-border dark:bg-card sm:w-56"
          >
            <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-50 dark:bg-muted">
              {item.image ?? item.sampleImage ? <Image src={(item.image ?? item.sampleImage)!} alt="" fill sizes="56px" className="object-cover" /> : null}
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-[11px] font-black leading-snug text-slate-900 group-hover:text-[#15803d] dark:text-foreground">{item.title}</span>
              <span className="mt-0.5 block truncate text-[11px] font-black text-[#15803d] dark:text-africa-ink">{item.priceText}</span>
              {item.countryCode ? (
                <span className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-500">
                  <span aria-hidden="true" className="inline-flex">
                    <CountryFlag code={item.countryCode} width={14} height={10} className="h-2.5 w-3.5 rounded-[1px]" />
                  </span>
                  <span className="truncate">{item.countryName}</span>
                </span>
              ) : null}
            </span>
          </Link>
        ))}
      </Carousel>
    </section>
  );
}

export type { ListingSnapshot };
