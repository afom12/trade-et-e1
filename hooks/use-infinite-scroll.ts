"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface UseInfiniteScrollOptions {
  /**
   * Whether there are more items available to load from the data source.
   */
  hasMore: boolean;

  /**
   * Whether an active data fetch (either initial page or append batch) is in-flight.
   */
  isLoading: boolean;

  /**
   * Async or sync handler to fetch and append the next batch of items.
   */
  onLoadMore: () => void | Promise<void>;

  /**
   * Total number of items currently loaded in the feed.
   * Required when using milestone pause checkpoints (`pauseEvery`).
   */
  totalLoadedCount?: number;

  /**
   * Milestone threshold for pausing auto-scroll to show a "View More" checkpoint.
   * e.g. 100 or 108 items (3 pages of 36). Set to 0 or undefined to disable pausing.
   * @default undefined
   */
  pauseEvery?: number;

  /**
   * Viewport lookahead margin for prefetching before reaching the bottom.
   * @default "350px"
   */
  rootMargin?: string;

  /**
   * Intersection threshold required to trigger the callback.
   * @default 0.05
   */
  threshold?: number;

  /**
   * Explicitly disable the observer (e.g. during errors or when feed is empty).
   * @default false
   */
  disabled?: boolean;
}

/**
 * Standardized, high-performance infinite scroll hook with milestone checkpoint support.
 *
 * Adheres to TradeEthiopia performance rules:
 * 1. Zero initial waterfall: Only triggers when the sentinel actually intersects.
 * 2. Concurrency protection: Dual guards via live refs prevent duplicate queries.
 * 3. Lookahead prefetching: Configurable rootMargin (350px default) ensures smooth feed progression.
 * 4. Milestone Checkpoint: Pauses auto-scroll after a set number of products (e.g., 100) to protect memory
 *    and unlock footer reachability, prompting user engagement via "View More".
 * 5. Clean teardown: Automatically disconnects on unmount or when disabled.
 */
export function useInfiniteScroll({
  hasMore,
  isLoading,
  onLoadMore,
  totalLoadedCount,
  pauseEvery,
  rootMargin = "350px",
  threshold = 0.05,
  disabled = false,
}: UseInfiniteScrollOptions) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [resumedAtCount, setResumedAtCount] = useState(0);

  // Pure derived milestone pause state — avoids cascading effect renders
  const effectiveResumedAt =
    totalLoadedCount !== undefined && pauseEvery && totalLoadedCount <= pauseEvery
      ? 0
      : resumedAtCount;

  const isPaused = Boolean(
    pauseEvery &&
      totalLoadedCount !== undefined &&
      totalLoadedCount > 0 &&
      totalLoadedCount >= effectiveResumedAt + pauseEvery
  );

  const onLoadMoreRef = useRef(onLoadMore);
  const isLoadingRef = useRef(isLoading);
  const hasMoreRef = useRef(hasMore);
  const isPausedRef = useRef(isPaused);
  const totalLoadedCountRef = useRef(totalLoadedCount ?? 0);

  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
    isLoadingRef.current = isLoading;
    hasMoreRef.current = hasMore;
    isPausedRef.current = isPaused;
    totalLoadedCountRef.current = totalLoadedCount ?? 0;
  });

  const resume = useCallback(() => {
    setResumedAtCount(totalLoadedCountRef.current);
    void onLoadMoreRef.current();
  }, []);

  useEffect(() => {
    if (disabled || typeof window === "undefined" || !("IntersectionObserver" in window)) {
      return;
    }

    const currentSentinel = sentinelRef.current;
    if (!currentSentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (
          entry?.isIntersecting &&
          hasMoreRef.current &&
          !isLoadingRef.current &&
          !isPausedRef.current
        ) {
          void onLoadMoreRef.current();
        }
      },
      {
        rootMargin,
        threshold,
      }
    );

    observer.observe(currentSentinel);

    return () => {
      observer.disconnect();
    };
  }, [disabled, hasMore, isLoading, isPaused, rootMargin, threshold]);

  return {
    sentinelRef,
    isPaused,
    resume,
  };
}
