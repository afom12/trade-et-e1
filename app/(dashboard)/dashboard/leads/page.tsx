"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Phone, Package, Calendar, Search, RefreshCw, Loader2, CheckCircle2, Clock, AlertCircle, Pin, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { LeadRowActions } from "./_components/lead-row-actions";

interface LeadItem {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  itemRequested: string;
  requestedAmount: string;
  budget?: string | null;
  track: string;
  status: "NEW" | "CONTACTED" | "IN_PROGRESS" | "CONVERTED" | "CLOSED";
  source: string;
  notes?: string | null;
  pinned: boolean;
  createdAt: string;
  user?: {
    name: string;
    email: string;
  } | null;
  marketplace?: string | null;
  targetCompany?: { id: string; displayName: string } | null;
}

const STATUS_COLORS: Record<string, string> = {
  NEW: "bg-amber-500/10 text-amber-600 border-amber-500/30 dark:text-amber-400",
  CONTACTED: "bg-blue-500/10 text-blue-600 border-blue-500/30 dark:text-blue-400",
  IN_PROGRESS: "bg-purple-500/10 text-purple-600 border-purple-500/30 dark:text-purple-400",
  CONVERTED: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30 dark:text-emerald-400",
  CLOSED: "bg-zinc-500/10 text-zinc-600 border-zinc-500/30 dark:text-zinc-400",
};

const STATUS_LABELS: Record<string, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  IN_PROGRESS: "In Progress",
  CONVERTED: "Completed",
  CLOSED: "Closed",
};

const POLL_INTERVAL_MS = 5000;

export default function AdminLeadsPage() {
  const searchParams = useSearchParams();
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [loading, setLoading] = useState(true);
  // Seeded from ?q= so the admin search popover can deep-link straight to a match.
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  // Seeded from ?routing=desk so the trade-desk alert links straight to its queue.
  const [deskOnly, setDeskOnly] = useState(() => searchParams.get("routing") === "desk");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [newLeadIds, setNewLeadIds] = useState<Set<string>>(new Set());

  const knownLeadIds = useRef<Set<string> | null>(null);

  const fetchLeads = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      try {
        if (!silent) setLoading(true);
        const params = new URLSearchParams();
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        if (deskOnly) params.set("routing", "desk");
        const query = params.toString();
        const url = `/api/admin/leads${query ? `?${query}` : ""}`;
        const res = await fetch(url);
        const data = await res.json();
        if (res.ok) {
          const fetched: LeadItem[] = data.leads || [];

          if (knownLeadIds.current) {
            const freshlyArrived = fetched.filter((lead) => !knownLeadIds.current!.has(lead.id));
            if (freshlyArrived.length > 0) {
              freshlyArrived.forEach((lead) => {
                toast({
                  title: "New lead request",
                  description: `${lead.name} — ${lead.itemRequested}`,
                });
              });
              setNewLeadIds((prev) => {
                const next = new Set(prev);
                freshlyArrived.forEach((lead) => next.add(lead.id));
                return next;
              });
              setTimeout(() => {
                setNewLeadIds((prev) => {
                  const next = new Set(prev);
                  freshlyArrived.forEach((lead) => next.delete(lead.id));
                  return next;
                });
              }, 6000);
            }
          }
          knownLeadIds.current = new Set(fetched.map((lead) => lead.id));

          setLeads(fetched);
        }
      } catch (err) {
        console.error("Failed to load leads:", err);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [statusFilter, deskOnly]
  );

  useEffect(() => {
    knownLeadIds.current = null;
    fetchLeads();
  }, [fetchLeads]);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const startPolling = () => {
      if (intervalId) return;
      intervalId = setInterval(() => fetchLeads({ silent: true }), POLL_INTERVAL_MS);
    };
    const stopPolling = () => {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopPolling();
      } else {
        fetchLeads({ silent: true });
        startPolling();
      }
    };

    if (!document.hidden) startPolling();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      stopPolling();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchLeads]);

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/admin/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });

      if (res.ok) {
        setLeads((prev) =>
          prev.map((l) => (l.id === id ? { ...l, status: newStatus as LeadItem["status"] } : l))
        );
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePinnedChange = (id: string, pinned: boolean) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, pinned } : l)));
  };

  const handleDeleted = (id: string) => {
    setLeads((prev) => prev.filter((l) => l.id !== id));
  };

  const filteredLeads = leads
    .filter(
      (l) =>
        l.name.toLowerCase().includes(search.toLowerCase()) ||
        l.phone.includes(search) ||
        l.itemRequested.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <div className="space-y-4 w-full min-w-0 pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Package className="w-5 h-5 text-[#0b4627] dark:text-emerald-400 shrink-0" /> Lead Generation & Sourcing Desk
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-3xl">
            Manage incoming buyer requests, phone inquiries, and lead conversions in real-time.
          </p>
        </div>

        <Button
          onClick={() => fetchLeads()}
          variant="outline"
          size="sm"
          className="gap-1.5 shrink-0 self-start sm:self-auto border-slate-200 text-[#0b4627] hover:bg-slate-50 font-semibold shadow-2xs rounded-xl dark:border-slate-800 dark:text-emerald-400 text-xs h-8 px-3"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh Leads
        </Button>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400 uppercase">Total Leads</div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{leads.length}</div>
        </div>
        <div className="rounded-2xl border border-amber-200/80 bg-[#fffef0] p-3.5 shadow-2xs dark:bg-amber-950/20 dark:border-amber-900/50">
          <div className="text-[10.5px] font-bold text-amber-700 dark:text-amber-300 uppercase flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" /> New / Uncontacted
          </div>
          <div className="text-2xl font-extrabold text-amber-700 dark:text-amber-300 mt-1">
            {leads.filter((l) => l.status === "NEW").length}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-200/80 bg-[#f0fdf4] p-3.5 shadow-2xs dark:bg-emerald-950/20 dark:border-emerald-900/50">
          <div className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300 uppercase flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> Completed
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-1">
            {leads.filter((l) => l.status === "CONVERTED").length}
          </div>
        </div>
        <div className="rounded-2xl border border-blue-200/80 bg-[#eff6ff] p-3.5 shadow-2xs dark:bg-blue-950/20 dark:border-blue-900/50">
          <div className="text-[10.5px] font-bold text-blue-700 dark:text-blue-300 uppercase">In Progress</div>
          <div className="text-2xl font-extrabold text-blue-700 dark:text-blue-300 mt-1">
            {leads.filter((l) => l.status === "IN_PROGRESS" || l.status === "CONTACTED").length}
          </div>
        </div>
      </div>

      {/* Filters and Controls */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900 min-w-0">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search by name, phone, item..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-9 rounded-xl border-slate-200 bg-slate-50/50 text-xs font-medium focus-visible:ring-[#0b4627] dark:border-slate-800 dark:bg-slate-950"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-thin">
            {["ALL", "NEW", "CONTACTED", "IN_PROGRESS", "CONVERTED", "CLOSED"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all shrink-0 ${
                  statusFilter === st
                    ? "bg-[#0b4627] text-white shadow-2xs dark:bg-[#0b4627]"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300"
                }`}
              >
                {st === "ALL" ? "ALL" : STATUS_LABELS[st] || st}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={deskOnly}
              onClick={() => setDeskOnly((value) => !value)}
              title="Inquiries with no supplier account, answered by the TradeEthiopia trade desk"
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all shrink-0 ${
                deskOnly
                  ? "bg-amber-600 text-white shadow-2xs"
                  : "bg-white border border-amber-300 text-amber-800 hover:bg-amber-50 dark:bg-slate-950 dark:border-amber-800 dark:text-amber-300"
              }`}
            >
              Trade desk only
            </button>
          </div>
        </div>
      </div>

      {/* Leads Table */}
      <Card className="rounded-2xl border-slate-200/80 shadow-2xs overflow-hidden dark:border-slate-800 dark:bg-slate-900 min-w-0">
        <CardHeader className="p-4 sm:p-5 pb-3 bg-white dark:bg-slate-900">
          <CardTitle className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">Customer Leads Directory</CardTitle>
          <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Click status badge to quickly update lead progress</CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto min-w-0 scrollbar-thin">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2">
              <Loader2 className="w-7 h-7 text-[#0b4627] animate-spin" />
              <p className="text-xs font-semibold text-slate-500">Loading lead submissions...</p>
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-2">
              <AlertCircle className="w-10 h-10 text-slate-300 dark:text-slate-600" />
              <h4 className="font-bold text-slate-800 dark:text-slate-200">No leads found</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">No customer lead submissions matching your filters.</p>
            </div>
          ) : (
            <Table className="w-full text-left min-w-[700px]">
              <TableHeader>
                <TableRow className="bg-[#0b4627] hover:bg-[#0b4627] border-none text-white">
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4">Customer</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4">Phone / Contact</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4">Item Wanted</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4">Desired Quantity</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4">Status</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4">Submitted</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLeads.map((lead) => (
                  <TableRow
                    key={lead.id}
                    className={`hover:bg-muted/50 transition-colors ${
                      newLeadIds.has(lead.id) ? "bg-primary/10 animate-pulse" : ""
                    }`}
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                          {lead.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-semibold flex items-center gap-1.5">
                            {lead.pinned && <Pin className="w-3.5 h-3.5 text-primary shrink-0" />}
                            {lead.name}
                          </div>
                          {lead.email && <div className="text-xs text-muted-foreground">{lead.email}</div>}
                          {lead.user && (
                            <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                              <ShieldCheck className="w-2.5 h-2.5" /> Registered: {lead.user.name}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <a
                        href={`tel:${lead.phone}`}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" /> {lead.phone}
                      </a>
                    </TableCell>

                    <TableCell>
                      <div className="text-sm font-semibold">{lead.itemRequested}</div>
                      <div className="text-[11px] font-semibold text-muted-foreground">
                        {lead.targetCompany ? `To: ${lead.targetCompany.displayName}` : "To: trade desk"}
                        {lead.marketplace === "AFRICA_TRADE" ? " · Africa Trade" : ""}
                      </div>
                      {lead.notes && <div className="text-xs text-muted-foreground line-clamp-1">{lead.notes}</div>}
                    </TableCell>

                    <TableCell>
                      <Badge variant="outline" className="text-xs font-semibold">
                        {lead.requestedAmount}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-1">
                        <select
                          value={lead.status}
                          disabled={updatingId === lead.id}
                          onChange={(e) => handleUpdateStatus(lead.id, e.target.value)}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none ${
                            STATUS_COLORS[lead.status] || ""
                          }`}
                        >
                          <option value="NEW">{STATUS_LABELS.NEW}</option>
                          <option value="CONTACTED">{STATUS_LABELS.CONTACTED}</option>
                          <option value="IN_PROGRESS">{STATUS_LABELS.IN_PROGRESS}</option>
                          <option value="CONVERTED">{STATUS_LABELS.CONVERTED}</option>
                          <option value="CLOSED">{STATUS_LABELS.CLOSED}</option>
                        </select>
                        {updatingId === lead.id && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
                      </div>
                    </TableCell>

                    <TableCell className="text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-muted-foreground" />
                        {new Date(lead.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <LeadRowActions
                        leadId={lead.id}
                        leadName={lead.name}
                        leadEmail={lead.email}
                        status={lead.status}
                        pinned={lead.pinned}
                        onStatusChange={(id, status) => handleUpdateStatus(id, status)}
                        onPinnedChange={handlePinnedChange}
                        onDeleted={handleDeleted}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
