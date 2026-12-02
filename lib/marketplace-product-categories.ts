export const INTERNATIONAL_B2B_CATEGORY_NAMES = [
  "Agriculture & Food", "Machinery & Equipment", "Chemicals & Materials",
  "Textile & Apparel", "Construction & Building", "Electronics & Technology",
  "Packaging & Printing", "Energy & Power", "Automotive & Transport",
  "Health & Medical Supplies",
] as const;

export const INTERNATIONAL_B2B_LISTING_CATEGORY_NAMES = [
  "Coffee",
  "Oilseeds (Sesame, Niger, Linseed)",
  "Pulses & Legumes",
  "Spices (Turmeric, Ginger, Cardamom)",
  "Cereals & Grains",
  "Leather & Hides",
  "Textiles & Garments",
  "Flowers & Horticulture",
  "Minerals & Mining",
  "Machinery & Equipment",
  "Food & Beverages",
  "Chemicals & Plastics",
  "Construction Materials",
  "Energy & Power",
  "Other",
] as const;

export const LOCAL_B2B_CATEGORY_NAMES = [
  "Agriculture & Food", "Construction & Building", "Machinery & Equipment",
  "Textile & Apparel", "Chemicals & Materials", "Packaging & Printing",
  "Automotive & Transport", "Electronics & Technology",
] as const;

type ProductCategoryInput = {
  productName?: string | null; title?: string | null; description?: string | null;
  quality?: string | null; category?: string | null; categoryId?: number | null;
};

export function resolveInternationalB2BCategory(input: ProductCategoryInput): string {
  const text = `${input.productName ?? input.title ?? ""} ${input.description ?? ""} ${input.quality ?? ""} ${input.category ?? ""}`.toLowerCase();
  if (/medical|health|pharma|medicine|surgical|glove|mask/.test(text)) return "Health & Medical Supplies";
  if (/auto|vehicle|truck|car|tire|transport|engine oil|lubricant/.test(text)) return "Automotive & Transport";
  if (/energy|power|fuel|biofuel|diesel/.test(text)) return "Energy & Power";
  if (/package|packaging|carton|container|label|bottle|printing/.test(text)) return "Packaging & Printing";
  if (/electronic|technology|solar|battery|cable|electrical|computer|phone/.test(text)) return "Electronics & Technology";
  if (/construction|building|cement|marble|granite|steel|rebar|brick|ceramic/.test(text)) return "Construction & Building";
  if (/textile|apparel|garment|cotton|yarn|fabric|leather|hide|shoe|clothing/.test(text)) return "Textile & Apparel";
  if (/chemical|fertilizer|plastic|polymer|resin|frankincense|gum|mineral|mining/.test(text)) return "Chemicals & Materials";
  if (/machin|equipment|mill|tractor|tool|generator|\bengine\b|\bpump\b|factory|elevator|conveyor/.test(text)) return "Machinery & Equipment";
  const fallback: Record<number, string> = { 6: "Textile & Apparel", 7: "Textile & Apparel", 9: "Chemicals & Materials", 10: "Machinery & Equipment", 12: "Chemicals & Materials", 13: "Construction & Building", 14: "Energy & Power" };
  // Historical imports reused numeric ids with different meanings. Trust an id
  // only when the row has no descriptive facts from which to classify it.
  if (!text.trim() && input.categoryId) return fallback[input.categoryId] ?? "Agriculture & Food";
  return "Agriculture & Food";
}

/** Detailed category used by the full International B2B product directory. */
/**
 * The known B2B listing category a visitor asked for, or undefined for "All"
 * and anything unknown. Used to keep cache keys to this fixed list instead of
 * raw URL text (search audit #6).
 */
export function resolveRequestedListingCategory(category: string): string | undefined {
  const wanted = category.trim().toLowerCase();
  return INTERNATIONAL_B2B_LISTING_CATEGORY_NAMES.find((name) => name.toLowerCase() === wanted);
}

export function resolveInternationalB2BListingCategory(input: ProductCategoryInput): string {
  const title = `${input.productName ?? input.title ?? ""}`.toLowerCase();
  const text = `${title} ${input.description ?? ""} ${input.quality ?? ""} ${input.category ?? ""}`.toLowerCase();
  if (/medical|pharma|medicine|surgical/.test(title)) return "Other";
  if (/engine oil|motor oil|lubricant/.test(title)) return "Energy & Power";
  // A product-type word in the title takes priority over the commodity the
  // equipment processes (for example, coffee roasters and flour conveyors).
  if (/machin|equipment|mill|tractor|tool|generator|\bengine\b|\bpump\b|factory|elevator|conveyor|compressor|blower|\bfan\b|crusher|grinder|harvester|thresher|sprayer|dryer|boiler|forklift|excavator|\bloader\b|\bcrane\b|\blathe\b/.test(title)) return "Machinery & Equipment";
  // Some legacy food imports reused category ID 10. Exclude those known food
  // titles, then honor the current admin/posting category for all other rows.
  const legacyCategoryTenFood = /sun\s*flower.*oil|palm oil|avocado oil|mustard oil|cooking oil|injera|enjera/.test(title);
  if (input.categoryId === 10 && !legacyCategoryTenFood) return "Machinery & Equipment";
  if (/coffee|yirgacheffe|sidama|harar|guji|djimma/.test(text)) return "Coffee";
  if (/sesame|oilseed|niger seed|linseed|sunflower|soybean|soya/.test(text)) return "Oilseeds (Sesame, Niger, Linseed)";
  if (/pulse|legume|bean|chickpea|lentil|pea|mung|lupin/.test(text)) return "Pulses & Legumes";
  if (/spice|pepper|ginger|turmeric|cardamom|chili|chilli/.test(text)) return "Spices (Turmeric, Ginger, Cardamom)";
  if (/cereal|grain|wheat|rice|teff|maize|corn|barley|sorghum|millet|flour/.test(text)) return "Cereals & Grains";
  if (/leather|hide|skin|shoe/.test(text)) return "Leather & Hides";
  if (/textile|garment|apparel|fabric|yarn|cotton|clothing/.test(text)) return "Textiles & Garments";
  if (/flower|horticulture|avocado|fruit|vegetable|strawberry|mango|banana/.test(text)) return "Flowers & Horticulture";
  if (/mineral|mining|gold|gemstone|tantalum|ore/.test(text)) return "Minerals & Mining";
  if (/machin|equipment|mill|tractor|tool|generator|\bengine\b|\bpump\b|factory|elevator|conveyor|compressor|blower|\bfan\b|crusher|grinder|harvester|thresher|sprayer|dryer|boiler|forklift|excavator|\bloader\b|\bcrane\b|\blathe\b/.test(text)) return "Machinery & Equipment";
  if (/food|beverage|juice|water|meat|honey|oil|sugar|snack|injera|enjera/.test(text)) return "Food & Beverages";
  if (/chemical|plastic|polymer|resin|frankincense|gum|fertilizer/.test(text)) return "Chemicals & Plastics";
  if (/construction|building|cement|marble|granite|steel|rebar|brick|ceramic/.test(text)) return "Construction Materials";
  if (/energy|power|solar|fuel|biofuel|battery/.test(text)) return "Energy & Power";
  // Use the exact category chosen in the supplier/admin workflow when the
  // product facts do not identify a more specific legacy correction.
  const storedCategory = B2B_CATEGORIES.find((category) => category.id === input.categoryId);
  if (storedCategory) return storedCategory.name;
  return "Other";
}

export function resolveLocalB2BCategory(input: ProductCategoryInput): string {
  const text = `${input.category ?? ""} ${input.productName ?? input.title ?? ""} ${input.description ?? ""}`.toLowerCase();
  if (/vehicle|automotive|car|truck|transport/.test(text)) return "Automotive & Transport";
  if (/electronic|electrical|phone|computer|appliance/.test(text)) return "Electronics & Technology";
  if (/packaging|carton|container|printing/.test(text)) return "Packaging & Printing";
  if (/chemical|plastic|resin|fertilizer/.test(text)) return "Chemicals & Materials";
  if (/textile|garment|apparel|fabric|clothing|handicraft/.test(text)) return "Textile & Apparel";
  if (/machin|equipment|tool|tractor/.test(text)) return "Machinery & Equipment";
  if (/construction|building|cement|steel|material/.test(text)) return "Construction & Building";
  return "Agriculture & Food";
}
import { B2B_CATEGORIES } from "@/lib/listing-options";
