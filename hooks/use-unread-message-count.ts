"use client";

import { useCallback, useEffect, useState } from "react";

import {
  MESSAGE_COUNT_UPDATED_EVENT,
  normalizeUnreadMessageCount,
} from "@/lib/message-count";

export function useUnreadMessageCount(enabled: boolean) {
  const [unreadCount, setUnreadCount] = useState(0);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setUnreadCount(0);
      return;
    }
    try {
      const response = await fetch("/api/user/conversations?summary=1", { cache: "no-store" });
      const data = await response.json().catch(() => null);
      if (response.ok && data?.success) setUnreadCount(normalizeUnreadMessageCount(data.totalUnread));
    } catch {
      // Keep the last confirmed count during a temporary network interruption.
    }
  }, [enabled]);

  useEffect(() => {
    const initialRefresh = window.setTimeout(() => void refresh(), 0);
    if (!enabled) return () => window.clearTimeout(initialRefresh);

    const interval = window.setInterval(() => void refresh(), 10_000);
    const onFocus = () => void refresh();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const onCountUpdate = (event: Event) => {
      const count = (event as CustomEvent<number>).detail;
      setUnreadCount(normalizeUnreadMessageCount(count));
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener(MESSAGE_COUNT_UPDATED_EVENT, onCountUpdate);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearTimeout(initialRefresh);
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener(MESSAGE_COUNT_UPDATED_EVENT, onCountUpdate);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, refresh]);

  return unreadCount;
}
