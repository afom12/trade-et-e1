import type { LucideIcon } from "lucide-react";
import {
  Car,
  Smartphone,
  Building2,
  Sofa,
  Shirt,
  Sprout,
  Sparkles,
  HeartPulse,
  Baby,
  Dumbbell,
  Briefcase,
  Refrigerator,
  Settings,
  FlaskConical,
  Wheat,
  Cpu,
  Package,
  Zap,
  Truck,
  Gem,
  Coffee,
} from "lucide-react";
import { GLOBAL_TOP_CATEGORIES, globalCategoryHref } from "@/features/marketplaces/data/global-categories";

export type MarketplaceKey = "local" | "local_b2b" | "b2b" | "africa" | "global";

export interface MarketplaceCategory {
  /** Matches the real `category` field on that marketplace's product data (or search term for Global). */
  id: string;
  label: string;
  icon: LucideIcon;
}

/**
 * Local Marketplace — classifieds & artisan goods.
 * The first six ids match the real filter used on /marketplace/local/products.
 */
export const LOCAL_MARKETPLACE_CATEGORIES: MarketplaceCategory[] = [
  { id: "Vehicles", label: "Vehicles & Cars", icon: Car },
  { id: "Electronics", label: "Electronics & Phones", icon: Smartphone },
  { id: "Real Estate", label: "Real Estate & Housing", icon: Building2 },
  { id: "Furniture & Decor", label: "Furniture & Home Decor", icon: Sofa },
  { id: "Fashion & Apparel", label: "Fashion & Apparel", icon: Shirt },
  { id: "Agriculture & Food", label: "Agriculture & Food", icon: Sprout },
  { id: "Beauty & Personal Care", label: "Beauty & Personal Care", icon: Sparkles },
  { id: "Health & Wellness", label: "Health & Wellness", icon: HeartPulse },
  { id: "Baby & Kids", label: "Baby, Kids & Toys", icon: Baby },
  { id: "Sports & Outdoors", label: "Sports & Outdoors", icon: Dumbbell },
  { id: "Jobs & Services", label: "Jobs & Services", icon: Briefcase },
  { id: "Home Appliances", label: "Home Appliances", icon: Refrigerator },
];

/**
 * B2B Wholesale Marketplace.
 * Category IDs match the filters supported by /marketplace/b2b/products and the B2B catalog.
 */
export const B2B_MARKETPLACE_CATEGORIES: MarketplaceCategory[] = [
  { id: "Coffee", label: "Specialty Coffee & Beans", icon: Coffee },
  { id: "Oilseeds (Sesame, Niger, Linseed)", label: "Oilseeds & Sesame", icon: Sprout },
  { id: "Pulses & Legumes", label: "Pulses & Beans", icon: Wheat },
  { id: "Spices (Turmeric, Ginger, Cardamom)", label: "Spices & Herbs", icon: Sparkles },
  { id: "Cereals & Grains", label: "Cereals & Grains", icon: Wheat },
  { id: "Flowers & Horticulture", label: "Flowers & Fresh Produce", icon: Sprout },
  { id: "Leather & Hides", label: "Leather, Hides & Shoes", icon: Briefcase },
  { id: "Textiles & Garments", label: "Textiles & Garments", icon: Shirt },
  { id: "Minerals & Mining", label: "Minerals & Mining", icon: Gem },
  { id: "Machinery & Equipment", label: "Machinery & Equipment", icon: Settings },
  { id: "Food & Beverages", label: "Food & Beverages", icon: Package },
  { id: "Chemicals & Plastics", label: "Chemicals & Plastics", icon: FlaskConical },
  { id: "Construction Materials", label: "Construction & Building", icon: Building2 },
  { id: "Energy & Power", label: "Energy & Power", icon: Zap },
];

/**
 * Local B2B Wholesale Marketplace — domestic Ethiopian factory & farm wholesale.
 */
export const LOCAL_B2B_MARKETPLACE_CATEGORIES: MarketplaceCategory[] = [
  { id: "Agriculture & Food", label: "Agriculture & Produce", icon: Wheat },
  { id: "Construction & Building", label: "Construction & Materials", icon: Building2 },
  { id: "Machinery & Equipment", label: "Machinery & Tools", icon: Settings },
  { id: "Textile & Apparel", label: "Textiles & Garments", icon: Shirt },
  { id: "Chemicals & Materials", label: "Chemicals & Resins", icon: FlaskConical },
  { id: "Packaging & Printing", label: "Packaging & Printing", icon: Package },
  { id: "Automotive & Transport", label: "Auto Parts & Transport", icon: Truck },
  { id: "Electronics & Technology", label: "Electronics & Electrical", icon: Cpu },
];

/**
 * Africa Marketplace.
 * The first five ids match the real filter used on /marketplace/africa.
 */
export const AFRICA_MARKETPLACE_CATEGORIES: MarketplaceCategory[] = [
  { id: "Agriculture", label: "Agriculture & Agro", icon: Sprout },
  { id: "Machinery", label: "Machinery & Equipment", icon: Settings },
  { id: "Textile", label: "Textile & Apparel", icon: Shirt },
  { id: "Building", label: "Building & Construction", icon: Building2 },
  { id: "Minerals", label: "Minerals & Metals", icon: Gem },
  { id: "Electronics", label: "Electronics & Technology", icon: Cpu },
  { id: "Energy", label: "Energy & Power", icon: Zap },
  { id: "Automotive", label: "Automotive & Parts", icon: Car },
  { id: "Beauty", label: "Beauty & Personal Care", icon: Sparkles },
  { id: "Food", label: "Food & Beverages", icon: Coffee },
];

/** Global Marketplace reuses the shared Top Categories list (kept in sync with the nav dropdown). */
export const GLOBAL_MARKETPLACE_CATEGORIES: MarketplaceCategory[] = GLOBAL_TOP_CATEGORIES.map((cat) => ({
  id: cat.searchTerm,
  label: cat.label,
  icon: cat.icon,
}));

export function getMarketplaceCategories(key: MarketplaceKey): MarketplaceCategory[] {
  switch (key) {
    case "local":
      return LOCAL_MARKETPLACE_CATEGORIES;
    case "local_b2b":
      return LOCAL_B2B_MARKETPLACE_CATEGORIES;
    case "b2b":
      return B2B_MARKETPLACE_CATEGORIES;
    case "africa":
      return AFRICA_MARKETPLACE_CATEGORIES;
    case "global":
      return GLOBAL_MARKETPLACE_CATEGORIES;
  }
}

export function getCategoryHref(key: MarketplaceKey, categoryId: string): string {
  switch (key) {
    case "local":
      return `/marketplace/local/products?category=${encodeURIComponent(categoryId)}`;
    case "local_b2b":
      return `/marketplace/local/wholesale/products?category=${encodeURIComponent(categoryId)}`;
    case "b2b":
      return `/marketplace/b2b/products?category=${encodeURIComponent(categoryId)}`;
    case "africa":
      return `/marketplace/africa/products?category=${encodeURIComponent(categoryId)}`;
    case "global":
      return globalCategoryHref(categoryId);
  }
}

export const MARKETPLACE_META: Record<
  MarketplaceKey,
  { label: string; rootHref: string; allHref: string; accent: string; description: string; badge: string }
> = {
  b2b: {
    label: "Intl B2B Marketplace",
    rootHref: "/marketplace/b2b/products",
    allHref: "/marketplace/b2b/products",
    accent: "#0d9488",
    description: "Verified Ethiopian Exporters & Wholesale Bulk Commodities",
    badge: "Export Wholesale",
  },
  local_b2b: {
    label: "Local B2B Wholesale",
    rootHref: "/marketplace/local/wholesale/products",
    allHref: "/marketplace/local/wholesale/products",
    accent: "#0284c7",
    description: "Domestic Factory Direct & Farm Bulk Wholesale",
    badge: "Domestic Bulk",
  },
  local: {
    label: "Local Market",
    rootHref: "/marketplace/local/products",
    allHref: "/marketplace/local/products",
    accent: "#0e622e",
    description: "Classifieds, Electronics, Vehicles & Retail Deals",
    badge: "Retail & Classifieds",
  },
  africa: {
    label: "African Market",
    rootHref: "/marketplace/africa/products",
    allHref: "/marketplace/africa/products",
    accent: "#15803d",
    description: "Cross-Border African Trade & Regional Commerce",
    badge: "AfCFTA Trade",
  },
  global: {
    label: "Global Market",
    rootHref: "/global/products",
    allHref: "/global/products",
    accent: "#ea580c",
    description: "Worldwide Import & Export Trade Network",
    badge: "Worldwide",
  },
};
