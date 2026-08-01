"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Building2, CheckCircle2, Clock, Loader2, Mail, Phone, Search, ShieldCheck, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { SmartLeadModal } from "@/components/smart-lead-modal";
import type { BuyerSupplierQuota } from "@/lib/supplier-access";

type Track = "INTERNATIONAL_B2B" | "LOCAL_B2B";

interface PackageItem {
  id: string;
  name: string;
  description: string;
  price: string;
  currency: string;
  maxRequests: number;
  isPopular: boolean;
  audience: "BUYER" | "SELLER";
  buyerCanPostRequests: boolean;
  buyerCanSaveProducts: boolean;
  buyerCanViewSupplierProfiles: boolean;
  buyerCanUnlockSupplierContacts: boolean;
  buyerCanMessageSuppliers: boolean;
}

interface SubscriptionItem {
  id: string;
  status: "ACTIVE" | "PENDING" | "EXPIRED" | "CANCELLED";
  package: {
    id: string;
    name: string;
    track: Track;
    maxRequests: number;
    buyerCanUnlockSupplierContacts: boolean;
  };
}

interface GrantItem {
  id: string;
  company: { id: string; displayName: string; legalName: string; businessTrack: string; phone: string | null; email: string | null; city: string | null; region: string | null };
}

const TRACKS: { value: Track; label: string; businessTrack: string; directoryHref: string }[] = [
  {
    value: "INTERNATIONAL_B2B",
    label: "International B2B",
    businessTrack: "international_b2b",
    directoryHref: "/marketplace/b2b/suppliers",
  },
  {
    value: "LOCAL_B2B",
    label: "Local B2B",
    businessTrack: "local_ecommerce",
    directoryHref: "/marketplace/local/wholesale",
  },
];

export function SuppliersSection() {
  const [activeTrack, setActiveTrack] = useState<Track>("INTERNATIONAL_B2B");
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [grants, setGrants] = useState<GrantItem[]>([]);
  const [quotas, setQuotas] = useState<Record<Track, BuyerSupplierQuota> | null>(null);
  const [loading, setLoading] = useState(true);
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [packagesLoading, setPackagesLoading] = useState(false);
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [purchasingId, setPurchasingId] = useState<string | null>(null);
  const [contactTarget, setContactTarget] = useState<GrantItem | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/buyer/suppliers");
      const data = await res.json();
      if (res.ok) {
        setSubscriptions(data.subscriptions || []);
        setGrants(data.grants || []);
        setQuotas(data.quotas ?? null);
      }
    } catch (err) {
      console.error("Failed to load supplier access:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const trackMeta = TRACKS.find((t) => t.value === activeTrack)!;
  const subscription = subscriptions.find((s) => s.package.track === activeTrack);
  const trackGrants = grants.filter((g) => g.company.businessTrack === trackMeta.businessTrack);
  const trackQuota = quotas?.[activeTrack] ?? null;
  const hasUnlocksLeft =
    !!trackQuota?.hasActiveSubscription &&
    trackQuota.selfServeUnlock &&
    (trackQuota.isUnlimited || trackQuota.remaining > 0);
  /** Package has quota, but only the sourcing desk may spend it. */
  const isDeskCurated = !!trackQuota?.hasActiveSubscription && !trackQuota.selfServeUnlock;

  useEffect(() => {
    if (subscription) return;
    setPackagesLoading(true);
    fetch(`/api/packages?audience=BUYER&track=${activeTrack}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load buyer packages");
        }
        const buyerPackages = Array.isArray(data.packages)
          ? data.packages.filter((pkg: PackageItem) => pkg.audience === "BUYER")
          : [];
        setPackages(buyerPackages);
        if (data.catalogContext?.audience !== "BUYER") {
          console.error("Buyer dashboard received a non-buyer package catalog.");
        }
      })
      .catch((err) => console.error("Failed to load buyer packages:", err))
      .finally(() => setPackagesLoading(false));
  }, [activeTrack, subscription]);

  const handleRequestPackage = async (packageId: string) => {
    setRequestingId(packageId);
    try {
      const res = await fetch("/api/buyer/packages/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: "Package requested", description: "Our sales team will review and contact you." });
        fetchData();
      } else {
        toast({ title: "Couldn't submit request", description: data.error, variant: "destructive" });
      }
    } catch (err) {
      console.error("Failed to request buyer package:", err);
    } finally {
      setRequestingId(null);
    }
  };

  const handlePurchasePackage = async (packageId: string) => {
    setPurchasingId(packageId);
    try {
      const res = await fetch("/api/packages/stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId,
          returnTo: `${window.location.pathname}${window.location.search}`,
        }),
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
      console.error("Failed to start buyer package payment:", err);
      toast({
        title: "Couldn't start payment",
        description: "Stripe checkout could not be initialized.",
        variant: "destructive",
      });
    } finally {
      setPurchasingId(null);
    }
  };

  return (
    <div id="suppliers" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0c1726]">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0f172a] dark:text-white">
            <ShieldCheck className="h-4 w-4 text-cyan-500" /> Buyer Sourcing &amp; Supplier Access
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Buyer sourcing packages let you discover and unlock verified supplier contact details.
          </p>
        </div>
        <div className="inline-flex items-center gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-white/5">
          {TRACKS.map((t) => (
            <button
              key={t.value}
              onClick={() => setActiveTrack(t.value)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                activeTrack === t.value
                  ? "bg-white text-cyan-600 shadow-sm dark:bg-[#101827] dark:text-cyan-400"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-cyan-600" />
        </div>
      ) : !subscription ? (
        // No package for this track: show catalog to request
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            You don&apos;t have a {trackMeta.label} buyer sourcing package yet.
          </p>
          {packagesLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-cyan-600" />
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => (
                <Card key={pkg.id} className={`relative flex flex-col gap-2 p-4 ${pkg.isPopular ? "border-cyan-300 dark:border-cyan-700" : ""}`}>
                  {pkg.isPopular && <Badge className="absolute -top-2.5 right-3 bg-cyan-600 text-white">Popular</Badge>}
                  <Badge variant="outline" className="w-fit border-cyan-200 text-[10px] font-bold text-cyan-700 dark:border-cyan-800 dark:text-cyan-300">
                    Buyer Sourcing Package
                  </Badge>
                  <p className="text-sm font-bold text-[#0f172a] dark:text-white">{pkg.name}</p>
                  <p className="text-xs text-[#64748b] dark:text-slate-400">{pkg.description}</p>
                  <p className="text-xl font-extrabold text-[#0f172a] dark:text-white">
                    {Number(pkg.price).toLocaleString()} <span className="text-xs font-medium text-[#94a3b8]">{pkg.currency}</span>
                  </p>
                  <p className="text-[10px] font-semibold text-[#94a3b8]">
                    {pkg.buyerCanUnlockSupplierContacts
                      ? `${pkg.maxRequests >= 999 ? "Unlimited" : pkg.maxRequests} supplier contact unlocks`
                      : "Supplier contact unlocks not included"}
                  </p>
                  <p className="text-[10px] font-semibold text-[#94a3b8]">
                    {pkg.buyerCanMessageSuppliers
                      ? "Supplier listing inquiries and replies included"
                      : "Supplier messaging not included"}
                  </p>
                  <p className="text-[10px] font-semibold text-[#94a3b8]">
                    {[
                      pkg.buyerCanPostRequests && "Post buying requests",
                      pkg.buyerCanViewSupplierProfiles && "View supplier profiles",
                      pkg.buyerCanSaveProducts && "Save products",
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Browsing only"}
                  </p>
                  <Button
                    size="sm"
                    disabled={purchasingId === pkg.id}
                    onClick={() => handlePurchasePackage(pkg.id)}
                    className="mt-1 gap-1.5"
                  >
                    {purchasingId === pkg.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Pay with Card
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={requestingId === pkg.id}
                    onClick={() => handleRequestPackage(pkg.id)}
                    className="gap-1.5"
                  >
                    {requestingId === pkg.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Request Sales Approval
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Quota status */}
          <Card className="flex flex-col gap-3 border-cyan-200 bg-cyan-50/50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-cyan-900 dark:bg-cyan-950/20">
            <div className="flex items-center gap-3">
              {subscription.status === "PENDING" ? (
                <Clock className="h-5 w-5 shrink-0 text-amber-500" />
              ) : (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
              )}
              <div>
                <p className="text-sm font-semibold text-[#0f172a] dark:text-white">{subscription.package.name}</p>
                <p className="text-xs text-[#64748b] dark:text-slate-400">
                  {subscription.status === "PENDING"
                    ? "Pending admin approval — our sales team will contact you."
                    : !subscription.package.buyerCanUnlockSupplierContacts
                      ? "Supplier contact unlocks are not included in this package."
                    : trackQuota?.isUnlimited
                      ? `${trackQuota.used} unlocked · unlimited remaining`
                      : `${trackQuota?.used ?? trackGrants.length} of ${trackQuota?.max ?? subscription.package.maxRequests} suppliers unlocked · ${trackQuota?.remaining ?? 0} left`}
                </p>
              </div>
            </div>

            {subscription.status === "ACTIVE" && !isDeskCurated && (
              <Button asChild size="sm" variant={hasUnlocksLeft ? "default" : "outline"} className="shrink-0 gap-1.5">
                <Link href={hasUnlocksLeft ? trackMeta.directoryHref : "/packages?audience=BUYER"}>
                  {hasUnlocksLeft ? (
                    <>
                      <Search className="h-3.5 w-3.5" /> Browse &amp; unlock suppliers
                    </>
                  ) : (
                    "Upgrade for more unlocks"
                  )}
                </Link>
              </Button>
            )}
          </Card>

          {/* Unlocked suppliers */}
          {subscription.status === "ACTIVE" && (
            <div className="space-y-2">
              {trackGrants.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 py-10 text-center dark:border-slate-800">
                  <Tag className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                  <p className="text-sm font-semibold text-[#0f172a] dark:text-white">No suppliers unlocked yet</p>
                  {isDeskCurated ? (
                    <p className="max-w-xs text-xs text-slate-400">
                      Your {subscription.package.name} unlocks are arranged by our sourcing desk. Tell us which{" "}
                      {trackMeta.label} suppliers you want and we&apos;ll open them against your quota.
                    </p>
                  ) : (
                    <>
                      <p className="max-w-xs text-xs text-slate-400">
                        Browse the verified {trackMeta.label} directory and unlock any supplier instantly — your
                        package covers {trackQuota?.isUnlimited ? "unlimited" : trackQuota?.remaining ?? 0} of them.
                      </p>
                      <Button asChild size="sm" className="mt-2 gap-1.5">
                        <Link href={trackMeta.directoryHref}>
                          <Search className="h-3.5 w-3.5" /> Browse suppliers
                        </Link>
                      </Button>
                    </>
                  )}
                </div>
              ) : (
                trackGrants.map((g) => (
                  <Card key={g.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-100 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#0f172a] dark:text-white">{g.company.displayName}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#64748b] dark:text-slate-400">
                          {g.company.phone && (
                            <a href={`tel:${g.company.phone}`} className="flex items-center gap-1 hover:underline">
                              <Phone className="h-3 w-3" /> {g.company.phone}
                            </a>
                          )}
                          {g.company.email && (
                            <a href={`mailto:${g.company.email}`} className="flex items-center gap-1 hover:underline">
                              <Mail className="h-3 w-3" /> {g.company.email}
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setContactTarget(g)} className="shrink-0">
                      Request Quote
                    </Button>
                  </Card>
                ))
              )}
            </div>
          )}
        </div>
      )}

      <SmartLeadModal
        isOpen={!!contactTarget}
        onClose={() => setContactTarget(null)}
        defaultItemRequested={contactTarget ? `Sourcing Inquiry for ${contactTarget.company.displayName}` : ""}
        source="DIRECT_CONTACT"
        track={activeTrack === "INTERNATIONAL_B2B" ? "international_b2b" : "local_ecommerce"}
        targetCompanyId={contactTarget?.company.id}
      />
    </div>
  );
}
