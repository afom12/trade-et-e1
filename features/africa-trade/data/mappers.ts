import { getMarketplaceProductUrl } from "@/lib/marketplace-product-url";
import { getAppwritePreviewUrl } from "@/lib/image-delivery";
import { buildProductGallery } from "@/lib/product-gallery";
import { AFRICA_TRADE_CURRENCIES, isSupportedCurrency, toMinorUnits } from "../lib/money";
import { categoryFromB2bId, categoryFromCatalogText } from "./categories";
import { countryName, resolveAfricanCountryCode } from "./countries";
import { isDemoLegacyId } from "../policy/listing-visibility";
import type {
  AfricaAvailability,
  AfricaCertification,
  AfricaListingCard,
  AfricaListingDetail,
  AfricaPrice,
  AfricaPriceTier,
  AfricaSupplierSummary,
} from "../types";

/**
 * Pure mapping from database rows to Africa Trade contracts. No Prisma
 * import, no I/O — so every rule here is unit-tested directly.
 */

const CURRENCY_WORD = new RegExp(`\\b(${AFRICA_TRADE_CURRENCIES.join("|")})\\b`, "i");

/**
 * The ISO currency code a supplier wrote in a free-text price ("2.45 USD",
 * "ETB 240 / kg"), or null. Symbols like "$" are ambiguous across countries
 * and are deliberately not guessed.
 */
export function detectCurrencyInText(text: string | null | undefined): string | null {
  const match = text ? CURRENCY_WORD.exec(text) : null;
  return match ? match[1].toUpperCase() : null;
}

/** "ETB 240 / kg" → "kg"; "$4,250 / Metric Ton" → "Metric Ton"; null when no "/ unit". */
export function detectUnitInText(text: string | null | undefined): string | null {
  const match = text ? /\/\s*([A-Za-z][A-Za-z .]{0,38})\s*$/.exec(text) : null;
  return match ? match[1].trim() : null;
}

export function buildPrice(input: {
  text: string | null | undefined;
  amount: unknown;
  /** Explicit currency column, when the source has one that people actually set. */
  currency?: string | null;
  unit?: string | null;
}): AfricaPrice {
  const display = (input.text ?? "").trim();
  const explicit = input.currency && isSupportedCurrency(input.currency) ? input.currency.toUpperCase() : null;
  const currency = explicit ?? detectCurrencyInText(display);
  const amountMinor = toMinorUnits(input.amount);
  return {
    display,
    // An amount without a currency cannot be shown or compared as money.
    amountMinor: currency ? amountMinor : null,
    currency: amountMinor != null ? currency : null,
    unit: input.unit?.trim() || detectUnitInText(display),
  };
}

const AVAILABILITY: readonly AfricaAvailability[] = ["IN_STOCK", "MADE_TO_ORDER", "SEASONAL", "OUT_OF_STOCK"];
function toAvailability(value: unknown): AfricaAvailability | null {
  return AVAILABILITY.includes(value as AfricaAvailability) ? (value as AfricaAvailability) : null;
}

/** Validates stored tier JSON; malformed entries are dropped, never repaired by guessing. */
export function parsePriceTiers(value: unknown): AfricaPriceTier[] {
  if (!Array.isArray(value)) return [];
  const tiers: AfricaPriceTier[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const minQuantity = Number(record.minQuantity);
    const maxQuantity = record.maxQuantity == null ? null : Number(record.maxQuantity);
    const amountMinor = toMinorUnits(record.price);
    if (!Number.isFinite(minQuantity) || minQuantity <= 0 || amountMinor == null) continue;
    if (maxQuantity != null && (!Number.isFinite(maxQuantity) || maxQuantity < minQuantity)) continue;
    tiers.push({ minQuantity, maxQuantity, amountMinor });
  }
  return tiers.sort((a, b) => a.minQuantity - b.minQuantity);
}

export function parseCertifications(value: unknown): AfricaCertification[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry): AfricaCertification[] => {
    if (!entry || typeof entry !== "object") return [];
    const record = entry as Record<string, unknown>;
    const name = typeof record.name === "string" ? record.name.trim() : "";
    if (!name) return [];
    return [
      {
        name: name.slice(0, 120),
        issuer: typeof record.issuer === "string" && record.issuer.trim() ? record.issuer.trim().slice(0, 120) : null,
        status: record.status === "VERIFIED" ? "VERIFIED" : "SELF_DECLARED",
      },
    ];
  });
}

/**
 * Only https URLs and site-relative paths are rendered. next/image throws on
 * other schemes (http:, data:, javascript:), so anything else becomes "no image".
 */
export function safeImageUrl(value: string | null | undefined): string | null {
  const url = value?.trim();
  if (!url) return null;
  if (/^https:\/\/[^\s]+$/i.test(url) || /^\/[^\s/][^\s]*$/.test(url)) return url;
  return null;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

// ─── Supplier ────────────────────────────────────────────────────────────

export interface SupplierRow {
  id: string;
  displayName: string;
  countryCode: string;
  city: string | null;
  status: string;
  logoUrl: string | null;
  yearEstablished: number | null;
  /** `CompanyVerification.reviewedAt` — when an admin approved the company. */
  verification?: { reviewedAt: Date | null } | null;
}

export function toSupplierSummary(row: SupplierRow | null | undefined): AfricaSupplierSummary | null {
  if (!row) return null;
  const verified = row.status === "VERIFIED";
  const verifiedAt = verified ? (row.verification?.reviewedAt ?? null) : null;
  return {
    companyId: row.id,
    displayName: row.displayName,
    countryCode: (row.countryCode || "").toLowerCase(),
    city: row.city,
    verified,
    verifiedAt: verifiedAt ? verifiedAt.toISOString() : null,
    logoUrl: row.logoUrl,
    yearEstablished: row.yearEstablished,
    profileUrl: `/company/${encodeURIComponent(row.id)}`,
  };
}

// ─── Admin catalogue rows (AfricaProduct) ──────────────────────────────────

export interface CatalogRow {
  id: string;
  legacyId: string | null;
  title: string;
  price: string;
  priceAmount: unknown;
  currency: string | null;
  priceUnit: string | null;
  category: string;
  country: string;
  countryCode: string;
  image: string;
  seller: string;
  moq: string | null;
  availability: string | null;
  createdAt: Date;
  company: SupplierRow | null;
}

export interface CatalogDetailRow extends CatalogRow {
  description: string | null;
  images: unknown;
  priceTiers: unknown;
  leadTimeDays: number | null;
  supplyCapacity: string | null;
  packaging: string | null;
  hsCode: string | null;
  incoterms: string[];
  loadingPort: string | null;
  samplesAvailable: boolean | null;
  certifications: unknown;
}

function catalogCountry(row: { country: string; countryCode: string }) {
  const code = resolveAfricanCountryCode(row.countryCode) ?? resolveAfricanCountryCode(row.country) ?? row.countryCode.toLowerCase();
  return { countryCode: code, countryName: countryName(code) || row.country };
}

export function catalogRowToCard(row: CatalogRow, imageWidth = 640): AfricaListingCard {
  const category = categoryFromCatalogText(row.category);
  const supplier = toSupplierSummary(row.company);
  // An original sample row stops being a sample once an admin links a real
  // supplier company to it.
  const isSample = isDemoLegacyId(row.legacyId) && !supplier;
  return {
    id: row.id,
    source: "catalog",
    href: getMarketplaceProductUrl("africa", row.id),
    title: row.title,
    categoryKey: category.key,
    categoryLabel: category.label,
    ...catalogCountry(row),
    image: safeImageUrl(row.image) ? getAppwritePreviewUrl(safeImageUrl(row.image), imageWidth) : null,
    price: buildPrice({ text: row.price, amount: row.priceAmount, currency: row.currency, unit: row.priceUnit }),
    moq: row.moq?.trim() || null,
    availability: toAvailability(row.availability),
    supplier,
    // The free-text seller label is shown only when no company is linked, and
    // the UI labels it as "listed by" — never as a verified supplier. Sample
    // rows name real-sounding companies that never supplied them, so their
    // label is never shown.
    sellerLabel: supplier || isSample ? null : row.seller?.trim() || null,
    isSample,
    createdAt: row.createdAt.toISOString(),
  };
}

export function catalogRowToDetail(row: CatalogDetailRow): AfricaListingDetail {
  const card = catalogRowToCard(row, 1024);
  const media = buildProductGallery(row.image, stringArray(row.images)).map((src) => safeImageUrl(src))
    .filter((src): src is string => Boolean(src))
    .map((src) => getAppwritePreviewUrl(src, 1200, 82));
  return {
    ...card,
    description: row.description?.trim() || null,
    media,
    priceTiers: card.price.currency ? parsePriceTiers(row.priceTiers) : [],
    leadTimeDays: row.leadTimeDays != null && row.leadTimeDays > 0 ? row.leadTimeDays : null,
    supplyCapacity: row.supplyCapacity?.trim() || null,
    packaging: row.packaging?.trim() || null,
    hsCode: row.hsCode?.trim() || null,
    incoterms: row.incoterms ?? [],
    loadingPort: row.loadingPort?.trim() || null,
    samplesAvailable: row.samplesAvailable,
    certifications: parseCertifications(row.certifications),
    quality: null,
    paymentTerms: null,
  };
}

// ─── Seller posts (B2bProduct) ─────────────────────────────────────────────

export interface SellerRow {
  id: string;
  productName: string;
  price: string | null;
  priceAmount: unknown;
  categoryId: number | null;
  quantity: string | null;
  image: string | null;
  createdAt: Date;
  company: SupplierRow | null;
}

export interface SellerDetailRow extends SellerRow {
  description: string | null;
  quality: string | null;
  images: unknown;
  paymentTerm: string | null;
  destination: string | null;
}

function sellerCountry(row: SellerRow) {
  const code = (row.company?.countryCode || "").toLowerCase();
  return { countryCode: code, countryName: countryName(code) };
}

export function sellerRowToCard(row: SellerRow, imageWidth = 640): AfricaListingCard {
  const category = categoryFromB2bId(row.categoryId);
  return {
    id: row.id,
    source: "seller",
    href: getMarketplaceProductUrl("africa", row.id),
    title: row.productName,
    categoryKey: category.key,
    categoryLabel: category.label,
    ...sellerCountry(row),
    image: safeImageUrl(row.image) ? getAppwritePreviewUrl(safeImageUrl(row.image), imageWidth) : null,
    // B2bProduct.currency is a column default ("ETB") the post wizard never
    // sets; the seller's currency is the code written in the price text.
    price: buildPrice({ text: row.price, amount: row.priceAmount }),
    moq: row.quantity?.trim() || null,
    availability: null,
    supplier: toSupplierSummary(row.company),
    sellerLabel: null,
    isSample: false,
    createdAt: row.createdAt.toISOString(),
  };
}

export function sellerRowToDetail(row: SellerDetailRow): AfricaListingDetail {
  const card = sellerRowToCard(row, 1024);
  const media = buildProductGallery(row.image, stringArray(row.images)).map((src) => safeImageUrl(src))
    .filter((src): src is string => Boolean(src))
    .map((src) => getAppwritePreviewUrl(src, 1200, 82));
  return {
    ...card,
    description: row.description?.trim() || null,
    media,
    priceTiers: [],
    leadTimeDays: null,
    supplyCapacity: null,
    packaging: null,
    hsCode: null,
    incoterms: [],
    // B2bProduct.destination is the seller's port/city field.
    loadingPort: row.destination?.trim() || null,
    samplesAvailable: null,
    certifications: [],
    quality: row.quality?.trim() || null,
    paymentTerms: row.paymentTerm?.trim() || null,
  };
}

// ─── Merging both sources ─────────────────────────────────────────────────

export type MergeSort = "relevance" | "newest" | "price_asc" | "price_desc" | "name";

/**
 * Orders cards from both sources.
 *  - relevance: seller posts (paid Africa packages) first, then newest — the
 *    long-standing business rule of the Africa page.
 *  - newest: by creation time across both sources.
 *  - price: listings with a comparable price first, grouped by currency (amounts
 *    in different currencies are never compared), then those without a price.
 * Ties break on id so pagination is stable.
 */
export function compareListings(sort: MergeSort) {
  return (a: AfricaListingCard, b: AfricaListingCard): number => {
    if (sort === "relevance" && a.source !== b.source) return a.source === "seller" ? -1 : 1;
    if (sort === "name") {
      const byName = a.title.localeCompare(b.title, "en", { sensitivity: "base" });
      if (byName !== 0) return byName;
    }
    if (sort === "price_asc" || sort === "price_desc") {
      const aKnown = a.price.amountMinor != null;
      const bKnown = b.price.amountMinor != null;
      if (aKnown !== bKnown) return aKnown ? -1 : 1;
      if (aKnown && bKnown) {
        if (a.price.currency !== b.price.currency) return (a.price.currency ?? "").localeCompare(b.price.currency ?? "");
        const diff = (a.price.amountMinor ?? 0) - (b.price.amountMinor ?? 0);
        if (diff !== 0) return sort === "price_asc" ? diff : -diff;
      }
    }
    const time = b.createdAt.localeCompare(a.createdAt);
    return time !== 0 ? time : b.id.localeCompare(a.id);
  };
}
