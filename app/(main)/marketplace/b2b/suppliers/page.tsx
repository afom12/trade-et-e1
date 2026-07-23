"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  UserCheck,
  Search,
  CheckCircle2,
  MessageSquare,
  X,
  Lock,
  Sparkles,
  MessageCircle,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { SmartLeadModal } from "@/components/smart-lead-modal";
import { Button } from "@/components/ui/button";

interface SupplierItem {
  id: string;
  name: string;
  category: string;
  country: string;
  rating: number;
  badge: string;
  logoText: string;
  logoBg: string;
  moq: string;
  responseTime: string;
  years: number;
  commodities: string[];
}

const B2B_SUPPLIERS_LIST: SupplierItem[] = [
  {
    id: "sup-1",
    name: "Cargill Ethiopia Ltd.",
    category: "Agriculture & Commodities Exporter",
    country: "Ethiopia",
    rating: 4.9,
    badge: "Verified Exporter",
    logoText: "Cargill",
    logoBg: "bg-emerald-800 text-white",
    moq: "1 Ton",
    responseTime: "< 2 Hours",
    years: 15,
    commodities: ["Green Coffee Beans", "Sesame Seeds", "Pulses"],
  },
  {
    id: "sup-2",
    name: "Olam International Group",
    category: "Agri-Products & Food Ingredients",
    country: "Singapore / Ethiopia",
    rating: 4.9,
    badge: "Gold Exporter",
    logoText: "Olam",
    logoBg: "bg-emerald-600 text-white",
    moq: "5 Tons",
    responseTime: "< 1 Hour",
    years: 18,
    commodities: ["Organic Sesame", "Arabica Coffee", "Cocoa"],
  },
  {
    id: "sup-3",
    name: "Eferata Import & Export PLC",
    category: "Pulses, Oilseeds & Resins",
    country: "Ethiopia (Gondar)",
    rating: 4.9,
    badge: "Verified Exporter",
    logoText: "Eferata",
    logoBg: "bg-teal-800 text-white",
    moq: "1 Container",
    responseTime: "< 1 Hour",
    years: 9,
    commodities: ["Lupini Beans", "Red Kidney Beans", "Natural Frankincense"],
  },
  {
    id: "sup-4",
    name: "Abinet Yemariam Spices & Flour",
    category: "Spices & Grain Processing",
    country: "Ethiopia (Mareko)",
    rating: 4.8,
    badge: "Verified Processor",
    logoText: "Abinet",
    logoBg: "bg-amber-800 text-white",
    moq: "100 kg",
    responseTime: "< 2 Hours",
    years: 6,
    commodities: ["Mareko Chile Pepper", "Korarima Cardamom", "Chickpea Flour"],
  },
  {
    id: "sup-5",
    name: "Ziway Rose Farms PLC",
    category: "Fresh Cut Horticulture",
    country: "Ethiopia (Ziway)",
    rating: 4.9,
    badge: "Fresh Producer",
    logoText: "Ziway",
    logoBg: "bg-rose-700 text-white",
    moq: "5,000 Stems",
    responseTime: "< 1 Hour",
    years: 12,
    commodities: ["Rhodos Roses", "Fresh Flowers", "Flora Exports"],
  },
  {
    id: "sup-6",
    name: "Derba Midroc Cement PLC",
    category: "Construction & Building Materials",
    country: "Ethiopia (Derba)",
    rating: 4.8,
    badge: "Bulk Manufacturer",
    logoText: "Derba",
    logoBg: "bg-slate-800 text-white",
    moq: "50 Tons",
    responseTime: "< 4 Hours",
    years: 14,
    commodities: ["Portland Cement 42.5N", "Clinker", "Concrete Materials"],
  },
  {
    id: "sup-7",
    name: "Kaliabu Specialty Coffee PLC",
    category: "Specialty Coffee Exporter",
    country: "Ethiopia (Yirgacheffe)",
    rating: 4.9,
    badge: "Specialty Exporter",
    logoText: "Kaliabu",
    logoBg: "bg-amber-900 text-white",
    moq: "2 Containers",
    responseTime: "< 1 Hour",
    years: 11,
    commodities: ["Yirgacheffe Grade 1 Washed", "Specialty Microlots"],
  },
  {
    id: "sup-8",
    name: "BASF SE Chemical Corp.",
    category: "Chemicals & Raw Materials",
    country: "Germany",
    rating: 4.8,
    badge: "Global OEM",
    logoText: "BASF",
    logoBg: "bg-blue-900 text-white",
    moq: "500 Kg",
    responseTime: "< 3 Hours",
    years: 25,
    commodities: ["Polymer Resins", "HDPE Granules", "Industrial Resins"],
  },
];

const RECOMMENDED_PACKAGES = [
  {
    id: "pkg-1",
    name: "Package 1: Starter B2B",
    price: "15,900",
    description: "Essential package for verified supplier listing & basic leads.",
    popular: false,
    highlights: ["12 Verified Buyer Leads/yr", "Directory Listing", "Basic Contact Support"],
  },
  {
    id: "pkg-2",
    name: "Package 2: Standard Exporter",
    price: "35,000",
    description: "Most popular for growing exporters and wholesalers.",
    popular: true,
    highlights: ["20 Direct Buyer Connections/yr", "Physical Expo Invitation", "Verified Audit Badge"],
  },
  {
    id: "pkg-3",
    name: "Package 3: Premium Partner",
    price: "75,000",
    description: "Maximum visibility & physical booth access.",
    popular: false,
    highlights: ["Unlimited Profile Unlocks", "Physical Booth Space", "Video Promo & Sourcing Desk"],
  },
  {
    id: "pkg-4",
    name: "Package 4: Enterprise",
    price: "120,000",
    description: "Enterprise tier for large international trade houses.",
    popular: false,
    highlights: ["Priority Matchmaking", "Trade History Audits", "Custom Escrow Support"],
  },
];

export default function B2BSuppliersPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [profileGatingModalOpen, setProfileGatingModalOpen] = useState(false);
  const [selectedSupplierForGating, setSelectedSupplierForGating] = useState<SupplierItem | null>(null);

  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [selectedSupplierForLead, setSelectedSupplierForLead] = useState<SupplierItem | null>(null);
  const [selectedPkgForLead, setSelectedPkgForLead] = useState<any>(null);

  const filtered = B2B_SUPPLIERS_LIST.filter((sup) => {
    const matchesQuery =
      !searchQuery.trim() ||
      sup.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sup.country.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sup.commodities.some((c) => c.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesQuery;
  });

  const handleOpenGatingModal = (sup: SupplierItem) => {
    setSelectedSupplierForGating(sup);
    setProfileGatingModalOpen(true);
  };

  const handleContactSupplier = (sup: SupplierItem) => {
    setSelectedSupplierForLead(sup);
    setSelectedPkgForLead(null);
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
            Connect directly with verified suppliers, factories, and agricultural unions. Send inquiries with zero intermediary commissions.
          </p>

          <div className="p-2 rounded-2xl bg-white shadow-xl max-w-2xl flex items-center gap-2 text-slate-900">
            <Search className="w-4 h-4 text-slate-400 ml-2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search suppliers by category, country, or export commodities..."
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
          <span className="text-xs font-bold text-slate-500">{filtered.length} Verified Suppliers</span>
        </div>

        {/* Directory Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((sup) => (
            <div
              key={sup.id}
              className="group relative flex flex-col justify-between rounded-3xl bg-white p-5 border border-slate-200/90 shadow-2xs hover:shadow-xl transition-all duration-300 space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div
                    onClick={() => handleOpenGatingModal(sup)}
                    className={`h-11 w-11 rounded-full ${sup.logoBg} flex items-center justify-center font-extrabold text-xs shadow-sm ring-2 ring-emerald-500/20 shrink-0 cursor-pointer hover:scale-105 transition-transform tracking-wider`}
                  >
                    {sup.logoText.slice(0, 3).toUpperCase()}
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[9.5px] font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" /> Verified
                  </span>
                </div>

                <div className="cursor-pointer space-y-1" onClick={() => handleOpenGatingModal(sup)}>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-700 transition blur-[3.5px] select-none">
                      {sup.name}
                    </h3>
                    <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  </div>
                  <p className="text-[10px] font-bold text-amber-600 flex items-center gap-1">
                    <span>🔒 Subscribe Package to Reveal Full Name</span>
                  </p>
                  <p className="text-xs text-slate-500 font-medium">{sup.badge} • {sup.category}</p>
                </div>

                <div className="space-y-1 text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Location</span>
                    <span className="font-bold text-slate-900">📍 {sup.country}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Response Rate</span>
                    <span className="font-bold text-emerald-700">{sup.responseTime}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Verified History</span>
                    <span className="font-bold text-slate-900">{sup.years} Years</span>
                  </div>
                </div>

                <div className="pt-1 flex flex-wrap gap-1">
                  {sup.commodities.map((c, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <Link
                  href={`/marketplace/b2b/products?q=${encodeURIComponent(sup.commodities[0] || sup.name)}`}
                  className="w-full py-2.5 rounded-xl bg-[#0c244b] hover:bg-emerald-700 text-white font-extrabold text-[11px] transition text-center flex items-center justify-center gap-1 shadow-2xs"
                >
                  <span>View Products</span>
                </Link>

                <button
                  type="button"
                  onClick={() => handleContactSupplier(sup)}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] transition flex items-center justify-center gap-1.5 shadow-md active:scale-95"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Contact Supplier</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Supplier Profile Package Required Gating Popup Modal */}
      {profileGatingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in">
          <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6">
            <button
              type="button"
              onClick={() => setProfileGatingModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Header Banner */}
            <div className="text-center max-w-xl mx-auto space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-extrabold uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5" /> Premium Gated Feature
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                Supplier Profile & Name Access Requires a Package
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Full supplier company names, direct mobile numbers, factory registration certificates, and trade history for{" "}
                <strong>{selectedSupplierForGating?.name || "Verified B2B Suppliers"}</strong> are available to TradeEthiopia B2B Membership subscribers.
              </p>
            </div>

            {/* Recommended Packages Grid */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" /> Recommended B2B Packages
                </h4>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Unlock Profiles Instantly</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {RECOMMENDED_PACKAGES.map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`relative flex flex-col justify-between rounded-2xl p-4 border transition-all ${
                      pkg.popular
                        ? "bg-gradient-to-b from-emerald-50/90 to-emerald-100/40 dark:from-emerald-950/40 dark:to-slate-900 border-emerald-500/50 shadow-md"
                        : "bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    {pkg.popular && (
                      <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-md bg-emerald-600 text-white font-extrabold text-[9px] uppercase tracking-wider">
                        Most Popular
                      </span>
                    )}

                    <div className="space-y-2">
                      <h5 className="font-extrabold text-slate-900 dark:text-white text-sm">{pkg.name}</h5>
                      <div className="text-lg font-black text-emerald-700 dark:text-emerald-400">
                        {pkg.price} <span className="text-[10px] text-slate-500 font-normal">ETB/Yr</span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">{pkg.description}</p>

                      <ul className="space-y-1 pt-1 text-[10.5px] text-slate-600 dark:text-slate-400">
                        {pkg.highlights.map((h, i) => (
                          <li key={i} className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Button
                      type="button"
                      onClick={() => {
                        setProfileGatingModalOpen(false);
                        setSelectedPkgForLead(pkg);
                        setLeadModalOpen(true);
                      }}
                      className="mt-4 w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl py-2 shadow-xs"
                    >
                      Select Package & Contact Sales
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer / Direct WhatsApp Option */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl">
              <div className="text-center sm:text-left">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Need immediate help unlocking a supplier profile?</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Speak directly with our Trade Desk sourcing representative.</p>
              </div>

              <a
                href="https://wa.me/251904944444?text=Hello%20TradeEthiopia%2C%20I%20want%20to%20unlock%20supplier%20profiles%20and%20subscribe%20to%20a%20B2B%20package."
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow hover:bg-emerald-500 transition shrink-0"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp (+251 904 944 444)
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Contact Supplier Smart Lead Modal */}
      <SmartLeadModal
        isOpen={leadModalOpen}
        onClose={() => {
          setLeadModalOpen(false);
          setSelectedSupplierForLead(null);
          setSelectedPkgForLead(null);
        }}
        defaultItemRequested={
          selectedPkgForLead
            ? `Subscription Request for ${selectedPkgForLead.name}`
            : selectedSupplierForLead
            ? `Direct Supplier Contact Request for ${selectedSupplierForLead.name}`
            : "Direct Supplier Inquiry"
        }
        defaultAmount={selectedPkgForLead ? `${selectedPkgForLead.price} ETB / Year` : ""}
        source={selectedPkgForLead ? "PACKAGE_UPGRADE" : "DIRECT_CONTACT"}
      />

      <MarketplaceFooter />
    </div>
  );
}
