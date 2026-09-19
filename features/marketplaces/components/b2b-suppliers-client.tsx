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
  Loader2,
  Building2,
  MapPin,
  Package,
  PhoneCall,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { toast } from "@/hooks/use-toast";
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
  const lastLoadedQuery = useRef<string | null>(null);

  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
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

  const handleContactSupplier = (sup: SupplierApiItem) => {
    setSelectedSupplier(sup);
    setLeadModalOpen(true);
  };

  const openUnlockDialog = (sup: SupplierApiItem) => {
    setSelectedSupplier(sup);
    setUnlockModalOpen(true);
  };

  /** Reveals the supplier contact details for free. */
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
          title: "Couldn't reveal supplier details",
          description: data.error || "Please try again.",
          variant: "destructive",
        });
        return;
      }

      setUnlockModalOpen(false);
      toast({
        title: data.alreadyUnlocked ? "Already revealed" : "Contact details revealed",
        description: "Full company name and contact details are now visible.",
      });
      // Re-fetch so the card renders the now-visible identity from the server.
      await fetchSuppliers(searchQuery);
    } catch (err) {
      console.error("Failed to unlock supplier:", err);
      toast({
        title: "Couldn't reveal supplier details",
        description: "Please check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-0 pt-[118px] md:pt-[104px]">
      <div className="bg-white border-b border-slate-200 py-3">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Breadcrumbs
            items={[
              { label: "B2B Trade", href: "/marketplace/b2b/products" },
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
            Discover verified Ethiopian exporters, view complete company profiles, and connect directly for product sourcing and inquiries.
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
            href="/marketplace/b2b/products"
            className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-emerald-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to B2B Main
          </Link>
          <span className="text-xs font-bold text-slate-500">
            {loading ? "Loading…" : `${suppliers.length} Verified Suppliers`}
          </span>
        </div>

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
                        <Building2 className="w-5 h-5 text-emerald-400" />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {sup.phone && (
                        <a
                          href={`tel:${sup.phone}`}
                          className="px-2 py-0.5 rounded-full bg-blue-50 text-[#075bbb] border border-blue-200 text-[9.5px] font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap hover:bg-blue-100 transition shadow-2xs"
                          title={`Call supplier: ${sup.phone}`}
                        >
                          <PhoneCall className="w-2.5 h-2.5 text-[#0d9488]" /> {sup.phone}
                        </a>
                      )}
                      {sup.verified && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[9.5px] font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />{" "}
                          Verified
                        </span>
                      )}
                    </div>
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
                      <p className="text-[10px] font-bold text-emerald-600">
                        🔓 Tap to reveal contact details
                      </p>
                    </button>
                  )}

                  <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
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
                    {sup.phone && (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400 flex items-center gap-1">
                          <PhoneCall className="w-3 h-3 text-[#0d9488]" /> Contact
                        </span>
                        <a
                          href={`tel:${sup.phone}`}
                          className="font-extrabold text-[#075bbb] hover:underline"
                        >
                          {sup.phone}
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                  <Link
                    href={`/company/${sup.id}`}
                    className="w-full py-2.5 rounded-xl bg-[#0c244b] hover:bg-emerald-700 text-white font-extrabold text-[11px] transition text-center flex items-center justify-center gap-1 shadow-2xs"
                  >
                    View Profile
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleContactSupplier(sup)}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] transition flex items-center justify-center gap-1.5 shadow-md active:scale-95"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Contact
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Unlock dialog */}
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

            {session?.user?.id ? (
              <>
                <div className="text-center space-y-2">
                  <div className="mx-auto inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 text-xs font-extrabold uppercase tracking-wider">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Free Buyer Sourcing
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900">
                    Reveal Contact Details
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Full company name, direct phone numbers, and contact details for verified suppliers are free to access on TradeEthiopia.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleConfirmUnlock}
                  disabled={unlocking}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                >
                  {unlocking && <Loader2 className="h-4 w-4 animate-spin" />}
                  {unlocking ? "Revealing…" : "Reveal contact details"}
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
                  <div className="mx-auto inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 text-xs font-extrabold uppercase tracking-wider">
                    <Lock className="w-3.5 h-3.5" /> Sign In Required
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900">
                    Sign In to Reveal Details
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Supplier contact details and direct phone numbers are free for all registered users. Sign in or create a free account to continue.
                  </p>
                </div>

                <Link
                  href={`/sign-in?callbackUrl=${encodeURIComponent("/marketplace/b2b/suppliers")}`}
                  className="block w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm text-center py-3 transition"
                >
                  Sign in for free
                </Link>

                <button
                  type="button"
                  onClick={() => setUnlockModalOpen(false)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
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
