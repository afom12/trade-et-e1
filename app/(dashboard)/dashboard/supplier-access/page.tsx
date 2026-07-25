"use client";

import { useCallback, useEffect, useState } from "react";
import { Users, Search, Loader2, Building2, Trash2, Plus, ShieldCheck, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";

interface BuyerSummary {
  userId: string;
  userName: string;
  userEmail: string;
  package: { id: string; name: string; track: "INTERNATIONAL_B2B" | "LOCAL_B2B" };
  quota: number;
  used: number;
}

interface Grant {
  id: string;
  companyId: string;
  createdAt: string;
  company: { id: string; displayName: string; legalName: string; businessTrack: string; phone: string | null; email: string | null };
}

interface SubscriptionSummary {
  id: string;
  track: "INTERNATIONAL_B2B" | "LOCAL_B2B";
  packageName: string;
  quota: number;
  used: number;
}

interface Candidate {
  id: string;
  displayName: string;
  legalName: string;
  businessTrack: string;
}

const TRACK_LABELS: Record<string, string> = { INTERNATIONAL_B2B: "International B2B", LOCAL_B2B: "Local B2B" };

export default function AdminSupplierAccessPage() {
  const [buyers, setBuyers] = useState<BuyerSummary[]>([]);
  const [loadingBuyers, setLoadingBuyers] = useState(true);
  const [selectedBuyer, setSelectedBuyer] = useState<BuyerSummary | null>(null);

  const [subscriptions, setSubscriptions] = useState<SubscriptionSummary[]>([]);
  const [grants, setGrants] = useState<Grant[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [companySearch, setCompanySearch] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [grantingId, setGrantingId] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const fetchBuyers = useCallback(async () => {
    setLoadingBuyers(true);
    try {
      const res = await fetch("/api/admin/supplier-grants");
      const data = await res.json();
      if (res.ok) setBuyers(data.buyers || []);
    } catch (err) {
      console.error("Failed to load buyers:", err);
    } finally {
      setLoadingBuyers(false);
    }
  }, []);

  useEffect(() => {
    fetchBuyers();
  }, [fetchBuyers]);

  const fetchDetail = useCallback(async (userId: string) => {
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/admin/supplier-grants?userId=${userId}`);
      const data = await res.json();
      if (res.ok) {
        setSubscriptions(data.subscriptions || []);
        setGrants(data.grants || []);
      }
    } catch (err) {
      console.error("Failed to load buyer detail:", err);
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const selectBuyer = (buyer: BuyerSummary) => {
    setSelectedBuyer(buyer);
    setCompanySearch("");
    setCandidates([]);
    fetchDetail(buyer.userId);
  };

  const handleSearchCompanies = async () => {
    if (!selectedBuyer || !companySearch.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/admin/supplier-grants?userId=${selectedBuyer.userId}&search=${encodeURIComponent(companySearch)}`);
      const data = await res.json();
      if (res.ok) setCandidates(data.candidates || []);
    } catch (err) {
      console.error("Failed to search companies:", err);
    } finally {
      setSearching(false);
    }
  };

  const handleGrant = async (companyId: string) => {
    if (!selectedBuyer) return;
    setGrantingId(companyId);
    try {
      const res = await fetch("/api/admin/supplier-grants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedBuyer.userId, companyId }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: "Supplier granted", description: "This buyer can now see this supplier's full details." });
        setCandidates((prev) => prev.filter((c) => c.id !== companyId));
        fetchDetail(selectedBuyer.userId);
        fetchBuyers();
      } else {
        toast({ title: "Couldn't grant access", description: data.error, variant: "destructive" });
      }
    } catch (err) {
      console.error("Failed to grant supplier access:", err);
    } finally {
      setGrantingId(null);
    }
  };

  const handleRevoke = async (grantId: string) => {
    if (!selectedBuyer) return;
    setRevokingId(grantId);
    try {
      const res = await fetch(`/api/admin/supplier-grants?id=${grantId}`, { method: "DELETE" });
      if (res.ok) {
        setGrants((prev) => prev.filter((g) => g.id !== grantId));
        fetchBuyers();
      }
    } catch (err) {
      console.error("Failed to revoke supplier access:", err);
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
          <ShieldCheck className="w-7 h-7 text-primary" /> Supplier Access
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Buyers with an approved package can be granted access to specific suppliers, up to their package quota.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Buyer list */}
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Buyers with Active Packages</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loadingBuyers ? (
              <div className="flex justify-center py-10">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : buyers.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10 text-center px-4">
                <Users className="w-8 h-8 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">No buyers with an active package yet.</p>
              </div>
            ) : (
              <div className="divide-y">
                {buyers.map((b) => (
                  <button
                    key={b.userId}
                    onClick={() => selectBuyer(b)}
                    className={`w-full text-left p-3.5 transition-colors hover:bg-muted/50 ${
                      selectedBuyer?.userId === b.userId ? "bg-primary/5" : ""
                    }`}
                  >
                    <p className="text-sm font-semibold text-foreground">{b.userName}</p>
                    <p className="text-xs text-muted-foreground truncate">{b.userEmail}</p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[9px]">{TRACK_LABELS[b.package.track]}</Badge>
                      <span className="text-[10px] font-semibold text-muted-foreground">
                        {b.used}/{b.quota} suppliers used
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Detail */}
        {!selectedBuyer ? (
          <Card className="bg-card flex items-center justify-center p-16 text-center">
            <div>
              <Users className="w-10 h-10 text-muted-foreground mx-auto" />
              <p className="mt-2 text-sm text-muted-foreground">Select a buyer to manage their supplier access.</p>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            <Card className="p-4 bg-card">
              <p className="text-sm font-bold text-foreground">{selectedBuyer.userName}</p>
              <p className="text-xs text-muted-foreground">{selectedBuyer.userEmail}</p>
              {loadingDetail ? (
                <Loader2 className="w-4 h-4 animate-spin text-primary mt-2" />
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  {subscriptions.map((s) => (
                    <Badge key={s.id} variant="outline" className="text-[10px]">
                      {TRACK_LABELS[s.track]}: {s.used}/{s.quota} used ({s.packageName})
                    </Badge>
                  ))}
                </div>
              )}
            </Card>

            <Card className="bg-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Grant a Supplier</CardTitle>
                <CardDescription>Search real companies to unlock for this buyer, up to their remaining quota.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search suppliers by company name..."
                      value={companySearch}
                      onChange={(e) => setCompanySearch(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSearchCompanies()}
                      className="pl-9"
                    />
                  </div>
                  <Button onClick={handleSearchCompanies} disabled={searching} size="sm">
                    {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : "Search"}
                  </Button>
                </div>
                {candidates.length > 0 && (
                  <div className="space-y-2">
                    {candidates.map((c) => (
                      <div key={c.id} className="flex items-center justify-between gap-3 rounded-lg border p-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <Building2 className="w-4 h-4 text-muted-foreground shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{c.displayName}</p>
                            <p className="text-xs text-muted-foreground truncate">{c.legalName}</p>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          disabled={grantingId === c.id}
                          onClick={() => handleGrant(c.id)}
                          className="gap-1 shrink-0"
                        >
                          {grantingId === c.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                          Grant
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Unlocked Suppliers ({grants.length})</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {grants.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 py-10 text-center px-4">
                    <AlertCircle className="w-8 h-8 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">No suppliers granted to this buyer yet.</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {grants.map((g) => (
                      <div key={g.id} className="flex items-center justify-between gap-3 p-3.5">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{g.company.displayName}</p>
                          <p className="text-xs text-muted-foreground truncate">{g.company.phone || g.company.email || "—"}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={revokingId === g.id}
                          onClick={() => handleRevoke(g.id)}
                          className="gap-1 text-rose-600 hover:text-rose-700 border-rose-200 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950 shrink-0"
                        >
                          {revokingId === g.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          Revoke
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
