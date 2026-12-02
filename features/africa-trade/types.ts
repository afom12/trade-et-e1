/**
 * Africa Trade domain contracts.
 *
 * Africa Trade listings come from two tables:
 *   - `AfricaProduct` — the admin-managed catalogue ("catalog" source);
 *   - `B2bProduct` rows posted for the AFRICA_B2B marketplace by sellers with
 *     a live Africa package ("seller" source).
 *
 * Pages and components only ever see the shapes below, never Prisma rows, so
 * the storage can change without touching the UI. Every optional field means
 * "not stated by the supplier/admin" — the UI hides it instead of inventing a
 * value. Nothing in these contracts is ever filled with a made-up default.
 */

export type AfricaListingSource = "catalog" | "seller";

export type AfricaAvailability = "IN_STOCK" | "MADE_TO_ORDER" | "SEASONAL" | "OUT_OF_STOCK";

/** A single price as written by the supplier. */
export interface AfricaPrice {
  /** Free-text price exactly as entered ("ETB 240 / kg", "Price on request"). */
  display: string;
  /** Amount in minor units (cents), only when it could be read reliably. */
  amountMinor: number | null;
  /** ISO 4217 currency code, only when the supplier/admin stated it. */
  currency: string | null;
  /** Unit the price applies to, when stated. */
  unit: string | null;
}

export interface AfricaPriceTier {
  minQuantity: number;
  maxQuantity: number | null;
  /** Price per unit, in minor units of the listing currency. */
  amountMinor: number;
}

export interface AfricaCertification {
  name: string;
  issuer: string | null;
  /** VERIFIED only when an admin checked it; otherwise supplier-declared. */
  status: "SELF_DECLARED" | "VERIFIED";
}

/** Public, non-sensitive facts about the supplier behind a listing. */
export interface AfricaSupplierSummary {
  companyId: string;
  displayName: string;
  countryCode: string;
  city: string | null;
  /** True only when `Company.status === "VERIFIED"` in the platform's own verification flow. */
  verified: boolean;
  /** Date of the verification decision, when known. */
  verifiedAt: string | null;
  logoUrl: string | null;
  yearEstablished: number | null;
  /** Public company storefront. */
  profileUrl: string;
}

export interface AfricaListingCard {
  id: string;
  source: AfricaListingSource;
  href: string;
  title: string;
  categoryKey: string;
  categoryLabel: string;
  countryCode: string;
  countryName: string;
  image: string | null;
  price: AfricaPrice;
  /** Minimum order as written ("500 kg"), when stated. */
  moq: string | null;
  availability: AfricaAvailability | null;
  /** Supplier, when the listing belongs to a real company account. */
  supplier: AfricaSupplierSummary | null;
  /** Free-text seller label for catalogue rows without a company account. */
  sellerLabel: string | null;
  /**
   * One of the original sample listings (see policy/listing-visibility.ts).
   * Always labelled "Sample listing"; no seller name is shown.
   */
  isSample: boolean;
  createdAt: string;
}

export interface AfricaListingDetail extends AfricaListingCard {
  description: string | null;
  media: string[];
  priceTiers: AfricaPriceTier[];
  leadTimeDays: number | null;
  supplyCapacity: string | null;
  packaging: string | null;
  hsCode: string | null;
  incoterms: string[];
  loadingPort: string | null;
  samplesAvailable: boolean | null;
  certifications: AfricaCertification[];
  /** Grade/quality as written by the seller (seller listings only). */
  quality: string | null;
  /** Payment terms as written by the seller (seller listings only). */
  paymentTerms: string | null;
}

/** How a buyer can reach the party behind a listing — decided on the server. */
export type AfricaContactChannel =
  /** Listing belongs to a supplier account: inquiries land in its inbox. */
  | { kind: "SUPPLIER_INBOX"; supplierName: string }
  /** No supplier account: the TradeEthiopia trade desk handles the inquiry. */
  | { kind: "TRADE_DESK" };

/** Direct supplier contact details, only ever sent to an authorized viewer. */
export interface AfricaDirectContact {
  phone: string | null;
  email: string | null;
  /** `https://wa.me/<digits>` built from a valid phone, or null. */
  whatsappUrl: string | null;
}

export type AfricaSort = "relevance" | "newest" | "price_asc" | "price_desc" | "name";

export interface AfricaCatalogQuery {
  q: string | null;
  category: string | null;
  /** Lower-case ISO alpha-2 code. */
  country: string | null;
  availability: AfricaAvailability | null;
  verifiedOnly: boolean;
  /** Supplier company id (validated format); null = any supplier. */
  supplier?: string | null;
  /** Price filters only apply together with a currency (amounts are never mixed across currencies). */
  currency: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  sort: AfricaSort;
  page: number;
  pageSize: number;
  /** Presentation only (grid or list); never part of the data query or its cache key. */
  view?: "grid" | "list";
}

export interface AfricaCatalogResult {
  listings: AfricaListingCard[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  /** True when the requested page exceeded the browsable window and was clamped. */
  clamped: boolean;
  /** Text search found no exact all-word match, so close matches are shown. */
  fallback?: boolean;
}
