/**
 * One category vocabulary for both Africa Trade listing sources.
 *
 * Catalogue rows (`AfricaProduct.category`) store free text such as
 * "Agriculture" or "Machinery"; seller posts (`B2bProduct.categoryId`) use the
 * shared `B2B_CATEGORIES` ids. Both are mapped onto the keys below so search,
 * filters and the UI speak one language. Unknown values fall into "other"
 * rather than being guessed into a specific sector.
 */

export interface AfricaCategory {
  key: string;
  label: string;
  /** Shorter label for narrow places (filter list); defaults to `label`. */
  shortLabel?: string;
  /** Lower-case free-text values used by catalogue rows for this category. */
  aliases: readonly string[];
  /** `B2B_CATEGORIES` ids (lib/listing-options.ts) that belong here. */
  b2bCategoryIds: readonly number[];
}

export const AFRICA_TRADE_CATEGORIES: readonly AfricaCategory[] = [
  // Order follows the original Africa catalogue sidebar.
  {
    key: "agriculture",
    label: "Agriculture & Agro-commodities",
    shortLabel: "Agriculture & Agro",
    aliases: ["agriculture", "agro", "agriculture & agro", "agricultural commodities", "coffee", "cocoa", "tea", "oilseeds", "pulses", "spices", "cereals", "grains"],
    b2bCategoryIds: [1, 2, 3, 4, 5, 8],
  },
  {
    key: "machinery",
    label: "Machinery & Equipment",
    aliases: ["machinery", "machinery & equipment", "equipment"],
    b2bCategoryIds: [10],
  },
  {
    key: "textiles",
    label: "Textiles & Apparel",
    shortLabel: "Textile & Apparel",
    aliases: ["textile", "textiles", "textile & apparel", "apparel", "garments", "textiles & garments"],
    b2bCategoryIds: [7],
  },
  {
    key: "construction",
    label: "Building & Construction",
    aliases: ["building", "construction", "building & construction", "construction materials"],
    b2bCategoryIds: [13],
  },
  {
    key: "minerals",
    label: "Minerals & Metals",
    aliases: ["minerals", "metals", "minerals & metals", "mining", "minerals & mining"],
    b2bCategoryIds: [9],
  },
  {
    key: "electronics",
    label: "Electronics & Technology",
    aliases: ["electronics", "electronics & technology", "technology", "electrical"],
    b2bCategoryIds: [],
  },
  {
    key: "energy",
    label: "Energy & Power",
    aliases: ["energy", "power", "energy & power", "solar"],
    b2bCategoryIds: [14],
  },
  {
    key: "automotive",
    label: "Automotive & Parts",
    aliases: ["automotive", "automotive & parts", "auto parts", "vehicles", "vehicle parts"],
    b2bCategoryIds: [],
  },
  {
    key: "beauty",
    label: "Beauty & Personal Care",
    aliases: ["beauty", "beauty & personal care", "personal care", "cosmetics"],
    b2bCategoryIds: [],
  },
  {
    key: "food-beverage",
    label: "Food & Beverages",
    aliases: ["food", "food & beverages", "beverages", "food and beverages"],
    b2bCategoryIds: [11],
  },
  {
    key: "leather",
    label: "Leather & Hides",
    aliases: ["leather", "hides", "leather & hides"],
    b2bCategoryIds: [6],
  },
  {
    key: "chemicals",
    label: "Chemicals & Plastics",
    aliases: ["chemicals", "plastics", "chemicals & plastics"],
    b2bCategoryIds: [12],
  },
  {
    key: "other",
    label: "Other",
    aliases: ["other", "general"],
    b2bCategoryIds: [15],
  },
] as const;

const OTHER = AFRICA_TRADE_CATEGORIES.find((category) => category.key === "other")!;

export function getAfricaCategory(key: string | null | undefined): AfricaCategory | null {
  if (!key) return null;
  return AFRICA_TRADE_CATEGORIES.find((category) => category.key === key) ?? null;
}

/** Maps a catalogue row's free-text category onto a known key ("other" when unknown). */
export function categoryFromCatalogText(text: string | null | undefined): AfricaCategory {
  const normalized = (text ?? "").trim().toLowerCase();
  if (!normalized) return OTHER;
  return AFRICA_TRADE_CATEGORIES.find((category) => category.aliases.includes(normalized)) ?? OTHER;
}

/** Maps a seller post's `B2B_CATEGORIES` id onto a known key ("other" when unknown). */
export function categoryFromB2bId(categoryId: number | null | undefined): AfricaCategory {
  if (categoryId == null) return OTHER;
  return AFRICA_TRADE_CATEGORIES.find((category) => category.b2bCategoryIds.includes(categoryId)) ?? OTHER;
}
