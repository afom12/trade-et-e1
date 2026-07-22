"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, UserCheck, Search, CheckCircle2, MessageSquare, X } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";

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

export default function B2BSuppliersPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSupplierModal, setSelectedSupplierModal] = useState<SupplierItem | null>(null);
  const [msgSuccess, setMsgSuccess] = useState(false);

  const filtered = B2B_SUPPLIERS_LIST.filter((sup) => {
    const matchesQuery =
      !searchQuery.trim() ||
      sup.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sup.country.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sup.commodities.some((c) => c.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesQuery;
  });

  const handleMessageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMsgSuccess(true);
    setTimeout(() => {
      setSelectedSupplierModal(null);
      setMsgSuccess(false);
    }, 2000);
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
              placeholder="Search suppliers by name, country, or export commodities..."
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
                  <div className={`h-12 w-12 rounded-2xl ${sup.logoBg} flex items-center justify-center font-black text-sm shadow-sm`}>
                    {sup.logoText}
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-black flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> {sup.badge}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-700 transition">
                    {sup.name}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">{sup.category}</p>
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
                  onClick={() => setSelectedSupplierModal(sup)}
                  className="w-full py-2.5 rounded-xl bg-teal-50 hover:bg-[#0d9488] text-[#0d9488] hover:text-white font-extrabold text-[11px] transition flex items-center justify-center gap-1 border border-teal-200 active:scale-95"
                >
                  <MessageSquare className="w-3 h-3" />
                  <span>Contact</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>

      <MarketplaceFooter />

      {/* Supplier Modal */}
      {selectedSupplierModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <button
              type="button"
              onClick={() => setSelectedSupplierModal(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="h-5 w-5" />
            </button>

            {msgSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Inquiry Sent to {selectedSupplierModal.name}!</h3>
                <p className="text-xs text-slate-500">The supplier will contact you back via email or phone within 2 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleMessageSubmit} className="space-y-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-emerald-700">Direct Exporter Inquiry</span>
                  <h3 className="text-base font-bold text-slate-900">{selectedSupplierModal.name}</h3>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Your Message / RFQ Details</label>
                    <textarea
                      rows={4}
                      required
                      placeholder="Specify required commodity, volume, packaging, target price..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs shadow-md transition"
                >
                  Send Inquiry Message
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
