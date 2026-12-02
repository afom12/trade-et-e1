"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Tag, CheckCircle2, Clock, MessageCircle, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { PackagePaymentStatus } from "@/components/package-payment-status";
import { useChapaCheckoutTab } from "@/components/chapa-checkout-tab";
import {
  NETWORK_PAYMENT_ERROR,
  PaymentGuidanceDialog,
  paymentErrorFromResponse,
  type PaymentErrorDetails,
} from "@/components/payment-guidance-dialog";
import { isValidSellerPackageUpgrade } from "@/lib/seller-package-upgrade";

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
  sellerCanAccessSupplierContacts: boolean;
  sellerCanReceiveInquiries: boolean;
  sellerCanRespondDemands: boolean;
  companyProfileVisibility: boolean;
  maxTeamMembers: number;
}

interface SubscriptionInfo {
  id: string;
  status: "ACTIVE" | "EXPIRED" | "CANCELLED" | "PENDING";
  package: PackageItem;
  endDate: string;
}

export function PackagesPanel({
  companyId,
  requestedTrack,
}: {
  companyId: string;
  requestedTrack?: "INTERNATIONAL_B2B" | "LOCAL_B2B";
}) {
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [track, setTrack] = useState<string | null>(requestedTrack || null);
  const [loading, setLoading] = useState(true);
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [purchasingId, setPurchasingId] = useState<string | null>(null);
  const [paymentGuidance, setPaymentGuidance] = useState<{
    error: PaymentErrorDetails;
    packageId: string;
    provider: "STRIPE" | "CHAPA";
  } | null>(null);
  const chapaTab = useChapaCheckoutTab();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const trackQuery = requestedTrack ? `&track=${requestedTrack}` : "";
      const res = await fetch(`/api/company/packages?companyId=${companyId}${trackQuery}`);
      const data = await res.json();
      if (res.ok) {
        setPackages(data.packages || []);
        setSubscription(data.currentSubscription || null);
        setTrack(data.track || requestedTrack || null);
      }
    } catch (err) {
      console.error("Failed to load packages:", err);
    } finally {
      setLoading(false);
    }
  }, [companyId, requestedTrack]);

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
      // Bring the seller back to this dashboard tab, not the public pricing
      // page, once Stripe checkout completes.
      const returnTo = `${window.location.pathname}?tab=${track === "LOCAL_B2B" ? "local" : "international"}&companyId=${companyId}`;
      const res = await fetch("/api/packages/stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, packageId, returnTo }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        setPaymentGuidance({
          error: paymentErrorFromResponse(data, "Stripe checkout could not be initialized."),
          packageId,
          provider: "STRIPE",
        });
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      console.error("Failed to start package payment:", err);
      setPaymentGuidance({ error: NETWORK_PAYMENT_ERROR, packageId, provider: "STRIPE" });
    } finally {
      setPurchasingId(null);
    }
  };

  const handleChapaPurchase = async (packageId: string) => {
    setPurchasingId(packageId);
    try {
      const returnTo = `${window.location.pathname}?tab=${track === "LOCAL_B2B" ? "local" : "international"}&companyId=${companyId}`;
      const res = await fetch("/api/payments/chapa/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, packageId, returnTo }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.checkoutUrl) {
        setPaymentGuidance({
          error: paymentErrorFromResponse(data, "Chapa checkout could not be initialized."),
          packageId,
          provider: "CHAPA",
        });
        return;
      }
      chapaTab.launch(data);
    } catch (err) {
      console.error("Failed to start Chapa package payment:", err);
      setPaymentGuidance({ error: NETWORK_PAYMENT_ERROR, packageId, provider: "CHAPA" });
    } finally {
      setPurchasingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600 dark:text-blue-400" />
      </div>
    );
  }

  const isLocalB2B = track === "LOCAL_B2B";

  return (
    <div className="space-y-5">
      <PackagePaymentStatus onActivated={fetchData} />

      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-extrabold text-[#0f172a] dark:text-white">
              {isLocalB2B ? "Local B2B Seller Packages" : "International B2B Seller Packages"}
            </h2>
            <Badge className={isLocalB2B ? "bg-blue-600 text-white" : "bg-emerald-600 text-white"}>
              {isLocalB2B ? "Local Wholesale (ETB)" : "Export & Global"}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-[#64748b] dark:text-slate-400">
            {isLocalB2B
              ? "Request sales approval for domestic wholesale packages — our team reviews and activates it."
              : "Pay online with Stripe — your package activates automatically as soon as payment is confirmed."}
          </p>
        </div>
      </div>

      {subscription && (
        <Card className={`flex items-center gap-3 p-4 ${isLocalB2B ? "border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/30" : "border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/30"}`}>
          {subscription.status === "PENDING" ? (
            <Clock className="h-5 w-5 shrink-0 text-amber-500" />
          ) : (
            <CheckCircle2 className={`h-5 w-5 shrink-0 ${isLocalB2B ? "text-blue-600" : "text-emerald-500"}`} />
          )}
          <div>
            <p className="text-sm font-semibold text-[#0f172a] dark:text-white">
              {subscription.package.name}
            </p>
            <p className="text-xs text-[#64748b] dark:text-slate-400">
              {subscription.status === "PENDING"
                ? "Pending admin approval — our sales team will contact you shortly."
                : `Active until ${new Date(subscription.endDate).toLocaleDateString()}`}
            </p>
          </div>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {packages.map((pkg) => {
          const isCurrent = subscription?.package.id === pkg.id;
          const isPending = subscription?.status === "PENDING";
          const isUpgrade = Boolean(
            subscription?.status === "ACTIVE" &&
              isValidSellerPackageUpgrade(subscription.package, pkg),
          );
          return (
            <Card key={pkg.id} className={`relative flex flex-col gap-3 p-5 transition-shadow ${pkg.isPopular ? (isLocalB2B ? "border-blue-400 dark:border-blue-600 shadow-md" : "border-emerald-300 dark:border-emerald-700 shadow-md") : ""}`}>
              {pkg.isPopular && (
                <Badge className={`absolute -top-2.5 right-4 text-white ${isLocalB2B ? "bg-blue-600" : "bg-emerald-600"}`}>Popular</Badge>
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
                {pkg.prioritySupport && <Badge variant="outline" className="text-[9px]">Priority support</Badge>}
                {!pkg.marketplaceVisibility && <Badge variant="outline" className="text-[9px] text-rose-500">No marketplace visibility</Badge>}
              </div>
              {isCurrent ? (
                <Button size="sm" variant="outline" disabled className="mt-auto gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Current Package
                </Button>
              ) : subscription && !isUpgrade ? (
                <Button size="sm" variant="outline" disabled className="mt-auto gap-2">
                  {isPending ? "Pending request in progress" : "Not an eligible upgrade"}
                </Button>
              ) : isLocalB2B ? (
                // Local B2B stays sales-assisted — no card payment for this track.
                <>
                  <a
                    href={`https://wa.me/251904944444?text=${encodeURIComponent(
                      `Hello TradeEthiopia Sales Desk, I would like to purchase/subscribe to the package: ${pkg.name} (${Number(pkg.price).toLocaleString()} ${pkg.currency}).`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Contact Sales on WhatsApp
                  </a>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={requestingId === pkg.id}
                    onClick={() => handleRequest(pkg.id)}
                    className="gap-2"
                  >
                    {requestingId === pkg.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Request Sales Approval
                  </Button>
                </>
              ) : (
                // International B2B: card payment via Stripe is the main path
                // (same as the public /packages page, activates automatically
                // on payment), with sales-assisted approval still available
                // as a fallback for anyone who'd rather not pay online.
                <>
                  <Button
                    disabled={purchasingId === pkg.id}
                    onClick={() => handlePurchase(pkg.id)}
                    className="mt-auto gap-2 bg-emerald-600 text-white hover:bg-emerald-500"
                  >
                    {purchasingId === pkg.id ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Processing Payment…
                      </>
                    ) : (
                      <>
                        <CreditCard className="h-4 w-4" />
                        {isUpgrade ? "Upgrade with Card" : "Pay with Card"}
                      </>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={purchasingId === pkg.id}
                    onClick={() => handleChapaPurchase(pkg.id)}
                    className="gap-2 border-emerald-600 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950"
                  >
                    {purchasingId === pkg.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CreditCard className="h-4 w-4" />
                    )}
                    {isUpgrade ? "Upgrade with Chapa" : "Pay with Chapa"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={requestingId === pkg.id}
                    onClick={() => handleRequest(pkg.id)}
                    className="gap-2"
                  >
                    {requestingId === pkg.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isUpgrade ? "Request Upgrade Approval" : "Request Sales Approval"}
                  </Button>
                </>
              )}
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

      <PaymentGuidanceDialog
        isOpen={paymentGuidance !== null}
        onClose={() => setPaymentGuidance(null)}
        error={paymentGuidance?.error}
        packageName={packages.find(p => p.id === paymentGuidance?.packageId)?.name}
        onSwitchToStripe={
          paymentGuidance?.provider === "CHAPA"
            ? () => {
                const targetId = paymentGuidance.packageId;
                setPaymentGuidance(null);
                void handlePurchase(targetId);
              }
            : undefined
        }
        onSwitchToChapa={
          paymentGuidance?.provider === "STRIPE"
            ? () => {
                const targetId = paymentGuidance.packageId;
                setPaymentGuidance(null);
                void handleChapaPurchase(targetId);
              }
            : undefined
        }
        onRetry={
          paymentGuidance
            ? () => {
                const { packageId: targetId, provider } = paymentGuidance;
                setPaymentGuidance(null);
                void (provider === "CHAPA" ? handleChapaPurchase(targetId) : handlePurchase(targetId));
              }
            : undefined
        }
        bankTransfer={paymentGuidance ? { companyId, packageId: paymentGuidance.packageId } : undefined}
        onBankTransferRequested={() => void fetchData()}
      />
    </div>
  );
}
