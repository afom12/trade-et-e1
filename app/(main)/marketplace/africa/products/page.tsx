import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, LayoutGrid, List, SearchX, X } from "lucide-react";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { CatalogMobileFilters, CatalogSidebar } from "@/features/africa-trade/components/catalog-filters";
import { CompareTray } from "@/features/africa-trade/components/compare";
import { LoadMoreListings } from "@/features/africa-trade/components/load-more-listings";
import { RecentlyViewed } from "@/features/africa-trade/components/recently-viewed";
import { SearchAutocomplete } from "@/features/africa-trade/components/search-autocomplete";
import { SortSelect } from "@/features/africa-trade/components/sort-select";
import { AFRICA_TRADE_TITLE_SUFFIX, AVAILABILITY_LABELS } from "@/features/africa-trade/components/labels";
import { AFRICA_TRADE_CATEGORIES, getAfricaCategory } from "@/features/africa-trade/data/categories";
import { countryName } from "@/features/africa-trade/data/countries";
import {
  AFRICA_CATALOG_MAX_LOADED_GROUPS,
  AFRICA_CATALOG_MAX_PAGE,
  AFRICA_CATALOG_PAGE_SIZE,
  buildAfricaCatalogHref,
  parseAfricaCatalogQuery,
} from "@/features/africa-trade/lib/catalog-query";
import { formatMinor } from "@/features/africa-trade/lib/money";
import { searchAfricaListings } from "@/features/africa-trade/server/listings";
import type { AfricaCatalogQuery, AfricaListingCard, AfricaSort } from "@/features/africa-trade/types";

/**
 * Africa catalogue — the original Africa catalogue layout, now with:
 *  - typo-tolerant search + autocomplete (search index, see server/search-index.ts);
 *  - progressive loading: 12 products at a time with "Load more" (no endless scroll);
 *  - a compact searchable country picker, instant availability / verified
 *    filters and a mobile filter sheet;
 *  - compact cards with compare, plus recently viewed.
 * Everything shown is real listing data; filters live in the URL.
 */

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const SORT_LABELS: Record<AfricaSort, string> = {
  relevance: "Best match / Newest",
  newest: "Newest first",
  price_asc: "Price: Low to High",
  price_desc: "Price: High to Low",
  name: "Product name (A–Z)",
};

const QUICK_CHIPS = ["agriculture", "machinery", "textiles", "construction", "energy", "food-beverage"];

/** The catalogue with no filters, sort or search — the base for "start over" links. */
const EMPTY_FILTERS: AfricaCatalogQuery = parseAfricaCatalogQuery({});

/** True when anything besides the search words narrows the results. */
function hasNarrowingFilters(query: AfricaCatalogQuery): boolean {
  return Boolean(
    query.category || query.country || query.availability || query.verifiedOnly || query.supplier || query.currency || query.minPrice != null || query.maxPrice != null,
  );
}

function describeQuery(query: AfricaCatalogQuery): string {
  const category = getAfricaCategory(query.category)?.label;
  const country = query.country ? countryName(query.country) : null;
  if (category && country) return `${category} from ${country}`;
  if (category) return `${category} from African suppliers`;
  if (country) return `Products from suppliers in ${country}`;
  return "Products from African suppliers";
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const query = parseAfricaCatalogQuery(await searchParams);
  const heading = describeQuery(query);
  // Category / country pages are canonical; search, price, sort, supplier and view variants are not indexed.
  const canonical = buildAfricaCatalogHref(
    { ...query, q: null, availability: null, verifiedOnly: false, supplier: null, currency: null, minPrice: null, maxPrice: null, sort: "relevance", view: "grid" },
    { page: 1 },
  );
  const indexable = !query.q && !query.currency && !query.availability && !query.verifiedOnly && !query.supplier && query.sort === "relevance" && query.view !== "list";
  return {
    title: `${query.q ? `“${query.q}” — ` : ""}${heading} | ${AFRICA_TRADE_TITLE_SUFFIX}`,
    description: `Browse ${heading.toLowerCase()} on Africa Trade. Send structured inquiries and compare supplier quotations.`,
    alternates: { canonical },
    robots: indexable ? undefined : { index: false, follow: true },
  };
}

function ActiveFilters({ query, supplierName }: { query: AfricaCatalogQuery; supplierName: string | null }) {
  const chips: Array<{ label: string; href: string }> = [];
  if (query.q) chips.push({ label: `“${query.q}”`, href: buildAfricaCatalogHref(query, { q: null }) });
  if (query.category) chips.push({ label: getAfricaCategory(query.category)?.shortLabel ?? getAfricaCategory(query.category)?.label ?? query.category, href: buildAfricaCatalogHref(query, { category: null }) });
  if (query.country) chips.push({ label: countryName(query.country), href: buildAfricaCatalogHref(query, { country: null }) });
  if (query.supplier) chips.push({ label: `Supplier: ${supplierName ?? "selected supplier"}`, href: buildAfricaCatalogHref(query, { supplier: null }) });
  if (query.availability) chips.push({ label: AVAILABILITY_LABELS[query.availability], href: buildAfricaCatalogHref(query, { availability: null }) });
  if (query.verifiedOnly) chips.push({ label: "Verified suppliers", href: buildAfricaCatalogHref(query, { verifiedOnly: false }) });
  if (query.currency) {
    const range =
      query.minPrice != null && query.maxPrice != null
        ? `${formatMinor(query.minPrice, query.currency)}–${formatMinor(query.maxPrice, query.currency)}`
        : query.minPrice != null
          ? `From ${formatMinor(query.minPrice, query.currency)}`
          : query.maxPrice != null
            ? `Up to ${formatMinor(query.maxPrice, query.currency)}`
            : `Priced in ${query.currency}`;
    chips.push({ label: range, href: buildAfricaCatalogHref(query, { currency: null, minPrice: null, maxPrice: null }) });
  }
  if (!chips.length) return null;
  return (
    <ul className="flex flex-wrap items-center gap-1.5" aria-label="Active filters">
      {chips.map((chip) => (
        <li key={chip.label}>
          <Link
            href={chip.href}
            className="inline-flex items-center gap-1 rounded-full border border-emerald-100 bg-emerald-50 py-0.5 pl-2.5 pr-1.5 text-[11px] font-bold text-[#15803d] transition hover:border-emerald-300"
          >
            {chip.label}
            <X className="h-3 w-3" aria-hidden="true" />
            <span className="sr-only">(remove filter)</span>
          </Link>
        </li>
      ))}
      <li>
        <Link href="/marketplace/africa/products" className="px-1 text-[11px] font-bold text-slate-400 hover:text-slate-700">
          Clear all
        </Link>
      </li>
    </ul>
  );
}

export default async function AfricaTradeCatalogPage({ searchParams }: { searchParams: SearchParams }) {
  const parsed = parseAfricaCatalogQuery(await searchParams);
  // `page` in the catalogue URL = number of 12-product groups loaded.
  const loadedGroups = Math.min(parsed.page, AFRICA_CATALOG_MAX_LOADED_GROUPS);
  const query: AfricaCatalogQuery = { ...parsed, page: loadedGroups };
  const heading = describeQuery(query);
  const view = query.view ?? "grid";
  const activeCount = [query.q, query.category, query.country, query.supplier, query.availability, query.verifiedOnly || null, query.currency].filter(Boolean).length;
  const sortOptions = (Object.keys(SORT_LABELS) as AfricaSort[]).map((sort) => ({ value: sort, label: SORT_LABELS[sort], href: buildAfricaCatalogHref(query, { sort }) }));

  let result: Awaited<ReturnType<typeof searchAfricaListings>> | null = null;
  try {
    // One query renders every loaded group (page 1, size = groups × 12).
    result = await searchAfricaListings({ ...query, page: 1, pageSize: AFRICA_CATALOG_PAGE_SIZE * loadedGroups });
  } catch (error) {
    console.error("Africa Trade catalogue query failed:", error);
  }

  const listings: AfricaListingCard[] = result?.listings ?? [];
  const supplierName = query.supplier ? (listings.find((item) => item.supplier?.companyId === query.supplier)?.supplier?.displayName ?? null) : null;
  const firstPageHref = buildAfricaCatalogHref(query, { page: 1 });
  const apiQuery = firstPageHref.includes("?") ? firstPageHref.slice(firstPageHref.indexOf("?") + 1) : "";
  const nextHref = result && listings.length < result.totalCount ? buildAfricaCatalogHref(query, { page: loadedGroups + 1 }) : null;

  return (
    <>
      <div data-africa-trade="" className="flex min-h-screen flex-col bg-slate-50 dark:bg-background">
        <h1 className="sr-only">{query.q ? `Search results for “${query.q}”` : heading}</h1>

        {/* Mobile bar: Africa hub, search with suggestions, filter sheet, quick categories. */}
        <div className="sticky top-[64px] z-30 border-b border-slate-200 bg-white shadow-2xs dark:border-border dark:bg-card lg:hidden">
          <div className="mx-auto flex max-w-[1600px] items-center gap-2 px-3 py-2.5">
            <Link
              href="/marketplace/africa"
              aria-label="Back to Africa Trade"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-[#15803d] shadow-2xs"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0 flex-1">
              <SearchAutocomplete id="mobile-search" defaultValue={query.q ?? ""} category={query.category} country={query.country} view={query.view} />
            </div>
            <CatalogMobileFilters query={query} activeCount={activeCount} resultCount={result?.totalCount ?? null} />
          </div>
          <div className="overflow-x-auto border-t border-slate-100 bg-slate-50/60 px-3 py-2 [scrollbar-width:none] dark:border-border dark:bg-muted/40">
            <div className="flex items-center gap-1.5">
              {AFRICA_TRADE_CATEGORIES.filter((category) => QUICK_CHIPS.includes(category.key)).map((category) => {
                const active = query.category === category.key;
                return (
                  <Link
                    key={category.key}
                    href={buildAfricaCatalogHref(query, { category: active ? null : category.key })}
                    aria-current={active ? "true" : undefined}
                    className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold shadow-2xs transition-all ${
                      active
                        ? "bg-[#15803d] text-white"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-border dark:bg-card dark:text-muted-foreground"
                    }`}
                  >
                    {category.shortLabel ?? category.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[1600px] flex-1 px-3 py-4 sm:px-4 sm:py-6">
          <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)]">
            <CatalogSidebar query={query} />

            <section aria-label="Listings" className="min-w-0 space-y-4">
              {/* Toolbar: count, search with suggestions, sort, layout */}
              <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xs dark:border-border dark:bg-card">
                <p className="text-xs font-bold text-slate-500" aria-live="polite">
                  {result ? (
                    <>
                      <strong className="text-slate-900 dark:text-foreground">{result.totalCount.toLocaleString("en")}</strong>{" "}
                      {result.totalCount === 1 ? "product" : "products"}
                      {query.q ? <> for <strong className="text-slate-900 dark:text-foreground">“{query.q}”</strong></> : null}
                    </>
                  ) : (
                    "Products unavailable"
                  )}
                </p>
                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <div className="hidden w-64 lg:block xl:w-80">
                    <SearchAutocomplete id="desktop-search" defaultValue={query.q ?? ""} category={query.category} country={query.country} view={query.view} />
                  </div>
                  <SortSelect value={query.sort} options={sortOptions} />
                  <div className="ml-auto hidden items-center gap-1 border-l border-slate-200 pl-2 dark:border-border sm:flex lg:ml-0" role="group" aria-label="Layout">
                    {([
                      ["grid", "Grid view", LayoutGrid],
                      ["list", "List view", List],
                    ] as const).map(([mode, label, Icon]) => (
                      <Link
                        key={mode}
                        href={buildAfricaCatalogHref(query, { view: mode, page: loadedGroups })}
                        aria-label={label}
                        aria-current={view === mode ? "true" : undefined}
                        className={`rounded-lg border p-1.5 transition ${view === mode ? "border-emerald-200 bg-emerald-50 text-[#15803d]" : "border-transparent text-slate-400 hover:bg-slate-100"}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              <ActiveFilters query={query} supplierName={supplierName} />

              {result?.fallback && listings.length ? (
                <p className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                  <SearchX className="h-4 w-4 shrink-0" aria-hidden="true" />
                  No product matches every word of “{query.q}”. Showing the closest matches instead.
                </p>
              ) : null}
              {(query.sort === "price_asc" || query.sort === "price_desc") && !query.currency ? (
                <p className="text-[11px] font-medium text-slate-500">Prices in different currencies aren&apos;t converted: listings are grouped by currency, unpriced ones last.</p>
              ) : null}

              {!result ? (
                <div role="alert" className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-2xs dark:border-border dark:bg-card">
                  <h2 className="mb-1 text-base font-black text-slate-900 dark:text-foreground">The catalogue could not be loaded</h2>
                  <p className="mx-auto max-w-sm text-xs leading-relaxed text-slate-500">This is a temporary problem on our side. Please refresh the page in a moment.</p>
                </div>
              ) : listings.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-2xs dark:border-border dark:bg-card">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-100 bg-emerald-50 text-[#15803d] dark:border-africa-line dark:bg-africa-soft">
                    <SearchX className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <h2 className="mb-1 text-base font-black text-slate-900 dark:text-foreground">
                    {query.q
                      ? hasNarrowingFilters(query)
                        ? `No “${query.q}” products match these filters`
                        : `No products found for “${query.q}”`
                      : "No African products match these filters"}
                  </h2>
                  <p className="mx-auto mb-5 max-w-sm text-xs leading-relaxed text-slate-500">
                    {query.q
                      ? "Check the spelling, try a more general word (for example “coffee” instead of a grade), or remove a filter."
                      : "Remove a filter, or post a request so suppliers can come to you."}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {/* A search narrowed by filters may still match elsewhere: offer the same words without the filters. */}
                    {query.q && hasNarrowingFilters(query) ? (
                      <Link href={buildAfricaCatalogHref({ ...EMPTY_FILTERS, q: query.q }, { page: 1 })} className="rounded-xl bg-[#15803d] px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#166534]">
                        Search all products for “{query.q}”
                      </Link>
                    ) : null}
                    <Link
                      href="/marketplace/africa/products"
                      className={
                        query.q && hasNarrowingFilters(query)
                          ? "rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
                          : "rounded-xl bg-[#15803d] px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#166534]"
                      }
                    >
                      Clear all filters
                    </Link>
                    <Link href="/demands/new" className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground">
                      Post a buyer RFQ
                    </Link>
                  </div>
                  <nav aria-label="Browse a category instead" className="mx-auto mt-6 max-w-lg border-t border-slate-100 pt-5 dark:border-border">
                    <p className="mb-2.5 text-[11px] font-black uppercase tracking-wider text-slate-400">Or browse a category</p>
                    <ul className="flex flex-wrap justify-center gap-1.5">
                      {QUICK_CHIPS.map((key) => {
                        const category = getAfricaCategory(key);
                        if (!category) return null;
                        return (
                          <li key={key}>
                            <Link
                              href={buildAfricaCatalogHref(EMPTY_FILTERS, { category: category.key, page: 1 })}
                              className="inline-flex rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:border-emerald-200 hover:bg-emerald-50 hover:text-[#15803d] dark:border-border dark:bg-card dark:text-muted-foreground"
                            >
                              {category.shortLabel ?? category.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </nav>
                </div>
              ) : (
                <LoadMoreListings
                  key={apiQuery}
                  initialListings={listings}
                  totalCount={result.totalCount}
                  pageSize={AFRICA_CATALOG_PAGE_SIZE}
                  loadedGroups={loadedGroups}
                  maxGroups={AFRICA_CATALOG_MAX_PAGE}
                  apiQuery={apiQuery}
                  nextHref={nextHref}
                  view={view}
                />
              )}

              <RecentlyViewed className="pt-6" />
            </section>
          </div>
        </div>
      </div>
      <CompareTray />
      <MarketplaceFooter />
    </>
  );
}
