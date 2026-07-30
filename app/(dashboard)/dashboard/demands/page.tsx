"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Megaphone,
  Loader2,
  Check,
  X,
  AlertCircle,
  RefreshCw,
  Building2,
  Clock,
  Users,
  Globe2,
  Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { formatRelativeTime } from "@/lib/format-relative-time";

type DemandStatus = "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "CLOSED" | "EXPIRED";

interface DemandItem {
  id: string;
  title: string;
  description: string;
  category: string | null;
  quantity: string;
  budget: string | null;
  destination: string | null;
  track: "international_b2b" | "local_ecommerce" | "global";
  status: DemandStatus;
  moderationNote: string | null;
  contactName: string;
  contactPhone: string;
  contactEmail: string | null;
  createdAt: string;
  expiresAt: string;
  maxResponders: number;
  user: { id: string; name: string; email: string } | null;
  company: { id: string; displayName: string } | null;
  _count: { contactRequests: number };
}

const STATUS_TABS: { value: DemandStatus | "ALL"; label: string }[] = [
  { value: "PENDING_REVIEW", label: "Needs review" },
  { value: "APPROVED", label: "Live" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CLOSED", label: "Closed" },
  { value: "ALL", label: "All" },
];

const STATUS_STYLE: Record<DemandStatus, string> = {
  PENDING_REVIEW: "bg-amber-500",
  APPROVED: "bg-emerald-600",
  REJECTED: "bg-rose-600",
  CLOSED: "bg-slate-500",
  EXPIRED: "bg-slate-400",
};

export default function AdminDemandsPage() {
  const [demands, setDemands] = useState<DemandItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<DemandStatus | "ALL">("PENDING_REVIEW");
  const [actingId, setActingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  const fetchDemands = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/demands?status=${statusFilter}`);
      const data = await res.json();
      if (res.ok) {
        setDemands(data.demands || []);
        setCounts(data.counts || {});
      }
    } catch (err) {
      console.error("Failed to load demands:", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchDemands();
  }, [fetchDemands]);

  const act = async (id: string, action: "APPROVE" | "REJECT" | "CLOSE", moderationNote?: string) => {
    setActingId(id);
    try {
      const res = await fetch("/api/admin/demands", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, moderationNote }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({
          title:
            action === "APPROVE"
              ? "Demand published"
              : action === "REJECT"
                ? "Demand rejected"
                : "Demand closed",
          description: action === "APPROVE" ? "Suppliers can now respond to it." : undefined,
        });
        setRejectingId(null);
        setRejectNote("");
        fetchDemands();
      } else {
        toast({ title: "Couldn't update demand", description: data.error, variant: "destructive" });
      }
    } catch (err) {
      console.error("Failed to update demand:", err);
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <Megaphone className="w-7 h-7 text-primary" /> Buyer Demands
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Buyer-posted demands shown to suppliers on the B2B marketplace. Every junk post burns a supplier&apos;s paid
            lead credit, so approve deliberately.
          </p>
        </div>
        <Button onClick={() => fetchDemands()} variant="outline" size="sm" className="gap-1.5">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto rounded-xl border bg-card p-3">
        {STATUS_TABS.map((tab) => (
          <Button
            key={tab.value}
            variant={statusFilter === tab.value ? "default" : "outline"}
            size="sm"
            onClick={() => setStatusFilter(tab.value)}
            className="shrink-0 gap-1.5 text-xs"
          >
            {tab.label}
            {tab.value !== "ALL" && counts[tab.value] ? (
              <Badge variant="secondary" className="text-[9px]">{counts[tab.value]}</Badge>
            ) : null}
          </Button>
        ))}
      </div>

      {loading ? (
        <Card className="bg-card">
          <CardContent className="flex justify-center py-16">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
          </CardContent>
        </Card>
      ) : demands.length === 0 ? (
        <Card className="bg-card">
          <CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <AlertCircle className="w-10 h-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Nothing here right now.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {demands.map((demand) => {
            const isIntl = demand.track === "international_b2b";
            const expired = new Date(demand.expiresAt) <= new Date();
            return (
              <Card key={demand.id} className="bg-card">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <CardTitle className="text-base flex flex-wrap items-center gap-2">
                        {demand.title}
                        <Badge className={`text-[9px] text-white ${STATUS_STYLE[demand.status]}`}>
                          {demand.status.replace("_", " ")}
                        </Badge>
                        <Badge variant="outline" className="text-[9px] gap-1">
                          {isIntl ? <Globe2 className="w-2.5 h-2.5" /> : <Store className="w-2.5 h-2.5" />}
                          {isIntl ? "International B2B" : "Local B2B"}
                        </Badge>
                        {expired && demand.status === "APPROVED" && (
                          <Badge variant="outline" className="text-[9px] text-slate-500">Expired</Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="mt-1">{demand.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
                    <Detail label="Quantity" value={demand.quantity} />
                    <Detail label="Budget" value={demand.budget || "Not stated"} />
                    <Detail label="Destination" value={demand.destination || "Not stated"} />
                    <Detail label="Category" value={demand.category || "Uncategorised"} />
                  </div>

                  <div className="rounded-xl border bg-muted/40 p-3 text-xs space-y-1">
                    <p className="font-semibold text-foreground flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" /> Buyer (hidden from suppliers until accepted)
                    </p>
                    <p className="text-muted-foreground">
                      {demand.contactName} · {demand.contactPhone}
                      {demand.contactEmail ? ` · ${demand.contactEmail}` : ""}
                    </p>
                    <p className="text-muted-foreground">
                      Account: {demand.user?.name || "—"} ({demand.user?.email || "—"})
                      {demand.company ? ` · ${demand.company.displayName}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Posted {formatRelativeTime(demand.createdAt)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" /> {demand._count.contactRequests}/{demand.maxResponders} responders
                    </span>
                    <span>Expires {new Date(demand.expiresAt).toLocaleDateString()}</span>
                  </div>

                  {demand.moderationNote && (
                    <p className="rounded-lg bg-rose-50 px-3 py-2 text-[11px] text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                      Note: {demand.moderationNote}
                    </p>
                  )}

                  {rejectingId === demand.id ? (
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Input
                        autoFocus
                        placeholder="Reason shown to the buyer (optional)"
                        value={rejectNote}
                        onChange={(e) => setRejectNote(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={actingId === demand.id}
                          onClick={() => act(demand.id, "REJECT", rejectNote || undefined)}
                          className="gap-1.5"
                        >
                          {actingId === demand.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                          Confirm reject
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => { setRejectingId(null); setRejectNote(""); }}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {demand.status === "PENDING_REVIEW" && (
                        <>
                          <Button
                            size="sm"
                            disabled={actingId === demand.id}
                            onClick={() => act(demand.id, "APPROVE")}
                            className="gap-1.5"
                          >
                            {actingId === demand.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                            Publish to suppliers
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setRejectingId(demand.id)} className="gap-1.5">
                            <X className="w-3.5 h-3.5" /> Reject
                          </Button>
                        </>
                      )}
                      {demand.status === "APPROVED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={actingId === demand.id}
                          onClick={() => act(demand.id, "CLOSE")}
                          className="gap-1.5"
                        >
                          {actingId === demand.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                          Close early
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-background px-3 py-2">
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-semibold text-foreground">{value}</p>
    </div>
  );
}
