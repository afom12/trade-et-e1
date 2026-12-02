"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Package, Building2, Calendar, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { LeadThread } from "@/features/leads/components/lead-thread";
import { useLivePoll } from "@/features/leads/hooks/use-live-poll";
import { useLeadActivityToasts } from "@/features/leads/hooks/use-lead-activity-toasts";

interface LeadItem {
  id: string;
  itemRequested: string;
  requestedAmount: string;
  status: "NEW" | "CONTACTED" | "IN_PROGRESS" | "CONVERTED" | "CLOSED";
  createdAt: string;
  targetCompany: { id: string; displayName: string } | null;
  replyCount?: number;
  unreadCount?: number;
}

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  NEW: { label: "Submitted", className: "bg-amber-500/10 text-amber-600 border-amber-500/30 dark:text-amber-400" },
  CONTACTED: { label: "Supplier Contacted", className: "bg-blue-500/10 text-blue-600 border-blue-500/30 dark:text-blue-400" },
  IN_PROGRESS: { label: "In Discussion", className: "bg-purple-500/10 text-purple-600 border-purple-500/30 dark:text-purple-400" },
  CONVERTED: { label: "Fulfilled", className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30 dark:text-emerald-400" },
  CLOSED: { label: "Closed", className: "bg-zinc-500/10 text-zinc-600 border-zinc-500/30 dark:text-zinc-400" },
};

export function MyRequestsPanel({ companyId }: { companyId: string }) {
  const { toast } = useToast();
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLeads = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (opts?.silent) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await fetch(`/api/company/leads?companyId=${companyId}&role=buyer`);
        const data = await res.json().catch(() => null);
        if (res.ok) setLeads(data?.leads || []);
        else if (!opts?.silent) {
          toast({
            title: "Couldn't load your requests",
            description: data?.error || "Please try again.",
            variant: "destructive",
          });
        }
      } catch (err) {
        console.error("Failed to load requests:", err);
        if (!opts?.silent) toast({ title: "Couldn't load your requests", variant: "destructive" });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [companyId, toast]
  );

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  // Keeps replies from suppliers arriving without a manual refresh.
  useLivePoll(() => fetchLeads({ silent: true }), 15000);

  useLeadActivityToasts(leads, {
    onNewReplies: (updated) =>
      toast({
        title: updated.length === 1 ? "New reply from supplier" : `${updated.length} new replies`,
        description:
          updated.length === 1
            ? `${updated[0].targetCompany?.displayName ?? "A supplier"} replied about ${updated[0].itemRequested}`
            : "You have unread replies on your requests.",
      }),
  });

  const totalUnread = leads.reduce((sum, l) => sum + (l.unreadCount ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#0f172a] dark:text-white">
            My Requests
            {totalUnread > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                {totalUnread}
              </span>
            )}
          </h2>
          <p className="text-xs text-[#64748b] dark:text-slate-400">
            Requests your team has sent to other suppliers. Updates automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchLeads()}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", (loading || refreshing) && "animate-spin")} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        </div>
      ) : leads.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-12 text-center">
          <Package className="h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="text-sm text-[#64748b] dark:text-slate-400">No outgoing requests yet.</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {leads.map((lead) => {
            const statusMeta = STATUS_LABELS[lead.status] || STATUS_LABELS.NEW;
            return (
              <Card key={lead.id} className="flex flex-col gap-3 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-[#0f172a] dark:text-white">{lead.itemRequested}</p>
                    <Badge variant="outline" className="text-[10px]">{lead.requestedAmount}</Badge>
                  </div>
                  {lead.targetCompany && (
                    <p className="flex items-center gap-1.5 text-xs text-[#64748b] dark:text-slate-400">
                      <Building2 className="h-3 w-3" /> {lead.targetCompany.displayName}
                    </p>
                  )}
                  <p className="flex items-center gap-1.5 text-xs text-[#94a3b8] dark:text-slate-500">
                    <Calendar className="h-3 w-3" />
                    {new Date(lead.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </p>
                </div>
                <span className={`shrink-0 self-start rounded-full border px-3 py-1 text-xs font-semibold sm:self-center ${statusMeta.className}`}>
                  {statusMeta.label}
                </span>
                </div>

                <LeadThread
                  leadId={lead.id}
                  replyCount={lead.replyCount}
                  unreadCount={lead.unreadCount}
                  // Silent: a reply shouldn't blank the list behind a spinner.
                  onReplied={() => fetchLeads({ silent: true })}
                />
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
