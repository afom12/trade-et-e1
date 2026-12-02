"use client";

import { useEffect, useRef } from "react";

/**
 * Keeps a fetcher running on an interval while the tab is actually being looked
 * at, and refetches immediately when the user comes back to it.
 *
 * Lead conversations need to feel live, but the app has no WebSocket or SSE
 * layer and runs on serverless functions where long-lived connections are
 * unreliable. Short polling is the dependable option; pausing it on hidden tabs
 * is what keeps that from turning into a permanent background request loop.
 */
export function useLivePoll(
  callback: () => void | Promise<void>,
  intervalMs: number,
  enabled = true
) {
  // Held in a ref so a caller re-creating the callback each render doesn't
  // restart the interval and reset the polling cadence.
  const savedCallback = useRef(callback);
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return;

    let timer: ReturnType<typeof setInterval> | null = null;

    const run = () => {
      if (document.visibilityState === "visible") void savedCallback.current();
    };

    const start = () => {
      if (timer === null) timer = setInterval(run, intervalMs);
    };

    const stop = () => {
      if (timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        // Catch up on whatever was missed while the tab was in the background
        // before resuming the normal cadence.
        void savedCallback.current();
        start();
      } else {
        stop();
      }
    };

    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onVisibilityChange);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onVisibilityChange);
    };
  }, [intervalMs, enabled]);
}
