import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, MapPin, ShieldCheck, Star, Store } from "lucide-react";
import { sellIntentHref } from "@/lib/sell-intent";

interface StripCompany {
  id: string;
  displayName: string;
  legalName?: string | null;
  businessTrack?: string | null;
  city?: string | null;
  region?: string | null;
  countryCode?: string | null;
  status: string;
  isTrustBadge?: boolean;
  logoUrl?: string | null;
  tagline?: string | null;
}

const TRACK_LABELS: Record<string, string> = {
  local_ecommerce: "Local supplier",
  international_b2b: "International B2B supplier",
  global: "Global trade supplier",
};

const SUPPLIERS_HREF = "/marketplace/b2b/suppliers";

/**
 * Columns per desktop breakpoint; the strip shows two rows. The last slot is
 * always the "get verified" tile, which also stretches over any leftover
 * columns, so the grid is completely filled whatever the number of companies.
 * Class names are written out in full so Tailwind generates them.
 */
const BREAKPOINTS = [
  { cols: 3, show: "lg:flex", hide: "lg:hidden", span: ["", "lg:col-span-1", "lg:col-span-2", "lg:col-span-3"] },
  { cols: 4, show: "xl:flex", hide: "xl:hidden", span: ["", "xl:col-span-1", "xl:col-span-2", "xl:col-span-3", "xl:col-span-4"] },
  { cols: 5, show: "2xl:flex", hide: "2xl:hidden", span: ["", "2xl:col-span-1", "2xl:col-span-2", "2xl:col-span-3", "2xl:col-span-4", "2xl:col-span-5"] },
] as const;

/** Companies shown at a breakpoint: two rows minus the call-to-action slot. */
const shownAt = (cols: number, total: number) => Math.min(total, cols * 2 - 1);
/** Columns the call-to-action tile spans to finish its row. */
const ctaSpanAt = (cols: number, total: number) => cols - (shownAt(cols, total) % cols);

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
 * Desktop-only (lg+) verified suppliers strip under "Recommended for you".
 * Spans the same width as the product rows. Lists every verified company,
 * complete profiles first (lib/company-readiness-data.ts). Renders nothing
 * when there are no verified companies.
 */
export function DesktopVerifiedSuppliersStrip({ companies = [] }: { companies?: StripCompany[] }) {
  if (companies.length === 0) return null;

  const total = companies.length;
  const maxShown = Math.max(...BREAKPOINTS.map((bp) => shownAt(bp.cols, total)));
  const ctaClass = BREAKPOINTS.map((bp) => bp.span[ctaSpanAt(bp.cols, total)]).join(" ");

  return (
    <section
      aria-labelledby="desktop-suppliers-heading"
      className="hidden lg:relative lg:left-1/2 lg:block lg:w-[calc(100vw-5rem)] lg:-translate-x-1/2"
    >
      <div className="overflow-hidden rounded-[28px] border border-[#e4e9e6] bg-white shadow-[0_8px_24px_-18px_rgba(17,45,31,0.3)] lg:grid lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">
        {/* ── Intro panel ── */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0b2a1a] via-[#0d3a23] to-[#124b30] p-7 text-white">
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -right-20 h-56 w-56 rounded-full bg-[#b8f249]/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-10 h-36 w-36 rounded-full border border-[#b8f249]/25" />
          <ShieldCheck aria-hidden="true" className="pointer-events-none absolute bottom-6 right-6 h-12 w-12 stroke-[1.4] text-[#b8f249]/70" />

          <div className="relative">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#d6f7a3]">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified suppliers
            </p>
            <h2 id="desktop-suppliers-heading" className="mt-3 text-[24px] font-semibold leading-[1.2] tracking-tight">
              Source from companies you can trust
            </h2>
            <p className="mt-2.5 max-w-[260px] text-[13px] font-normal leading-relaxed text-white/70">
              Each company here is approved by the TradeEthiopia verification team.
            </p>
            <p className="mt-4 text-[13px] text-white/80">
              <span className="text-2xl font-semibold tabular-nums text-white">{total}</span>{" "}
              verified compan{total === 1 ? "y" : "ies"} featured
            </p>
          </div>

          <div className="relative mt-6 flex flex-col items-start gap-3">
            <Link
              href={SUPPLIERS_HREF}
              className="inline-flex items-center gap-2 rounded-full bg-[#b8f249] px-4 py-2.5 text-[13px] font-medium text-[#0b2a1a] transition hover:bg-[#c8f86a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b8f249] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d3a23]"
            >
              Browse all suppliers
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* ── Companies, then the call-to-action tile filling the rest ── */}
        <ul className="grid content-start gap-3 p-5 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {companies.slice(0, maxShown).map((company, index) => {
            const name = company.displayName || company.legalName || "Supplier company";
            const location =
              [company.city, company.region && company.region !== company.city ? company.region : null]
                .filter(Boolean)
                .join(", ") || "Ethiopia";
            const visibility = BREAKPOINTS.map((bp) => (index < shownAt(bp.cols, total) ? bp.show : bp.hide)).join(" ");

            return (
              <li key={company.id} className={`flex ${visibility}`}>
                <Link
                  href={`/company/${company.id}`}
                  className="group flex w-full flex-col rounded-2xl border border-[#edf0ee] bg-[#fafbfa] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#144f33]/25 hover:bg-white hover:shadow-[0_14px_28px_-18px_rgba(17,45,31,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#144f33] focus-visible:ring-offset-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#e4e9e6] bg-white">
                      {company.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- company-uploaded logo from external storage
                        <img src={company.logoUrl} alt="" loading="lazy" className="h-full w-full object-contain p-1" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#eef7f2] to-[#d6ecdf] text-[15px] font-medium text-[#124b30]">
                          {initialsOf(name)}
                        </span>
                      )}
                    </span>
                    <span className="flex items-center gap-1">
                      {company.isTrustBadge && (
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-50"
                          title="Featured supplier"
                        >
                          <Star className="h-3 w-3 fill-amber-400 stroke-amber-500" aria-hidden="true" />
                          <span className="sr-only">Featured supplier</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f5ee] px-2 py-1 text-[10.5px] font-medium leading-none text-[#1b7a4e]">
                        <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                        Verified
                      </span>
                    </span>
                  </div>

                  <h3 className="mt-3 line-clamp-1 text-[14px] font-medium leading-snug text-[#141d18] transition-colors group-hover:text-[#144f33]">
                    {name}
                  </h3>
                  <p className="mt-0.5 line-clamp-2 min-h-[2.5em] text-[12px] font-normal leading-[1.25] text-[#6b7570]">
                    {company.tagline || TRACK_LABELS[company.businessTrack ?? ""] || "Verified supplier"}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#eef1ef] pt-2.5 text-[11.5px]">
                    <span className="flex min-w-0 items-center gap-1 text-[#8e9893]">
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{location}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-0.5 font-medium text-[#144f33] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      View
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}

          <li className={`@container flex ${ctaClass}`}>
            <Link
              href={sellIntentHref("/")}
              className="group flex w-full flex-col justify-between gap-3 rounded-2xl border border-dashed border-[#144f33]/30 bg-gradient-to-br from-[#f4faf6] to-[#eaf5ee] p-4 transition hover:border-[#144f33]/55 @md:flex-row @md:items-center @md:p-5"
            >
              <span className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#124b30] ring-1 ring-[#144f33]/15">
                  <Store className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-[14px] font-medium text-[#141d18]">Get your company verified</span>
                  <span className="mt-0.5 block text-[12px] font-normal leading-snug text-[#6b7570]">
                    Create a supplier profile, list your products and reach buyers.
                  </span>
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-[#124b30] px-3.5 py-2 text-[12.5px] font-medium text-white transition group-hover:bg-[#18603e] @md:self-center">
                Become a supplier
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
