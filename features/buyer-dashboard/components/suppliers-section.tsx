"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Globe2,
  Loader2,
  MapPin,
  MessageSquare,
  Package,
  PhoneCall,
  Search,
  ShieldCheck,
  Store,
} from "lucide-react";
import { SmartLeadModal } from "@/components/smart-lead-modal";

interface SupplierItem {
  id: string;
  displayName: string | null;
  legalName: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  region: string | null;
  verified: boolean;
  productCount: number;
}

const TRACKS = [
  {
    value: "international_b2b",
    label: "International B2B Exporters",
    icon: Globe2,
    badgeClass: "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300",
  },
  {
    value: "local_ecommerce",
    label: "Local Wholesale Suppliers",
    icon: Store,
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300",
  },
] as const;

export function SuppliersSection() {
  const [activeTrack, setActiveTrack] = useState<"international_b2b" | "local_ecommerce">("international_b2b");
  const [searchQuery, setSearchQuery] = useState("");
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [contactTarget, setContactTarget] = useState<SupplierItem | null>(null);

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/suppliers?track=${activeTrack}`);
      if (!res.ok) {
        setSuppliers([]);
        return;
      }
      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        setSuppliers([]);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (Array.isArray(data.suppliers)) {
        setSuppliers(data.suppliers);
      } else {
        setSuppliers([]);
      }
    } catch (err) {
      console.error("Failed to load suppliers:", err);
      setSuppliers([]);
    } finally {
      setLoading(false);
    }
  }, [activeTrack]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  const filteredSuppliers = suppliers.filter((sup) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (sup.displayName && sup.displayName.toLowerCase().includes(q)) ||
      (sup.legalName && sup.legalName.toLowerCase().includes(q)) ||
      (sup.region && sup.region.toLowerCase().includes(q)) ||
      (sup.city && sup.city.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3.5 dark:border-slate-800">
        <div>
          <h2 className="flex items-center gap-2 text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-teal-600" /> Verified Ethiopian Exporters &amp; Suppliers
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Connect directly with verified suppliers and request quotations for your procurement needs.
          </p>
        </div>

        {/* Track Pills & Search */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px]">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search suppliers..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-1.5 pl-8 pr-3 text-xs font-medium text-slate-800 outline-hidden transition focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
            {TRACKS.map((t) => {
              const active = activeTrack === t.value;
              const Icon = t.icon;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setActiveTrack(t.value)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    active
                      ? "bg-[#0c244b] text-white shadow-2xs dark:bg-teal-600 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.value === "international_b2b" ? "International Exporters" : "Local Wholesalers"}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Supplier Cards Grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
        </div>
      ) : filteredSuppliers.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 py-12 text-center dark:border-slate-800">
          <Building2 className="h-8 w-8 text-slate-300" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {searchQuery ? "No suppliers match your search" : "No verified suppliers listed currently"}
          </p>
          <p className="text-xs text-slate-400 max-w-sm">
            Check back soon as more verified Ethiopian suppliers complete authentication.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSuppliers.map((sup) => {
            const initials =
              sup.displayName
                ?.split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase())
                .join("") || "EX";

            return (
              <div
                key={sup.id}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 transition-all hover:border-teal-500 hover:bg-white hover:shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div>
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0c244b] text-xs font-extrabold text-teal-300">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/company/${sup.id}`}
                          className="truncate text-xs font-bold text-slate-900 group-hover:text-teal-700 dark:text-white transition block"
                        >
                          {sup.displayName || "Verified Supplier"}
                        </Link>
                        <p className="text-[11px] text-slate-400 truncate">
                          {sup.legalName || "Certified Trader"}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9.5px] font-bold text-emerald-700 border border-emerald-200/70 shrink-0 dark:bg-emerald-950/40 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      Verified
                    </span>
                  </div>

                  <div className="mt-3.5 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-1 text-slate-400">
                        <MapPin className="h-3 w-3" /> Location
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {[sup.city, sup.region].filter(Boolean).join(", ") || "Ethiopia"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-1 text-slate-400">
                        <Package className="h-3 w-3" /> Listings
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {sup.productCount} active products
                      </span>
                    </div>

                    {sup.phone && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1 text-slate-400">
                          <PhoneCall className="h-3 w-3 text-teal-600" /> Phone
                        </span>
                        <a
                          href={`tel:${sup.phone}`}
                          className="font-bold text-teal-700 hover:underline dark:text-teal-400"
                        >
                          {sup.phone}
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Link
                    href={`/company/${sup.id}`}
                    className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-1.5 text-center text-xs font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    View Profile
                  </Link>

                  <button
                    type="button"
                    onClick={() => setContactTarget(sup)}
                    className="flex items-center justify-center gap-1 rounded-xl bg-teal-600 py-1.5 text-xs font-bold text-white transition hover:bg-teal-500 shadow-2xs active:scale-95"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Quote
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Direct Smart Lead Sourcing Modal */}
      {contactTarget && (
        <SmartLeadModal
          isOpen={!!contactTarget}
          onClose={() => setContactTarget(null)}
          defaultItemRequested={`Direct quotation request for ${contactTarget.displayName || "Supplier"}`}
          source="DIRECT_CONTACT"
          track={activeTrack}
          targetCompanyId={contactTarget.id}
          onSuccess={() => setContactTarget(null)}
        />
      )}
    </div>
  );
}
