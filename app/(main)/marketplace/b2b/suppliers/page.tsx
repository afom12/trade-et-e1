"use client";

import React, { useEffect, useState, useCallback } from "react";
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
import { SmartLeadModal } from "@/components/smart-lead-modal";

interface SupplierApiItem {
  id: string;
  unlocked: boolean;
  displayName: string | null;
  legalName: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  region: string | null;
  verified: boolean;
  productCount: number;
}

export default function B2BSuppliersPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [suppliers, setSuppliers] = useState<SupplierApiItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierApiItem | null>(null);

  const fetchSuppliers = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/suppliers?track=international_b2b${q ? `&search=${encodeURIComponent(q)}` : ""}`);
      const data = await res.json();
      if (res.ok) setSuppliers(data.suppliers || []);
    } catch (err) {
      console.error("Failed to load suppliers:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => fetchSuppliers(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery, fetchSuppliers]);

  const handleContactSupplier = (sup: SupplierApiItem) => {
    setSelectedSupplier(sup);
    setLeadModalOpen(true);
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
            <UserCheck className="w-3.5 h-3.5" /> VERIFIED EXPORTERS & MANUFACTURERS
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Audited Ethiopian Exporters & Global Manufacturers
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            Connect directly with verified suppliers. Full identities unlock once you have a Sourcing package — no
            intermediary commissions.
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
          <Link href="/marketplace/b2b" className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-emerald-700">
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
                      {sup.unlocked ? sup.displayName!.slice(0, 3).toUpperCase() : <Lock className="w-4 h-4" />}
                    </div>
                    {sup.verified && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[9.5px] font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" /> Verified
                      </span>
                    )}
                  </div>

                  {sup.unlocked ? (
                    <div className="space-y-1">
                      <h3 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-700 transition">
                        {sup.displayName}
                      </h3>
                      <p className="text-xs text-slate-500 font-medium">{sup.legalName}</p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSupplier(sup);
                        setUnlockModalOpen(true);
                      }}
                      className="space-y-1 text-left w-full"
                    >
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-base font-extrabold text-slate-400 select-none">Verified Supplier</h3>
                        <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      </div>
                      <p className="text-[10px] font-bold text-amber-600">🔒 Unlock with a Sourcing Package</p>
                    </button>
                  )}

                  <div className="space-y-1 text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <div className="flex justify-between">
                      <span className="text-slate-400 flex items-center gap-1"><MapPin className="w-3 h-3" /> Region</span>
                      <span className="font-bold text-slate-900">{sup.region || "Ethiopia"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 flex items-center gap-1"><Package className="w-3 h-3" /> Listings</span>
                      <span className="font-bold text-slate-900">{sup.productCount} products</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                  <Link
                    href={`/marketplace/b2b/products?supplierId=${sup.id}`}
                    className="w-full py-2.5 rounded-xl bg-[#0c244b] hover:bg-emerald-700 text-white font-extrabold text-[11px] transition text-center flex items-center justify-center gap-1 shadow-2xs"
                  >
                    View Products
                  </Link>

                  {sup.unlocked ? (
                    <button
                      type="button"
                      onClick={() => handleContactSupplier(sup)}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] transition flex items-center justify-center gap-1.5 shadow-md active:scale-95"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Contact
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSupplier(sup);
                        setUnlockModalOpen(true);
                      }}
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

      {/* Unlock-with-package explainer modal */}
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

            <div className="text-center space-y-2">
              <div className="mx-auto inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 text-xs font-extrabold uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5" /> Sourcing Package Required
              </div>
              <h3 className="text-xl font-extrabold text-slate-900">Unlock Supplier Details</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Request a Sourcing package from your buyer dashboard. Once approved, our team unlocks your chosen
                suppliers&apos; full names and contact details, up to your package quota.
              </p>
            </div>

            <Link
              href="/mydashboard/buyer#suppliers"
              className="block w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm text-center py-3 transition"
            >
              Go to My Suppliers
            </Link>

            <a
              href="https://wa.me/251904944444?text=Hello%20TradeEthiopia%2C%20I%20want%20to%20unlock%20supplier%20profiles."
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 font-bold text-xs hover:bg-emerald-500/20 transition"
            >
              <MessageCircle className="w-4 h-4" /> Chat with our Sourcing Desk
            </a>
          </div>
        </div>
      )}

      {/* Contact Supplier Smart Lead Modal (unlocked suppliers only) */}
      <SmartLeadModal
        isOpen={leadModalOpen}
        onClose={() => {
          setLeadModalOpen(false);
          setSelectedSupplier(null);
        }}
        defaultItemRequested={selectedSupplier?.displayName ? `Direct Supplier Contact Request for ${selectedSupplier.displayName}` : "Direct Supplier Inquiry"}
        source="DIRECT_CONTACT"
        track="international_b2b"
        targetCompanyId={selectedSupplier?.id}
      />

      <MarketplaceFooter />
    </div>
  );
}
