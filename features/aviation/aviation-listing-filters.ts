import type { Prisma } from "@/app/generated/prisma/client";

import {
  AVIATION_CATEGORIES,
  AVIATION_LISTING_DEAL_TYPES,
  getAviationCategory,
  resolveAviationCountryFilter,
  searchAviationCountries,
  type AviationCategorySlug,
} from "./aviation-config";

export type AviationListingFilters = {
  q?: string;
  category?: AviationCategorySlug;
  country?: { label: string; names: string[] };
  deal?: string;
};

type RawSearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Normalises /aviation/listings query params, dropping anything unrecognised. */
export function parseAviationListingFilters(params: RawSearchParams): AviationListingFilters {
  const q = first(params.q)?.trim().slice(0, 100) || undefined;
  const category = getAviationCategory(first(params.category))?.slug;
  const country = resolveAviationCountryFilter(first(params.country)?.slice(0, 100)) ?? undefined;
  const dealParam = first(params.deal);
  const deal = AVIATION_LISTING_DEAL_TYPES.find((type) => type.toLowerCase() === dealParam?.toLowerCase());
  return { q, category, country, deal };
}

/**
 * Expands free text into every way a listing can match it: title, summary,
 * deal type, category name ("parts", "wet lease") and country or its alias
 * ("UAE", "USA", "Turkey").
 */
export function buildAviationSearchConditions(q: string): Prisma.AviationListingWhereInput[] {
  const text = q.trim();
  const needle = text.toLowerCase();
  const insensitive = "insensitive" as const;
  const conditions: Prisma.AviationListingWhereInput[] = [
    { title: { contains: text, mode: insensitive } },
    { summary: { contains: text, mode: insensitive } },
    { country: { contains: text, mode: insensitive } },
    { dealType: { contains: text, mode: insensitive } },
  ];

  if (needle.length >= 3) {
    const categories = AVIATION_CATEGORIES.filter(
      (category) =>
        category.slug.includes(needle) ||
        category.label.toLowerCase().includes(needle) ||
        category.chip.toLowerCase().includes(needle) ||
        needle.includes(category.chip.toLowerCase()),
    ).map((category) => category.slug);
    if (categories.length) conditions.push({ category: { in: categories } });
  }

  const countries = searchAviationCountries(text);
  if (countries.length) conditions.push({ country: { in: countries } });

  return conditions;
}

/** Public listings query: always restricted to APPROVED rows. */
export function buildAviationListingWhere(filters: AviationListingFilters): Prisma.AviationListingWhereInput {
  return {
    status: "APPROVED",
    ...(filters.category ? { category: filters.category } : {}),
    ...(filters.country ? { country: { in: filters.country.names, mode: "insensitive" as const } } : {}),
    ...(filters.deal ? { dealType: filters.deal } : {}),
    ...(filters.q ? { OR: buildAviationSearchConditions(filters.q) } : {}),
  };
}

/** Builds a listings URL that keeps the current filters while changing some. */
export function aviationListingsHref(filters: AviationListingFilters, changes: Partial<Record<"q" | "category" | "country" | "deal", string | undefined>>) {
  const params = new URLSearchParams();
  const merged = {
    q: filters.q,
    category: filters.category,
    country: filters.country?.label,
    deal: filters.deal,
    ...changes,
  };
  for (const [key, value] of Object.entries(merged)) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `/aviation/listings?${query}` : "/aviation/listings";
}
