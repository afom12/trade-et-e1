"use client";

import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, Globe, Building2, ArrowRight } from "lucide-react";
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
  if (!email) return "Verified Exporter";
  if (email.includes("sajoet")) return "Sajoet Trading LLC";
  if (email.includes("eferata")) return "Eferata Import & Export";
  if (email.includes("kaliabu")) return "Kali Coffee Exporters";
  if (email.includes("muhaba")) return "Muhaba Coffee Trade";
  if (email.includes("abinetyemariam")) return "Abinet Spice Exporters";
  return "TradeEthiopia Seller";
}

// Exactly 6 representative products for a balanced 2x3 mobile / 1x6 desktop grid
const FEATURED_IDS = [950, 951, 948, 947, 944, 939];

const products = FEATURED_IDS.map((id) => {
  const raw = (b2bProductsJson as RawB2BProduct[]).find((p) => p.id === id)!;
  const cleanName = raw.productName?.trim() || "Export Commodity";
  const rawPrice = raw.price?.trim();
  
  // Format container/quantity text directly without "MOQ:" or "Inquire" prefix clutter
  let rawQty = raw.quantity?.trim() || "";
  if (rawQty.toLowerCase().startsWith("moq:")) {
    rawQty = rawQty.substring(4).trim();
  }

  return {
    id: String(raw.id),
    name: cleanName,
    subtitle: getCategoryForProduct(cleanName),
    supplier: getSupplierName(raw.email),
    price: rawPrice && rawPrice !== "0" ? rawPrice : "",
    quantity: rawQty,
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
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#15803d] text-[9px] font-bold uppercase tracking-widest">
            <Globe className="h-2.5 w-2.5" />
            Wholesale Sourcing
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
            Latest B2B Wholesale Products
          </h3>
        </div>
        <Link
          href="/marketplace/b2b/products"
          className="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-[#15803d] hover:text-[#166534] hover:underline"
        >
          View All <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Product grid: 6 items (2 cols on mobile = 3 neat rows, 6 cols on desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 flex-1">
        {products.map((product) => (
          <Link
            key={product.id}
            href={product.href}
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md hover:border-emerald-400"
          >
            <div>
              {/* Image Box */}
              <div className="relative aspect-square overflow-hidden bg-slate-50 border-b border-slate-100 flex items-center justify-center">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 15vw"
                  unoptimized
                />
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#15803d] text-white text-[8px] font-bold uppercase tracking-wide shadow-2xs">
                  <ShieldCheck className="h-2.5 w-2.5" />
                  Verified
                </span>
              </div>

              {/* Product Info */}
              <div className="p-2.5 space-y-1">
                <span className="text-[9.5px] font-semibold uppercase tracking-wide text-[#15803d] block truncate">
                  {product.subtitle}
                </span>

                <h4 className="text-xs font-semibold text-slate-800 line-clamp-2 leading-relaxed group-hover:text-[#15803d] transition-colors">
                  {product.name}
                </h4>

                <p className="text-[10px] text-slate-500 font-medium truncate flex items-center gap-1 pt-0.5">
                  <Building2 className="h-2.5 w-2.5 shrink-0 text-slate-400" /> {product.supplier}
                </p>
              </div>
            </div>

            {/* Footer with clean Container / Price Badge and View Button */}
            <div className="p-2.5 pt-0 space-y-2">
              <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-slate-100">
                {product.price ? (
                  <span className="text-xs font-bold text-slate-900 truncate">
                    {product.price}
                  </span>
                ) : null}
                {product.quantity ? (
                  <span className="shrink-0 text-[9px] font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 truncate">
                    {product.quantity}
                  </span>
                ) : null}
              </div>

              {/* Clean View Button */}
              <div className="w-full flex items-center justify-center gap-1 rounded-lg bg-slate-50 group-hover:bg-[#15803d] text-slate-700 group-hover:text-white py-1.5 text-xs font-semibold border border-slate-200 transition-colors shadow-2xs">
                View
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Business growth banner */}
      <div className="mt-4 rounded-xl overflow-hidden bg-gradient-to-r from-[#1a6b3c] via-[#15803d] to-[#0c244b] p-4 sm:p-5 shadow-sm border border-emerald-800/30">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-white">
              Grow Your Business with TradeEthiopia
            </h4>
            <p className="mt-0.5 text-xs text-white/90 font-medium">
              Promote Your Export Commodities & Reach Verified Wholesale Buyers Globally
            </p>
          </div>
          <Link
            href="/advertise"
            className="inline-flex items-center justify-center rounded-lg bg-[#f37920] hover:bg-[#e06a10] px-4 py-2 text-xs font-bold text-white shadow-sm transition-all whitespace-nowrap active:scale-95 border border-amber-300/30"
          >
            Advertise Now →
          </Link>
        </div>
      </div>
    </div>
  );
}
