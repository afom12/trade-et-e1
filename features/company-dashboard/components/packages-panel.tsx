"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Tag, CheckCircle2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";

interface PackageItem {
  id: string;
  name: string;
  description: string;
  price: string;
  currency: string;
  durationDays: number;
  maxRequests: number;
  isPopular: boolean;
  maxListings: number;
  featuredListings: boolean;
  verifiedBadgeEligible: boolean;
  leadAccess: boolean;
  analyticsAccess: boolean;
  prioritySupport: boolean;
  marketplaceVisibility: boolean;
  sellerCanPostProducts: boolean;
  sellerCanMessage: boolean;
  sellerCanViewProfiles: boolean;
  sellerCanReceiveInquiries: boolean;
  sellerCanRespondDemands: boolean;
  companyProfileVisibility: boolean;
  maxTeamMembers: number;
}

interface SubscriptionInfo {
  id: string;
  status: "ACTIVE" | "EXPIRED" | "CANCELLED" | "PENDING";
  package: { id: string; name: string };
  endDate: string;
}

export function PackagesPanel({ companyId }: { companyId: string }) {
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [purchasingId, setPurchasingId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/company/packages?companyId=${companyId}`);
      const data = await res.json();
      if (res.ok) {
        setPackages(data.packages || []);
        setSubscription(data.currentSubscription || null);
      }
    } catch (err) {
      console.error("Failed to load packages:", err);
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRequest = async (packageId: string) => {
    setRequestingId(packageId);
    try {
      const res = await fetch("/api/company/packages/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, packageId }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: "Request submitted", description: "Our sales team will review and contact you." });
        fetchData();
      } else {
        toast({ title: "Couldn't submit request", description: data.error, variant: "destructive" });
      }
    } catch (err) {
      console.error("Failed to request package:", err);
    } finally {
      setRequestingId(null);
    }
  };

  const handlePurchase = async (packageId: string) => {
    setPurchasingId(packageId);
    try {
      const res = await fetch("/api/packages/stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, packageId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        toast({
          title: "Couldn't start payment",
          description: data.error || "Stripe checkout could not be initialized.",
          variant: "destructive",
        });
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      console.error("Failed to start package payment:", err);
      toast({
        title: "Couldn't start payment",
        description: "Stripe checkout could not be initialized.",
        variant: "destructive",
      });
    } finally {
      setPurchasingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-[#0f172a] dark:text-white">Packages</h2>
        <p className="text-xs text-[#64748b] dark:text-slate-400">
          Pay online with Stripe for instant activation, or request a package for sales-assisted approval.
        </p>
      </div>

      {subscription && (
        <Card className="flex items-center gap-3 border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
          {subscription.status === "PENDING" ? (
            <Clock className="h-5 w-5 shrink-0 text-amber-500" />
          ) : (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
          )}
          <div>
            <p className="text-sm font-semibold text-[#0f172a] dark:text-white">
              {subscription.package.name}
            </p>
            <p className="text-xs text-[#64748b] dark:text-slate-400">
              {subscription.status === "PENDING"
                ? "Pending admin approval — our sales team will contact you."
                : `Active until ${new Date(subscription.endDate).toLocaleDateString()}`}
            </p>
          </div>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {packages.map((pkg) => {
          const isCurrent = subscription?.package.id === pkg.id;
          return (
            <Card key={pkg.id} className={`relative flex flex-col gap-3 p-5 ${pkg.isPopular ? "border-emerald-300 dark:border-emerald-700" : ""}`}>
              {pkg.isPopular && (
                <Badge className="absolute -top-2.5 right-4 bg-emerald-600 text-white">Popular</Badge>
              )}
              <div>
                <p className="text-sm font-bold text-[#0f172a] dark:text-white">{pkg.name}</p>
                <p className="mt-1 text-xs text-[#64748b] dark:text-slate-400">{pkg.description}</p>
              </div>
              <p className="text-2xl font-extrabold text-[#0f172a] dark:text-white">
                {Number(pkg.price).toLocaleString()} <span className="text-sm font-medium text-[#94a3b8]">{pkg.currency}</span>
              </p>
              <p className="text-xs text-[#94a3b8] dark:text-slate-500">
                {pkg.durationDays} days of seller coverage
              </p>
              <div className="flex flex-wrap gap-1">
                <Badge variant="outline" className="text-[9px]">
                  {pkg.maxListings >= 9999 ? "Unlimited" : pkg.maxListings} posts
                </Badge>
                {pkg.leadAccess && <Badge variant="outline" className="text-[9px]">Lead inbox</Badge>}
                {pkg.sellerCanPostProducts && <Badge variant="outline" className="text-[9px]">Post products</Badge>}
                {pkg.sellerCanMessage && <Badge variant="outline" className="text-[9px]">Message buyers</Badge>}
                {pkg.sellerCanViewProfiles && <Badge variant="outline" className="text-[9px]">View company profiles</Badge>}
                {pkg.sellerCanReceiveInquiries && <Badge variant="outline" className="text-[9px]">Receive inquiries</Badge>}
                {pkg.sellerCanRespondDemands && <Badge variant="outline" className="text-[9px]">Respond to demands</Badge>}
                {pkg.companyProfileVisibility && <Badge variant="outline" className="text-[9px]">Visible company profile</Badge>}
                {pkg.prioritySupport && <Badge variant="outline" className="text-[9px]">Priority support service</Badge>}
                {!pkg.marketplaceVisibility && <Badge variant="outline" className="text-[9px] text-rose-500">No marketplace visibility</Badge>}
              </div>
              <Button
                size="sm"
                variant={isCurrent ? "outline" : "default"}
                disabled={!!subscription || purchasingId === pkg.id}
                onClick={() => handlePurchase(pkg.id)}
                className="mt-auto gap-2"
              >
                {purchasingId === pkg.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {isCurrent ? "Current Package" : subscription ? "Unavailable" : "Pay with Card"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!!subscription || requestingId === pkg.id}
                onClick={() => handleRequest(pkg.id)}
                className="gap-2"
              >
                {requestingId === pkg.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Request Sales Approval
              </Button>
            </Card>
          );
        })}
      </div>

      {packages.length === 0 && (
        <Card className="flex flex-col items-center gap-2 p-12 text-center">
          <Tag className="h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="text-sm text-[#64748b] dark:text-slate-400">No packages available for this service yet.</p>
        </Card>
      )}
    </div>
  );
}
