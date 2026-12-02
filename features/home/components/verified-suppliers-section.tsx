import Link from "next/link";
import { Building2, Check, Star } from "lucide-react";
import { HomeSectionHeader } from "./home-section-header";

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

export function VerifiedSuppliersSection({
  initialCompanies = [],
}: {
  initialCompanies?: FeaturedCompany[];
}) {
  const companies = initialCompanies;
  const loading = false;

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[22px] border border-[#edf0ee] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
      {/* Header */}
      <div className="px-4 pb-3 pt-4">
        <HomeSectionHeader
          as="h3"
          size="sm"
          eyebrow={
            <>
              <Star className="h-3 w-3 fill-amber-500 text-amber-500" aria-hidden="true" />
              Featured
            </>
          }
          title="Verified Suppliers"
          action={{ href: "/marketplace/b2b/suppliers", label: "See all" }}
        />
      </div>

      {/* Supplier List Container */}
      <div className="max-h-[420px] flex-1 divide-y divide-[#f0f2f1] overflow-y-auto border-t border-[#f0f2f1]">
        {loading && companies.length === 0 ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex animate-pulse items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="h-10 w-10 shrink-0 rounded-[14px] bg-slate-100" />
                <div className="min-w-0 space-y-1.5">
                  <div className="h-3 w-28 rounded bg-slate-200" />
                  <div className="h-2 w-20 rounded bg-slate-100" />
                </div>
              </div>
              <div className="h-4 w-14 rounded-full bg-emerald-100/60" />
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
                className="group relative flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-[#f7faf8]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {/* Initials Avatar */}
                  <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[13px] bg-[#eef7f2] text-[11px] font-bold text-[#124b30] transition-transform group-hover:scale-105">
                    {initials || "CO"}
                    {c.isTrustBadge && (
                      <span
                        className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow-xs"
                        title="Featured Supplier"
                      >
                        <Star className="h-2 w-2 fill-slate-950 stroke-none" />
                      </span>
                    )}
                  </div>

                  {/* Information */}
                  <div className="min-w-0">
                    <h4 className="truncate text-[12px] font-semibold leading-snug text-[#141d18] transition-colors group-hover:text-[#144f33]">
                      {name}
                    </h4>
                    <p className="truncate text-[10px] font-normal capitalize leading-snug text-[#6b7570]">
                      {trackLabel}
                    </p>
                    <p className="truncate text-[9.5px] font-normal leading-snug text-[#8e9893]">
                      {location || "Addis Ababa, ET"}
                    </p>
                  </div>
                </div>

                {/* Verified Badge */}
                {isVerified ? (
                  <span
                    className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#1b7a4e] text-white"
                    title="Verified"
                  >
                    <Check className="h-2.5 w-2.5 stroke-[3.5]" aria-hidden="true" />
                    <span className="sr-only">Verified</span>
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center rounded-full bg-[#f1f3f2] px-2 py-0.5 text-[9.5px] font-semibold text-[#6b7570]">
                    Registered
                  </span>
                )}
              </Link>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 p-6 text-center text-[#6b7570]">
            <Building2 className="h-8 w-8 text-slate-300" />
            <p className="text-xs font-medium">No supplier companies found.</p>
          </div>
        )}
      </div>
    </div>
  );
}
