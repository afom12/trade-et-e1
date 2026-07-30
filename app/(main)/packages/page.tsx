"use client";

import { useCallback, useEffect, useState } from "react";
import { PackageCard, PackageData } from "@/components/package-card";
import { PackageDetailModal } from "@/components/package-detail-modal";
import { PackagePaymentStatus } from "@/components/package-payment-status";
import { SmartLeadModal } from "@/components/smart-lead-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Sparkles, PhoneCall, Loader2, Zap, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type CheckoutCompany = {
  id: string;
  displayName: string;
  legalName: string;
  status: string;
  role: "OWNER" | "ADMIN";
};

export default function ServicePackagesPage() {
  const { toast } = useToast();
  const [selectedTrack, setSelectedTrack] = useState<"ALL" | "INTERNATIONAL_B2B" | "LOCAL_B2B">("INTERNATIONAL_B2B");
  const [selectedAudience, setSelectedAudience] = useState<"SELLER" | "BUYER">("SELLER");
  const [packages, setPackages] = useState<PackageData[]>([]);
  const [currentSubscription, setCurrentSubscription] = useState<{
    id?: string;
    packageId: string;
    endDate?: string;
    package?: { name?: string };
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [selectedPkgForLead, setSelectedPkgForLead] = useState<PackageData | null>(null);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedPkgForDetail, setSelectedPkgForDetail] = useState<PackageData | null>(null);
  const [checkoutPackage, setCheckoutPackage] = useState<PackageData | null>(null);
  const [checkoutCompanies, setCheckoutCompanies] = useState<CheckoutCompany[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState("");

  const daysRemaining = currentSubscription?.endDate
    ? Math.ceil((new Date(currentSubscription.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;
  const isExpiringSoon = daysRemaining !== null && daysRemaining > 0 && daysRemaining <= 30;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const track = params.get("track");
    if (track === "LOCAL_B2B" || track === "INTERNATIONAL_B2B") {
      setSelectedTrack(track);
    }
    const audience = params.get("audience");
    if (audience === "BUYER" || audience === "SELLER") {
      setSelectedAudience(audience);
    }
  }, []);

  const fetchPackages = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ audience: selectedAudience });
      if (selectedTrack !== "ALL") query.set("track", selectedTrack);
      const res = await fetch(`/api/packages?${query.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setPackages(data.packages || []);
        setCurrentSubscription(data.currentSubscription || null);
      }
    } catch (err) {
      console.error("Failed to load packages:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedAudience, selectedTrack]);

  useEffect(() => {
    fetchPackages();
  }, [fetchPackages]);

  const [purchasingId, setPurchasingId] = useState<string | null>(null);

  const startStripeCheckout = async (pkg: PackageData, companyId: string) => {
    setPurchasingId(pkg.id);
    try {
      const response = await fetch("/api/packages/stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: pkg.id,
          companyId,
          returnTo: `${window.location.pathname}${window.location.search}`,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok && data.url) {
        window.location.href = data.url;
      } else {
        toast({
          title: "Couldn't start payment",
          description: data.error || "Please review your company and package selection.",
          variant: "destructive",
        });
      }
    } catch (err) {
      console.error("Payment error:", err);
      toast({
        title: "Couldn't start payment",
        description: "Please check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setPurchasingId(null);
    }
  };

  const handlePayWithCard = async (pkg: PackageData) => {
    const packageTrack =
      pkg.track ||
      (selectedTrack === "LOCAL_B2B" || selectedTrack === "INTERNATIONAL_B2B"
        ? selectedTrack
        : null);
    if (!packageTrack) {
      toast({
        title: "Choose a service",
        description: "Select Local B2B or International B2B before continuing.",
        variant: "destructive",
      });
      return;
    }

    setPurchasingId(pkg.id);
    try {
      const response = await fetch(`/api/packages/checkout-context?track=${packageTrack}`);
      const data = await response.json().catch(() => ({}));
      const returnUrl = `/packages?track=${packageTrack}`;

      if (response.status === 401) {
        window.location.href = `/sign-in?callbackUrl=${encodeURIComponent(returnUrl)}`;
        return;
      }
      if (!response.ok) {
        throw new Error(data.error || "Could not verify your company setup.");
      }

      const companies = (data.companies || []) as CheckoutCompany[];
      if (companies.length === 0) {
        if (data.hasTrackCompany) {
          toast({
            title: "Owner or admin required",
            description: "Ask a company owner or admin to purchase this package for the company.",
            variant: "destructive",
          });
          return;
        }

        toast({
          title: "Complete your company setup",
          description: `Create your ${packageTrack === "LOCAL_B2B" ? "Local B2B" : "International B2B"} company profile before purchasing.`,
        });
        window.location.href = `${data.setupUrl}?callbackUrl=${encodeURIComponent(returnUrl)}`;
        return;
      }

      if (companies.length === 1) {
        await startStripeCheckout(pkg, companies[0].id);
        return;
      }

      setCheckoutPackage(pkg);
      setCheckoutCompanies(companies);
      setSelectedCompanyId(companies[0].id);
    } catch (error) {
      toast({
        title: "Couldn't verify company setup",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPurchasingId(null);
    }
  };

  const handleSubscribe = (pkg: PackageData) => {
    // Direct user to Sales Contact / Lead Capture flow since payment is handled manually
    setSelectedPkgForLead(pkg);
    setLeadModalOpen(true);
  };

  const handleOpenLeadModal = (pkg?: PackageData) => {
    setSelectedPkgForLead(pkg || null);
    setLeadModalOpen(true);
  };

  const handleInspectDetails = (pkg: PackageData) => {
    setSelectedPkgForDetail(pkg);
    setDetailModalOpen(true);
  };

  const priceValue = selectedPkgForLead?.price
    ? typeof selectedPkgForLead.price === "number"
      ? selectedPkgForLead.price.toLocaleString()
      : selectedPkgForLead.price
    : "";

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 text-foreground flex flex-col justify-between font-sans">
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-12 sm:pb-16 space-y-10 sm:space-y-12">
        {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <Badge variant="secondary" className="px-4 py-1.5 bg-primary/10 text-primary border-primary/20 text-xs sm:text-sm font-medium rounded-full gap-1.5">
          <Sparkles className="w-4 h-4 text-amber-500" /> Official TradeEthiopia Membership Packages
        </Badge>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-foreground via-foreground to-muted-foreground bg-clip-text">
          Empowering Ethiopian Businesses to Connect, Trade & Grow
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
          Connect with verified buyers, gain marketplace visibility, and grow through the live packages managed by TradeEthiopia.
        </p>
      </div>

      <PackagePaymentStatus onActivated={fetchPackages} />

      {isExpiringSoon && (
        <div className="max-w-3xl mx-auto rounded-3xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-4 sm:p-5 flex items-center gap-3 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="h-10 w-10 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                ⚠️ Package Membership Expiring Soon ({daysRemaining} days remaining)
              </h3>
              <p className="text-xs text-amber-700 dark:text-amber-400">
                Your current access remains active. A new card payment becomes available after this package expires.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-xl rounded-2xl border bg-card p-1.5 shadow-sm">
        {[
          { value: "ALL" as const, label: "All Packages" },
          { value: "INTERNATIONAL_B2B" as const, label: "International B2B" },
          { value: "LOCAL_B2B" as const, label: "Local B2B" },
        ].map((track) => (
          <Button
            key={track.value}
            type="button"
            variant={selectedTrack === track.value ? "default" : "ghost"}
            onClick={() => setSelectedTrack(track.value)}
            className="flex-1 rounded-xl font-bold text-xs"
          >
            {track.label}
          </Button>
        ))}
      </div>

      {/* Packages Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-sm text-muted-foreground">Loading service packages...</p>
        </div>
      ) : (
        <>
          <div className="mb-6 text-center">
            <h2 className="text-2xl font-bold">
              {selectedTrack === "ALL" ? "All Membership Packages" : selectedTrack === "LOCAL_B2B" ? "Local B2B Packages" : "International B2B Packages"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Prices, limits, benefits, and availability are loaded directly from the active package catalog.
            </p>
          </div>
          {packages.length === 0 ? (
            <div className="rounded-2xl border border-dashed py-16 text-center text-sm text-muted-foreground">
              No active packages are currently available for this business track.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-stretch">
              {packages.map((pkg) => (
                <PackageCard
                  key={pkg.id}
                  pkg={pkg}
                  isCurrentPlan={currentSubscription?.packageId === pkg.id}
                  hasActivePlan={!!currentSubscription}
                  activePlanName={currentSubscription?.package?.name}
                  onPayWithCard={handlePayWithCard}
                  purchasing={purchasingId === pkg.id}
                  onRequestLeadCallback={handleOpenLeadModal}
                  onInspectDetails={handleInspectDetails}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Lead Capture Callout Banner */}
      <div className="rounded-3xl border border-primary/20 bg-gradient-to-r from-primary/10 via-background to-secondary/30 p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
        <div className="space-y-2 text-center md:text-left max-w-xl">
          <div className="flex items-center justify-center md:justify-start gap-2">
            <Zap className="w-5 h-5 text-amber-500" />
            <h3 className="text-xl font-bold text-foreground">Need Custom Sourcing or Package Assistance?</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            Want to subscribe or speak with our sales desk? Leave your contact details or chat on WhatsApp (+251 904 944 444).
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Button
            onClick={() => handleOpenLeadModal()}
            size="lg"
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-6 py-6 rounded-2xl shadow-lg gap-2"
          >
            <PhoneCall className="w-5 h-5" /> Contact Sales Sourcing Desk
          </Button>
        </div>
      </div>

      {/* Trust & Guarantee Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 text-center">
        <div className="p-6 rounded-2xl border bg-card space-y-2">
          <ShieldCheck className="w-8 h-8 text-primary mx-auto" />
          <h4 className="font-semibold text-foreground">Verified Buyers & Suppliers</h4>
          <p className="text-xs text-muted-foreground">Access 12 to 20+ verified buyer leads and direct contact privileges per year.</p>
        </div>
        <div className="p-6 rounded-2xl border bg-card space-y-2">
          <Sparkles className="w-8 h-8 text-amber-500 mx-auto" />
          <h4 className="font-semibold text-foreground">Physical Expo & Matchmaking</h4>
          <p className="text-xs text-muted-foreground">Gain physical booth access and invitations to local and international B2B expos.</p>
        </div>
        <div className="p-6 rounded-2xl border bg-card space-y-2">
          <PhoneCall className="w-8 h-8 text-emerald-500 mx-auto" />
          <h4 className="font-semibold text-foreground">Dedicated Sourcing Desk</h4>
          <p className="text-xs text-muted-foreground">Direct phone (+251 904 944 444) and WhatsApp sales activation for every package.</p>
        </div>
      </div>

      {/* Full Details Modal */}
      <PackageDetailModal
        pkg={selectedPkgForDetail}
        isOpen={detailModalOpen}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedPkgForDetail(null);
        }}
        onSubscribe={handleSubscribe}
        onRequestLeadCallback={handleOpenLeadModal}
        isCurrentPlan={currentSubscription?.packageId === selectedPkgForDetail?.id}
      />

      {/* Sales Lead Capture & Contact Modal */}
      <SmartLeadModal
        isOpen={leadModalOpen}
        onClose={() => {
          setLeadModalOpen(false);
          setSelectedPkgForLead(null);
        }}
        defaultItemRequested={
          selectedPkgForLead ? `Subscription Request for ${selectedPkgForLead.name}` : ""
        }
        defaultAmount={selectedPkgForLead ? `${priceValue} ETB / Year` : ""}
        source="PACKAGE_UPGRADE"
      />

      <AlertDialog
        open={!!checkoutPackage}
        onOpenChange={(open) => {
          if (!open) {
            setCheckoutPackage(null);
            setCheckoutCompanies([]);
            setSelectedCompanyId("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Choose the company purchasing this package</AlertDialogTitle>
            <AlertDialogDescription>
              The subscription and its marketplace access will belong to the selected company.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <label className="space-y-1.5 text-sm font-semibold">
            Company
            <select
              value={selectedCompanyId}
              onChange={(event) => setSelectedCompanyId(event.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal"
            >
              {checkoutCompanies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.displayName} ({company.role.toLowerCase()})
                </option>
              ))}
            </select>
          </label>
          <AlertDialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCheckoutPackage(null);
                setCheckoutCompanies([]);
                setSelectedCompanyId("");
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!selectedCompanyId || !checkoutPackage}
              onClick={() => {
                if (!checkoutPackage || !selectedCompanyId) return;
                const selectedPackage = checkoutPackage;
                const companyId = selectedCompanyId;
                setCheckoutPackage(null);
                setCheckoutCompanies([]);
                setSelectedCompanyId("");
                void startStripeCheckout(selectedPackage, companyId);
              }}
            >
              Continue to payment
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </div>

      <MarketplaceFooter />
    </div>
  );
}
