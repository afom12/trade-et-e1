"use client";

import { useCallback, useEffect, useState } from "react";
import { Tag, Phone, Mail, Calendar, Search, RefreshCw, Loader2, CheckCircle2, XCircle, AlertCircle, Building2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";

interface SubscriptionItem {
  id: string;
  status: "ACTIVE" | "EXPIRED" | "CANCELLED" | "PENDING";
  createdAt: string;
  startDate: string;
  endDate: string;
  requestsRemaining: number;
  paymentReference: string | null;
  package: {
    id: string;
    name: string;
    price: string;
    currency: string;
    track: "INTERNATIONAL_B2B" | "LOCAL_B2B";
    audience: "SELLER" | "BUYER";
  };
  company: {
    id: string;
    displayName: string;
    legalName: string;
    phone: string | null;
    email: string | null;
    businessTrack: string;
  } | null;
  user: { id: string; name: string; email: string } | null;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-amber-500/10 text-amber-600 border-amber-500/30 dark:text-amber-400",
  ACTIVE: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30 dark:text-emerald-400",
  EXPIRED: "bg-zinc-500/10 text-zinc-600 border-zinc-500/30 dark:text-zinc-400",
  CANCELLED: "bg-rose-500/10 text-rose-600 border-rose-500/30 dark:text-rose-400",
};

const TRACK_LABELS: Record<string, string> = {
  INTERNATIONAL_B2B: "International B2B",
  LOCAL_B2B: "Local B2B",
};

export default function AdminPackageRequestsPage() {
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("PENDING");
  const [audienceFilter, setAudienceFilter] = useState<"ALL" | "SELLER" | "BUYER">("ALL");
  const [trackFilter, setTrackFilter] = useState<"ALL" | "INTERNATIONAL_B2B" | "LOCAL_B2B">("ALL");
  const [actingId, setActingId] = useState<string | null>(null);
  const [paymentRefs, setPaymentRefs] = useState<Record<string, string>>({});

  const fetchSubscriptions = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (trackFilter !== "ALL") params.set("track", trackFilter);
      const query = params.toString();
      const res = await fetch(`/api/admin/subscriptions${query ? `?${query}` : ""}`);
      const data = await res.json();
      if (res.ok) setSubscriptions(data.subscriptions || []);
    } catch (err) {
      console.error("Failed to load subscription requests:", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, trackFilter]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  const handleAction = async (id: string, action: "APPROVE" | "REJECT") => {
    setActingId(id);
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, paymentReference: paymentRefs[id]?.trim() || undefined }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({
          title: action === "APPROVE" ? "Package approved" : "Package rejected",
          description: action === "APPROVE" ? "The account's features are now unlocked." : "The request has been closed.",
        });
        fetchSubscriptions();
      } else {
        toast({ title: "Action failed", description: data.error || "Please try again.", variant: "destructive" });
      }
    } catch (err) {
      console.error("Failed to update subscription:", err);
    } finally {
      setActingId(null);
    }
  };

  const filtered = subscriptions.filter((s) => {
    const q = search.toLowerCase();
    const matchesAudience = audienceFilter === "ALL" || s.package.audience === audienceFilter;
    const matchesSearch =
      !q ||
      s.company?.displayName.toLowerCase().includes(q) ||
      s.company?.legalName.toLowerCase().includes(q) ||
      s.package.name.toLowerCase().includes(q) ||
      s.user?.name.toLowerCase().includes(q);
    return matchesAudience && matchesSearch;
  });

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <Tag className="w-7 h-7 text-primary" /> Package Payments &amp; Subscriptions
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage Local and International B2B subscriptions separately. Stripe-validated purchases appear as active
            automatically; approve pending requests only after confirming an offline payment.
          </p>
        </div>
        <Button onClick={() => fetchSubscriptions()} variant="outline" size="sm" className="gap-1.5 shrink-0">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <Card className="p-4 bg-card">
          <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase">Pending Review</div>
          <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
            {subscriptions.filter((s) => s.status === "PENDING").length}
          </div>
        </Card>
        <Card className="p-4 bg-card">
          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase">Active</div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {subscriptions.filter((s) => s.status === "ACTIVE").length}
          </div>
        </Card>
        <Card className="p-4 bg-card border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20">
          <div className="text-xs font-semibold text-amber-700 dark:text-amber-300 uppercase flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 text-amber-500" /> Expiring Soon (≤30d)
          </div>
          <div className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1">
            {subscriptions.filter((s) => {
              if (s.status !== "ACTIVE" || !s.endDate) return false;
              const days = Math.ceil((new Date(s.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
              return days > 0 && days <= 30;
            }).length}
          </div>
        </Card>
        <Card className="p-4 bg-card">
          <div className="text-xs font-semibold text-sky-600 uppercase dark:text-sky-400">International B2B</div>
          <div className="text-2xl font-bold text-foreground mt-1">
            {subscriptions.filter((s) => s.package.track === "INTERNATIONAL_B2B").length}
          </div>
        </Card>
        <Card className="p-4 bg-card">
          <div className="text-xs font-semibold text-violet-600 uppercase dark:text-violet-400">Local B2B</div>
          <div className="text-2xl font-bold text-foreground mt-1">
            {subscriptions.filter((s) => s.package.track === "LOCAL_B2B").length}
          </div>
        </Card>
      </div>

      <Card className="p-4 bg-card">
        <div className="flex flex-col gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or package..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "INTERNATIONAL_B2B", "LOCAL_B2B"] as const).map((track) => (
              <Button
                key={track}
                variant={trackFilter === track ? "default" : "outline"}
                size="sm"
                onClick={() => setTrackFilter(track)}
                className="text-xs shrink-0"
              >
                {track === "ALL" ? "All Services" : TRACK_LABELS[track]}
              </Button>
            ))}
          </div>
          <div className="flex flex-col justify-between gap-3 sm:flex-row">
            <div className="flex items-center gap-2 overflow-x-auto">
              {(["ALL", "SELLER", "BUYER"] as const).map((audience) => (
                <Button
                  key={audience}
                  variant={audienceFilter === audience ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => setAudienceFilter(audience)}
                  className="text-xs shrink-0"
                >
                  {audience === "ALL" ? "All Requesters" : audience === "SELLER" ? "Sellers" : "Buyers"}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-2 overflow-x-auto">
              {["PENDING", "ACTIVE", "EXPIRING_SOON", "EXPIRED", "CANCELLED", "ALL"].map((status) => (
                <Button
                  key={status}
                  variant={statusFilter === status ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter(status)}
                  className="text-xs shrink-0"
                >
                  {status === "EXPIRING_SOON" ? "⚠️ Expiring Soon (≤30d)" : status}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card className="bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">
            {trackFilter === "ALL" ? "All subscriptions" : `${TRACK_LABELS[trackFilter]} subscriptions`}
          </CardTitle>
          <CardDescription>
            Stripe purchases activate automatically. Approve or reject only pending sales-assisted payments.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2">
              <Loader2 className="w-7 h-7 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground">Loading subscription requests...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-2">
              <AlertCircle className="w-10 h-10 text-muted-foreground" />
              <h4 className="font-semibold text-foreground">No requests found</h4>
              <p className="text-sm text-muted-foreground">No subscription requests matching your filters.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Requester</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Package</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((s) => {
                  const isBuyer = s.package.audience === "BUYER";
                  return (
                    <TableRow key={s.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            {isBuyer ? <User className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 text-sm font-semibold">
                              {s.company?.displayName ?? s.user?.name ?? "—"}
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0">
                                {isBuyer ? "Buyer" : "Seller"}
                              </Badge>
                            </div>
                            <div className="text-xs text-muted-foreground">{s.company?.legalName}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1 text-xs">
                          {(s.company?.phone || s.user?.email) && !s.company?.phone && s.user?.email && (
                            <a href={`mailto:${s.user.email}`} className="flex items-center gap-1.5 text-muted-foreground hover:underline">
                              <Mail className="w-3 h-3" /> {s.user.email}
                            </a>
                          )}
                          {s.company?.phone && (
                            <a href={`tel:${s.company.phone}`} className="flex items-center gap-1.5 text-primary hover:underline">
                              <Phone className="w-3 h-3" /> {s.company.phone}
                            </a>
                          )}
                          {s.company?.email && (
                            <a href={`mailto:${s.company.email}`} className="flex items-center gap-1.5 text-muted-foreground hover:underline">
                              <Mail className="w-3 h-3" /> {s.company.email}
                            </a>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-semibold">{s.package.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {s.package.price} {s.package.currency}
                        </div>
                        {s.paymentReference && (
                          <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                            Paid: {s.paymentReference}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs font-semibold">
                          {TRACK_LABELS[s.package.track]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${STATUS_COLORS[s.status] || ""}`}>
                          {s.status}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(s.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {s.status === "PENDING" ? (
                          <div className="flex flex-col items-end gap-1.5">
                            <Input
                              placeholder="Payment ref (optional)"
                              value={paymentRefs[s.id] || ""}
                              onChange={(e) => setPaymentRefs((prev) => ({ ...prev, [s.id]: e.target.value }))}
                              className="h-7 w-40 text-[11px]"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={actingId === s.id}
                                onClick={() => handleAction(s.id, "REJECT")}
                                className="gap-1 text-rose-600 hover:text-rose-700 border-rose-200 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Reject
                              </Button>
                              <Button
                                size="sm"
                                disabled={actingId === s.id}
                                onClick={() => handleAction(s.id, "APPROVE")}
                                className="gap-1"
                              >
                                {actingId === s.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                                Approve
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
