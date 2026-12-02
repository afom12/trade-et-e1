import Link from "next/link";
import { BadgeCheck, ChevronDown, LayoutGrid, SlidersHorizontal } from "lucide-react";
import { AFRICA_TRADE_CATEGORIES } from "../data/categories";
import { ALL_AFRICAN_COUNTRIES } from "../data/countries";
import { buildAfricaCatalogHref } from "../lib/catalog-query";
import { AFRICA_TRADE_CURRENCIES } from "../lib/money";
import type { AfricaAvailability, AfricaCatalogQuery } from "../types";
import { AVAILABILITY_LABELS } from "./labels";
import { CountryFilterList } from "./country-filter-list";
import { FilterSheet } from "./filter-sheet";
import { CATEGORY_ICONS } from "./ui";

/**
 * Catalogue filter panel (original Africa catalogue design, refined):
 *  - Product Category list (one click);
 *  - Country of Origin as a compact searchable picker (not 54 open rows);
 *  - Availability as one-tap chips and a Verified-suppliers toggle, both
 *    applied instantly;
 *  - Price (currency + range) in a collapsible section, applied with a button.
 * Every control is a link or GET form, so filters work without JavaScript and
 * the URL always describes the result.
 */

const inputClass =
  "h-8 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 transition focus:border-[#15803d] focus:bg-white focus:outline-none dark:border-border dark:bg-muted dark:text-foreground";

const sectionTitle = "mb-2 block text-[10px] font-black uppercase tracking-wider text-slate-400";

function CategoryList({ query }: { query: AfricaCatalogQuery }) {
  const item = (active: boolean) =>
    `flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-bold transition ${
      active
        ? "border-emerald-200 bg-emerald-50 font-black text-[#15803d] dark:border-africa-line dark:bg-africa-soft dark:text-africa-ink"
        : "border-transparent text-slate-600 hover:bg-slate-50 dark:text-muted-foreground dark:hover:bg-muted"
    }`;
  return (
    <div>
      <p className={sectionTitle}>Product Category</p>
      <ul className="space-y-0.5">
        <li>
          <Link href={buildAfricaCatalogHref(query, { category: null })} aria-current={!query.category ? "true" : undefined} className={item(!query.category)}>
            <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">All Categories</span>
          </Link>
        </li>
        {AFRICA_TRADE_CATEGORIES.map((category) => {
          const active = query.category === category.key;
          const Icon = CATEGORY_ICONS[category.key];
          return (
            <li key={category.key}>
              <Link href={buildAfricaCatalogHref(query, { category: category.key })} aria-current={active ? "true" : undefined} className={item(active)}>
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{category.shortLabel ?? category.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function AvailabilityChips({ query }: { query: AfricaCatalogQuery }) {
  const options: Array<[AfricaAvailability | null, string]> = [[null, "Any"], ...(Object.entries(AVAILABILITY_LABELS) as Array<[AfricaAvailability, string]>)];
  return (
    <div>
      <p className={sectionTitle}>Availability</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([value, label]) => {
          const active = (query.availability ?? null) === value;
          return (
            <Link
              key={label}
              href={buildAfricaCatalogHref(query, { availability: value })}
              aria-current={active ? "true" : undefined}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                active
                  ? "border-[#15803d] bg-[#15803d] text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-[#15803d] dark:border-border dark:bg-card dark:text-muted-foreground"
              }`}
            >
              {label}
            </Link>
          );
        })}
      </div>
      {query.availability ? <p className="mt-1.5 text-[10px] text-slate-400">Listings that don&apos;t state availability are hidden.</p> : null}
    </div>
  );
}

function VerifiedToggle({ query }: { query: AfricaCatalogQuery }) {
  const on = query.verifiedOnly;
  return (
    <Link
      href={buildAfricaCatalogHref(query, { verifiedOnly: !on })}
      role="switch"
      aria-checked={on}
      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-bold text-slate-700 transition hover:border-emerald-300 dark:border-border dark:text-foreground"
    >
      <span className="flex items-center gap-1.5">
        <BadgeCheck className="h-3.5 w-3.5 text-[#15803d]" aria-hidden="true" /> Verified suppliers only
      </span>
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition ${on ? "bg-[#15803d]" : "bg-slate-200 dark:bg-muted"}`} aria-hidden="true">
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </Link>
  );
}

function PriceFilter({ query, idPrefix }: { query: AfricaCatalogQuery; idPrefix: string }) {
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <details open={Boolean(query.currency)} className="group/price">
      <summary className="flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Price</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400 transition-transform group-open/price:rotate-180" aria-hidden="true" />
      </summary>
      <form action="/marketplace/africa/products" method="get" aria-label="Price filter" className="mt-2 space-y-1.5">
        {query.q ? <input type="hidden" name="q" value={query.q} /> : null}
        {query.category ? <input type="hidden" name="category" value={query.category} /> : null}
        {query.country ? <input type="hidden" name="country" value={query.country} /> : null}
        {query.availability ? <input type="hidden" name="availability" value={query.availability.toLowerCase()} /> : null}
        {query.verifiedOnly ? <input type="hidden" name="verified" value="1" /> : null}
        {query.supplier ? <input type="hidden" name="supplier" value={query.supplier} /> : null}
        {query.sort !== "relevance" ? <input type="hidden" name="sort" value={query.sort} /> : null}
        {query.view === "list" ? <input type="hidden" name="view" value="list" /> : null}
        <label htmlFor={id("currency")} className="sr-only">Currency</label>
        <select id={id("currency")} name="currency" defaultValue={query.currency ?? ""} className={inputClass}>
          <option value="">Choose a currency…</option>
          {AFRICA_TRADE_CURRENCIES.map((code) => (
            <option key={code} value={code}>{code}</option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-1.5">
          <label htmlFor={id("minPrice")} className="sr-only">Minimum price</label>
          <input id={id("minPrice")} name="minPrice" inputMode="decimal" placeholder="Min" defaultValue={query.minPrice != null ? String(query.minPrice / 100) : ""} className={inputClass} />
          <label htmlFor={id("maxPrice")} className="sr-only">Maximum price</label>
          <input id={id("maxPrice")} name="maxPrice" inputMode="decimal" placeholder="Max" defaultValue={query.maxPrice != null ? String(query.maxPrice / 100) : ""} className={inputClass} />
        </div>
        <p className="text-[10px] text-slate-400">Prices are compared within one currency and never converted.</p>
        <button type="submit" className="w-full rounded-lg bg-[#15803d] py-2 text-xs font-black text-white shadow-2xs transition hover:bg-[#166534]">
          Apply price
        </button>
      </form>
    </details>
  );
}

function PanelBody({ query, idPrefix }: { query: AfricaCatalogQuery; idPrefix: string }) {
  return (
    <div className="space-y-4">
      <CategoryList query={query} />
      <div className="border-t border-slate-100 pt-4 dark:border-border">
        <CountryFilterList
          idPrefix={idPrefix}
          selected={query.country}
          allHref={buildAfricaCatalogHref(query, { country: null })}
          countries={ALL_AFRICAN_COUNTRIES.map((country) => ({
            code: country.code,
            name: country.name,
            href: buildAfricaCatalogHref(query, { country: country.code }),
          }))}
        />
      </div>
      <div className="space-y-4 border-t border-slate-100 pt-4 dark:border-border">
        <AvailabilityChips query={query} />
        <VerifiedToggle query={query} />
        <PriceFilter query={query} idPrefix={idPrefix} />
      </div>
    </div>
  );
}

/** Desktop sidebar (sticky, as in the original). */
export function CatalogSidebar({ query }: { query: AfricaCatalogQuery }) {
  return (
    <aside aria-label="Filters" className="sticky top-[120px] hidden max-h-[calc(100vh-140px)] self-start overflow-y-auto pb-4 pr-1 [scrollbar-width:none] lg:block">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-border dark:bg-card">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-border">
          <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-900 dark:text-foreground">
            <SlidersHorizontal className="h-4 w-4 text-[#15803d]" aria-hidden="true" />
            Filter Catalog
          </span>
          <Link href="/marketplace/africa/products" className="text-[11px] font-bold text-slate-400 transition hover:text-[#15803d]">
            Reset All
          </Link>
        </div>
        <PanelBody query={query} idPrefix="desktop" />
      </div>
    </aside>
  );
}

/** Mobile: a dedicated bottom sheet with the same filters and a live result count. */
export function CatalogMobileFilters({ query, activeCount, resultCount }: { query: AfricaCatalogQuery; activeCount: number; resultCount: number | null }) {
  return (
    <FilterSheet activeCount={activeCount} resultCount={resultCount} resetHref="/marketplace/africa/products">
      <PanelBody query={query} idPrefix="mobile" />
    </FilterSheet>
  );
}
