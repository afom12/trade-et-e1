"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, Globe, Building2, ArrowRight, Package } from "lucide-react";

interface RawB2BProduct {
  id: number | string;
  productName?: string | null;
  quality?: string | null;
  price?: string | null;
  quantity?: string | null;
  image?: string | null;
  email?: string | null;
  postedBy?: string | null;
  sellerCompany?: string | null;
  status?: string | null;
  isFeatured?: boolean | null;
  isLatest?: boolean | null;
  packageTier?: string | null;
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

function getSupplierName(raw: RawB2BProduct): string {
  if (raw.postedBy) return raw.postedBy;
  if (raw.sellerCompany) return raw.sellerCompany;
  const email = raw.email;
  if (!email) return "Verified Exporter";
  if (email.includes("sajoet")) return "Sajoet Trading LLC";
  if (email.includes("eferata")) return "Eferata Import & Exp";
  if (email.includes("kaliabu")) return "Kali Coffee Exporters";
  if (email.includes("muhaba")) return "Muhaba Coffee Trade";
  if (email.includes("abinetyemariam")) return "Abinet Spice Exporte";
  return email.split("@")[0] || "TradeEthiopia Seller";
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

interface LatestProductItem {
  id: string;
  name: string;
  categoryTag: string;
  supplier: string;
  price: string;
  quantity: string;
  image: string;
  href: string;
  isLatest?: boolean;
}

function ProductCardImage({ src, alt }: { src: string; alt: string }) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  return (
    <div className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex items-center justify-center rounded-t-2xl">
      <span className="absolute top-2 left-2 z-20 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0d7a45] text-white text-[8px] font-bold uppercase tracking-wider shadow-xs">
        <ShieldCheck className="w-2.5 h-2.5 text-white" /> VERIFIED
      </span>

      {hasError || !src ? (
        <div className="flex flex-col items-center justify-center gap-1 text-slate-400">
          <Package className="w-8 h-8 text-slate-300 dark:text-slate-700" />
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          className="object-cover group-hover:scale-105 transition-all duration-300"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
          onError={() => setHasError(true)}
          unoptimized
        />
      )}
    </div>
  );
}

export function LatestProductsSection() {
  const [products, setProducts] = useState<LatestProductItem[]>([]);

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

          // 2. PRIORITIZE ADMIN-MARKED LATEST PRODUCTS AND NEWEST ADDED ITEMS
          const latestMarked = approvedOnly.filter((p) => Boolean(p.isLatest));
          const otherApproved = approvedOnly.filter((p) => !p.isLatest);

          const sortedOther = [...otherApproved].sort((a, b) => {
            const numA = typeof a.id === "number" ? a.id : parseInt(String(a.id), 10) || 0;
            const numB = typeof b.id === "number" ? b.id : parseInt(String(b.id), 10) || 0;
            return numB - numA;
          });

          // 3. PREFER NON-FEATURED PRODUCTS
          const isFeaturedItem = (p: RawB2BProduct) => Boolean(p.isFeatured);
          const nonFeatured = sortedOther.filter((p) => !isFeaturedItem(p));
          const featured = sortedOther.filter(isFeaturedItem);

          const uniqueItems = deduplicateProducts([...latestMarked, ...nonFeatured, ...featured]);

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
              supplier: getSupplierName(raw),
              price: rawPrice && rawPrice !== "0" ? rawPrice : "Negotiable",
              quantity: rawQty,
              image: raw.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
              href: `/marketplace/b2b/product/${raw.id}`,
              isLatest: Boolean(raw.isLatest),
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
    }

    fetchApprovedLatest();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="mx-auto w-full max-w-[1600px] px-3 sm:px-6 lg:px-8 py-5">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-sm sm:text-base font-black text-[#0c244b] tracking-tight">
            Latest B2B Products
          </h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9.5px] font-extrabold text-emerald-700 border border-emerald-200">
            <ShieldCheck className="h-3 w-3 text-emerald-600" />
            Live Listings
          </span>
        </div>

        <Link
          href="/marketplace/b2b/products"
          className="text-xs font-bold text-[#0d7a45] hover:underline inline-flex items-center gap-1"
        >
          <span>View All Products</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Clean Compact Product Grid (Deduplicated Unique Products Only) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        {products.length > 0
          ? products.map((product) => (
              <Link
                key={product.id}
                href={product.href}
                className="group rounded-2xl bg-white overflow-hidden border border-slate-200/90 hover:border-[#10b981] hover:ring-2 hover:ring-[#10b981]/20 shadow-2xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Image Box */}
                  <ProductCardImage src={product.image} alt={product.name} />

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
            ))
          : Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl bg-white overflow-hidden border border-slate-200/90 shadow-2xs flex flex-col justify-between animate-pulse min-h-[260px]"
              >
                <div>
                  <div className="aspect-square bg-slate-100/80 rounded-t-2xl relative">
                    <div className="absolute top-2 left-2 w-14 h-4 rounded-full bg-slate-200/90" />
                  </div>
                  <div className="p-2.5 space-y-2">
                    <div className="w-16 h-2 rounded bg-slate-200/90" />
                    <div className="w-full h-3.5 rounded bg-slate-200/90" />
                    <div className="w-20 h-2.5 rounded bg-slate-200/90" />
                    <div className="w-16 h-4 rounded-full bg-emerald-100/70 mt-1" />
                  </div>
                </div>
                <div className="p-2.5 pt-0">
                  <div className="w-full h-7 rounded-md bg-slate-200/90" />
                </div>
              </div>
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
    </section>
  );
}
