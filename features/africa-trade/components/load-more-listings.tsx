"use client";

import { useState } from "react";
import { ArrowUp, Loader2 } from "lucide-react";
import type { AfricaListingCard } from "../types";
import { ListingGrid } from "./listing-card";

/**
 * Progressive catalogue: the server renders the first group(s); "Load more"
 * fetches the next group from /api/africa-trade/listings with the same
 * filters, skips anything already shown, and updates `?page=N` with
 * replaceState so a refresh or shared link reproduces the same list. The
 * button is a real link, so it still works without JavaScript.
 */
export function LoadMoreListings({
  initialListings,
  totalCount,
  pageSize,
  loadedGroups,
  maxGroups,
  apiQuery,
  nextHref,
  view,
}: {
  initialListings: AfricaListingCard[];
  totalCount: number;
  pageSize: number;
  loadedGroups: number;
  maxGroups: number;
  /** Catalogue query string without `page`. */
  apiQuery: string;
  /** Link to the next group for no-JS / open-in-new-tab. */
  nextHref: string | null;
  view: "grid" | "list";
}) {
  const [listings, setListings] = useState(initialListings);
  const [groups, setGroups] = useState(loadedGroups);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  const remaining = Math.max(0, totalCount - listings.length);
  // `maxGroups` is the deepest page the API serves (AFRICA_CATALOG_MAX_PAGE).
  const canLoadMore = remaining > 0 && groups < maxGroups;

  async function loadMore(event: React.MouseEvent) {
    event.preventDefault();
    if (state === "loading") return;
    setState("loading");
    const nextGroup = groups + 1;
    try {
      const response = await fetch(`/api/africa-trade/listings?${apiQuery}${apiQuery ? "&" : ""}page=${nextGroup}`);
      if (!response.ok) throw new Error(String(response.status));
      const body = (await response.json()) as { listings: AfricaListingCard[] };
      setListings((current) => {
        const seen = new Set(current.map((item) => `${item.source}:${item.id}`));
        return [...current, ...body.listings.filter((item) => !seen.has(`${item.source}:${item.id}`))];
      });
      setGroups(nextGroup);
      setState("idle");
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("page", String(nextGroup));
        window.history.replaceState(window.history.state, "", url);
      } catch {
        // URL sync is a convenience only.
      }
    } catch {
      setState("error");
    }
  }

  const progress = totalCount ? Math.round((listings.length / totalCount) * 100) : 100;

  return (
    <div>
      <ListingGrid listings={listings} priorityCount={4} columns={3} view={view} />

      <div className="mt-8 flex flex-col items-center gap-3 text-center">
        <p className="text-xs font-bold text-slate-500" aria-live="polite">
          Showing <span className="text-slate-900 dark:text-foreground">{listings.length}</span> of{" "}
          <span className="text-slate-900 dark:text-foreground">{totalCount.toLocaleString("en")}</span> products
          {remaining ? <> · {remaining.toLocaleString("en")} more</> : null}
        </p>
        <div className="h-1 w-48 overflow-hidden rounded-full bg-slate-200 dark:bg-muted" aria-hidden="true">
          <div className="h-full rounded-full bg-[#15803d] transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>

        {canLoadMore && nextHref ? (
          <a
            href={nextHref}
            onClick={loadMore}
            aria-busy={state === "loading"}
            className="inline-flex h-11 min-w-56 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-black text-slate-800 shadow-2xs transition hover:border-emerald-300 hover:text-[#15803d] dark:border-border dark:bg-card dark:text-foreground"
          >
            {state === "loading" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading products…
              </>
            ) : (
              <>Load {Math.min(pageSize, remaining)} more products</>
            )}
          </a>
        ) : listings.length > pageSize ? (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#15803d]"
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            You&apos;ve seen all {totalCount.toLocaleString("en")} products · Back to top
          </button>
        ) : null}

        {state === "error" ? (
          <p role="alert" className="text-xs font-semibold text-red-600">
            More products couldn&apos;t be loaded. Check your connection and try again.
          </p>
        ) : null}
      </div>
    </div>
  );
}
