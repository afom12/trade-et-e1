"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import {
  Search,
  List,
  ShieldCheck,
  Package,
  ArrowRight,
  X,
  SlidersHorizontal,
  Send,
  MessageSquare,
  Eye,
  Phone,
  ChevronRight,
  Check,
  LayoutGrid,
  ChevronDown,
  ArrowLeft,
  Share2,
} from "lucide-react";

import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";
import { B2BProductShareModal } from "@/features/marketplaces/components/b2b-product-share-modal";
import { Skeleton } from "@/components/ui/skeleton";
import { isAppwriteImage } from "@/lib/image-delivery";
import {
  INTERNATIONAL_B2B_LISTING_CATEGORY_NAMES,
  resolveInternationalB2BListingCategory,
} from "@/lib/marketplace-product-categories";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { InfiniteScrollSentinel } from "@/components/ui/infinite-scroll-sentinel";

const SmartLeadModal = dynamic(() =>
  import("@/components/smart-lead-modal").then((module) => module.SmartLeadModal),
);

const ProductCardSkeleton = () => (
  <div className="rounded-2xl sm:rounded-3xl bg-white p-2.5 sm:p-3.5 border border-slate-200/80 shadow-2xs space-y-2 sm:space-y-3">
    <Skeleton className="w-full aspect-square rounded-xl sm:rounded-2xl" />
    <div className="space-y-1.5 sm:space-y-2">
      <Skeleton className="h-3 sm:h-3.5 w-4/5" />
      <Skeleton className="h-2.5 sm:h-3.5 w-2/5" />
      <Skeleton className="h-3 sm:h-4 w-1/2" />
    </div>
  </div>
);

interface RawB2BProduct {
  id: string;
  userID?: number;
  productName: string;
  description?: string | null;
  quality?: string | null;
  transaction?: string;
  categoryId?: number | null;
  subcategoryId?: number | null;
  price?: string | null;
  quantity?: string | null;
  location?: string | null;
  image: string;
  paymentTerm?: string;
  contact?: string;
  email?: string | null;
  status?: string;
  isFeatured?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface B2BProductItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  price: string;
  sortTime: number;
  featured: boolean;
  moq: string;
  image: string;
  supplier: string;
  contact: string;
  email: string;
  location: string;
  badge: string;
  badgeColor: string;
  detailUrl: string;
}

// Categorization logic based on b2b-products.json items
function getCategoryForProduct(name: string, description?: string, categoryId?: number | null): string {
  return resolveInternationalB2BListingCategory({ productName: name, description, categoryId });
}

const CATEGORY_ICONS: Record<string, string> = {
  Coffee: "☕",
  "Oilseeds (Sesame, Niger, Linseed)": "🌻",
  "Pulses & Legumes": "🫘",
  "Spices (Turmeric, Ginger, Cardamom)": "🌶️",
  "Cereals & Grains": "🌾",
  "Leather & Hides": "👜",
  "Textiles & Garments": "👕",
  "Flowers & Horticulture": "🌷",
  "Minerals & Mining": "💎",
  "Machinery & Equipment": "⚙️",
  "Food & Beverages": "🥫",
  "Chemicals & Plastics": "🧪",
  "Construction Materials": "🏗️",
  "Energy & Power": "⚡",
  Other: "📦",
};

const B2B_CATEGORIES_CONFIG = [
  { id: "All", label: "All Categories", icon: "🌐" },
  ...INTERNATIONAL_B2B_LISTING_CATEGORY_NAMES.map((name) => ({
    id: name,
    label: name,
    icon: CATEGORY_ICONS[name] ?? "📦",
  })),
];

const TOP_FILTER_CHIPS = [
  { id: "all", label: "All Wholesale Items", icon: "✨" },
  { id: "coffee", label: "Specialty Coffee ☕", icon: "☕", category: "Coffee" },
  { id: "avocado", label: "Fresh Avocado 🥑", icon: "🥑", category: "Flowers & Horticulture" },
  { id: "pulses", label: "Pulses & Beans 🫘", icon: "🫘", category: "Pulses & Legumes" },
  { id: "spices", label: "Spices & Resins 🌶️", icon: "🌶️", category: "Spices (Turmeric, Ginger, Cardamom)" },
];

export interface B2BProductCatalogPageData {
  products: RawB2BProduct[];
  pagination: { nextCursor: string | null; hasMore: boolean };
  categoryCounts: Record<string, number>;
  categoryTotal: number;
}

/** Keeps the first occurrence of each product id. */
function uniqueById<T extends { id: string | number }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = String(item.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function mergeUniqueById<T extends { id: string | number }>(current: T[], next: T[]): T[] {
  return uniqueById([...current, ...next]);
}

export default function B2BProductsCatalogClient({
  searchParams,
  initialData,
}: {
  searchParams: { q?: string; search?: string; category?: string };
  initialData: B2BProductCatalogPageData;
}) {
  const resolvedParams = searchParams;
  const urlQuery = resolvedParams.q || resolvedParams.search || "";
  const [searchQuery, setSearchQuery] = useState(urlQuery);
  const [trackedUrlQuery, setTrackedUrlQuery] = useState(urlQuery);
  const [selectedCategory, setSelectedCategory] = useState(resolvedParams.category || "All");
  const [selectedFilterChip, setSelectedFilterChip] = useState("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<"featured" | "id-desc" | "id-asc">("id-desc");
  const [mobileCatModalOpen, setMobileCatModalOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get("category");
      const qParam = params.get("q");
      if (catParam) setSelectedCategory(catParam);
      if (qParam) setSearchQuery(qParam);
    }
  }, []);

  // Instant Sourcing & Lead Request modal state
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [leadPrefill, setLeadPrefill] = useState<{ title: string; moq: string; id: string }>({
    title: "",
    moq: "",
    id: "",
  });

  const openLeadModal = (item: B2BProductItem) => {
    setLeadPrefill({ title: item.title, moq: item.moq, id: item.id });
    setLeadModalOpen(true);
  };

  // Product Share Modal state (Detail Caption + Link)
  const [shareProduct, setShareProduct] = useState<B2BProductItem | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const openShareModal = (product: B2BProductItem) => {
    setShareProduct(product);
    setIsShareModalOpen(true);
  };

  const [liveProducts, setLiveProducts] = useState<RawB2BProduct[]>(() => uniqueById(initialData.products));
  const [nextCursor, setNextCursor] = useState<string | null>(initialData.pagination.nextCursor);
  const [hasMore, setHasMore] = useState(initialData.pagination.hasMore);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>(initialData.categoryCounts);
  const [categoryTotal, setCategoryTotal] = useState(initialData.categoryTotal);
  const loadingCursor = useRef<string | null>(null);
  const lastLoadedFilter = useRef(`${urlQuery}\0${resolvedParams.category || "All"}`);

  useEffect(() => {
    if (urlQuery !== trackedUrlQuery) {
      setTrackedUrlQuery(urlQuery);
      setSearchQuery(urlQuery);
    }
  }, [trackedUrlQuery, urlQuery]);

  const loadDatabasePage = useCallback(async (cursor?: string, append = false) => {
    // One load per cursor: the scroll sentinel can fire again before the
    // first request finishes, which would append the same page twice.
    if (append) {
      if (!cursor || loadingCursor.current === cursor) return;
      loadingCursor.current = cursor;
    }
    if (append) {
      setIsLoadingMore(true);
    } else {
      setIsLoadingPage(true);
    }
    try {
      const url = new URL("/api/admin/products", window.location.origin);
      url.searchParams.set("status", "Approved");
      url.searchParams.set("marketplace", "INTERNATIONAL_B2B");
      url.searchParams.set("limit", "36");
      if (cursor) url.searchParams.set("cursor", cursor);
      if (searchQuery.trim()) url.searchParams.set("search", searchQuery.trim());
      if (selectedCategory !== "All") url.searchParams.set("marketCategory", selectedCategory);
      url.searchParams.set("includeCategoryCounts", "true");

      const response = await fetch(url.toString());
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load B2B products");

      // Never show a product twice, even if pages overlap after data changes.
      setLiveProducts((current) => (append ? mergeUniqueById(current, data.products) : uniqueById(data.products)));
      setNextCursor(data.pagination?.nextCursor ?? null);
      setHasMore(Boolean(data.pagination?.hasMore));
      if (data.categoryCounts) setCategoryCounts(data.categoryCounts);
      if (typeof data.categoryTotal === "number") setCategoryTotal(data.categoryTotal);
    } catch (error) {
      console.warn("B2B database fetch error:", error);
    } finally {
      if (append) {
        loadingCursor.current = null;
        setIsLoadingMore(false);
      } else {
        setIsLoadingPage(false);
      }
    }
  }, [searchQuery, selectedCategory]);

  // Standardized high-performance infinite scroll hook with milestone pausing
  const { sentinelRef, isPaused, resume } = useInfiniteScroll({
    hasMore: Boolean(hasMore && nextCursor),
    isLoading: isLoadingPage || isLoadingMore,
    totalLoadedCount: liveProducts.length,
    pauseEvery: 108, // Pauses every 3 pages of 36 items (~100 products milestone)
    onLoadMore: () => {
      if (nextCursor) {
        return loadDatabasePage(nextCursor, true);
      }
    },
    rootMargin: "350px",
    threshold: 0.05,
  });

  useEffect(() => {
    const filterSignature = `${searchQuery.trim()}\0${selectedCategory}`;
    if (filterSignature === lastLoadedFilter.current) return;
    const timeout = setTimeout(() => void loadDatabasePage(), 300);
    lastLoadedFilter.current = filterSignature;
    return () => clearTimeout(timeout);
  }, [loadDatabasePage, searchQuery, selectedCategory]);

  // Master Unified Products database strictly filtering for APPROVED status
  const masterProducts: B2BProductItem[] = useMemo(() => {
    const approvedOnly = liveProducts.filter(
      (raw) => !raw.status || raw.status.toLowerCase() === "approved"
    );

    return approvedOnly.map((raw) => {
      const cleanName = raw.productName ? raw.productName.trim() : "Export Commodity";
      const cleanQuality = raw.quality && raw.quality.trim() ? raw.quality.trim() : "Export Quality";
      const cat = getCategoryForProduct(cleanName, raw.description || undefined, raw.categoryId);

      return {
        id: String(raw.id),
        title: cleanName,
        subtitle: cleanQuality,
        category: cat,
        price: raw.price && raw.price.trim() ? raw.price.trim() : "Inquire Bulk Price",
        sortTime: raw.createdAt ? Date.parse(raw.createdAt) : 0,
        featured: Boolean(raw.isFeatured),
        moq: raw.quantity && raw.quantity.trim() ? raw.quantity.trim() : "1 Container",
        image: raw.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
        supplier: raw.email ? raw.email.split("@")[0] : "Verified Ethiopian Exporter",
        contact: raw.contact || "+251904944444",
        email: raw.email || "info@tradethiopia.com",
        location: raw.location && raw.location.trim() ? raw.location.trim() : "Ethiopia",
        badge: raw.status || "Approved",
        badgeColor: "bg-emerald-700 text-white",
        detailUrl: `/marketplace/b2b/product/${raw.id}`,
      };
    });
  }, [liveProducts]);

  // Filtering & Sorting Logic
  const filteredProducts = useMemo(() => {
    return masterProducts.filter((item) => {
      // Category Filter
      const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;

      // Filter Chip Filter
      let matchesChip = true;
      const productText = `${item.title} ${item.subtitle}`.toLowerCase();
      if (selectedFilterChip === "coffee") {
        matchesChip = /coffee|yirgacheffe|sidama|harar/.test(productText);
      } else if (selectedFilterChip === "avocado") {
        matchesChip = /avocado/.test(productText);
      } else if (selectedFilterChip === "pulses") {
        matchesChip = /pulse|bean|chickpea|lentil|sesame|oilseed/.test(productText);
      } else if (selectedFilterChip === "spices") {
        matchesChip = /spice|pepper|ginger|turmeric|cardamom|resin|frankincense/.test(productText);
      }

      // Search Filter
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.subtitle.toLowerCase().includes(query) ||
        item.location.toLowerCase().includes(query) ||
        item.supplier.toLowerCase().includes(query);

      return matchesCategory && matchesChip && matchesSearch;
    }).sort((a, b) => {
      if (sortBy === "id-desc") return b.sortTime - a.sortTime;
      if (sortBy === "id-asc") return a.sortTime - b.sortTime;
      return Number(b.featured) - Number(a.featured) || b.sortTime - a.sortTime;
    });
  }, [masterProducts, selectedCategory, selectedFilterChip, searchQuery, sortBy]);

  const visibleCategoryConfig = B2B_CATEGORIES_CONFIG.filter(
    (category) => category.id === "All" || (categoryCounts[category.id] ?? 0) > 0,
  );
  const selectedDatabaseTotal = selectedCategory === "All"
    ? categoryTotal
    : (categoryCounts[selectedCategory] ?? 0);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans pt-[118px] md:pt-[104px] pb-0 overflow-x-hidden">

      {/* ═══════════════════════════════════════════════════════════
          1. MOBILE CATEGORIES HORIZONTAL STRIP (EXACT LOCAL MARKETPLACE PILL STYLE)
          ═══════════════════════════════════════════════════════════ */}
      <div data-testid="b2b-mobile-categories" className="md:hidden px-4 sm:px-6 pt-3 pb-2.5 bg-white border-b border-slate-100/80 shadow-2xs">
        <div className="mb-2 flex items-center justify-between px-0.5">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-800">
            Export Sectors
          </h2>
          <div className="flex items-center gap-2">
            {selectedCategory !== "All" && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("All");
                  setSelectedFilterChip("all");
                }}
                className="text-[10.5px] font-extrabold text-[#0d9488] hover:underline transition"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileCatModalOpen(true)}
              className="text-[11px] font-extrabold text-[#0d9488] hover:text-[#0f766e] flex items-center gap-0.5 active:scale-95 transition"
            >
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 py-1 no-scrollbar">
          {/* Active Category Return Pill when filtered */}
          {selectedCategory !== "All" && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setSelectedFilterChip("all");
              }}
              className="group inline-flex items-center justify-center gap-1.5 pl-2.5 pr-3 py-1.5 rounded-full text-xs font-bold bg-[#0d9488] hover:bg-[#0f766e] text-white transition-all shadow-xs shrink-0 active:scale-95 snap-start ring-1.5 ring-[#0d9488]/30"
              title="Return to All Categories"
            >
              <span className="flex items-center justify-center w-4 h-4 rounded-full bg-white/20 group-hover:bg-white/30 transition-colors">
                <ArrowLeft className="w-2.5 h-2.5 group-hover:-translate-x-0.5 transition-transform" />
              </span>
              <span>{visibleCategoryConfig.find((c) => c.id === selectedCategory)?.icon}</span>
              <span className="font-extrabold tracking-tight leading-none">{selectedCategory}</span>
              <span className="w-4 h-4 rounded-full bg-white/20 group-hover:bg-rose-500 group-hover:text-white flex items-center justify-center transition-all ml-0.5">
                <X className="w-2.5 h-2.5" />
              </span>
            </button>
          )}

          {visibleCategoryConfig.map((cat) => {
            const active = selectedCategory === cat.id;
            if (active && selectedCategory !== "All") return null;

            return (
              <button
                key={`mobile-strip-${cat.id}`}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setSelectedFilterChip("all");
                }}
                className={`group inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap snap-start active:scale-95 shrink-0 ${
                  active
                    ? "bg-[#0d9488] text-white shadow-xs ring-1.5 ring-[#0d9488]/30"
                    : "bg-white border border-slate-200/90 text-slate-700 hover:border-[#0d9488] hover:bg-teal-50/40 shadow-2xs"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-xs shrink-0 transition-colors ${
                    active ? "bg-white/20 text-white" : "bg-teal-50 text-[#0d9488] group-hover:bg-teal-100"
                  }`}
                >
                  {cat.icon}
                </span>
                <span className="font-bold text-center leading-none">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          2. DESKTOP HERO BANNER (HIDDEN ON MOBILE)
          ═══════════════════════════════════════════════════════════ */}
      <section className="relative hidden md:block w-full bg-[#0c244b] text-white py-12 px-4 sm:px-6 lg:px-12 border-b border-slate-800 shadow-md overflow-hidden">
        <div className="absolute inset-0 opacity-40 pointer-events-none">
          <Image src="/images/b2b-hero-banner.png" alt="" fill priority sizes="100vw" className="object-cover" />
        </div>

        <div className="mx-auto max-w-[1500px] relative z-10">
          {/* Floating Search Pill */}
          <div className="mx-auto max-w-3xl p-2 rounded-2xl bg-white shadow-2xl border border-slate-200/80 flex items-center gap-2 text-slate-900">
            <div className="flex-1 flex items-center gap-2 px-3">
              <Search className="h-4.5 w-4.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products by title, grade, origin, or supplier..."
                className="w-full py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none font-medium"
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery("")} className="text-slate-400 hover:text-slate-600 p-1">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              className="px-6 py-3 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white font-extrabold text-xs shadow-md transition flex items-center gap-2 shrink-0 active:scale-95"
            >
              <span>Search Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          3. MAIN CONTENT: TOOLBAR, SIDEBAR & PRODUCT FEED
          ═══════════════════════════════════════════════════════════ */}
      <main className="mx-auto w-full max-w-[1500px] px-3.5 sm:px-6 lg:px-8 py-3 sm:py-6 space-y-4 sm:space-y-6">

        {/* ── TOOLBAR: SORT & VIEW MODE (EXACT LOCAL MARKETPLACE HOLDER STYLE) ── */}
        <div
          data-testid="b2b-catalog-toolbar"
          className="flex items-center justify-between sm:justify-end gap-3"
        >
          {/* Desktop Filter Chips (Desktop Only) */}
          <div className="hidden sm:flex items-center gap-2 overflow-x-auto no-scrollbar">
            {TOP_FILTER_CHIPS.map((chip) => {
              const isActive = selectedFilterChip === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    setSelectedFilterChip(chip.id);
                    if (chip.category) setSelectedCategory(chip.category);
                    else if (chip.id === "all") setSelectedCategory("All");
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 shrink-0 border active:scale-95 ${
                    isActive
                      ? "bg-[#0d9488] text-white border-[#0d9488] shadow-xs"
                      : "bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50 shadow-2xs"
                  }`}
                >
                  <span>{chip.icon}</span>
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>

          {/* Controls: Sort Pill & View Mode Pill (Mobile & Desktop) */}
          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
            {/* Sort Option (Pill - exactly like local marketplace) */}
            <div className="relative inline-flex items-center">
              <SlidersHorizontal className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#0d9488] shrink-0" />
              <select
                aria-label="Sort B2B products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "featured" | "id-desc" | "id-asc")}
                className="appearance-none cursor-pointer rounded-full border border-slate-200/90 bg-white py-2 pl-9.5 pr-9 text-xs sm:text-sm font-semibold text-slate-800 shadow-2xs outline-none transition hover:border-slate-300 focus:border-[#0d9488] focus:ring-1 focus:ring-[#0d9488]"
              >
                <option value="featured">Featured First</option>
                <option value="id-desc">Latest Added</option>
                <option value="id-asc">Oldest First</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 h-4 w-4 text-slate-700 shrink-0" />
            </div>

            {/* View Mode controls (Pill holder - exact same style as mobile view localmarketplace) */}
            <div className="inline-flex items-center rounded-full border border-slate-200/90 bg-white p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Show listings as a grid"
                aria-pressed={viewMode === "grid"}
                className={`rounded-full p-2 transition-all ${
                  viewMode === "grid"
                    ? "bg-[#0d9488] text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="Show listings as a list"
                aria-pressed={viewMode === "list"}
                className={`rounded-full p-2 transition-all ${
                  viewMode === "list"
                    ? "bg-[#0d9488] text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* MAIN CATALOG LAYOUT: SIDEBAR (3 COLS DESKTOP ONLY) + GRID (9 COLS) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">

          {/* LEFT SIDEBAR: PRODUCT CATEGORIES ONLY (DESKTOP ONLY) */}
          <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-[120px] lg:self-start space-y-6">

            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#0d9488]" />
                  <span>Product Categories</span>
                </h3>
              </div>

              <div className="space-y-1.5">
                {visibleCategoryConfig.map((cat) => {
                  const isSelected = selectedCategory === cat.id;
                  const countVal = cat.id === "All" ? categoryTotal : (categoryCounts[cat.id] ?? 0);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`w-full flex items-center justify-between p-3 rounded-2xl text-xs font-extrabold transition ${
                        isSelected
                          ? "bg-[#e6f4f1] text-[#0d9488] border border-teal-200/80 shadow-2xs"
                          : "text-slate-700 hover:bg-slate-50 border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span>{cat.icon}</span>
                        <span className="truncate">{cat.label}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-semibold">{countVal} Offers</span>
                    </button>
                  );
                })}
              </div>
            </div>

          </aside>

          {/* RIGHT PRODUCTS GRID AREA (9 COLS) */}
          <section className="lg:col-span-9 space-y-4">

            <div className="hidden sm:block text-xs text-slate-500 font-medium">
              Showing <span className="font-extrabold text-slate-900">{filteredProducts.length}</span> of{" "}
              <span className="font-extrabold text-slate-900">{selectedDatabaseTotal}</span> database products
            </div>

            {/* PRODUCTS GRID / LIST DISPLAY */}
            {isLoadingPage && filteredProducts.length === 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 12 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-8 sm:p-12 text-center bg-white rounded-3xl border border-slate-200/80 shadow-2xs space-y-3">
                <div className="mx-auto h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
                  <Package className="w-7 h-7 sm:w-8 sm:h-8" />
                </div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">No matching products found</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Try adjusting your search query or select another category filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("All");
                    setSearchQuery("");
                    setSelectedFilterChip("all");
                  }}
                  className="px-4 py-2 rounded-xl bg-[#0d9488] text-white font-bold text-xs shadow-md"
                >
                  Reset Filters
                </button>
              </div>
            ) : viewMode === "grid" ? (
              /* GRID VIEW (2 cols on mobile, 4 cols on wide screens) */
              <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {filteredProducts.map((item) => {
                  return (
                    <div
                      key={item.id}
                      className="group relative flex flex-col justify-between rounded-2xl sm:rounded-3xl bg-white border border-slate-200/80 shadow-2xs hover:shadow-xl transition-all duration-300 overflow-hidden"
                    >
                      <Link href={item.detailUrl} className="block flex-1">
                        {/* Image Container with Square Aspect Ratio */}
                        <div className="relative aspect-square w-full overflow-hidden bg-slate-50 border-b border-slate-100">
                          <Image
                            src={item.image}
                            alt={item.title}
                            fill
                            sizes="(min-width: 1024px) 18vw, (min-width: 640px) 45vw, 50vw"
                            unoptimized={isAppwriteImage(item.image)}
                            className="object-cover group-hover:scale-105 transition duration-500"
                            onError={(e) => {
                              e.currentTarget.src = "/images/spices-bundle.png";
                            }}
                          />
                          <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-emerald-700/95 backdrop-blur-xs text-white text-[8px] sm:text-[9.5px] font-black flex items-center gap-1 shadow-xs">
                            <ShieldCheck className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            <span className="truncate max-w-[65px] sm:max-w-none">{item.badge}</span>
                          </span>
                          <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label={`Share ${item.title}`}
                              title="Share product with details"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                openShareModal(item);
                              }}
                              className="h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-white/95 hover:bg-white text-slate-700 hover:text-[#0d9488] shadow-xs flex items-center justify-center transition-all hover:scale-105 active:scale-95 border border-slate-200/80 cursor-pointer"
                            >
                              <Share2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                            </button>
                            <SaveProductButton
                              b2bProductId={item.id}
                              className="h-6 w-6 sm:h-7 sm:w-7"
                            />
                          </div>
                          <span
                            className="absolute bottom-1.5 right-1.5 z-10 flex max-w-[calc(100%-0.75rem)] items-center gap-1 rounded-full border border-slate-200/90 bg-white/95 backdrop-blur-xs px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold leading-none text-[#075bbb] shadow-xs"
                            title={`Supplier phone: ${item.contact}`}
                            aria-label={`Supplier phone: ${item.contact}`}
                          >
                            <Phone className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0 text-[#0d9488]" aria-hidden="true" />
                            <span className="truncate">{item.contact}</span>
                          </span>
                        </div>

                        {/* Title & Info */}
                        <div className="p-2.5 sm:p-3.5 space-y-1 sm:space-y-1.5">
                          <div className="flex items-center justify-between text-[8.5px] sm:text-[10px] font-bold text-slate-400 gap-1">
                            <span className="text-emerald-700 font-extrabold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/60 truncate max-w-[85px] sm:max-w-[110px]">
                              {item.category}
                            </span>
                            <span className="truncate max-w-[65px] sm:max-w-[80px]">📍 {item.location}</span>
                          </div>

                          <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 line-clamp-2 leading-snug group-hover:text-emerald-700 transition">
                            {item.title}
                          </h4>
                          <p className="text-[10px] sm:text-[10.5px] text-slate-500 font-medium line-clamp-1">{item.subtitle}</p>

                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 pt-1">
                            <span className="font-extrabold text-[#0d9488] text-xs sm:text-sm leading-tight">{item.price}</span>
                            <span className="text-[8.5px] sm:text-[10px] font-extrabold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200/80 w-fit">{item.moq}</span>
                          </div>
                        </div>
                      </Link>

                      {/* B2B Action Buttons */}
                      <div className="p-2.5 pt-0 sm:p-3.5 sm:pt-0">
                        {/* Mobile Action: Get Quote + Share */}
                        <div className="sm:hidden pt-1.5 border-t border-slate-100 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openLeadModal(item)}
                            className="flex-1 py-1.5 rounded-xl bg-[#0c244b] active:bg-[#0d9488] text-white text-[11px] font-extrabold transition flex items-center justify-center gap-1 shadow-2xs active:scale-95 cursor-pointer whitespace-nowrap"
                          >
                            <Send className="h-3 w-3" />
                            <span>Quote</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Share ${item.title}`}
                            title="Share with detail caption"
                            onClick={() => openShareModal(item)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 active:bg-teal-50 text-slate-700 active:text-[#0d9488] text-[11px] font-bold transition flex items-center justify-center gap-1 border border-slate-200/80 active:scale-95 cursor-pointer"
                          >
                            <Share2 className="h-3 w-3 text-[#0d9488]" />
                            <span className="text-[10px]">Share</span>
                          </button>
                        </div>

                        {/* Desktop Actions: Get Quote + View Details + Share */}
                        <div className="hidden sm:grid sm:grid-cols-3 gap-1.5 pt-2.5 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => openLeadModal(item)}
                            className="w-full py-2 rounded-xl bg-[#0c244b] hover:bg-emerald-600 text-white text-[11px] font-extrabold transition flex items-center justify-center gap-1 shadow-2xs active:scale-95 cursor-pointer"
                          >
                            <Send className="h-3 w-3" />
                            <span>Quote</span>
                          </button>
                          <Link
                            href={item.detailUrl}
                            className="w-full py-2 rounded-xl bg-teal-50 hover:bg-[#0d9488] text-[#0d9488] hover:text-white text-[11px] font-extrabold transition flex items-center justify-center gap-1 border border-teal-200/80 active:scale-95"
                          >
                            <Eye className="h-3 w-3" />
                            <span>Details</span>
                          </Link>
                          <button
                            type="button"
                            aria-label={`Share ${item.title}`}
                            title="Share with detail caption"
                            onClick={() => openShareModal(item)}
                            className="w-full py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-[#0d9488] text-[11px] font-extrabold transition flex items-center justify-center gap-1 border border-slate-200 active:scale-95 cursor-pointer"
                          >
                            <Share2 className="h-3 w-3 text-[#0d9488]" />
                            <span>Share</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* LIST VIEW */
              <div className="space-y-3 sm:space-y-4">
                {filteredProducts.map((item) => (
                  <div
                    key={item.id}
                    className="group relative flex flex-col sm:flex-row items-center justify-between rounded-2xl sm:rounded-3xl bg-white p-3 sm:p-4 border border-slate-200/80 shadow-2xs hover:shadow-lg transition-all duration-300 gap-3 sm:gap-5"
                  >
                    <Link href={item.detailUrl} className="flex flex-col sm:flex-row items-center sm:items-start gap-3 sm:gap-4 flex-1 w-full">
                      <div className="relative w-full sm:w-44 h-36 mb-1 sm:mb-0 shrink-0">
                        <div className="absolute inset-0 overflow-hidden rounded-2xl bg-slate-50 border border-slate-100">
                          <Image
                            src={item.image}
                            alt={item.title}
                            fill
                            sizes="176px"
                            unoptimized={isAppwriteImage(item.image)}
                            className="object-cover group-hover:scale-105 transition duration-500"
                            onError={(e) => {
                              e.currentTarget.src = "/images/spices-bundle.png";
                            }}
                          />
                        </div>
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[9px] font-black">
                          {item.badge}
                        </span>
                        <span
                          className="absolute bottom-2 right-2 z-20 flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/95 backdrop-blur-xs px-2.5 py-1 text-[10px] font-extrabold leading-none text-[#075bbb] shadow-sm"
                          title={`Supplier phone: ${item.contact}`}
                          aria-label={`Supplier phone: ${item.contact}`}
                        >
                          <Phone className="h-3 w-3 shrink-0 text-[#0d9488]" aria-hidden="true" />
                          <span className="truncate">{item.contact}</span>
                        </span>
                      </div>

                      <div className="space-y-1.5 text-left w-full">
                        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                          <span className="text-emerald-700 font-extrabold bg-emerald-50 px-2 py-0.5 rounded-md">{item.category}</span>
                          <span>•</span>
                          <span>📍 {item.location}</span>
                        </div>

                        <h4 className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-emerald-700 transition">
                          {item.title}
                        </h4>
                        <p className="text-xs text-slate-500 font-medium max-w-lg">{item.subtitle}</p>

                        <div className="flex items-center gap-3 pt-1 text-xs">
                          <span className="font-black text-[#0d9488] text-sm sm:text-base">{item.price}</span>
                          <span className="text-[10px] sm:text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                            MOQ: {item.moq}
                          </span>
                        </div>
                      </div>
                    </Link>

                    {/* List-view action buttons */}
                    <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      <button
                        type="button"
                        onClick={() => openLeadModal(item)}
                        className="flex-1 sm:flex-initial py-2 sm:py-2.5 px-3 sm:px-4 rounded-xl bg-[#0c244b] hover:bg-emerald-600 text-white text-[11px] font-extrabold transition flex items-center justify-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer whitespace-nowrap"
                      >
                        <Send className="h-3 w-3" />
                        <span>Quote</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openLeadModal(item)}
                        className="flex-1 sm:flex-initial py-2 sm:py-2.5 px-3 sm:px-4 rounded-xl bg-teal-50 hover:bg-[#0d9488] text-[#0d9488] hover:text-white text-[11px] font-extrabold transition flex items-center justify-center gap-1.5 border border-teal-200/80 active:scale-95 cursor-pointer"
                      >
                        <MessageSquare className="h-3 w-3" />
                        <span>Contact</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Share ${item.title}`}
                        title="Share with detail caption"
                        onClick={() => openShareModal(item)}
                        className="py-2 sm:py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-[#0d9488] text-[11px] font-extrabold transition flex items-center justify-center gap-1.5 border border-slate-200 active:scale-95 cursor-pointer"
                      >
                        <Share2 className="h-3.5 w-3.5 text-[#0d9488]" />
                        <span>Share</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ── AUTOMATIC HIGH-PERFORMANCE INFINITE SCROLL SENTINEL & STATUS ── */}
            <InfiniteScrollSentinel
              sentinelRef={sentinelRef}
              hasMore={Boolean(hasMore && nextCursor)}
              isLoading={isLoadingMore}
              isPaused={isPaused}
              onResume={resume}
              resumeButtonLabel="View More Products (Continue Scrolling)"
              totalLoaded={filteredProducts.length}
              itemLabel="export products"
              loadingContent={
                <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <ProductCardSkeleton key={`infinite-skeleton-${i}`} />
                  ))}
                </div>
              }
              onRetry={() => {
                if (nextCursor) void loadDatabasePage(nextCursor, true);
              }}
            />

          </section>

        </div>

      </main>

      {/* WORLD-CLASS MARKETPLACE FOOTER */}
      <MarketplaceFooter />

      {/* ═══════════════════════════════════════════════════════════
          INSTANT SOURCING & LEAD REQUEST MODAL
          Opened from both "Get Quote" and "Contact Supplier" buttons.
          Item name is automatically pre-filled from the product card.
          ═══════════════════════════════════════════════════════════ */}
      {leadModalOpen ? <SmartLeadModal
        isOpen={leadModalOpen}
        onClose={() => {
          setLeadModalOpen(false);
          setLeadPrefill({ title: "", moq: "", id: "" });
        }}
        defaultItemRequested={leadPrefill.title}
        defaultAmount={leadPrefill.moq}
        source="PRODUCT_INQUIRY"
        track="international_b2b"
        b2bProductId={leadPrefill.id || undefined}
      /> : null}

      {/* ═══════════════════════════════════════════════════════════
          MOBILE CATEGORIES MODAL SHEET
          ═══════════════════════════════════════════════════════════ */}
      {mobileCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="relative w-full max-w-lg rounded-t-[2.5rem] sm:rounded-3xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 animate-in slide-in-from-bottom duration-200">
            
            {/* Sheet Handle */}
            <div className="mx-auto -mt-2 mb-1 h-1.5 w-12 rounded-full bg-slate-200 sm:hidden" />

            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-[#0d9488]" />
                <h3 className="text-base font-extrabold text-slate-900">Select Export Sector</h3>
              </div>
              <button
                type="button"
                onClick={() => setMobileCatModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 max-h-[60vh] overflow-y-auto pr-1">
              {visibleCategoryConfig.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setMobileCatModalOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-3 sm:p-3.5 rounded-2xl text-xs font-extrabold transition active:scale-95 ${
                      isSelected
                        ? "bg-[#e6f4f1] text-[#0d9488] border border-teal-300 shadow-2xs"
                        : "bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200/60"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-base sm:text-lg">{cat.icon}</span>
                      <span className="text-xs font-extrabold text-slate-900">{cat.label}</span>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#0d9488]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── B2B Product Share Modal (Detail Caption + Links) ── */}
      <B2BProductShareModal
        product={shareProduct}
        isOpen={isShareModalOpen}
        onClose={() => {
          setIsShareModalOpen(false);
          setShareProduct(null);
        }}
      />

    </div>
  );
}
