"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [newLeadIds, setNewLeadIds] = useState<Set<string>>(new Set());

  const knownLeadIds = useRef<Set<string> | null>(null);

  const fetchLeads = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      try {
        if (!silent) setLoading(true);
        const url = `/api/admin/leads${statusFilter !== "ALL" ? `?status=${statusFilter}` : ""}`;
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
    [statusFilter]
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
    <div className="p-6 sm:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <Package className="w-7 h-7 text-primary" /> Lead Generation & Sourcing Desk
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage incoming buyer requests, phone inquiries, and lead conversions in real-time.
          </p>
        </div>

        <Button onClick={() => fetchLeads()} variant="outline" size="sm" className="gap-1.5 shrink-0">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh Leads
        </Button>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4 bg-card">
          <div className="text-xs font-semibold text-muted-foreground uppercase">Total Leads</div>
          <div className="text-2xl font-bold text-foreground mt-1">{leads.length}</div>
        </Card>
        <Card className="p-4 bg-card">
          <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> New / Uncontacted
          </div>
          <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
            {leads.filter((l) => l.status === "NEW").length}
          </div>
        </Card>
        <Card className="p-4 bg-card">
          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Completed
          </div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {leads.filter((l) => l.status === "CONVERTED").length}
          </div>
        </Card>
        <Card className="p-4 bg-card">
          <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase">In Progress</div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
            {leads.filter((l) => l.status === "IN_PROGRESS" || l.status === "CONTACTED").length}
          </div>
        </Card>
      </div>

      {/* Filters and Controls */}
      <Card className="p-4 bg-card">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, phone, item..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0">
            {["ALL", "NEW", "CONTACTED", "IN_PROGRESS", "CONVERTED", "CLOSED"].map((st) => (
              <Button
                key={st}
                variant={statusFilter === st ? "default" : "outline"}
                size="sm"
                onClick={() => setStatusFilter(st)}
                className="text-xs shrink-0"
              >
                {st === "ALL" ? "ALL" : STATUS_LABELS[st].toUpperCase()}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      {/* Leads Table */}
      <Card className="bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Customer Leads Directory</CardTitle>
          <CardDescription>Click status badge to quickly update lead progress</CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2">
              <Loader2 className="w-7 h-7 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground">Loading lead submissions...</p>
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-2">
              <AlertCircle className="w-10 h-10 text-muted-foreground" />
              <h4 className="font-semibold text-foreground">No leads found</h4>
              <p className="text-sm text-muted-foreground">No customer lead submissions matching your filters.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Phone / Contact</TableHead>
                  <TableHead>Item Wanted</TableHead>
                  <TableHead>Desired Quantity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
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
