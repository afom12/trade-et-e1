"use client";

import { useEffect, useState } from "react";
import { PackageCard, PackageData } from "@/components/package-card";
import { PackageDetailModal } from "@/components/package-detail-modal";
import { SmartLeadModal } from "@/components/smart-lead-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Sparkles, PhoneCall, Loader2, Zap } from "lucide-react";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";

export default function ServicePackagesPage() {
  const [packages, setPackages] = useState<PackageData[]>([]);
  const [currentSubscription, setCurrentSubscription] = useState<{ packageId: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [selectedPkgForLead, setSelectedPkgForLead] = useState<PackageData | null>(null);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedPkgForDetail, setSelectedPkgForDetail] = useState<PackageData | null>(null);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/packages");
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
  };

  useEffect(() => {
    fetchPackages();
  }, []);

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
    <div className="min-h-screen bg-background text-foreground py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-12">
      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <Badge variant="secondary" className="px-4 py-1.5 bg-primary/10 text-primary border-primary/20 text-xs sm:text-sm font-medium rounded-full gap-1.5">
          <Sparkles className="w-4 h-4 text-amber-500" /> Official TradeEthiopia Local B2B Membership Packages
        </Badge>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-foreground via-foreground to-muted-foreground bg-clip-text">
          Empowering Ethiopian Businesses to Connect, Trade & Grow
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
          Connect with verified buyers, get physical expo visibility, and power your brand with professional marketing support. Select a package to contact our Sales Sourcing Desk.
        </p>
      </div>

      {/* Packages Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-sm text-muted-foreground">Loading service packages...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-stretch">
          {packages.map((pkg) => (
            <PackageCard
              key={pkg.id}
              pkg={pkg}
              isCurrentPlan={currentSubscription?.packageId === pkg.id}
              onSubscribe={handleSubscribe}
              onRequestLeadCallback={handleOpenLeadModal}
              onInspectDetails={handleInspectDetails}
            />
          ))}
        </div>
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

      <MarketplaceFooter />
    </div>
  );
}
