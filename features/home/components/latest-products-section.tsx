"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, Globe, Building2, ArrowRight } from "lucide-react";
import b2bProductsJson from "@/files/b2b-products.json";

interface RawB2BProduct {
  id: number | string;
  productName?: string | null;
  quality?: string | null;
  price?: string | null;
  quantity?: string | null;
  image?: string | null;
  email?: string | null;
  status?: string | null;
}

function getCategoryForProduct(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("coffee") || n.includes("yigracheffe") || n.includes("sidama")) return "COFFEE & BEVERAGES";
  if (n.includes("avocado")) return "FRESH PRODUCE";
  if (n.includes("lupini") || n.includes("kidney") || n.includes("chickpea") || n.includes("bean") || n.includes("flour")) return "PULSES & LEGUMES";
  if (n.includes("pepper") || n.includes("chile") || n.includes("cardamon") || n.includes("spice")) return "SPICES & SEASONINGS";
  if (n.includes("frankincense") || n.includes("resin") || n.includes("gum")) return "NATURAL RESINS";
  return "AGRICULTURE & COMMODITIES";
}

function getSupplierName(email?: string | null): string {
  if (!email) return "Verified Exporter";
  if (email.includes("sajoet")) return "Sajoet Trading LLC";
  if (email.includes("eferata")) return "Eferata Import & Exp";
  if (email.includes("kaliabu")) return "Kali Coffee Exporters";
  if (email.includes("muhaba")) return "Muhaba Coffee Trade";
  if (email.includes("abinetyemariam")) return "Abinet Spice Exporte";
  return "TradeEthiopia Seller";
}

/**
 * Deduplicate raw products so each unique product name appears only ONCE on the homepage.
 */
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

export function LatestProductsSection() {
  const [products, setProducts] = useState<any[]>([]);

  useEffect(() => {
    let isMounted = true;
    async function fetchApprovedLatest() {
      try {
        const res = await fetch("/api/admin/products?status=Approved");
        if (res.ok) {
          const data = await res.json();
          const items: RawB2BProduct[] = data.products || [];

          // 1. STRICT FILTER: ONLY APPROVED PRODUCTS
          const approvedOnly = items.filter(
            (p) => !p.status || p.status.toLowerCase() === "approved"
          );

          // 2. SORT NEWEST FIRST (so new products appear in front) & DEDUPLICATE
          const sortedApproved = [...approvedOnly].sort((a, b) => {
            const numA = typeof a.id === "number" ? a.id : parseInt(String(a.id), 10) || 0;
            const numB = typeof b.id === "number" ? b.id : parseInt(String(b.id), 10) || 0;
            return numB - numA;
          });
          const uniqueItems = deduplicateProducts(sortedApproved);

          const formatted = uniqueItems.slice(0, 6).map((raw) => {
            const cleanName = raw.productName?.trim() || "Export Commodity";
            const rawPrice = raw.price?.trim();
            let rawQty = raw.quantity?.trim() || "1 container";
            if (rawQty.toLowerCase().startsWith("moq:")) {
              rawQty = rawQty.substring(4).trim();
            }

            return {
              id: String(raw.id),
              name: cleanName,
              categoryTag: getCategoryForProduct(cleanName),
              supplier: getSupplierName(raw.email),
              price: rawPrice && rawPrice !== "0" ? rawPrice : "Negotiable",
              quantity: rawQty,
              image: raw.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
              href: `/marketplace/b2b/product/${raw.id}`,
            };
          });

          if (isMounted && formatted.length > 0) {
            setProducts(formatted);
            return;
          }
        }
      } catch (err) {
        console.warn("Latest Products fetch error:", err);
      }

      // Fallback dataset with Deduplication
      if (isMounted) {
        const fallbackRaw = (b2bProductsJson as RawB2BProduct[]).filter(
          (p) => !p.status || p.status.toLowerCase() === "approved"
        );
        const sortedFallback = [...fallbackRaw].sort((a, b) => {
          const numA = typeof a.id === "number" ? a.id : parseInt(String(a.id), 10) || 0;
          const numB = typeof b.id === "number" ? b.id : parseInt(String(b.id), 10) || 0;
          return numB - numA;
        });
        const uniqueFallback = deduplicateProducts(sortedFallback);

        const fallback = uniqueFallback.slice(0, 6).map((raw) => {
          const cleanName = raw.productName?.trim() || "Export Commodity";
          const rawPrice = raw.price?.trim();
          let rawQty = raw.quantity?.trim() || "1 container";
          if (rawQty.toLowerCase().startsWith("moq:")) {
            rawQty = rawQty.substring(4).trim();
          }

          return {
            id: String(raw.id),
            name: cleanName,
            categoryTag: getCategoryForProduct(cleanName),
            supplier: getSupplierName(raw.email),
            price: rawPrice && rawPrice !== "0" ? rawPrice : "Negotiable",
            quantity: rawQty,
            image: raw.image,
            href: `/marketplace/b2b/product/${raw.id}`,
          };
        });
        setProducts(fallback);
      }
    }

    fetchApprovedLatest();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="flex flex-col space-y-3 min-w-0">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#e6f4ea] border border-[#15803d]/20 text-[#15803d] text-[9.5px] font-semibold uppercase tracking-wider">
            <Globe className="h-2.5 w-2.5 text-[#15803d]" />
            WHOLESALE SOURCING
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight truncate">
            Latest B2B Wholesale Products
          </h3>
        </div>
        <Link
          href="/marketplace/b2b/products"
          className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-[#15803d] hover:text-[#166534] hover:underline transition-colors"
        >
          View All <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Clean Compact Product Grid (Deduplicated Unique Products Only) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        {products.map((product) => (
          <Link
            key={product.id}
            href={product.href}
            className="group rounded-2xl bg-white overflow-hidden border border-slate-200/90 hover:border-[#10b981] hover:ring-2 hover:ring-[#10b981]/20 shadow-2xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
          >
            <div>
              {/* Image Box */}
              <div className="relative aspect-square overflow-hidden bg-slate-100 border-b border-slate-100 flex items-center justify-center rounded-t-2xl">
                <span className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0d7a45] text-white text-[8px] font-bold uppercase tracking-wider shadow-sm">
                  <ShieldCheck className="w-2.5 h-2.5 text-white" /> VERIFIED
                </span>
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                  unoptimized
                />
              </div>

              {/* Text Body */}
              <div className="p-2.5 space-y-1">
                <span className="text-[9px] font-semibold uppercase tracking-wider text-[#0d7a45] block truncate">
                  {product.categoryTag}
                </span>

                <h4 className="text-xs sm:text-[13px] font-semibold text-slate-800 line-clamp-1 group-hover:text-[#0d7a45] transition-colors">
                  {product.name}
                </h4>

                <p className="text-[10px] text-slate-500 font-normal truncate flex items-center gap-1">
                  <Building2 className="h-2.5 w-2.5 shrink-0 text-slate-400" />
                  {product.supplier}
                </p>

                <div className="border-b border-slate-100/90 my-1" />

                {/* Non-Bold Quantity Tag */}
                <div className="pt-0.5">
                  <span className="inline-flex items-center text-[10px] font-normal text-[#0d7a45] bg-[#e8f7ee] border border-[#0d7a45]/30 px-2.5 py-0.5 rounded-full truncate max-w-full">
                    {product.quantity}
                  </span>
                </div>
              </div>
            </div>

            {/* Action View Button */}
            <div className="p-2.5 pt-0">
              <div className="w-full py-1.5 border border-slate-200/90 bg-white group-hover:bg-[#0d7a45] text-slate-700 group-hover:text-white group-hover:border-[#0d7a45] font-semibold text-[10.5px] rounded-md shadow-2xs group-hover:shadow-xs transition-all duration-200 flex items-center justify-center">
                View
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Business Growth Banner */}
      <div className="mt-2 rounded-2xl bg-gradient-to-r from-[#0d542b] via-[#15803d] to-[#0f172a] p-4 sm:p-5 shadow-md flex flex-col sm:flex-row items-center justify-between gap-3 text-white border border-emerald-500/20">
        <div className="space-y-0.5 text-center sm:text-left">
          <h4 className="text-sm sm:text-base font-bold text-white tracking-tight">
            Grow Your Business with TradeEthiopia
          </h4>
          <p className="text-[11px] sm:text-xs text-emerald-100/90 font-medium">
            Promote Your Export Commodities & Reach Verified Wholesale Buyers Globally
          </p>
        </div>

        <Link
          href="/add-listing"
          className="shrink-0 inline-flex items-center gap-1 px-5 py-2 rounded-full bg-[#f97316] hover:bg-[#ea580c] text-white font-bold text-xs shadow-md transition-all transform hover:scale-105 active:scale-95 whitespace-nowrap"
        >
          Advertise Now &rarr;
        </Link>
      </div>
    </div>
  );
}
