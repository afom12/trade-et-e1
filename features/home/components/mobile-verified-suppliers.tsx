import Link from "next/link";
import { BadgeCheck, MapPin, Star } from "lucide-react";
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

const TRACK_LABELS: Record<string, string> = {
  local_ecommerce: "Local e-commerce",
  international_b2b: "International B2B",
  global: "Global trade",
};

const SUPPLIERS_HREF = "/marketplace/b2b/suppliers";

function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "CO"
  );
}

/**
 * Mobile/tablet rail of verified supplier companies (the same data the desktop
 * Verified Suppliers column shows). Renders nothing when there are none.
 */
export function MobileVerifiedSuppliers({ companies = [] }: { companies?: FeaturedCompany[] }) {
  if (companies.length === 0) return null;

  return (
    <section aria-labelledby="mobile-suppliers-heading" className="space-y-3.5 lg:hidden">
      <HomeSectionHeader
        eyebrow={
          <>
            <Star className="h-3 w-3 fill-amber-500 text-amber-500" aria-hidden="true" />
            Featured
          </>
        }
        title="Verified Suppliers"
        titleId="mobile-suppliers-heading"
        action={{ href: SUPPLIERS_HREF, label: "See all" }}
      />

      {/* Rail bleeds to the screen edge so the next card peeks in, aligned to the page gutter. */}
      <ul
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 pt-1 no-scrollbar sm:-mx-6 sm:scroll-px-6 sm:px-6"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {companies.map((company) => {
          const name = company.displayName || company.legalName || "Supplier Company";
          const track = (company.businessTrack && TRACK_LABELS[company.businessTrack]) || "Verified supplier";
          const location = [company.city, company.countryCode || "ET"].filter(Boolean).join(", ");
          const isVerified = company.status === "VERIFIED" || company.isTrustBadge;

          return (
            <li key={company.id} className="flex w-[156px] shrink-0 snap-start sm:w-[180px]">
              <Link
                href={SUPPLIERS_HREF}
                className="group flex w-full flex-col rounded-[20px] border border-[#edf0ee] bg-white p-3.5 shadow-[0_6px_18px_-10px_rgba(17,24,28,0.14)] transition hover:border-[#144f33]/30 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#144f33] focus-visible:ring-offset-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#eef7f2] to-[#dbeee3] text-[15px] font-bold text-[#124b30] ring-1 ring-inset ring-[#124b30]/10">
                    {initialsOf(name)}
                    {company.isTrustBadge ? (
                      <span
                        className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 ring-2 ring-white"
                        title="Featured supplier"
                      >
                        <Star className="h-2.5 w-2.5 fill-[#141d17] stroke-none" aria-hidden="true" />
                        <span className="sr-only">Featured supplier</span>
                      </span>
                    ) : null}
                  </span>

                  {isVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f5ee] px-2 py-1 text-[10px] font-semibold leading-none text-[#1b7a4e]">
                      <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                      Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-[#f1f3f2] px-2 py-1 text-[10px] font-semibold leading-none text-[#6b7570]">
                      Registered
                    </span>
                  )}
                </div>

                <h3 className="mt-3 line-clamp-2 min-h-[2.6em] text-[13px] font-semibold leading-[1.3] text-[#141d18] transition-colors group-hover:text-[#144f33]">
                  {name}
                </h3>
                <p className="mt-1 truncate text-[11px] text-[#6b7570]">{track}</p>
                <p className="mt-2.5 flex items-center gap-1 border-t border-[#f0f2f1] pt-2.5 text-[10.5px] text-[#8e9893]">
                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{location || "Addis Ababa, ET"}</span>
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
