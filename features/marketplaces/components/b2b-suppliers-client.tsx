"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  UserCheck,
  Search,
  CheckCircle2,
  MessageSquare,
  X,
  Lock,
  MessageCircle,
  Loader2,
  Building2,
  MapPin,
  Package,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { toast } from "@/hooks/use-toast";
import type { BuyerSupplierQuota } from "@/lib/supplier-access";
import { authClient } from "@/lib/auth-client";

const SmartLeadModal = dynamic(() =>
  import("@/components/smart-lead-modal").then((module) => module.SmartLeadModal),
);

export interface SupplierApiItem {
  id: string;
  unlocked: boolean;
  profileVisible: boolean;
  displayName: string | null;
  legalName: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  region: string | null;
  verified: boolean;
  productCount: number;
}

export default function B2BSuppliersClient({ initialSuppliers }: { initialSuppliers: SupplierApiItem[] }) {
  const { data: session } = authClient.useSession();
  const [searchQuery, setSearchQuery] = useState("");
  const [suppliers, setSuppliers] = useState<SupplierApiItem[]>(initialSuppliers);
  const [loading, setLoading] = useState(false);
  const [quota, setQuota] = useState<BuyerSupplierQuota | null>(null);
  const [canMessageSuppliers, setCanMessageSuppliers] = useState(false);
  const [hasSellerWorkspace, setHasSellerWorkspace] = useState(false);
  const [sellerCanAccessSupplierContacts, setSellerCanAccessSupplierContacts] =
    useState(false);
  const lastLoadedQuery = useRef<string | null>(null);

  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [startingPayment, setStartingPayment] = useState(false);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] =
    useState<SupplierApiItem | null>(null);

  const fetchSuppliers = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/suppliers?track=international_b2b${q ? `&search=${encodeURIComponent(q)}` : ""}`,
      );
      const responseText = await res.text();
      let data: Record<string, unknown> = {};

      if (responseText) {
        try {
          data = JSON.parse(responseText) as Record<string, unknown>;
        } catch {
          throw new Error(
            `Supplier service returned an invalid response (${res.status}).`,
          );
        }
      }

      if (!res.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : `Could not load suppliers (${res.status}).`,
        );
      }

      setSuppliers(
        Array.isArray(data.suppliers)
          ? (data.suppliers as SupplierApiItem[])
          : [],
      );
      setQuota((data.quota as BuyerSupplierQuota | null | undefined) ?? null);
      setCanMessageSuppliers(Boolean(data.buyerCanMessageSuppliers));
      setHasSellerWorkspace(Boolean(data.hasSellerWorkspace));
      setSellerCanAccessSupplierContacts(
        Boolean(data.sellerCanAccessSupplierContacts),
      );
    } catch (err) {
      console.error("Failed to load suppliers:", err);
      toast({
        title: "Couldn’t load suppliers",
        description:
          err instanceof Error
            ? err.message
            : "Please refresh the page and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!session?.user?.id && !searchQuery.trim()) return;
    const queryKey = `${session?.user?.id ?? "public"}\u0000${searchQuery.trim()}`;
    if (lastLoadedQuery.current === queryKey) return;
    lastLoadedQuery.current = queryKey;
    const timer = setTimeout(() => fetchSuppliers(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery, fetchSuppliers, session?.user?.id]);

  const canSpendUnlock =
    !!quota?.hasActiveSubscription &&
    quota.selfServeUnlock &&
    (quota.isUnlimited || quota.remaining > 0);
  /** Has a package with quota left, but only the sourcing desk can spend it. */
  const deskCurated = !!quota?.hasActiveSubscription && !quota.selfServeUnlock;
  const profilePackageHref = hasSellerWorkspace
    ? "/packages?audience=SELLER&track=INTERNATIONAL_B2B&feature=sellerCanViewProfiles&continue=%2Fmarketplace%2Fb2b%2Fsuppliers"
    : "/packages?audience=BUYER&track=INTERNATIONAL_B2B&feature=buyerCanViewSupplierProfiles&continue=%2Fmarketplace%2Fb2b%2Fsuppliers";
  const contactPackageHref = hasSellerWorkspace
    ? "/packages?audience=SELLER&track=INTERNATIONAL_B2B&feature=sellerCanAccessSupplierContacts&continue=%2Fmarketplace%2Fb2b%2Fsuppliers"
    : "/packages?track=INTERNATIONAL_B2B&audience=BUYER&feature=buyerCanUnlockSupplierContacts&continue=%2Fmarketplace%2Fb2b%2Fsuppliers";

  const handleContactSupplier = (sup: SupplierApiItem) => {
    setSelectedSupplier(sup);
    setLeadModalOpen(true);
  };

  const openUnlockDialog = (sup: SupplierApiItem) => {
    setSelectedSupplier(sup);
    setUnlockModalOpen(true);
  };

  /** Spends one unlock from the buyer's package, then reveals the supplier in place. */
  const handleConfirmUnlock = async () => {
    if (!selectedSupplier) return;
    setUnlocking(true);
    try {
      const res = await fetch("/api/buyer/suppliers/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId: selectedSupplier.id }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        toast({
          title:
            data.code === "QUOTA_EXHAUSTED"
              ? "No unlocks left"
              : "Couldn't unlock supplier",
          description: data.error || "Please try again.",
          variant: "destructive",
        });
        if (data.quota) setQuota(data.quota);
        return;
      }

      if (data.quota) setQuota(data.quota);
      setUnlockModalOpen(false);
      toast({
        title: data.alreadyUnlocked ? "Already unlocked" : "Supplier unlocked",
        description: data.alreadyUnlocked
          ? "This supplier was already part of your unlocked list."
          : "Full company name and contact details are now visible.",
      });
      // Re-fetch so the card renders the now-visible identity from the server.
      await fetchSuppliers(searchQuery);
    } catch (err) {
      console.error("Failed to unlock supplier:", err);
      toast({
        title: "Couldn't unlock supplier",
        description: "Please check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setUnlocking(false);
    }
  };

  const handlePendingPackagePayment = async () => {
    if (!quota?.pendingPackageId) return;
    setStartingPayment(true);
    try {
      const response = await fetch("/api/packages/stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: quota.pendingPackageId,
          returnTo: "/marketplace/b2b/suppliers",
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        window.location.href = `/sign-in?callbackUrl=${encodeURIComponent("/marketplace/b2b/suppliers")}`;
        return;
      }
      if (!response.ok || !data.url) {
        throw new Error(data.error || "Could not start secure card payment.");
      }
      window.location.href = data.url;
    } catch (error) {
      toast({
        title: "Couldn't start payment",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
      setStartingPayment(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-0 pt-[64px] md:pt-[104px]">
      <div className="bg-white border-b border-slate-200 py-3">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Breadcrumbs
            items={[
              { label: "B2B Trade", href: "/marketplace/b2b" },
              { label: "Verified Suppliers & Exporters Directory" },
            ]}
          />
        </div>
      </div>

      {/* Hero Header */}
      <section className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-950 text-white py-10 px-4 sm:px-6 lg:px-12 border-b border-slate-800">
        <div className="mx-auto max-w-7xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 text-[#2dd4bf] text-xs font-bold border border-teal-400/30">
            <UserCheck className="w-3.5 h-3.5" /> VERIFIED EXPORTERS &
            MANUFACTURERS
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Audited Ethiopian Exporters & Global Manufacturers
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            Discover verified suppliers, view company profiles, and unlock
            private contact details when your buyer package includes them.
          </p>

          <div className="p-2 rounded-2xl bg-white shadow-xl max-w-2xl flex items-center gap-2 text-slate-900">
            <Search className="w-4 h-4 text-slate-400 ml-2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search suppliers by company name..."
              className="w-full text-xs font-medium py-2 focus:outline-none"
            />
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/marketplace/b2b"
            className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-emerald-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to B2B Main
          </Link>
          <span className="text-xs font-bold text-slate-500">
            {loading ? "Loading…" : `${suppliers.length} Verified Suppliers`}
          </span>
        </div>

        {quota?.hasActiveSubscription && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
            <div className="flex items-center gap-2 text-xs">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span className="font-bold text-slate-900">
                {quota.packageName}
              </span>
              <span className="text-slate-600">
                {quota.isUnlimited
                  ? `${quota.used} unlocked · unlimited remaining`
                  : `${quota.used} of ${quota.max} suppliers unlocked · ${quota.remaining} left`}
              </span>
            </div>
            {!quota.isUnlimited && quota.remaining === 0 && (
              <Link
                href={contactPackageHref}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-emerald-500"
              >
                Upgrade for more unlocks
              </Link>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          </div>
        ) : suppliers.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-20 text-center">
            <Building2 className="w-10 h-10 text-slate-300" />
            <p className="text-sm text-slate-500">No suppliers found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {suppliers.map((sup) => (
              <div
                key={sup.id}
                className="group relative flex flex-col justify-between rounded-3xl bg-white p-5 border border-slate-200/90 shadow-2xs hover:shadow-xl transition-all duration-300 space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="h-11 w-11 rounded-full bg-slate-800 text-white flex items-center justify-center font-extrabold text-xs shadow-sm ring-2 ring-emerald-500/20 shrink-0">
                      {sup.profileVisible && sup.displayName ? (
                        sup.displayName.slice(0, 3).toUpperCase()
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </div>
                    {sup.verified && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[9.5px] font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />{" "}
                        Verified
                      </span>
                    )}
                  </div>

                  {sup.profileVisible ? (
                    <Link
                      href={`/company/${sup.id}`}
                      className="block space-y-1"
                    >
                      <h3 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-700 transition">
                        {sup.displayName || "Verified Supplier"}
                      </h3>
                      <p className="text-xs text-slate-500 font-medium">
                        {sup.legalName || "Verified company profile"}
                      </p>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openUnlockDialog(sup)}
                      className="space-y-1 text-left w-full"
                    >
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-base font-extrabold text-slate-400 select-none">
                          Verified Supplier
                        </h3>
                        <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      </div>
                      <p className="text-[10px] font-bold text-amber-600">
                        {canSpendUnlock
                          ? "🔓 Tap to unlock with your package"
                          : "🔒 Unlock with a Sourcing Package"}
                      </p>
                    </button>
                  )}

                  <div className="space-y-1 text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <div className="flex justify-between">
                      <span className="text-slate-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> Region
                      </span>
                      <span className="font-bold text-slate-900">
                        {sup.region || "Ethiopia"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Package className="w-3 h-3" /> Listings
                      </span>
                      <span className="font-bold text-slate-900">
                        {sup.productCount} products
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                  <Link
                    href={
                      sup.profileVisible
                        ? `/company/${sup.id}`
                        : profilePackageHref
                    }
                    className="w-full py-2.5 rounded-xl bg-[#0c244b] hover:bg-emerald-700 text-white font-extrabold text-[11px] transition text-center flex items-center justify-center gap-1 shadow-2xs"
                  >
                    {sup.profileVisible ? "View Profile" : "Unlock Profile"}
                  </Link>

                  {sup.unlocked && canMessageSuppliers ? (
                    <button
                      type="button"
                      onClick={() => handleContactSupplier(sup)}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] transition flex items-center justify-center gap-1.5 shadow-md active:scale-95"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Contact
                    </button>
                  ) : sup.unlocked && sellerCanAccessSupplierContacts ? (
                    <Link
                      href={`/company/${sup.id}`}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-[11px] font-extrabold text-white transition hover:bg-emerald-500"
                    >
                      View Contacts
                    </Link>
                  ) : sup.unlocked ? (
                    <Link
                      href="/packages?audience=BUYER&track=INTERNATIONAL_B2B&feature=buyerCanMessageSuppliers&continue=%2Fmarketplace%2Fb2b%2Fsuppliers"
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-[11px] font-extrabold text-white transition hover:bg-blue-700"
                    >
                      <Lock className="h-3.5 w-3.5" /> Unlock Messages
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openUnlockDialog(sup)}
                      className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-extrabold text-[11px] transition flex items-center justify-center gap-1.5 shadow-md active:scale-95"
                    >
                      <Lock className="w-3.5 h-3.5" /> Unlock
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Unlock dialog — a spend-confirmation when the buyer has quota,
          otherwise the package explainer. */}
      {unlockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5">
            <button
              type="button"
              onClick={() => setUnlockModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition"
            >
              <X className="h-5 w-5" />
            </button>

            {canSpendUnlock ? (
              <>
                <div className="text-center space-y-2">
                  <div className="mx-auto inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 text-xs font-extrabold uppercase tracking-wider">
                    <CheckCircle2 className="w-3.5 h-3.5" />{" "}
                    {quota?.packageName}
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900">
                    Unlock this supplier?
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    This uses <strong>1</strong> of your{" "}
                    {quota?.isUnlimited ? (
                      "unlimited"
                    ) : (
                      <strong>{quota?.remaining}</strong>
                    )}{" "}
                    remaining supplier unlocks. You&apos;ll immediately see the
                    full company name, phone, and email — and it stays unlocked
                    for the life of your package.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleConfirmUnlock}
                  disabled={unlocking}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                >
                  {unlocking && <Loader2 className="h-4 w-4 animate-spin" />}
                  {unlocking ? "Unlocking…" : "Confirm & unlock"}
                </button>

                <button
                  type="button"
                  onClick={() => setUnlockModalOpen(false)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Not now
                </button>
              </>
            ) : (
              <>
                <div className="text-center space-y-2">
                  <div className="mx-auto inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 text-xs font-extrabold uppercase tracking-wider">
                    <Lock className="w-3.5 h-3.5" />{" "}
                    {quota?.hasActiveSubscription
                      ? "No Unlocks Remaining"
                      : "Sourcing Package Required"}
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900">
                    Unlock Supplier Details
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {quota?.isPending
                      ? "Your sourcing package is awaiting approval. We'll email you the moment it's active, then you can unlock suppliers instantly."
                      : deskCurated
                        ? `${quota?.packageName} unlocks are arranged by our sourcing desk. Message us with the suppliers you want and we'll open them against your quota.`
                        : quota?.hasActiveSubscription
                          ? `You've unlocked all ${quota.max} suppliers included in ${quota.packageName}. Upgrade your package to unlock more.`
                          : "Get a Sourcing package to reveal full company names and contact details for the suppliers you choose — instantly, no waiting."}
                  </p>
                </div>

                {quota?.isPending ? (
                  <button
                    type="button"
                    onClick={() => void handlePendingPackagePayment()}
                    disabled={startingPayment || !quota.pendingPackageId}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                  >
                    {startingPayment && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    {startingPayment
                      ? "Opening secure payment…"
                      : "Pay securely with card"}
                  </button>
                ) : (
                  !deskCurated && (
                    <Link
                      href={contactPackageHref}
                      className="block w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm text-center py-3 transition"
                    >
                      {quota?.hasActiveSubscription
                        ? "Upgrade my package"
                        : "View packages & payment options"}
                    </Link>
                  )
                )}

                <a
                  href="https://wa.me/251904944444?text=Hello%20TradeEthiopia%2C%20I%20want%20to%20unlock%20supplier%20profiles."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 font-bold text-xs hover:bg-emerald-500/20 transition"
                >
                  <MessageCircle className="w-4 h-4" /> Chat with our Sourcing
                  Desk
                </a>
              </>
            )}
          </div>
        </div>
      )}

      {/* Contact Supplier Smart Lead Modal (unlocked suppliers only) */}
      {leadModalOpen ? <SmartLeadModal
        isOpen={leadModalOpen}
        onClose={() => {
          setLeadModalOpen(false);
          setSelectedSupplier(null);
        }}
        defaultItemRequested={
          selectedSupplier?.displayName
            ? `Direct Supplier Contact Request for ${selectedSupplier.displayName}`
            : "Direct Supplier Inquiry"
        }
        source="DIRECT_CONTACT"
        track="international_b2b"
        targetCompanyId={selectedSupplier?.id}
      /> : null}

      <MarketplaceFooter />
    </div>
  );
}
