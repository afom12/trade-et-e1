"use client";

import Image from "next/image";
import Link from "next/link";
import { Send, ShieldCheck, Globe, Building2 } from "lucide-react";
import b2bProductsJson from "@/files/b2b-products.json";

interface RawB2BProduct {
  id: number;
  productName: string;
  quality?: string | null;
  price?: string | null;
  quantity?: string | null;
  image: string;
  email?: string | null;
}

// Mirrors the categorization used on /marketplace/b2b/products so labels stay consistent.
function getCategoryForProduct(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("coffee") || n.includes("yigracheffe") || n.includes("sidama")) return "Coffee & Beverages";
  if (n.includes("avocado")) return "Fresh Produce";
  if (n.includes("lupini") || n.includes("kidney") || n.includes("chickpea") || n.includes("bean") || n.includes("flour")) return "Pulses & Legumes";
  if (n.includes("pepper") || n.includes("chile") || n.includes("cardamon") || n.includes("spice")) return "Spices & Seasonings";
  if (n.includes("frankincense") || n.includes("resin") || n.includes("gum")) return "Natural Resins";
  return "Agriculture & Commodities";
}

function getSupplierName(email?: string | null): string {
  if (!email) return "Verified Ethiopian Exporter";
  if (email.includes("sajoet")) return "Sajoet Trading LLC";
  if (email.includes("eferata")) return "Eferata Import & Export PLC";
  if (email.includes("kaliabu")) return "Kali Coffee Exporters";
  if (email.includes("muhaba")) return "Muhaba Coffee Trade";
  if (email.includes("abinetyemariam")) return "Abinet Spice Exporters";
  return "TradeEthiopia Verified Exporter";
}

// One representative listing per real B2B category, sourced from files/b2b-products.json.
const FEATURED_IDS = [950, 951, 948, 947, 939];

const products = FEATURED_IDS.map((id) => {
  const raw = (b2bProductsJson as RawB2BProduct[]).find((p) => p.id === id)!;
  const cleanName = raw.productName?.trim() || "Export Commodity";
  const priceDisplay = raw.price?.trim() ? raw.price.trim() : "Inquire Bulk Price";
  
  let rawMoq = raw.quantity?.trim() || "1 Container";
  if (rawMoq.toLowerCase().startsWith("moq:")) {
    rawMoq = rawMoq.substring(4).trim();
  }
  const moqDisplay = `MOQ: ${rawMoq}`;

  return {
    id: String(raw.id),
    name: cleanName,
    subtitle: getCategoryForProduct(cleanName),
    supplier: getSupplierName(raw.email),
    price: priceDisplay,
    moq: moqDisplay,
    image: raw.image,
    href: `/marketplace/b2b/product/${raw.id}`,
  };
});

export function LatestProductsSection() {
  return (
    <div className="flex flex-col h-full space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-50 border border-teal-200 text-[#0d9488] text-[9px] font-extrabold uppercase tracking-widest">
            <Globe className="h-2.5 w-2.5" />
            Wholesale Sourcing
          </div>
          <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
            Latest B2B Wholesale Products
          </h3>
        </div>
        <Link
          href="/marketplace/b2b/products"
          className="shrink-0 inline-flex items-center gap-1 text-xs font-extrabold text-[#0d9488] hover:text-[#0f766e] hover:underline"
        >
          View All →
        </Link>
      </div>

      {/* Product grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 flex-1">
        {products.map((product) => (
          <Link
            key={product.id}
            href={product.href}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md hover:border-[#0d9488]/70"
          >
            <div>
              {/* Professional Full-Frame Image Box */}
              <div className="relative aspect-square overflow-hidden bg-slate-100 border-b border-slate-100 flex items-center justify-center">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 15vw"
                  unoptimized
                />
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#0d9488] text-white text-[8px] font-black uppercase tracking-wide shadow-sm">
                  <ShieldCheck className="h-2.5 w-2.5" />
                  Verified Exporter
                </span>
              </div>

              {/* Product Info Body */}
              <div className="flex flex-col p-2.5 space-y-1">
                <span className="text-[9px] font-black uppercase tracking-wider text-[#0d9488] truncate">
                  {product.subtitle}
                </span>

                <p className="text-xs font-black text-slate-900 leading-snug line-clamp-2 group-hover:text-[#0d9488] transition-colors">
                  {product.name}
                </p>

                <p className="text-[10px] text-slate-500 font-bold truncate flex items-center gap-1 pt-0.5">
                  <Building2 className="h-2.5 w-2.5 shrink-0 text-slate-400" /> {product.supplier}
                </p>
              </div>
            </div>

            {/* Footer with Price, MOQ, and Quote Button */}
            <div className="p-2.5 pt-0 space-y-2">
              <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-slate-100">
                <p className="text-xs font-black text-slate-900 truncate">
                  {product.price}
                </p>
                <span className="shrink-0 text-[8.5px] font-extrabold text-[#0d9488] bg-teal-50 px-1.5 py-0.5 rounded-md border border-teal-200/80 truncate max-w-[85px]">
                  {product.moq}
                </span>
              </div>

              <div className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-teal-50 group-hover:bg-[#0d9488] text-[#0d9488] group-hover:text-white py-1.5 text-[10.5px] font-bold border border-teal-200 transition-colors shadow-2xs">
                <Send className="h-3 w-3" />
                Get Quote
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Business growth banner */}
      <div className="mt-4 rounded-2xl overflow-hidden bg-gradient-to-r from-[#1a6b3c] via-[#15803d] to-[#0c244b] p-5 sm:p-6 shadow-md border border-emerald-800/40">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h4 className="text-base font-black text-white">
              Grow Your Business with TradeEthiopia
            </h4>
            <p className="mt-1 text-xs sm:text-sm text-white/90 font-medium">
              Promote Your Export Commodities & Reach Verified Wholesale Buyers Globally
            </p>
          </div>
          <Link
            href="/advertise"
            className="inline-flex items-center justify-center rounded-xl bg-[#f37920] hover:bg-[#e06a10] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-md transition-all whitespace-nowrap active:scale-95 border border-amber-300/30"
          >
            Advertise Now →
          </Link>
        </div>
      </div>
    </div>
  );
}
