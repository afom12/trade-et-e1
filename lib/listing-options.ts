/**
 * Single source of truth for the option sets a supplier picks from when posting
 * or editing a listing. Shared by the Post Product wizard and the My Listings
 * editor so the two surfaces can't drift apart.
 */

export const B2B_CATEGORIES = [
  { id: 1, name: "Coffee" },
  { id: 2, name: "Oilseeds (Sesame, Niger, Linseed)" },
  { id: 3, name: "Pulses & Legumes" },
  { id: 4, name: "Spices (Turmeric, Ginger, Cardamom)" },
  { id: 5, name: "Cereals & Grains" },
  { id: 6, name: "Leather & Hides" },
  { id: 7, name: "Textiles & Garments" },
  { id: 8, name: "Flowers & Horticulture" },
  { id: 9, name: "Minerals & Mining" },
  { id: 10, name: "Machinery & Equipment" },
  { id: 11, name: "Food & Beverages" },
  { id: 12, name: "Chemicals & Plastics" },
  { id: 13, name: "Construction Materials" },
  { id: 14, name: "Energy & Power" },
  { id: 15, name: "Other" },
] as const;

export const QUALITY_GRADES = [
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Premium",
  "Standard",
  "Organic Certified",
  "Custom",
] as const;

export const PAYMENT_TERMS = [
  "LC (Letter of Credit)",
  "TT (Telegraphic Transfer)",
  "Escrow",
  "CAD (Cash Against Documents)",
  "Negotiable",
] as const;

export const CURRENCIES = ["USD", "ETB", "EUR"] as const;

export const LOCAL_CATEGORIES = [
  "Bulk Grains & Produce",
  "Agriculture & Farming Tools",
  "Textiles & Garments",
  "Construction Materials",
  "Electronics",
  "Handicrafts",
  "Packaging Materials",
  "Vehicles & Machinery",
  "Other",
] as const;

export const LOCAL_UNITS = ["QUINTAL", "CARTON", "PIECE", "SET", "KG"] as const;

export const LOCAL_CONDITIONS = ["Brand New", "Like New", "Refurbished", "Used"] as const;

/** Statuses a listing can be filtered by in My Listings. */
export const LISTING_STATUSES = [
  "DRAFT",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "ARCHIVED",
] as const;

export type ListingStatus = (typeof LISTING_STATUSES)[number];

export function isListingStatus(value: string): value is ListingStatus {
  return (LISTING_STATUSES as readonly string[]).includes(value);
}

/** Listings in these states occupy a slot against the company's package cap. */
export const ACTIVE_LISTING_STATUSES = ["APPROVED", "PENDING"] as const;
