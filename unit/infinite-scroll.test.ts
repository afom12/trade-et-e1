import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { InfiniteScrollSentinel } from "../components/ui/infinite-scroll-sentinel";
import { useInfiniteScroll } from "../hooks/use-infinite-scroll";

test("InfiniteScrollSentinel renders completion badge and back to top when all items are loaded", () => {
  const dummyRef = { current: null };
  const html = renderToStaticMarkup(
    React.createElement(InfiniteScrollSentinel, {
      sentinelRef: dummyRef,
      hasMore: false,
      isLoading: false,
      totalLoaded: 64,
      itemLabel: "export products",
    })
  );

  assert.ok(html.includes("All 64 export products loaded"), "Should display total loaded count and item label");
  assert.ok(html.includes("Back to top"), "Should display back to top button by default");
});

test("InfiniteScrollSentinel renders loading state with spinner when isLoading is true", () => {
  const dummyRef = { current: null };
  const html = renderToStaticMarkup(
    React.createElement(InfiniteScrollSentinel, {
      sentinelRef: dummyRef,
      hasMore: true,
      isLoading: true,
      itemLabel: "listings",
    })
  );

  assert.ok(html.includes("Loading more listings"), "Should display loading message");
  assert.ok(!html.includes("All listings loaded"), "Should not show completion badge while loading");
});

test("InfiniteScrollSentinel renders error banner and retry button when an error occurs", () => {
  const dummyRef = { current: null };
  const html = renderToStaticMarkup(
    React.createElement(InfiniteScrollSentinel, {
      sentinelRef: dummyRef,
      hasMore: true,
      isLoading: false,
      error: new Error("Network connection dropped"),
      onRetry: () => {},
      itemLabel: "products",
    })
  );

  assert.ok(html.includes("Failed to load more products"), "Should show error banner");
  assert.ok(html.includes("Retry"), "Should show retry button");
});

test("InfiniteScrollSentinel renders sentinel trigger element when hasMore is true and not loading", () => {
  const dummyRef = { current: null };
  const html = renderToStaticMarkup(
    React.createElement(InfiniteScrollSentinel, {
      sentinelRef: dummyRef,
      hasMore: true,
      isLoading: false,
      itemLabel: "products",
    })
  );

  assert.ok(html.includes("aria-hidden=\"true\""), "Should render sentinel div with aria-hidden");
  assert.ok(html.includes("opacity-0"), "Sentinel div should be visually transparent");
});

test("InfiniteScrollSentinel renders milestone checkpoint card when isPaused is true", () => {
  const dummyRef = { current: null };
  const html = renderToStaticMarkup(
    React.createElement(InfiniteScrollSentinel, {
      sentinelRef: dummyRef,
      hasMore: true,
      isLoading: false,
      isPaused: true,
      totalLoaded: 108,
      itemLabel: "export products",
      resumeButtonLabel: "View More Products (Continue Scrolling)",
      onResume: () => {},
    })
  );

  assert.ok(html.includes("You&#x27;ve explored 108 export products") || html.includes("You've explored 108 export products"), "Should show explored milestone count");
  assert.ok(html.includes("View More Products (Continue Scrolling)"), "Should show resume button");
  assert.ok(!html.includes("opacity-0"), "Should NOT render the invisible auto-scroll trigger while paused");
});

test("useInfiniteScroll function signature and export contract", () => {
  assert.equal(typeof useInfiniteScroll, "function");
});

