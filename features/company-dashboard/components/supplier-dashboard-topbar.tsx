"use client";

import Link from "next/link";
import { Home, MessageSquare } from "lucide-react";
import { DashboardProfileMenu } from "@/components/dashboard-profile-menu";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { useLivePoll } from "@/features/leads/hooks/use-live-poll";
import { publishSellerInboxSummary } from "@/lib/seller-inbox-events";
import { useCallback, useEffect, useState } from "react";

export function SupplierDashboardTopbar({
  companyId,
  companyName,
  inboxHref,
  homeHref,
}: {
  companyId: string;
  companyName: string;
  inboxHref: string;
  homeHref: string;
}) {
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [newRequests, setNewRequests] = useState(0);

  // Counts only — this topbar is mounted on every dashboard page, so it must
  // stay cheap. The full lead list (with all its relations) is fetched by
  // LeadsInboxPanel only when the inbox page is actually open.
  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/company/leads?companyId=${companyId}&role=seller&summary=1`);
      if (!response.ok) return;
      const data = await response.json();
      const summary = { unreadMessages: data.unreadMessages ?? 0, newRequests: data.newRequests ?? 0 };
      setUnreadMessages(summary.unreadMessages);
      setNewRequests(summary.newRequests);
      // Feeds the mobile bottom bar's Inbox badge without a second poll.
      publishSellerInboxSummary(summary);
    } catch {
      // The dashboard content remains usable if the lightweight badge refresh fails.
    }
  }, [companyId]);

  useEffect(() => {
    const initialRefresh = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(initialRefresh);
  }, [refresh]);
  useLivePoll(refresh, 15000);

  return (
    <header className="sticky top-0 z-40 flex min-h-14 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-3 pt-[env(safe-area-inset-top)] backdrop-blur-xl dark:border-white/10 dark:bg-[#101827]/90 sm:min-h-16 sm:px-6">
      {/* On phones the bottom bar's "More" tab opens the workspace menu, so
          the title doubles as the way back to the overview. */}
      <Link
        href={`/mydashboard/seller?companyId=${companyId}`}
        className="group flex min-w-0 items-center gap-2.5"
        title="Go to Seller Overview"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-extrabold text-white shadow-sm lg:hidden">
          {(companyName || "S").charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
            Supplier workspace
          </p>
          <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
            {companyName}
          </p>
        </div>
      </Link>

      <div className="flex items-center gap-2">
        <Link
          href={homeHref}
          className="hidden sm:flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-3 text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          aria-label="Go to dashboard home"
        >
          <Home className="h-4 w-4" />
          <span className="hidden text-xs font-extrabold sm:inline">Home</span>
        </Link>

        <Link
          href={inboxHref}
          className="hidden sm:flex relative h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-slate-600 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
          aria-label={`${unreadMessages} unread messages and ${newRequests} new lead requests`}
        >
          <MessageSquare className="h-4 w-4" />
          <span className="hidden text-xs font-bold sm:inline">Messages</span>
          {unreadMessages > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white ring-2 ring-white dark:ring-[#101827]">
              {unreadMessages > 99 ? "99+" : unreadMessages}
            </span>
          )}
        </Link>

        <NotificationBell className="h-10 w-10 border border-slate-200 bg-white shadow-sm hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-amber-500/10 dark:hover:text-amber-300" />

        <DashboardProfileMenu
          compact
          triggerClassName="h-10 border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
        />
      </div>
    </header>
  );
}
