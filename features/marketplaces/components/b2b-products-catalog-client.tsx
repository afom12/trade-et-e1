"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import {
  Search,
  Grid,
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
} from "lucide-react";

import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";
import { Skeleton } from "@/components/ui/skeleton";
import { isAppwriteImage } from "@/lib/image-delivery";
import {
  INTERNATIONAL_B2B_LISTING_CATEGORY_NAMES,
  resolveInternationalB2BListingCategory,
} from "@/lib/marketplace-product-categories";

const SmartLeadModal = dynamic(() =>
  import("@/components/smart-lead-modal").then((module) => module.SmartLeadModal),
);

const ProductCardSkeleton = () => (
  <div className="rounded-3xl bg-white p-3.5 border border-slate-200/80 shadow-2xs space-y-3">
    <Skeleton className="w-full h-44 rounded-2xl" />
    <div className="space-y-2">
      <Skeleton className="h-3.5 w-4/5" />
      <Skeleton className="h-3.5 w-2/5" />
      <Skeleton className="h-4 w-1/2" />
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

  const [liveProducts, setLiveProducts] = useState<RawB2BProduct[]>(initialData.products);
  const [nextCursor, setNextCursor] = useState<string | null>(initialData.pagination.nextCursor);
  const [hasMore, setHasMore] = useState(initialData.pagination.hasMore);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>(initialData.categoryCounts);
  const [categoryTotal, setCategoryTotal] = useState(initialData.categoryTotal);
  const lastLoadedFilter = useRef(`${urlQuery}\u0000${resolvedParams.category || "All"}`);

  useEffect(() => {
    if (urlQuery !== trackedUrlQuery) {
      setTrackedUrlQuery(urlQuery);
      setSearchQuery(urlQuery);
    }
  }, [trackedUrlQuery, urlQuery]);

  const loadDatabasePage = useCallback(async (cursor?: string, append = false) => {
    setIsLoadingPage(true);
    try {
      const url = new URL("/api/admin/products", window.location.origin);
      url.searchParams.set("status", "Approved");
      url.searchParams.set("limit", "30");
      if (cursor) url.searchParams.set("cursor", cursor);
      if (searchQuery.trim()) url.searchParams.set("search", searchQuery.trim());
      if (selectedCategory !== "All") url.searchParams.set("marketCategory", selectedCategory);
      url.searchParams.set("includeCategoryCounts", "true");

      const response = await fetch(url.toString());
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load B2B products");

      setLiveProducts((current) => append ? [...current, ...data.products] : data.products);
      setNextCursor(data.pagination?.nextCursor ?? null);
      setHasMore(Boolean(data.pagination?.hasMore));
      if (data.categoryCounts) setCategoryCounts(data.categoryCounts);
      if (typeof data.categoryTotal === "number") setCategoryTotal(data.categoryTotal);
    } catch (error) {
      console.warn("B2B database fetch error:", error);
    } finally {
      setIsLoadingPage(false);
    }
  }, [searchQuery, selectedCategory]);

  useEffect(() => {
    const filterSignature = `${searchQuery.trim()}\u0000${selectedCategory}`;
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
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans pt-[64px] md:pt-[104px] pb-0">

      {/* ═══════════════════════════════════════════════════════════
          COMPACT CLEAN SEARCH HERO BANNER (NO LONG BREADCRUMBS)
          ═══════════════════════════════════════════════════════════ */}
      <section className="relative w-full bg-[#0c244b] text-white py-12 px-4 sm:px-6 lg:px-12 border-b border-slate-800 shadow-md overflow-hidden">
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
          FILTER CHIPS & SORT BAR
          ═══════════════════════════════════════════════════════════ */}
      <main className="mx-auto w-full max-w-[1500px] px-4 sm:px-6 lg:px-8 py-6 space-y-6">

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-slate-200/80 shadow-2xs">
          
          {/* Filter Chips & Mobile Categories Modal Trigger */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setMobileCatModalOpen(true)}
              className="lg:hidden px-4 py-2 rounded-2xl text-xs font-extrabold transition flex items-center gap-1.5 shrink-0 bg-slate-900 text-white border border-slate-800 shadow-xs active:scale-95"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-teal-400" />
              <span>Categories</span>
            </button>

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
                  className={`px-4 py-2 rounded-2xl text-xs font-extrabold transition flex items-center gap-1.5 shrink-0 border active:scale-95 ${
                    isActive
                      ? "bg-[#0d9488] text-white border-[#0d9488] shadow-xs"
                      : "bg-slate-50 text-slate-700 border-slate-200/80 hover:bg-slate-100"
                  }`}
                >
                  <span>{chip.icon}</span>
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>

          {/* View Mode & Sort Dropdown */}
          <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
            
            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700">
              <span className="text-slate-400 font-semibold hidden sm:inline">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "featured" | "id-desc" | "id-asc")}
                className="py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-extrabold text-slate-800 focus:outline-none focus:border-[#0d9488]"
              >
                <option value="featured">Featured First</option>
                <option value="id-desc">Latest Added</option>
                <option value="id-asc">Oldest First</option>
              </select>
            </div>

            {/* Grid / List Switcher */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg transition ${
                  viewMode === "grid" ? "bg-white text-[#0d9488] shadow-xs" : "text-slate-400 hover:text-slate-700"
                }`}
                title="Grid View"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded-lg transition ${
                  viewMode === "list" ? "bg-white text-[#0d9488] shadow-xs" : "text-slate-400 hover:text-slate-700"
                }`}
                title="List View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* MAIN CATALOG LAYOUT: SIDEBAR (3 COLS DESKTOP ONLY) + GRID (9 COLS) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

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

            <div className="text-xs text-slate-500 font-medium">
              Showing <span className="font-extrabold text-slate-900">{filteredProducts.length}</span> of{" "}
              <span className="font-extrabold text-slate-900">{selectedDatabaseTotal}</span> database products
            </div>

            {/* PRODUCTS GRID / LIST DISPLAY */}
            {isLoadingPage && filteredProducts.length === 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {Array.from({ length: 12 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/80 shadow-2xs space-y-3">
                <div className="mx-auto h-16 w-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
                  <Package className="w-8 h-8" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900">No matching products found</h3>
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
              /* GRID VIEW (4 cols on wide screens) */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {filteredProducts.map((item) => {
                  return (
                    <div
                      key={item.id}
                      className="group relative flex flex-col justify-between rounded-3xl bg-white p-3.5 border border-slate-200/80 shadow-2xs hover:shadow-xl transition-all duration-300 space-y-3"
                    >
                      <Link href={item.detailUrl} className="block space-y-2.5">
                        {/* Image Container */}
                        <div className="relative w-full h-44 mb-3">
                          <div className="absolute inset-0 overflow-hidden rounded-2xl bg-slate-50 border border-slate-100">
                            <Image
                              src={item.image}
                              alt={item.title}
                              fill
                              sizes="(min-width: 1024px) 18vw, (min-width: 640px) 45vw, 100vw"
                              unoptimized={isAppwriteImage(item.image)}
                              className="object-cover group-hover:scale-105 transition duration-500"
                              onError={(e) => {
                                e.currentTarget.src = "/images/spices-bundle.png";
                              }}
                            />
                          </div>
                          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[9.5px] font-black flex items-center gap-1 shadow-xs">
                            <ShieldCheck className="w-3 h-3" /> {item.badge}
                          </span>
                          <SaveProductButton
                            b2bProductId={item.id}
                            className="absolute top-2.5 right-2.5 h-7 w-7"
                          />
                          <span
                            className="absolute bottom-2 right-2 z-20 flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/95 backdrop-blur-xs px-2.5 py-1 text-[10px] font-extrabold leading-none text-[#075bbb] shadow-sm sm:text-[11px]"
                            title={`Supplier phone: ${item.contact}`}
                            aria-label={`Supplier phone: ${item.contact}`}
                          >
                            <Phone className="h-3 w-3 shrink-0 text-[#0d9488]" aria-hidden="true" />
                            <span className="truncate">{item.contact}</span>
                          </span>
                        </div>

                        {/* Title & Info */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                            <span className="text-emerald-700 font-extrabold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">{item.category}</span>
                            <span className="truncate max-w-[100px]">📍 {item.location}</span>
                          </div>

                          <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 line-clamp-1 leading-snug group-hover:text-emerald-700 transition">
                            {item.title}
                          </h4>
                          <p className="text-[10.5px] text-slate-500 font-medium line-clamp-1">{item.subtitle}</p>

                          <div className="flex items-center justify-between pt-1.5 text-xs">
                            <span className="font-extrabold text-[#0d9488] text-xs sm:text-sm">{item.price}</span>
                            <span className="text-[10px] font-extrabold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/80">{item.moq}</span>
                          </div>
                        </div>
                      </Link>

                      {/* B2B Action Buttons — Get Quote opens the Instant Sourcing & Lead Request form,
                          View Details navigates to the product detail page */}
                      <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => openLeadModal(item)}
                          className="w-full py-2 rounded-xl bg-[#0c244b] hover:bg-emerald-600 text-white text-[11px] font-extrabold transition flex items-center justify-center gap-1 shadow-2xs active:scale-95"
                        >
                          <Send className="h-3 w-3" />
                          <span>Get Quote</span>
                        </button>
                        <Link
                          href={item.detailUrl}
                          className="w-full py-2 rounded-xl bg-teal-50 hover:bg-[#0d9488] text-[#0d9488] hover:text-white text-[11px] font-extrabold transition flex items-center justify-center gap-1 border border-teal-200/80 active:scale-95"
                        >
                          <Eye className="h-3 w-3" />
                          <span>View Details</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* LIST VIEW */
              <div className="space-y-4">
                {filteredProducts.map((item) => (
                  <div
                    key={item.id}
                    className="group relative flex flex-col sm:flex-row items-center justify-between rounded-3xl bg-white p-4 border border-slate-200/80 shadow-2xs hover:shadow-lg transition-all duration-300 gap-5"
                  >
                    <Link href={item.detailUrl} className="flex flex-col sm:flex-row items-center gap-4 flex-1">
                      <div className="relative w-full sm:w-44 h-36 mb-3 sm:mb-0 shrink-0">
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

                      <div className="space-y-1.5 text-center sm:text-left">
                        <div className="flex items-center justify-center sm:justify-start gap-2 text-xs text-slate-500 font-medium">
                          <span className="text-emerald-700 font-extrabold bg-emerald-50 px-2 py-0.5 rounded-md">{item.category}</span>
                          <span>•</span>
                          <span>📍 {item.location}</span>
                        </div>

                        <h4 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-700 transition">
                          {item.title}
                        </h4>
                        <p className="text-xs text-slate-500 font-medium max-w-lg">{item.subtitle}</p>

                        <div className="flex items-center justify-center sm:justify-start gap-3 pt-1 text-xs">
                          <span className="font-black text-[#0d9488] text-base">{item.price}</span>
                          <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                            Available MOQ: {item.moq}
                          </span>
                        </div>
                      </div>
                    </Link>

                    {/* List-view action buttons — open the Instant Sourcing & Lead Request form */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openLeadModal(item)}
                        className="py-2.5 px-4 rounded-xl bg-[#0c244b] hover:bg-emerald-600 text-white text-[11px] font-extrabold transition flex items-center gap-1.5 shadow-2xs active:scale-95"
                      >
                        <Send className="h-3 w-3" />
                        <span>Get Quote</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openLeadModal(item)}
                        className="py-2.5 px-4 rounded-xl bg-teal-50 hover:bg-[#0d9488] text-[#0d9488] hover:text-white text-[11px] font-extrabold transition flex items-center gap-1.5 border border-teal-200/80 active:scale-95"
                      >
                        <MessageSquare className="h-3 w-3" />
                        <span>Contact Supplier</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {hasMore && nextCursor && (
              <div className="flex justify-center pt-7">
                <button
                  type="button"
                  disabled={isLoadingPage}
                  onClick={() => void loadDatabasePage(nextCursor, true)}
                  className="rounded-xl bg-[#0d9488] px-6 py-3 text-sm font-black text-white transition hover:bg-[#0f766e] disabled:cursor-wait disabled:opacity-60"
                >
                  {isLoadingPage ? "Loading products…" : "Load 30 more products"}
                </button>
              </div>
            )}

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
          <div className="relative w-full max-w-lg rounded-t-[2.5rem] sm:rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5 animate-in slide-in-from-bottom duration-200">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-[#0d9488]" />
                <h3 className="text-base font-extrabold text-slate-900">Select Product Category</h3>
              </div>
              <button
                type="button"
                onClick={() => setMobileCatModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 max-h-[60vh] overflow-y-auto pr-1">
              {visibleCategoryConfig.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                const countVal = cat.id === "All" ? categoryTotal : (categoryCounts[cat.id] ?? 0);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setMobileCatModalOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-3.5 rounded-2xl text-xs font-extrabold transition active:scale-95 ${
                      isSelected
                        ? "bg-[#e6f4f1] text-[#0d9488] border border-teal-300 shadow-2xs"
                        : "bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200/60"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{cat.icon}</span>
                      <span className="text-xs font-extrabold text-slate-900">{cat.label}</span>
                    </div>
                    <span className="text-xs text-[#0d9488] font-black">{countVal} Offers</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
