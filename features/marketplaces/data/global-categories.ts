import type { LucideIcon } from "lucide-react";
import { Factory, Cpu, Wheat, Shirt, FlaskConical, HeartPulse, Sofa, Dumbbell, Car, Baby, Watch } from "lucide-react";

export interface GlobalCategory {
  label: string;
  /** Free-text search term sent to the AliExpress catalog search. */
  searchTerm: string;
  icon: LucideIcon;
}

/**
 * Shared "Top Global Categories" list used by both the Global Marketplace
 * navigation dropdown and the Global Marketplace landing page hero card, so
 * the two stay in sync automatically.
 */
export const GLOBAL_TOP_CATEGORIES: GlobalCategory[] = [
  { label: "Industrial Machinery", searchTerm: "industrial machinery", icon: Factory },
  { label: "Electronics & Technology", searchTerm: "electronics", icon: Cpu },
  { label: "Agriculture & Food", searchTerm: "agriculture food", icon: Wheat },
  { label: "Textile & Apparel", searchTerm: "textile apparel", icon: Shirt },
  { label: "Chemicals & Raw Materials", searchTerm: "chemicals raw materials", icon: FlaskConical },
  { label: "Health & Beauty", searchTerm: "health beauty", icon: HeartPulse },
  { label: "Home, Furniture & Decor", searchTerm: "home furniture decor", icon: Sofa },
  { label: "Sports & Outdoors", searchTerm: "sports outdoors", icon: Dumbbell },
  { label: "Automotive & Parts", searchTerm: "automotive parts", icon: Car },
  { label: "Toys & Baby", searchTerm: "toys baby", icon: Baby },
  { label: "Jewelry & Watches", searchTerm: "jewelry watches", icon: Watch },
];

export function globalCategoryHref(term: string): string {
  return `/global/products?q=${encodeURIComponent(term)}`;
}
