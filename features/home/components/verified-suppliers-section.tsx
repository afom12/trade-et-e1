"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, Star, Building2, RefreshCw } from "lucide-react";

interface FeaturedCompany {
  id: string;
  displayName: string;
  legalName?: string | null;
  businessTrack?: string | null;
  city?: string | null;
  region?: string | null;
  countryCode?: string | null;
  status: string;
  isTrustBadge?: boolean;
}

export function VerifiedSuppliersSection() {
  const [companies, setCompanies] = useState<FeaturedCompany[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadFeaturedSuppliers() {
      try {
        setLoading(true);
        const res = await fetch("/api/suppliers/featured");
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.companies?.length > 0) {
            setCompanies(data.companies);
          }
        }
      } catch (err) {
        console.warn("Error fetching featured suppliers:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadFeaturedSuppliers();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden h-full flex flex-col shadow-2xs">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 bg-white sticky top-0 z-10">
        <div className="flex items-center gap-1.5">
          <h3 className="text-xs font-semibold text-slate-900">Verified Suppliers</h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[9.5px] font-semibold text-amber-700 border border-amber-200">
            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
            Featured
          </span>
        </div>
        <Link
          href="/marketplace/b2b/suppliers"
          className="text-xs font-medium text-[#15803d] hover:underline"
        >
          View All &rarr;
        </Link>
      </div>

      {/* Supplier List Container */}
      <div className="flex-1 overflow-y-auto max-h-[420px] divide-y divide-slate-100/70">
        {loading && companies.length === 0 ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-3 px-4 py-3.5 animate-pulse">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 shrink-0 rounded-xl bg-slate-100" />
                <div className="space-y-1.5 min-w-0">
                  <div className="w-28 h-3 rounded bg-slate-200" />
                  <div className="w-20 h-2 rounded bg-slate-100" />
                </div>
              </div>
              <div className="w-14 h-4 rounded-full bg-emerald-100/60" />
            </div>
          ))
        ) : companies.length > 0 ? (
          companies.map((c) => {
            const name = c.displayName || c.legalName || "Supplier Company";
            const initials = name
              .split(" ")
              .filter(Boolean)
              .map((w) => w[0])
              .join("")
              .substring(0, 2)
              .toUpperCase();
            const trackLabel = c.businessTrack
              ? c.businessTrack.replace("_", " ")
              : "Verified Supplier";
            const location = [c.city, c.countryCode || "ET"].filter(Boolean).join(", ");
            const isVerified = c.status === "VERIFIED" || c.isTrustBadge;

            return (
              <Link
                key={c.id}
                href="/marketplace/b2b/suppliers"
                className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-slate-50/80 group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Initials Avatar */}
                  <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e6f4ea] text-[#15803d] text-xs font-semibold border border-[#15803d]/20 group-hover:scale-105 transition-transform">
                    {initials || "CO"}
                    {c.isTrustBadge && (
                      <span
                        className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow-xs"
                        title="Featured Supplier"
                      >
                        <Star className="h-2 w-2 fill-slate-950 stroke-none" />
                      </span>
                    )}
                  </div>

                  {/* Information */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <h4 className="text-xs font-semibold text-slate-900 truncate group-hover:text-[#15803d] transition-colors">
                        {name}
                      </h4>
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium truncate capitalize">
                      {trackLabel}
                    </p>
                    <p className="text-[9.5px] text-slate-400 font-normal truncate">
                      {location || "Addis Ababa, ET"}
                    </p>
                  </div>
                </div>

                {/* Verified Badge */}
                {isVerified ? (
                  <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#e6f4ea] border border-[#15803d]/20 px-2 py-0.5 text-[9px] font-semibold text-[#15803d]">
                    <ShieldCheck className="h-3 w-3 text-[#15803d]" />
                    Verified
                  </span>
                ) : (
                  <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[9px] font-medium text-slate-600">
                    Registered
                  </span>
                )}
              </Link>
            );
          })
        ) : (
          <div className="p-6 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
            <Building2 className="w-8 h-8 text-slate-300" />
            <p className="text-xs font-medium">No supplier companies found.</p>
            <p className="text-[10px] text-slate-400">
              Companies verified in the Admin Dashboard will appear here live.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
