"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Loader2,
  Inbox,
  Phone,
  ShieldCheck,
  Package,
  RefreshCw,
  Search,
  TrendingUp,
  Clock,
  CheckCircle2,
  Zap,
  Mail,
  Tag,
  ChevronRight,
  BarChart3,
  MessageSquare,
  ExternalLink,
  Trash2,
  X,
  LockKeyhole,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { LeadThread } from "@/features/leads/components/lead-thread";
import { useLivePoll } from "@/features/leads/hooks/use-live-poll";
import { useLeadActivityToasts } from "@/features/leads/hooks/use-lead-activity-toasts";

interface LeadItem {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  itemRequested: string;
  requestedAmount: string;
  budget?: string | null;
  notes?: string | null;
  status: "NEW" | "CONTACTED" | "IN_PROGRESS" | "CONVERTED" | "CLOSED";
  createdAt: string;
  user: { id: string; name: string; email: string } | null;
  b2bProduct: { id: string; productName: string } | null;
  localProduct: { id: string; title: string } | null;
  replyCount?: number;
  unreadCount?: number;
}

type StatusFilter = "ALL" | "NEW" | "CONTACTED" | "IN_PROGRESS" | "CONVERTED" | "CLOSED";

const STATUS_META: Record<
  string,
  { label: string; color: string; bg: string; dotColor: string }
> = {
  NEW: {
    label: "New",
    color: "text-amber-700 dark:text-amber-400",
    bg: "bg-amber-50 border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/30",
    dotColor: "bg-amber-500",
  },
  CONTACTED: {
    label: "Contacted",
    color: "text-blue-700 dark:text-blue-400",
    bg: "bg-blue-50 border-blue-200 dark:bg-blue-500/10 dark:border-blue-500/30",
    dotColor: "bg-blue-500",
  },
  IN_PROGRESS: {
    label: "In Progress",
    color: "text-purple-700 dark:text-purple-400",
    bg: "bg-purple-50 border-purple-200 dark:bg-purple-500/10 dark:border-purple-500/30",
    dotColor: "bg-purple-500",
  },
  CONVERTED: {
    label: "Converted",
    color: "text-emerald-700 dark:text-emerald-400",
    bg: "bg-emerald-50 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30",
    dotColor: "bg-emerald-500",
  },
  CLOSED: {
    label: "Closed",
    color: "text-zinc-600 dark:text-zinc-400",
    bg: "bg-zinc-50 border-zinc-200 dark:bg-zinc-500/10 dark:border-zinc-500/30",
    dotColor: "bg-zinc-400",
  },
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function LeadCard({
  lead,
  updatingId,
  onStatusChange,
  onDelete,
  deletingId,
  onOpenConversation,
}: {
  lead: LeadItem;
  updatingId: string | null;
  onStatusChange: (id: string, status: string) => void;
  onDelete: (lead: LeadItem) => void;
  deletingId: string | null;
  onOpenConversation: (lead: LeadItem) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const meta = STATUS_META[lead.status];
  const product = lead.b2bProduct?.productName || lead.localProduct?.title;
  const initials = lead.name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const isNew = lead.status === "NEW";
  const listingHref = lead.b2bProduct
    ? `/marketplace/b2b/product/${lead.b2bProduct.id}`
    : lead.localProduct
      ? `/marketplace/local/product/${lead.localProduct.id}`
      : null;

  return (
    <div
      className={`relative rounded-2xl border bg-white dark:bg-[#0f172a] transition-all duration-200 overflow-hidden ${
        isNew
          ? "border-amber-300 dark:border-amber-500/40 shadow-sm"
          : "border-slate-200/80 dark:border-white/10"
      } ${expanded ? "shadow-md" : "hover:shadow-sm"}`}
    >
      {/* new-lead accent strip */}
      {isNew && (
        <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-amber-400 dark:bg-amber-500" />
      )}

      {/* ── COLLAPSED HEADER ROW — always visible, click to toggle ── */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-controls={`lead-details-${lead.id}`}
        className="w-full text-left pl-5 pr-4 py-3.5 flex items-center gap-3 hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors"
      >
        {/* Avatar */}
        <div
          className={`h-9 w-9 rounded-full flex items-center justify-center font-extrabold text-sm shrink-0 ring-2 ${
            isNew
              ? "bg-amber-100 text-amber-700 ring-amber-200 dark:bg-amber-500/20 dark:text-amber-400 dark:ring-amber-500/30"
              : "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-white/10"
          }`}
        >
          {initials}
        </div>

        {/* Name + summary */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{lead.name}</p>
            {lead.user && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 whitespace-nowrap">
                <ShieldCheck className="h-2.5 w-2.5" /> Registered
              </span>
            )}
            {(lead.unreadCount ?? 0) > 0 && (
              <span className="flex items-center gap-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white whitespace-nowrap">
                <MessageSquare className="h-2.5 w-2.5" />
                {lead.unreadCount}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {lead.itemRequested}
            </span>
            {lead.requestedAmount ? ` · ${lead.requestedAmount}` : ""}
            {product ? ` · ${product}` : ""}
          </p>
        </div>

        {/* Right: status + time + chevron */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            role="button"
            tabIndex={0}
            onClick={(event) => {
              event.stopPropagation();
              onOpenConversation(lead);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                event.stopPropagation();
                onOpenConversation(lead);
              }
            }}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reply</span>
            {(lead.unreadCount ?? 0) > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white">
                {lead.unreadCount}
              </span>
            )}
          </span>
          <span className={`hidden sm:inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.bg} ${meta.color}`}>
            <span className={`mr-1 inline-block w-1.5 h-1.5 rounded-full my-auto ${meta.dotColor}`} />
            {meta.label}
          </span>
          <span className="text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap">
            <Clock className="h-2.5 w-2.5 inline mr-0.5" />
            {timeAgo(lead.createdAt)}
          </span>
          <ChevronRight
            className={`h-4 w-4 text-slate-400 dark:text-slate-500 transition-transform duration-200 ${
              expanded ? "rotate-90" : ""
            }`}
          />
        </div>
      </button>

      {/* ── EXPANDED BODY — slide open/close ── */}
      {expanded && (
        <div
          id={`lead-details-${lead.id}`}
          className="border-t border-slate-100 dark:border-white/10 px-4 sm:px-5 pb-4 pt-3 space-y-3"
        >

          {/* Status selector row */}
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Update Status
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              {updatingId === lead.id && (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              )}
              <select
                value={lead.status}
                disabled={updatingId === lead.id}
                onChange={(e) => onStatusChange(lead.id, e.target.value)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-bold cursor-pointer focus:outline-none transition-colors ${meta.bg} ${meta.color}`}
                onClick={(e) => e.stopPropagation()}
              >
                {Object.entries(STATUS_META).map(([val, m]) => (
                  <option key={val} value={val}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* ── Request Detail Box ── */}
          <div className="bg-slate-50 dark:bg-white/5 rounded-xl p-3 space-y-2 border border-slate-100 dark:border-white/10">
            <div className="flex items-start gap-2">
              <Package className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                  Item Requested
                </p>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 break-words">
                  {lead.itemRequested}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-white/10">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                  Qty / Amount
                </p>
                <p className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400">
                  {lead.requestedAmount || "—"}
                </p>
              </div>
              {lead.budget && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                    Budget
                  </p>
                  <p className="text-[11px] font-extrabold text-blue-600 dark:text-blue-400">{lead.budget}</p>
                </div>
              )}
            </div>

          {product && (
            <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-white/10">
              <Tag className="h-3 w-3 text-slate-400 shrink-0" />
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                Product:{" "}
                <span className="font-semibold text-slate-700 dark:text-slate-300">{product}</span>
              </p>
            </div>
          )}

          {lead.notes && (
            <div className="flex items-start gap-1.5 pt-1 border-t border-slate-100 dark:border-white/10">
              <ChevronRight className="h-3 w-3 text-slate-400 mt-0.5 shrink-0" />
              <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 italic">
                {lead.notes}
              </p>
            </div>
          )}
        </div>

        {/* ── Contact Actions ── */}
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center gap-2">
          <a
            href={`tel:${lead.phone}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex min-h-9 items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition active:scale-95 shadow-sm"
          >
            <Phone className="h-3 w-3" /> {lead.phone}
          </a>

          {(lead.email || lead.user?.email) && (
            <a
              href={`mailto:${lead.email || lead.user?.email}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex min-h-9 items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-300 text-[11px] font-bold transition active:scale-95"
            >
              <Mail className="h-3 w-3" /> {lead.email || lead.user?.email}
            </a>
          )}

          {listingHref && (
            <Link
              href={listingHref}
              className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
            >
              <ExternalLink className="h-3 w-3" /> View listing
            </Link>
          )}

          <button
            type="button"
            disabled={deletingId === lead.id}
            onClick={() => onDelete(lead)}
            className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-rose-200 px-3 py-1.5 text-[11px] font-bold text-rose-600 transition hover:bg-rose-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10 sm:ml-auto"
          >
            {deletingId === lead.id ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Trash2 className="h-3 w-3" />
            )}
            Delete request
          </button>
        </div>

      </div>
    )}
    </div>
  );
}


type InboxLock = {
  protectedCount: number;
  message: string;
};

function LockedInbox({
  lock,
  packagesHref,
}: {
  lock: InboxLock;
  packagesHref: string;
}) {
  const placeholderCount = Math.min(Math.max(lock.protectedCount, 3), 5);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-white via-emerald-50/40 to-amber-50/60 shadow-sm dark:border-emerald-500/20 dark:from-slate-950 dark:via-emerald-950/20 dark:to-slate-950">
      <div aria-hidden="true" className="space-y-3 p-5 opacity-55 blur-[6px] sm:p-7">
        {Array.from({ length: placeholderCount }).map((_, index) => (
          <div key={index} className="flex items-center gap-3 rounded-2xl border bg-white/90 p-4 dark:bg-slate-900/90">
            <div className="h-10 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-32 rounded-full bg-slate-300 dark:bg-slate-700" />
              <div className="h-2.5 w-3/4 rounded-full bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="h-8 w-20 rounded-full bg-emerald-200 dark:bg-emerald-900" />
          </div>
        ))}
      </div>

      <div className="absolute inset-0 flex items-center justify-center bg-white/45 p-4 backdrop-blur-[2px] dark:bg-slate-950/45">
        <div className="w-full max-w-lg rounded-3xl border border-white/80 bg-white/95 p-6 text-center shadow-2xl shadow-emerald-950/10 dark:border-white/10 dark:bg-slate-900/95 sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/25">
            <LockKeyhole className="h-7 w-7" />
          </div>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
            <Sparkles className="h-3 w-3" />
            {lock.protectedCount > 0
              ? `${lock.protectedCount} protected ${lock.protectedCount === 1 ? "lead" : "leads"} waiting`
              : "Premium lead inbox"}
          </div>
          <h3 className="mt-3 text-xl font-extrabold text-slate-950 dark:text-white">
            Your leads are safely hidden
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-300">
            {lock.message} Buyer details and conversations remain private until access is restored.
          </p>
          <Link
            href={packagesHref}
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            View packages
            <ArrowRight className="h-4 w-4" />
          </Link>
          <p className="mt-3 text-[11px] text-slate-400">
            Existing leads are retained. Nothing is deleted.
          </p>
        </div>
      </div>
    </div>
  );
}

export function LeadsInboxPanel({
  companyId,
  packagesHref,
  kind,
}: {
  companyId: string;
  packagesHref: string;
  /** Which track's leads to show — a company can hold packages for both. */
  kind: "b2b" | "local";
}) {
  const { toast } = useToast();
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [conversationLead, setConversationLead] = useState<LeadItem | null>(null);
  const [inboxLock, setInboxLock] = useState<InboxLock | null>(null);

  const fetchLeads = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (opts?.silent) setRefreshing(true);
      else setLoading(true);
      try {
        const productKind = kind === "local" ? "local" : "b2b";
        const res = await fetch(`/api/company/leads?companyId=${companyId}&role=seller&productKind=${productKind}`);
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          if (!opts?.silent) {
            toast({
              title: "Couldn't load your inbox",
              description: data?.error || "Please try again.",
              variant: "destructive",
            });
          }
          return;
        }
        if (data?.locked) {
          setLeads([]);
          setConversationLead(null);
          setInboxLock({
            protectedCount: Number(data.protectedCount) || 0,
            message: data.message || "Choose a package with lead inbox access to continue.",
          });
          return;
        }
        setInboxLock(null);
        setLeads(data?.leads || []);
      } catch (err) {
        console.error("Failed to load leads inbox:", err);
        if (!opts?.silent) toast({ title: "Couldn't load your inbox", variant: "destructive" });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [companyId, kind, toast]
  );

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  // Keeps the inbox current without a manual refresh; pauses on hidden tabs.
  useLivePoll(() => fetchLeads({ silent: true }), 15000);

  useEffect(() => {
    if (!conversationLead) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setConversationLead(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [conversationLead]);

  useLeadActivityToasts(leads, {
    onNewLeads: (added) =>
      toast({
        title: added.length === 1 ? "New buyer request" : `${added.length} new buyer requests`,
        description:
          added.length === 1
            ? `${added[0].name} — ${added[0].itemRequested}`
            : "Scroll your inbox to review them.",
      }),
    onNewReplies: (updated) =>
      toast({
        title: updated.length === 1 ? "New message" : `${updated.length} new messages`,
        description:
          updated.length === 1
            ? `${updated[0].name} replied about ${updated[0].itemRequested}`
            : "You have unread replies from buyers.",
      }),
  });

  const handleStatusChange = async (id: string, status: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/company/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, companyId, status }),
      });
      if (res.ok) {
        setLeads((prev) =>
          prev.map((l) => (l.id === id ? { ...l, status: status as LeadItem["status"] } : l))
        );
      }
    } catch (err) {
      console.error("Failed to update lead status:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (lead: LeadItem) => {
    const confirmed = window.confirm(
      `Delete the request from ${lead.name} for "${lead.itemRequested}"? This also removes its conversation and cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(lead.id);
    try {
      const params = new URLSearchParams({ companyId, id: lead.id });
      const res = await fetch(`/api/company/leads?${params.toString()}`, { method: "DELETE" });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.error || "The request could not be deleted.");
      }

      setLeads((current) => current.filter((item) => item.id !== lead.id));
      toast({
        title: "Request deleted",
        description: `${lead.name}'s request was removed from the inbox.`,
      });
    } catch (err) {
      toast({
        title: "Couldn't delete request",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setDeletingId(null);
    }
  };

  // ── Stats ─────────────────────────────────────────────────────────────
  const totalUnread = leads.reduce((sum, l) => sum + (l.unreadCount ?? 0), 0);

  const stats = {
    total: leads.length,
    newCount: leads.filter((l) => l.status === "NEW").length,
    inProgress: leads.filter(
      (l) => l.status === "CONTACTED" || l.status === "IN_PROGRESS"
    ).length,
    converted: leads.filter((l) => l.status === "CONVERTED").length,
  };

  // Mirror unread messages into the tab title so they're visible from another tab.
  useEffect(() => {
    const stripped = document.title.replace(/^\(\d+\)\s*/, "");
    document.title = totalUnread > 0 ? `(${totalUnread}) ${stripped}` : stripped;
    return () => {
      document.title = document.title.replace(/^\(\d+\)\s*/, "");
    };
  }, [totalUnread]);

  // ── Filtered + sorted list ─────────────────────────────────────────────
  const filtered = leads
    .filter((l) => {
      if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        l.name.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        l.itemRequested.toLowerCase().includes(q) ||
        (l.email ?? "").toLowerCase().includes(q) ||
        (l.b2bProduct?.productName ?? "").toLowerCase().includes(q) ||
        (l.localProduct?.title ?? "").toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (a.status === "NEW" && b.status !== "NEW") return -1;
      if (b.status === "NEW" && a.status !== "NEW") return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const STATUS_TABS: { key: StatusFilter; label: string }[] = [
    { key: "ALL", label: "All" },
    { key: "NEW", label: "New" },
    { key: "CONTACTED", label: "Contacted" },
    { key: "IN_PROGRESS", label: "In Progress" },
    { key: "CONVERTED", label: "Converted" },
    { key: "CLOSED", label: "Closed" },
  ];

  if (!loading && inboxLock) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white">
              <Inbox className="h-5 w-5 text-primary" />
              Leads Inbox
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Buyer requests are retained securely while subscription access is inactive.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            <LockKeyhole className="h-3.5 w-3.5" />
            Access inactive
          </span>
        </div>
        <LockedInbox lock={inboxLock} packagesHref={packagesHref} />
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* ── Header ──────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-primary/20">
            <Inbox className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                Leads Inbox
              </h2>
              {totalUnread > 0 && (
                <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white shadow-xs">
                  {totalUnread}
                </span>
              )}
            </div>
            <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Buyer requests and sourcing inquiries directed at your listings. Updates automatically.
            </p>
          </div>
        </div>
      </div>

      {/* ── Stat cards ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        {[
          {
            label: "Total Leads",
            value: stats.total,
            icon: <BarChart3 className="w-4 h-4" />,
            color: "text-slate-700 dark:text-slate-300",
            bg: "bg-slate-50/80 dark:bg-white/5 border-slate-200/80 dark:border-white/10",
          },
          {
            label: "New / Unread",
            value: stats.newCount,
            icon: <Zap className="w-4 h-4" />,
            color: "text-amber-700 dark:text-amber-400",
            bg: "bg-amber-50/70 dark:bg-amber-500/10 border-amber-200/80 dark:border-amber-500/30",
          },
          {
            label: "In Progress",
            value: stats.inProgress,
            icon: <TrendingUp className="w-4 h-4" />,
            color: "text-blue-700 dark:text-blue-400",
            bg: "bg-blue-50/70 dark:bg-blue-500/10 border-blue-200/80 dark:border-blue-500/30",
          },
          {
            label: "Converted",
            value: stats.converted,
            icon: <CheckCircle2 className="w-4 h-4" />,
            color: "text-emerald-700 dark:text-emerald-400",
            bg: "bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/30",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className={`rounded-xl sm:rounded-2xl border p-2.5 sm:p-3.5 flex items-center gap-2.5 sm:gap-3 ${stat.bg} shadow-2xs`}
          >
            <div className={`flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-white/80 dark:bg-white/10 ${stat.color} shadow-2xs`}>
              {stat.icon}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {stat.label}
              </p>
              <p className={`text-xl sm:text-2xl font-extrabold leading-tight ${stat.color}`}>
                {stat.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Filter Tabs (Top, Sliding Scrollable on Mobile) + Search & Refresh (Bottom) ── */}
      <div className="space-y-2.5 bg-white dark:bg-white/5 rounded-2xl border border-slate-200/90 dark:border-white/10 p-3 sm:p-4 shadow-2xs">
        {/* Status filtering tabs: sliding scrollable row on mobile */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 -mx-1 px-1 sm:mx-0 sm:px-0 sm:flex-wrap no-scrollbar touch-pan-x">
          {STATUS_TABS.map(({ key, label }) => {
            const count =
              key === "ALL"
                ? leads.length
                : leads.filter((l) => l.status === key).length;
            const isActive = statusFilter === key;
            const meta = key !== "ALL" ? STATUS_META[key] : null;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all active:scale-95 select-none ${
                  isActive
                    ? meta
                      ? `${meta.bg} ${meta.color} shadow-2xs ring-1 ring-black/5 dark:ring-white/10`
                      : "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 shadow-2xs"
                    : "bg-slate-50/70 dark:bg-white/5 text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10"
                }`}
              >
                {meta && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isActive ? meta.dotColor : "bg-slate-300 dark:bg-slate-600"
                    }`}
                  />
                )}
                <span>{label}</span>
                <span
                  className={`ml-0.5 text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                    isActive
                      ? "bg-white/30 dark:bg-black/20 text-current"
                      : "bg-slate-200/70 dark:bg-white/10 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search bar on the bottom + Refresh icon button beside it */}
        <div className="flex items-center gap-2 pt-0.5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <Input
              placeholder="Search buyer, phone, product..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-8 text-xs sm:text-sm h-9 sm:h-10 rounded-xl bg-slate-50/60 dark:bg-white/5 border-slate-200/90 dark:border-white/10 focus-visible:bg-white dark:focus-visible:bg-slate-900 transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => fetchLeads()}
            disabled={loading || refreshing}
            title="Refresh leads"
            aria-label="Refresh leads"
            className="flex h-9 sm:h-10 w-9 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/60 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-primary transition-all active:scale-90 shadow-2xs disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${loading || refreshing ? "animate-spin text-primary" : ""}`} />
          </button>
        </div>
      </div>

      {/* ── Lead Cards ───────────────────────────────────────────────── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading your leads…</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 rounded-2xl border border-dashed border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-center">
          {leads.length === 0 ? (
            <>
              <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center">
                <Inbox className="w-7 h-7 text-slate-400 dark:text-slate-500" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  No buyer requests yet
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-xs mx-auto">
                  When buyers send sourcing requests for your listings, they will appear here.
                </p>
              </div>
            </>
          ) : (
            <>
              <Search className="w-8 h-8 text-slate-300 dark:text-slate-600" />
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                No leads match your filter
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                }}
                className="text-xs font-bold text-primary hover:underline"
              >
                Clear filters
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium px-0.5">
            Showing{" "}
            <span className="font-bold text-slate-700 dark:text-slate-300">
              {filtered.length}
            </span>{" "}
            {filtered.length === 1 ? "lead" : "leads"}
            {statusFilter !== "ALL" && (
              <>
                {" "}· filtered by{" "}
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {STATUS_META[statusFilter]?.label}
                </span>
              </>
            )}
          </p>

          {filtered.map((lead) => (
            <LeadCard
              key={lead.id}
              lead={lead}
              updatingId={updatingId}
              deletingId={deletingId}
              onStatusChange={handleStatusChange}
              onDelete={handleDelete}
              onOpenConversation={setConversationLead}
            />
          ))}
        </div>
      )}

      {conversationLead && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label={`Conversation with ${conversationLead.name}`}>
          <button
            type="button"
            aria-label="Close conversation"
            onClick={() => setConversationLead(null)}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
          />
          <aside className="absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl dark:bg-[#0f172a] sm:w-[min(92vw,460px)] lg:w-[520px]">
            <header className="border-b border-slate-200 px-4 py-4 dark:border-white/10 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-extrabold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                      {conversationLead.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-extrabold text-slate-900 dark:text-white">
                        {conversationLead.name}
                      </h3>
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Live conversation · refreshes automatically
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 dark:bg-white/5">
                    <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-200">
                      {conversationLead.itemRequested}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                      {conversationLead.requestedAmount || "Quantity not specified"}
                      {conversationLead.budget ? ` · Budget ${conversationLead.budget}` : ""}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConversationLead(null)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"
                  aria-label="Close conversation"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </header>

            <div className="min-h-0 flex-1 overflow-hidden px-4 py-3 sm:px-5">
              <LeadThread
                key={conversationLead.id}
                leadId={conversationLead.id}
                replyCount={conversationLead.replyCount}
                unreadCount={conversationLead.unreadCount}
                onReplied={() => fetchLeads({ silent: true })}
                alwaysOpen
                hideTrigger
                bare
                upgradeHref={packagesHref}
              />
            </div>

            <footer className="border-t border-slate-200 px-4 py-2 text-center text-[10px] text-slate-400 dark:border-white/10">
              Messages refresh every 5 seconds while this conversation is open.
            </footer>
          </aside>
        </div>
      )}
    </div>
  );
}
