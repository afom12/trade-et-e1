import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, ClipboardList, Lock, MapPin, Search } from "lucide-react";

import {
  AVIATION_CATEGORIES,
  AVIATION_COUNTRIES,
  AVIATION_REGIONS,
  AVIATION_HUB_IMAGE,
  AVIATION_LISTING_DEAL_TYPES,
  AVIATION_NOTICE,
  getAviationCategory,
} from "@/features/aviation/aviation-config";
import { aviationListingsHref, parseAviationListingFilters } from "@/features/aviation/aviation-listing-filters";
import { AutoSubmitSelect } from "@/features/aviation/components/auto-submit-select";
import { loadApprovedAviationListings, type PublicAviationListing } from "@/features/aviation/server/aviation-listings";

export const metadata: Metadata = {
  title: "Find Aircraft | Aviation & Aircraft Hub | TradeEthiopia",
  description: "Browse admin-approved aircraft and aviation-service opportunities: sale, lease, ACMI, charter, cargo, parts, training and partnerships.",
};

export const dynamic = "force-dynamic";

export default async function AviationListingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseAviationListingFilters(await searchParams);

  let listings: PublicAviationListing[] = [];
  let loadFailed = false;
  try {
    listings = await loadApprovedAviationListings(filters);
  } catch (error) {
    console.error("Failed to load aviation listings:", error);
    loadFailed = true;
  }

  // Every region and every country is always selectable, grouped by region.
  const countriesByRegion = AVIATION_REGIONS.map((region) => ({
    ...region,
    countries: AVIATION_COUNTRIES.filter((country) => country.region === region.slug)
      .map((country) => country.name)
      .sort((a, b) => a.localeCompare(b)),
  }));
  const knownCountryLabels = new Set([
    ...AVIATION_REGIONS.map((region) => region.label),
    ...AVIATION_COUNTRIES.map((country) => country.name),
  ]);
  const customCountry = filters.country && !knownCountryLabels.has(filters.country.label) ? filters.country.label : null;
  const hasFilters = Boolean(filters.q || filters.category || filters.country || filters.deal);
  const chips = [{ slug: undefined, chip: "All" }, ...AVIATION_CATEGORIES];

  return (
    <main className="min-h-screen bg-slate-50 pb-10">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 pb-5 pt-5 sm:px-6 lg:px-8">
          <Link href="/aviation" className="inline-flex min-h-11 items-center gap-1.5 text-xs text-slate-500 transition hover:text-[#1565C0]">
            <ArrowLeft className="size-3.5" aria-hidden="true" /> Aviation &amp; Aircraft
          </Link>
          <h1 className="text-2xl font-bold text-[#0c244b] sm:text-3xl">Find Aircraft</h1>
          <p className="mt-1 text-sm text-slate-500">
            Every listing below has been reviewed by a TradeEthiopia administrator.
            {filters.country ? ` Showing opportunities in ${filters.country.label}.` : ""}
          </p>

          <form
            key={aviationListingsHref(filters, {})}
            action="/aviation/listings"
            method="get"
            role="search"
            className="mt-4 grid gap-2.5 sm:grid-cols-[1fr_auto_auto_auto]"
          >
            {filters.category && <input type="hidden" name="category" value={filters.category} />}
            <label className="relative block">
              <span className="sr-only">Search aviation listings</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                name="q"
                defaultValue={filters.q}
                placeholder="Search aircraft, category or country (e.g. A320, parts, UAE)"
                className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1565C0] focus:ring-2 focus:ring-blue-100 sm:text-sm"
              />
            </label>
            <label className="block">
              <span className="sr-only">Country</span>
              <AutoSubmitSelect
                name="country"
                aria-label="Country"
                defaultValue={filters.country?.label ?? ""}
                className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-800 outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-blue-100 sm:w-44 sm:text-sm"
              >
                <option value="">All countries</option>
                {customCountry && <option value={customCountry}>{customCountry}</option>}
                <optgroup label="Regions">
                  {AVIATION_REGIONS.map((region) => (
                    <option key={region.slug} value={region.label}>{region.label} (all)</option>
                  ))}
                </optgroup>
                {countriesByRegion.map((region) => (
                  <optgroup key={region.slug} label={region.label}>
                    {region.countries.map((country) => (
                      <option key={country} value={country}>{country}</option>
                    ))}
                  </optgroup>
                ))}
              </AutoSubmitSelect>
            </label>
            <label className="block">
              <span className="sr-only">Deal type</span>
              <AutoSubmitSelect
                name="deal"
                aria-label="Deal type"
                defaultValue={filters.deal ?? ""}
                className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-800 outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-blue-100 sm:w-40 sm:text-sm"
              >
                <option value="">All deal types</option>
                {AVIATION_LISTING_DEAL_TYPES.map((deal) => (
                  <option key={deal} value={deal}>{deal}</option>
                ))}
              </AutoSubmitSelect>
            </label>
            <button
              type="submit"
              className="h-12 rounded-xl bg-[#1565C0] px-5 text-sm font-semibold text-white transition hover:bg-[#0d47a1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565C0] focus-visible:ring-offset-2"
            >
              Search
            </button>
          </form>

          <nav aria-label="Listing categories" className="-mx-4 mt-3 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:px-0">
            <ul className="flex gap-2 pb-1">
              {chips.map((chip) => {
                const active = filters.category === chip.slug;
                return (
                  <li key={chip.chip} className="shrink-0">
                    <Link
                      href={aviationListingsHref(filters, { category: chip.slug })}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition ${
                        active
                          ? "border-[#1565C0] bg-[#1565C0] text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-[#1565C0] hover:text-[#1565C0]"
                      }`}
                    >
                      {chip.chip}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {!loadFailed && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600" data-testid="aviation-result-count" aria-live="polite">
              {listings.length} {listings.length === 1 ? "listing" : "listings"}
              {filters.q ? <> for &ldquo;{filters.q}&rdquo;</> : null}
            </p>
            {hasFilters && (
              <Link href="/aviation/listings" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1565C0] hover:underline">
                Clear filters
              </Link>
            )}
          </div>
        )}
        {loadFailed ? (
          <p role="alert" className="rounded-[18px] border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            Listings could not be loaded right now. Please refresh in a moment.
          </p>
        ) : listings.length === 0 ? (
          <div className="rounded-[18px] border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-base font-semibold text-[#0c244b]">No approved listings match your search yet.</p>
            <p className="mt-1 text-sm text-slate-500">Tell us what you need and our team will look for a match.</p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="aviation-listings">
            {listings.map((listing) => (
              <li key={listing.id}>
                <ListingCard listing={listing} />
              </li>
            ))}
          </ul>
        )}

        <section className="flex flex-col gap-3 rounded-[18px] border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-[#0c244b]">No match?</h2>
            <p className="text-sm text-slate-500">Submit your requirement and an administrator will look for suitable aircraft or providers.</p>
          </div>
          <Link
            href="/aviation/enquiry?type=requirement"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#1565C0] px-5 text-sm font-semibold text-white transition hover:bg-[#0d47a1]"
          >
            <ClipboardList className="size-4" aria-hidden="true" /> Submit your requirement
          </Link>
        </section>

        <p className="text-xs leading-5 text-slate-500">{AVIATION_NOTICE}</p>
      </div>
    </main>
  );
}

function ListingCard({ listing }: { listing: PublicAviationListing }) {
  const category = getAviationCategory(listing.category);
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[18px] border border-slate-200 bg-white shadow-sm">
      <div className="relative h-44 w-full bg-slate-100">
        <Image
          src={listing.imageUrl || AVIATION_HUB_IMAGE}
          alt={listing.title}
          fill
          className="object-cover"
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shadow-sm">
          <BadgeCheck className="size-3.5" aria-hidden="true" /> Verified by admin
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1565C0]">{category?.label ?? listing.category}</p>
        <h2 className="mt-1 text-base font-semibold leading-snug text-[#0c244b]">{listing.title}</h2>
        {listing.summary && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{listing.summary}</p>}
        <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
          <div>
            <dt className="text-slate-400">Country</dt>
            <dd className="flex items-center gap-1 font-medium text-slate-800"><MapPin className="size-3.5 text-slate-400" aria-hidden="true" />{listing.country}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Deal type</dt>
            <dd className="font-medium text-slate-800">{listing.dealType}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm font-semibold text-slate-900">Price: {listing.priceLabel || "On request"}</p>
        <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
          <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /> Owner contact shared after admin introduction.
        </p>
        <div className="mt-auto pt-4">
          <Link
            href={`/aviation/enquiry?type=enquiry&listing=${encodeURIComponent(listing.id)}`}
            className="flex min-h-11 w-full items-center justify-center rounded-xl border border-[#1565C0] text-sm font-semibold text-[#1565C0] transition hover:bg-[#1565C0] hover:text-white"
            aria-label={`Enquire about ${listing.title}`}
          >
            Enquire
          </Link>
        </div>
      </div>
    </article>
  );
}
