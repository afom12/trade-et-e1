"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CheckCircle2, Clock, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import type { PackageData } from "@/components/package-card";
import {
  isValidBuyerPackageUpgrade,
  shouldPresentCurrentPackageInsteadOfUpgrade,
  type PackageRecommendationFeature,
} from "@/lib/buyer-package-upgrade";

type PackageTrack = "INTERNATIONAL_B2B" | "LOCAL_B2B";

type CatalogSubscription = {
  id: string;
  status: "ACTIVE" | "PENDING";
  packageId: string;
  package: PackageData;
};

type MarketplacePackageGridProps = {
  track: PackageTrack;
  onContactSales: (pkg: PackageData) => void;
  audience?: "BUYER" | "SELLER";
  feature?: PackageRecommendationFeature;
  forceUpgrade?: boolean;
};

function getPackageHighlights(features: PackageData["features"]): string[] {
  if (Array.isArray(features)) {
    return features.filter((item): item is string => typeof item === "string").slice(0, 5);
  }

  if (!features || typeof features !== "object") return [];

  const featureRecord = features as Record<string, unknown>;
  for (const key of ["summary", "whatsIncluded", "highlights"]) {
    const value = featureRecord[key];
    if (Array.isArray(value)) {
      return value.filter((item): item is string => typeof item === "string").slice(0, 5);
    }
  }

  return [];
}

export function MarketplacePackageGrid({
  track,
  audience: requestedAudience = "BUYER",
  feature,
  forceUpgrade = false,
}: MarketplacePackageGridProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const [packages, setPackages] = useState<PackageData[]>([]);
  const [subscription, setSubscription] = useState<CatalogSubscription | null>(null);
  const [audience, setAudience] = useState<"BUYER" | "SELLER">("BUYER");
  const [loading, setLoading] = useState(true);
  const [purchasingId, setPurchasingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadPackages() {
      setLoading(true);
      try {
        const params = new URLSearchParams({ audience: requestedAudience, track });
        if (feature) params.set("feature", feature);
        const response = await fetch(`/api/packages?${params.toString()}`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.error || "Failed to load packages.");
        }

        if (!cancelled) {
          setPackages(data.packages || []);
          setSubscription(data.currentSubscription || null);
          setAudience(data.catalogContext?.audience === "SELLER" ? "SELLER" : "BUYER");
        }
      } catch (error) {
        console.error("Failed to load marketplace packages:", error);
        if (!cancelled) {
          toast({
            title: "Packages unavailable",
            description: "The live package catalog could not be loaded. Please try again.",
            variant: "destructive",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPackages();
    return () => {
      cancelled = true;
    };
  }, [feature, requestedAudience, toast, track]);

  const eligiblePackages = packages.filter((pkg) => !feature || Boolean(pkg[feature]));
  const upgradePackages =
    audience === "BUYER" && subscription?.status === "ACTIVE"
      ? eligiblePackages.filter((pkg) => isValidBuyerPackageUpgrade(subscription.package, pkg))
      : eligiblePackages;
  const currentPackageIncludesFeature =
    !feature || Boolean(subscription?.package?.[feature]);

  const purchasePackage = async (packageId: string) => {
    setPurchasingId(packageId);
    try {
      const response = await fetch("/api/packages/stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId,
          returnTo: `${window.location.pathname}${window.location.search}`,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        router.push(`/sign-in?callbackUrl=${encodeURIComponent(pathname || "/marketplace/b2b")}`);
        return;
      }

      if (response.ok && data.url) {
        window.location.href = data.url;
        return;
      }

      throw new Error(data.error || "Could not start card payment.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not start card payment.";
      toast({ title: "Couldn't start payment", description: message, variant: "destructive" });
    } finally {
      setPurchasingId(null);
    }
  };

  const requestPackageApproval = async (pkg: PackageData) => {
    if (audience === "SELLER") {
      router.push(`/packages?audience=SELLER&track=${track}`);
      return;
    }

    setPurchasingId(pkg.id);
    try {
      const response = await fetch("/api/buyer/packages/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId: pkg.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        router.push(`/sign-in?callbackUrl=${encodeURIComponent(pathname || "/marketplace/b2b")}`);
        return;
      }
      if (!response.ok) throw new Error(data.error || "Could not submit your package request.");

      setSubscription(data.subscription || null);
      toast({
        title: "Request sent for approval",
        description: data.message || "The admin team can now review your pending package request.",
      });
    } catch (error) {
      toast({
        title: "Couldn't send package request",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPurchasingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed py-12 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        Loading live packages…
      </div>
    );
  }

  if (
    subscription &&
    shouldPresentCurrentPackageInsteadOfUpgrade({
      status: subscription.status,
      currentPackageIncludesFeature,
      forceUpgrade,
    })
  ) {
    const isPending = subscription.status === "PENDING";
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900 dark:bg-emerald-950/30">
        {isPending ? (
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
        ) : (
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        )}
        <div>
          <p className="text-sm font-extrabold text-slate-900 dark:text-white">
            {subscription.package.name}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {isPending
              ? "Your package request is pending review. You will not be asked to submit another request."
              : "Your package is active. Supplier access is already available without another payment."}
          </p>
          {isPending && (
            <Button
              type="button"
              disabled={purchasingId !== null}
              onClick={() => void purchasePackage(subscription.packageId)}
              className="mt-3 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-500"
            >
              {purchasingId === subscription.packageId && (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              )}
              Pay securely with card
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (upgradePackages.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed py-12 text-center text-sm text-slate-500">
        {subscription?.status === "ACTIVE"
          ? "No compatible self-service upgrade is currently available. Please contact our sourcing desk."
          : "No active packages are currently available for this marketplace."}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {upgradePackages.map((pkg) => {
        const price = Number(pkg.price);
        const highlights = getPackageHighlights(pkg.features);
        return (
          <div
            key={pkg.id}
            className={`relative flex flex-col justify-between rounded-2xl border p-4 ${
              pkg.isPopular
                ? "border-emerald-500/50 bg-gradient-to-b from-emerald-50/90 to-emerald-100/40 shadow-md dark:from-emerald-950/40 dark:to-slate-900"
                : "border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40"
            }`}
          >
            {pkg.isPopular && (
              <span className="absolute -top-2.5 right-3 rounded-md bg-emerald-600 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
                Most Popular
              </span>
            )}

            <div className="space-y-2">
              <h5 className="text-sm font-extrabold text-slate-900 dark:text-white">{pkg.name}</h5>
              <div className="text-lg font-black text-emerald-700 dark:text-emerald-400">
                {Number.isFinite(price) ? price.toLocaleString() : pkg.price}{" "}
                <span className="text-[10px] font-normal text-slate-500">
                  {pkg.currency}/{pkg.durationDays} days
                </span>
              </div>
              <p className="text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                {pkg.description}
              </p>

              {highlights.length > 0 && (
                <ul className="space-y-1 pt-1 text-[10.5px] text-slate-600 dark:text-slate-400">
                  {highlights.map((highlight) => (
                    <li key={highlight} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4 space-y-2">
              <Button
                type="button"
                disabled={purchasingId !== null}
                onClick={() => {
                  if (audience === "SELLER") {
                    router.push(`/packages?audience=SELLER&track=${track}`);
                    return;
                  }
                  void purchasePackage(pkg.id);
                }}
                className="w-full rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-500"
              >
                {purchasingId === pkg.id && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                {audience === "SELLER" ? "Choose Company & Continue" : "Pay with Card"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={purchasingId !== null}
                onClick={() => void requestPackageApproval(pkg)}
                className="w-full rounded-xl text-xs font-bold"
              >
                {audience === "SELLER" ? "Choose Company & Request Callback" : "Request Callback"}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
