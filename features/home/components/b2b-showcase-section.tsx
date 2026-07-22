"use client";

import Image from "next/image";
import Link from "next/link";
import { Building2, Globe, ShieldCheck, Sparkles, ArrowRight, Package, CheckCircle2 } from "lucide-react";
import b2bProductsJson from "@/files/b2b-products.json";

interface RawB2BProduct {
  id: number;
  productName: string;
  quality?: string | null;
  price?: string | null;
  quantity?: string | null;
  image: string;
  email?: string | null;
  contact?: string | null;
}

function getCategoryName(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("coffee") || n.includes("yigracheffe") || n.includes("sidama")) return "Coffee & Beverages";
  if (n.includes("avocado")) return "Fresh Produce";
  if (n.includes("lupini") || n.includes("kidney") || n.includes("chickpea") || n.includes("bean") || n.includes("flour")) return "Pulses & Legumes";
  if (n.includes("pepper") || n.includes("chile") || n.includes("cardamon") || n.includes("spice")) return "Spices & Seasonings";
  if (n.includes("frankincense") || n.includes("resin") || n.includes("gum")) return "Natural Resins";
  return "Agriculture & Commodities";
}

function getSupplierName(email?: string | null): string {
  if (!email) return "Verified Ethiopian Supplier";
  if (email.includes("sajoet")) return "Sajoet Trading LLC";
  if (email.includes("eferata")) return "Eferata Import & Export PLC";
  if (email.includes("kaliabu")) return "Kali Coffee Exporters";
  if (email.includes("muhaba")) return "Muhaba Coffee Trade";
  if (email.includes("abinetyemariam")) return "Abinet Spice Exporters";
  return "TradeEthiopia Verified Exporter";
}

// Map real B2B products directly from files/b2b-products.json
const b2bDeals = (b2bProductsJson as RawB2BProduct[]).slice(0, 10).map((prod) => {
  const cleanName = prod.productName?.trim() || "Export Commodity";
  const qualityTag = prod.quality?.trim() || "Export Grade";
  const priceDisplay = prod.price?.trim() ? prod.price.trim() : "Bulk Price on Request";

  // Clean double MOQ formatting
  let rawMoq = prod.quantity?.trim() || "1 Container";
  if (rawMoq.toLowerCase().startsWith("moq:")) {
    rawMoq = rawMoq.substring(4).trim();
  }
  const moqDisplay = `MOQ: ${rawMoq}`;

  return {
    id: String(prod.id),
    title: cleanName,
    subtitle: qualityTag,
    category: getCategoryName(cleanName),
    price: priceDisplay,
    moq: moqDisplay,
    badge: qualityTag,
    image: prod.image,
    supplier: getSupplierName(prod.email),
  };
});

export function B2BShowcaseSection() {
  return (
    <section className="mx-auto max-w-[1500px] px-3 py-6 sm:px-6 lg:px-10">
      <div className="rounded-3xl border border-teal-900/60 bg-gradient-to-br from-[#061826] via-[#082233] to-[#04121d] p-4 sm:p-6 lg:p-8 overflow-hidden relative shadow-2xl">
        
        {/* Subtle Ambient Background Glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-400/30 text-[#2dd4bf] text-[10px] font-extrabold uppercase tracking-widest">
              <Globe className="h-3 w-3" />
              Global B2B Wholesale Trade
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Featured B2B Wholesale Deals
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl font-medium">
              Source verified bulk commodities, coffee, pulses, and agricultural supplies directly from certified Ethiopian exporters.
            </p>
          </div>

          <Link
            href="/marketplace/b2b/products"
            className="inline-flex items-center gap-2 self-start sm:self-center px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-[#0f766e] text-white text-xs font-extrabold shadow-lg transition-all whitespace-nowrap active:scale-95 border border-teal-400/30"
          >
            Explore B2B Catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Horizontal Scrolling Product Strip (Mobile & Desktop) */}
        <div 
          className="relative z-10 flex gap-3.5 sm:gap-4 overflow-x-auto pb-4 pt-1 snap-x snap-mandatory scroll-smooth no-scrollbar" 
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {b2bDeals.map((prod) => (
            <Link
              key={prod.id}
              href={`/marketplace/b2b/product/${prod.id}`}
              className="group flex-shrink-0 w-[215px] sm:w-[240px] snap-start rounded-2xl bg-[#0b2434] border border-slate-700/80 hover:border-teal-400/80 shadow-xl transition-all duration-300 overflow-hidden flex flex-col justify-between active:scale-[0.98]"
            >
              <div>
                {/* Product Image Box */}
                <div className="relative w-full h-36 bg-slate-900/60 border-b border-slate-800/80 flex items-center justify-center p-3">
                  <Image
                    src={prod.image}
                    alt={prod.title}
                    fill
                    className="object-contain p-3 group-hover:scale-105 transition duration-300"
                    sizes="240px"
                    unoptimized
                  />
                  {prod.badge && (
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[9px] font-black uppercase tracking-wider shadow-md border border-teal-300/30">
                      {prod.badge}
                    </span>
                  )}
                  <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-slate-950/85 text-teal-300 text-[8.5px] font-extrabold backdrop-blur-xs flex items-center gap-1 border border-teal-500/30">
                    <CheckCircle2 className="w-3 h-3 text-teal-400" /> Verified
                  </span>
                </div>

                {/* Card Content */}
                <div className="p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[9.5px] font-black uppercase tracking-wider text-emerald-700 truncate">
                      {prod.category}
                    </span>
                  </div>

                  <h3 className="text-xs sm:text-sm font-black text-white line-clamp-2 leading-snug group-hover:text-emerald-700 transition">
                    {prod.title}
                  </h3>

                  <p className="text-[10px] text-slate-400 font-bold truncate flex items-center gap-1">
                    <Building2 className="h-3 w-3 shrink-0 text-teal-400/80" /> {prod.supplier}
                  </p>
                </div>
              </div>

              {/* Price & MOQ Footer */}
              <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 bg-slate-950/40 mt-1">
                <span className="text-xs font-black text-teal-300 truncate">
                  {prod.price}
                </span>
                <span className="text-[9px] font-black text-slate-200 bg-teal-950/80 text-teal-200 px-2 py-0.5 rounded-md border border-teal-500/30 truncate">
                  {prod.moq}
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Trust Indicators Footer */}
        <div className="relative z-10 mt-4 pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-slate-300 font-bold">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-teal-400" /> Verified Ethiopian Exporters
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-teal-400" /> AI Smart Supplier Matching
          </span>
          <span className="flex items-center gap-1.5">
            <Globe className="h-4 w-4 text-teal-400" /> Escrow Trade Protection in 200+ Countries
          </span>
        </div>

      </div>
    </section>
  );
}
