"use client";

import { useEffect, useRef } from "react";

type ActivityLead = { id: string; unreadCount?: number };

/**
 * Detects what changed between polls of a lead list and reports it once.
 *
 * Polling re-delivers the whole list every cycle, so "is this new?" can only be
 * answered by comparing against the previous snapshot. Doing that here keeps the
 * seller inbox and the buyer's requests list from each carrying their own copy
 * of the diffing — they only supply the wording.
 *
 * The first load is deliberately silent: on a fresh mount every lead is
 * technically new, and announcing all of them would be noise.
 */
export function useLeadActivityToasts<T extends ActivityLead>(
  leads: T[],
  handlers: {
    onNewLeads?: (leads: T[]) => void;
    onNewReplies?: (leads: T[]) => void;
    /** Ids to stay quiet about — e.g. a thread already open on screen. */
    muted?: () => Set<string> | string[] | null | undefined;
  }
) {
  const seenIds = useRef<Set<string> | null>(null);
  const seenUnread = useRef<Map<string, number> | null>(null);
  const handlersRef = useRef(handlers);

  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    const previousIds = seenIds.current;
    const previousUnread = seenUnread.current;

    // Record the new snapshot before dispatching, so a handler that triggers a
    // re-render can't cause the same change to be reported twice.
    seenIds.current = new Set(leads.map((l) => l.id));
    seenUnread.current = new Map(leads.map((l) => [l.id, l.unreadCount ?? 0]));

    if (!previousIds || !previousUnread) return; // first load

    const mutedRaw = handlersRef.current.muted?.();
    const muted = mutedRaw instanceof Set ? mutedRaw : new Set(mutedRaw ?? []);

    const newLeads = leads.filter((l) => !previousIds.has(l.id) && !muted.has(l.id));
    if (newLeads.length > 0) handlersRef.current.onNewLeads?.(newLeads);

    const newReplies = leads.filter(
      (l) =>
        previousIds.has(l.id) &&
        !muted.has(l.id) &&
        (l.unreadCount ?? 0) > (previousUnread.get(l.id) ?? 0)
    );
    if (newReplies.length > 0) handlersRef.current.onNewReplies?.(newReplies);
  }, [leads]);
}
