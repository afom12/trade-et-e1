"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Building2, Globe, ShieldCheck, Sparkles, ArrowRight, CheckCircle2, Send } from "lucide-react";
import b2bProductsJson from "@/files/b2b-products.json";

interface RawB2BProduct {
  id: number | string;
  productName: string;
  quality?: string | null;
  price?: string | null;
  quantity?: string | null;
  image: string;
  email?: string | null;
  contact?: string | null;
  status?: string | null;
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
  if (!email) return "Verified Ethiopian Exporter";
  if (email.includes("sajoet")) return "Sajoet Trading LLC";
  if (email.includes("eferata")) return "Eferata Import & Export PLC";
  if (email.includes("kaliabu")) return "Kali Coffee Exporters";
  if (email.includes("muhaba")) return "Muhaba Coffee Trade";
  if (email.includes("abinetyemariam")) return "Abinet Spice Exporters";
  return "TradeEthiopia Verified Exporter";
}

function deduplicateProducts(items: RawB2BProduct[]): RawB2BProduct[] {
  const seenNames = new Set<string>();
  const uniqueList: RawB2BProduct[] = [];

  for (const item of items) {
    const normName = item.productName?.trim().toLowerCase();
    if (normName && !seenNames.has(normName)) {
      seenNames.add(normName);
      uniqueList.push(item);
    }
  }

  return uniqueList;
}

function formatB2BDeal(prod: RawB2BProduct) {
  const cleanName = prod.productName?.trim() || "Export Commodity";
  const qualityTag = prod.quality?.trim() || "Export Grade";
  const priceDisplay = prod.price?.trim() && prod.price?.trim() !== "0" ? prod.price.trim() : "Inquire Bulk Price";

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
    image: prod.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
    supplier: getSupplierName(prod.email),
  };
}

export function B2BShowcaseSection() {
  const [b2bDeals, setB2bDeals] = useState<any[]>([]);

  useEffect(() => {
    let isMounted = true;

    async function fetchApprovedDeals() {
      try {
        const res = await fetch("/api/admin/products?status=Approved&featured=true");
        if (res.ok) {
          const data = await res.json();
          const items: RawB2BProduct[] = data.products || [];

          // STRICT FILTER: REMOVE REJECTED / PENDING PRODUCTS FROM FEATURED B2B DEALS
          const approvedOnly = items.filter(
            (p) => !p.status || p.status.toLowerCase() === "approved"
          );

          const sortedApproved = [...approvedOnly].sort((a, b) => {
            const numA = typeof a.id === "number" ? a.id : parseInt(String(a.id), 10) || 0;
            const numB = typeof b.id === "number" ? b.id : parseInt(String(b.id), 10) || 0;
            return numB - numA;
          });

          const uniqueApproved = deduplicateProducts(sortedApproved);
          const formatted = uniqueApproved.slice(0, 10).map(formatB2BDeal);

          if (isMounted && formatted.length > 0) {
            setB2bDeals(formatted);
            return;
          }
        }
      } catch (err) {
        console.warn("Featured B2B Deals fetch error:", err);
      }

      // Fallback: Strictly filter out rejected products from b2b-products.json
      if (isMounted) {
        const fallbackApproved = (b2bProductsJson as RawB2BProduct[]).filter(
          (p) => !p.status || p.status.toLowerCase() === "approved"
        );
        const uniqueFallback = deduplicateProducts(fallbackApproved);
        const fallbackFormatted = uniqueFallback.slice(0, 10).map(formatB2BDeal);
        setB2bDeals(fallbackFormatted);
      }
    }

    fetchApprovedDeals();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="mx-auto max-w-[1500px] px-0 sm:px-6 lg:px-10 py-4 sm:py-6">
      {/* Edge-to-edge container on mobile (rounded-none, border-x-0) with light background */}
      <div className="rounded-none sm:rounded-2xl border-y sm:border border-slate-200/90 bg-[#f8fafc] p-4 sm:p-6 lg:p-8 overflow-hidden relative shadow-2xs">

        {/* Header */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-teal-50 border border-teal-200 text-[#0d9488] text-[9.5px] font-extrabold uppercase tracking-widest">
              <Globe className="h-3 w-3" />
              Global B2B Wholesale Trade
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight">
              Featured B2B Wholesale Deals
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-xl font-medium leading-relaxed">
              Source certified Ethiopian coffee, pulses, spices, and export commodities directly from verified manufacturers.
            </p>
          </div>

          <Link
            href="/marketplace/b2b/products"
            className="inline-flex items-center gap-2 self-start sm:self-center px-4 py-2 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-bold shadow-sm transition-all whitespace-nowrap active:scale-95"
          >
            Explore B2B Catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Horizontal Scrolling Product Strip */}
        <div
          className="relative z-10 flex gap-3 sm:gap-4 overflow-x-auto pb-3 pt-1 snap-x snap-mandatory scroll-smooth no-scrollbar"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {b2bDeals.map((prod) => (
            <div
              key={prod.id}
              className="group flex-shrink-0 w-[205px] sm:w-[225px] snap-start rounded-2xl bg-white border border-slate-200/90 hover:border-[#0d9488]/70 shadow-xs hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col justify-between"
            >
              <Link href={`/marketplace/b2b/product/${prod.id}`} className="block flex-1 flex flex-col">
                {/* Image Container with Cover Framing */}
                <div className="relative w-full h-36 bg-white border-b border-slate-100 flex items-center justify-center overflow-hidden">
                  <Image
                    src={prod.image}
                    alt={prod.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                    sizes="225px"
                    unoptimized
                  />
                  {prod.badge && (
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#0d9488] text-white text-[8.5px] font-extrabold uppercase tracking-wider shadow-2xs">
                      {prod.badge}
                    </span>
                  )}
                  <span className="absolute bottom-2.5 right-2.5 px-1.5 py-0.5 rounded-md bg-slate-900/80 text-white text-[8px] font-bold backdrop-blur-xs flex items-center gap-1">
                    <CheckCircle2 className="w-2.5 h-2.5 text-teal-400" /> Verified
                  </span>
                </div>

                {/* Card Information Body */}
                <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#0d9488] block truncate">
                      {prod.category}
                    </span>

                    <h3 className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug mt-0.5 group-hover:text-[#0d9488] transition-colors">
                      {prod.title}
                    </h3>

                    <p className="text-[10px] text-slate-500 font-semibold truncate flex items-center gap-1 mt-1">
                      <Building2 className="h-3 w-3 shrink-0 text-slate-400" /> {prod.supplier}
                    </p>
                  </div>

                  {/* Price and MOQ */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5 mt-2">
                    <span className="text-xs font-extrabold text-slate-900 truncate">
                      {prod.price}
                    </span>
                    <span className="text-[8.5px] font-extrabold text-[#0d9488] bg-teal-50 border border-teal-200/80 px-1.5 py-0.5 rounded-md truncate max-w-[85px]">
                      {prod.moq}
                    </span>
                  </div>
                </div>
              </Link>

              {/* Functional Request Quote Button */}
              <div className="p-2.5 pt-0">
                <Link
                  href={`/marketplace/b2b/product/${prod.id}`}
                  className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-teal-50 hover:bg-[#0d9488] text-[#0d9488] hover:text-white py-1.5 text-[10.5px] font-bold border border-teal-200 transition-colors shadow-2xs"
                >
                  <Send className="h-3 w-3" />
                  Get Quote
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Trust Indicators Footer */}
        <div className="relative z-10 mt-4 pt-3.5 border-t border-slate-200/80 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-slate-600 font-bold">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0d9488]" /> Verified Exporters Only
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#0d9488]" /> AI Smart Supplier Matching
          </span>
          <span className="flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-[#0d9488]" /> Escrow Trade Assurance in 200+ Countries
          </span>
        </div>

      </div>
    </section>
  );
}
