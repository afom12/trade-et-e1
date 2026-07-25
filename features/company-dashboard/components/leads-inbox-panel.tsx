"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Inbox, Phone, Calendar, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface LeadItem {
  id: string;
  name: string;
  phone: string;
  itemRequested: string;
  requestedAmount: string;
  status: "NEW" | "CONTACTED" | "IN_PROGRESS" | "CONVERTED" | "CLOSED";
  createdAt: string;
  user: { id: string; name: string; email: string } | null;
  b2bProduct: { id: string; productName: string } | null;
  localProduct: { id: string; title: string } | null;
}

const STATUS_COLORS: Record<string, string> = {
  NEW: "bg-amber-500/10 text-amber-600 border-amber-500/30 dark:text-amber-400",
  CONTACTED: "bg-blue-500/10 text-blue-600 border-blue-500/30 dark:text-blue-400",
  IN_PROGRESS: "bg-purple-500/10 text-purple-600 border-purple-500/30 dark:text-purple-400",
  CONVERTED: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30 dark:text-emerald-400",
  CLOSED: "bg-zinc-500/10 text-zinc-600 border-zinc-500/30 dark:text-zinc-400",
};

export function LeadsInboxPanel({ companyId }: { companyId: string }) {
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/company/leads?companyId=${companyId}&role=seller`);
      const data = await res.json();
      if (res.ok) setLeads(data.leads || []);
    } catch (err) {
      console.error("Failed to load leads inbox:", err);
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleStatusChange = async (id: string, status: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/company/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, companyId, status }),
      });
      if (res.ok) {
        setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status: status as LeadItem["status"] } : l)));
      }
    } catch (err) {
      console.error("Failed to update lead status:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[#0f172a] dark:text-white">Leads Inbox</h2>
        <p className="text-xs text-[#64748b] dark:text-slate-400">Buyer requests directed at your listings.</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        </div>
      ) : leads.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-12 text-center">
          <Inbox className="h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="text-sm text-[#64748b] dark:text-slate-400">No buyer requests yet.</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {leads.map((lead) => (
            <Card key={lead.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-[#0f172a] dark:text-white">{lead.name}</p>
                  <Badge variant="outline" className="text-[10px]">{lead.requestedAmount}</Badge>
                </div>
                {lead.user && (
                  <div className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="h-2.5 w-2.5" /> Registered: {lead.user.name}
                  </div>
                )}
                <p className="truncate text-xs text-[#64748b] dark:text-slate-400">
                  {lead.itemRequested}
                  {(lead.b2bProduct || lead.localProduct) && (
                    <> · {lead.b2bProduct?.productName || lead.localProduct?.title}</>
                  )}
                </p>
                <div className="flex items-center gap-3 text-xs text-[#94a3b8] dark:text-slate-500">
                  <a href={`tel:${lead.phone}`} className="flex items-center gap-1 text-emerald-600 hover:underline dark:text-emerald-400">
                    <Phone className="h-3 w-3" /> {lead.phone}
                  </a>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {new Date(lead.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <select
                  value={lead.status}
                  disabled={updatingId === lead.id}
                  onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${STATUS_COLORS[lead.status]}`}
                >
                  <option value="NEW">New</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="CONVERTED">Converted</option>
                  <option value="CLOSED">Closed</option>
                </select>
                {updatingId === lead.id && <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
