/**
 * Stand-in photos for listings that have no image yet.
 *
 * Owner decision (2026-11-21): show a representative photo until the real one
 * is uploaded, so the catalogue does not look empty. Rules that keep this honest:
 *   - it is display-only: nothing is written to the database, and the real image
 *     always wins the moment one exists;
 *   - every place that shows one at a readable size labels it "Sample image";
 *   - it is never used in structured data (JSON-LD), Open Graph or the sitemap,
 *     so search engines and link previews never treat it as the product photo.
 *
 * The photo is chosen from the product name first ("Shea butter" → shea butter),
 * then from the category; anything else gets a neutral trade/logistics picture.
 * All files already ship in /public/images. Only neutral photos are used:
 * pictures that print a country of origin or show a brand (the coffee and
 * sesame sacks, the honey jar, the olive oil bottle, the car, the sneakers)
 * are deliberately excluded, because they would contradict the listing.
 */

const KEYWORD_IMAGES: Array<{ words: string[]; src: string }> = [
  { words: ["shea"], src: "/images/shea-butter.png" },
  { words: ["cocoa", "cacao"], src: "/images/cocoa-beans.png" },
  { words: ["cashew"], src: "/images/cashew-nuts.png" },
  { words: ["spice", "spices", "pepper", "chili", "chilli", "ginger", "turmeric"], src: "/images/spices-bundle.png" },
  { words: ["tractor"], src: "/images/tractor-100hp.png" },
  { words: ["pump", "irrigation", "solar"], src: "/images/solar-water-pump.png" },
  { words: ["mill", "milling", "huller", "thresher"], src: "/images/rice-milling-machine.png" },
  { words: ["textile", "fabric", "cotton", "kente", "garment", "apparel"], src: "/images/african-textile.png" },
  { words: ["leather", "hide", "hides", "handbag", "bag", "bags"], src: "/images/leather-bag.png" },
  { words: ["basket", "baskets", "handicraft", "craft"], src: "/images/handwoven-basket.png" },
  { words: ["laptop", "computer", "computers"], src: "/images/laptop.png" },
  { words: ["phone", "phones", "smartphone", "smartphones", "mobile"], src: "/images/iphone.png" },
  { words: ["sofa", "furniture", "chair", "table"], src: "/images/sofa.png" },
];

const CATEGORY_IMAGES: Record<string, string> = {
  agriculture: "/images/cocoa-beans.png",
  machinery: "/images/tractor-100hp.png",
  textiles: "/images/african-textile.png",
  electronics: "/images/laptop.png",
  energy: "/images/solar-water-pump.png",
  beauty: "/images/shea-butter.png",
  "food-beverage": "/images/spices-bundle.png",
  leather: "/images/leather-bag.png",
};

/** Neutral picture for categories without a representative product photo. */
const GENERIC_IMAGE = "/images/b2b-logistics.png";

function words(title: string): string[] {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z]+/)
    .filter(Boolean);
}

/** The stand-in photo for a listing with no image of its own. */
export function sampleImageFor(title: string, categoryKey: string | null | undefined): string {
  const titleWords = new Set(words(title));
  for (const rule of KEYWORD_IMAGES) {
    if (rule.words.some((word) => titleWords.has(word))) return rule.src;
  }
  return (categoryKey && CATEGORY_IMAGES[categoryKey]) || GENERIC_IMAGE;
}

export const SAMPLE_IMAGE_LABEL = "Sample image";
