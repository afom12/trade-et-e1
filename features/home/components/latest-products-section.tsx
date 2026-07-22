"use client";

import Image from "next/image";
import Link from "next/link";
import { Send, ShieldCheck, Globe } from "lucide-react";
import b2bProductsJson from "@/files/b2b-products.json";

interface RawB2BProduct {
  id: number;
  productName: string;
  quality?: string;
  price?: string;
  quantity?: string;
  image: string;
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

// One representative listing per real B2B category, sourced from files/b2b-products.json.
const FEATURED_IDS = [950, 951, 948, 947, 939];

const products = FEATURED_IDS.map((id) => {
  const raw = (b2bProductsJson as RawB2BProduct[]).find((p) => p.id === id)!;
  const cleanName = raw.productName?.trim() || "Export Commodity";
  return {
    id: String(raw.id),
    name: cleanName,
    subtitle: getCategoryForProduct(cleanName),
    price: raw.price?.trim() || "Inquire Bulk Price",
    moq: raw.quantity?.trim() || "1 Container",
    image: raw.image,
    href: `/marketplace/b2b/product/${raw.id}`,
  };
});

export function LatestProductsSection() {
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-50 border border-teal-200 text-[#0d9488] text-[9px] font-extrabold uppercase tracking-widest">
            <Globe className="h-2.5 w-2.5" />
            Wholesale Sourcing
          </div>
          <h3 className="text-base font-bold text-gray-900">
            Latest B2B Products
          </h3>
        </div>
        <Link
          href="/marketplace/b2b"
          className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-[#0d9488] hover:text-[#0f766e] hover:underline"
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
            className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-teal-300/70"
          >
            <div className="relative aspect-square overflow-hidden bg-slate-50">
              <Image
                src={product.image}
                alt={product.name}
                fill
                className="object-contain p-3 transition-transform duration-300 group-hover:scale-105"
                sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 15vw"
                unoptimized
              />
              <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#0d9488] text-white text-[8px] font-extrabold uppercase tracking-wide shadow-sm">
                <ShieldCheck className="h-2.5 w-2.5" />
                Verified
              </span>
            </div>
            <div className="flex flex-col flex-1 p-2.5 gap-1.5">
              <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#0d9488] truncate">
                {product.subtitle}
              </span>
              <p className="text-xs font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-[#0d9488] transition-colors">
                {product.name}
              </p>

              <div className="mt-auto pt-1.5 space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-sm font-extrabold text-slate-900 truncate">
                    {product.price}
                  </p>
                  <span className="shrink-0 text-[8.5px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md border border-slate-200/70 truncate max-w-[64px]">
                    {product.moq}
                  </span>
                </div>

                <button
                  className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-teal-50 text-[#0d9488] py-1.5 text-[10.5px] font-bold border border-teal-200/80 transition-colors group-hover:bg-[#0d9488] group-hover:text-white"
                  aria-label={`Request quote for ${product.name}`}
                  onClick={(e) => e.preventDefault()}
                >
                  <Send className="h-3 w-3" />
                  Get Quote
                </button>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Business growth banner */}
      <div className="mt-4 rounded-xl overflow-hidden bg-gradient-to-r from-[#1a6b3c] to-[#0c244b] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h4 className="text-base font-bold text-white">
              Grow Your Business with TradeEthiopia
            </h4>
            <p className="mt-1 text-sm text-white/80">
              Advertise Your Products & Services to Millions
            </p>
          </div>
          <Link
            href="/advertise"
            className="inline-flex items-center justify-center rounded-lg bg-[#f37920] px-5 py-2.5 text-sm font-bold text-white shadow transition hover:bg-[#e06a10] whitespace-nowrap"
          >
            Advertise Now →
          </Link>
        </div>
      </div>
    </div>
  );
}
