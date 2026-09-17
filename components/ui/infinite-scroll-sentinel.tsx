"use client";

import React, { type ReactNode, type RefObject } from "react";
import { Loader2, ArrowUp, RotateCcw, CheckCircle2, AlertCircle, ChevronDown, Sparkles } from "lucide-react";

export interface InfiniteScrollSentinelProps {
  /**
   * Reference to attach to the sentinel trigger element.
   */
  sentinelRef: RefObject<HTMLDivElement | null>;

  /**
   * Whether more items are available to fetch.
   */
  hasMore: boolean;

  /**
   * Whether an append/fetch request is currently in progress.
   */
  isLoading: boolean;

  /**
   * Whether auto-scrolling is temporarily paused at a milestone checkpoint (e.g. after 100 items).
   */
  isPaused?: boolean;

  /**
   * Callback to resume auto-scrolling and fetch the next batch when user clicks "View More".
   */
  onResume?: () => void;

  /**
   * Custom label for the milestone resume button.
   * @default "View More Products"
   */
  resumeButtonLabel?: string;

  /**
   * Number of items currently loaded into the feed (optional, for completion badge).
   */
  totalLoaded?: number;

  /**
   * Human-readable label for items (e.g., "products", "listings", "suppliers").
   * @default "products"
   */
  itemLabel?: string;

  /**
   * Optional error object or message if the last append request failed.
   */
  error?: Error | string | null;

  /**
   * Callback to retry fetching when in an error state.
   */
  onRetry?: () => void;

  /**
   * Custom loading UI (such as skeleton cards) to render when `isLoading` is true.
   */
  loadingContent?: ReactNode;

  /**
   * Whether to display the "Back to top ↑" button on completion.
   * @default true
   */
  showBackToTop?: boolean;

  /**
   * Extra container class name.
   */
  className?: string;
}

/**
 * Standardized UI sentinel for infinite scrolling feeds.
 *
 * Handles:
 * - Loading indicator with spinner or custom skeleton placeholders.
 * - In-place retry for network or database timeouts.
 * - Milestone pause checkpoint after ~100 items to protect memory and unlock footer reachability.
 * - Clean completion pill badge when all items are loaded.
 * - Smooth "Back to top" shortcut.
 */
export function InfiniteScrollSentinel({
  sentinelRef,
  hasMore,
  isLoading,
  isPaused = false,
  onResume,
  resumeButtonLabel = "View More Products",
  totalLoaded,
  itemLabel = "products",
  error,
  onRetry,
  loadingContent,
  showBackToTop = true,
  className = "",
}: InfiniteScrollSentinelProps) {
  const handleScrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const errorMessage = error instanceof Error ? error.message : typeof error === "string" ? error : null;

  return (
    <div className={`w-full py-4 ${className}`}>
      {/* ── 1. ERROR & RETRY STATE ── */}
      {errorMessage && !isLoading && (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 p-4 rounded-2xl bg-rose-50/80 border border-rose-200/80 text-center text-xs font-semibold text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Failed to load more {itemLabel}.</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold transition active:scale-95 shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* ── 2. LOADING STATE ── */}
      {isLoading && (
        <div className="space-y-4">
          {loadingContent}
          <div className="flex items-center justify-center gap-2 py-3 text-xs font-bold text-slate-500">
            <Loader2 className="w-4 h-4 text-[#0d9488] animate-spin shrink-0" />
            <span>Loading more {itemLabel}…</span>
          </div>
        </div>
      )}

      {/* ── 3. MILESTONE CHECKPOINT (PAUSED AFTER ~100 PRODUCTS) ── */}
      {isPaused && hasMore && !isLoading && !errorMessage && (
        <div className="flex flex-col items-center justify-center gap-3.5 py-6 px-4 my-2 text-center rounded-2xl bg-gradient-to-b from-teal-50/70 via-white to-slate-50/70 border border-teal-100/90 shadow-2xs">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-teal-100/80 border border-teal-200/90 text-[11px] font-extrabold text-teal-900 tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-[#0d9488]" />
            <span>
              {totalLoaded ? `You've explored ${totalLoaded} ${itemLabel}` : `100+ ${itemLabel} explored`}
            </span>
          </div>

          <p className="text-xs text-slate-600 max-w-md font-medium">
            Keep exploring more verified wholesale selections, or review footer resources below.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {onResume && (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs sm:text-sm font-bold shadow-sm transition active:scale-95"
              >
                <span>{resumeButtonLabel}</span>
                <ChevronDown className="w-4 h-4" />
              </button>
            )}

            {showBackToTop && (
              <button
                type="button"
                onClick={handleScrollToTop}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition shadow-2xs"
              >
                <ArrowUp className="w-3.5 h-3.5 text-slate-500" />
                <span>Back to top</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── 4. SENTINEL TRIGGER (OBSERVED DOM ELEMENT) ── */}
      {hasMore && !errorMessage && !isPaused && (
        <div
          ref={sentinelRef}
          aria-hidden="true"
          className="h-10 w-full pointer-events-none opacity-0"
        />
      )}

      {/* ── 5. COMPLETION STATE (ALL ITEMS LOADED) ── */}
      {!hasMore && !isLoading && !errorMessage && totalLoaded !== undefined && totalLoaded > 0 && (
        <div className="flex flex-col items-center justify-center gap-3 pt-6 pb-2 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-100 border border-slate-200/80 text-xs font-extrabold text-slate-600 shadow-2xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0d9488]" />
            <span>All {totalLoaded} {itemLabel} loaded</span>
          </div>

          {showBackToTop && (
            <button
              type="button"
              onClick={handleScrollToTop}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0d9488] hover:text-[#0f766e] transition-colors py-1"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>Back to top</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
