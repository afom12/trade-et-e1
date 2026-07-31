"use client";

import Link from "next/link";
import { Bell, Home, MessageSquare } from "lucide-react";
import { DashboardProfileMenu } from "@/components/dashboard-profile-menu";
import { useLivePoll } from "@/features/leads/hooks/use-live-poll";
import { useCallback, useEffect, useState } from "react";

type InboxSnapshot = {
  id: string;
  status: string;
  unreadCount?: number;
};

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
  const [leads, setLeads] = useState<InboxSnapshot[]>([]);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/company/leads?companyId=${companyId}&role=seller`);
      if (!response.ok) return;
      const data = await response.json();
      setLeads(data.leads ?? []);
    } catch {
      // The dashboard content remains usable if the lightweight badge refresh fails.
    }
  }, [companyId]);

  useEffect(() => {
    const initialRefresh = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(initialRefresh);
  }, [refresh]);
  useLivePoll(refresh, 15000);

  const unreadMessages = leads.reduce((total, lead) => total + (lead.unreadCount ?? 0), 0);
  const newRequests = leads.filter((lead) => lead.status === "NEW").length;
  const notificationCount = unreadMessages + newRequests;

  return (
    <header className="sticky top-0 z-40 flex min-h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl dark:border-white/10 dark:bg-[#101827]/90 sm:px-6">
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
          Supplier workspace
        </p>
        <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
          {companyName}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Link
          href={homeHref}
          className="flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-3 text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          aria-label="Go to dashboard home"
        >
          <Home className="h-4 w-4" />
          <span className="hidden text-xs font-extrabold sm:inline">Home</span>
        </Link>

        <Link
          href={inboxHref}
          className="relative flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-slate-600 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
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

        <Link
          href={inboxHref}
          className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-amber-500/10 dark:hover:text-amber-300"
          aria-label={`${notificationCount} inbox notifications`}
        >
          <Bell className="h-4 w-4" />
          {notificationCount > 0 && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#101827]" />
          )}
        </Link>

        <DashboardProfileMenu
          compact
          triggerClassName="h-10 border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
        />
      </div>
    </header>
  );
}
