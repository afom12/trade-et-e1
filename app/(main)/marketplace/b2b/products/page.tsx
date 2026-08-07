"use client";

import React, { Suspense, useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
} from "lucide-react";

import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";
import { Skeleton } from "@/components/ui/skeleton";
import { SmartLeadModal } from "@/components/smart-lead-modal";
import { B2B_CATEGORIES, getB2bCategoryName } from "@/lib/listing-options";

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
  id: number;
  userID?: number;
  productName: string;
  description?: string | null;
  quality?: string;
  transaction?: string;
  categoryId?: number | null;
  category?: string;
  subcategoryId?: number | null;
  price?: string;
  quantity?: string;
  location?: string;
  image: string;
  paymentTerm?: string;
  contact?: string;
  email?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface B2BProductItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  price: string;
  priceNum: number;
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

// Icons for the real B2B_CATEGORIES taxonomy (lib/listing-options.ts) — the
// same list sellers pick from in the Post Product wizard, so a category
// selected there is guaranteed to be filterable here.
const CATEGORY_ICONS: Record<string, string> = {
  "Coffee": "☕",
  "Oilseeds (Sesame, Niger, Linseed)": "🌻",
  "Pulses & Legumes": "🫘",
  "Spices (Turmeric, Ginger, Cardamom)": "🌶️",
  "Cereals & Grains": "🌾",
  "Leather & Hides": "🧳",
  "Textiles & Garments": "🧵",
  "Flowers & Horticulture": "🌸",
  "Minerals & Mining": "⛏️",
  "Machinery & Equipment": "⚙️",
  "Food & Beverages": "🍽️",
  "Chemicals & Plastics": "🧪",
  "Construction Materials": "🏗️",
  "Energy & Power": "⚡",
  "Other": "📦",
};

const B2B_CATEGORIES_CONFIG = [
  { id: "All", label: "All Categories", icon: "🌐" },
  ...B2B_CATEGORIES.map((c) => ({ id: c.name, label: c.name, icon: CATEGORY_ICONS[c.name] ?? "📦" })),
];

const TOP_FILTER_CHIPS = [
  { id: "all", label: "All Wholesale Items", icon: "✨" },
  { id: "Coffee", label: "Coffee ☕", icon: "☕", category: "Coffee" },
  { id: "Machinery & Equipment", label: "Machinery & Equipment ⚙️", icon: "⚙️", category: "Machinery & Equipment" },
  { id: "Pulses & Legumes", label: "Pulses & Legumes 🫘", icon: "🫘", category: "Pulses & Legumes" },
  { id: "Spices (Turmeric, Ginger, Cardamom)", label: "Spices 🌶️", icon: "🌶️", category: "Spices (Turmeric, Ginger, Cardamom)" },
];

/**
 * `useSearchParams` opts this subtree out of prerendering, so keep the page
 * shell behind Suspense to avoid a production CSR bailout build failure.
 */
export default function B2BProductsListingPage() {
  return (
    <Suspense fallback={<B2BProductsListingFallback />}>
      <B2BProductsListingContent />
    </Suspense>
  );
}

function B2BProductsListingFallback() {
  return (
    <div className="min-h-screen bg-[#f8fafc] pt-[64px] md:pt-[104px]">
      <section className="w-full bg-[#0c244b] px-4 py-12 sm:px-6 lg:px-12">
        <div className="mx-auto max-w-3xl rounded-2xl bg-white p-2 shadow-2xl">
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      </section>
      <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </main>
    </div>
  );
}

function B2BProductsListingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSearchQuery = searchParams.get("q") || searchParams.get("search") || "";
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedFilterChip, setSelectedFilterChip] = useState("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<SortOption>("id-desc");
  const [mobileCatModalOpen, setMobileCatModalOpen] = useState(false);
  const [catSearch, setCatSearch] = useState("");

  const filteredCategoriesConfig = useMemo(() => {
    if (!catSearch.trim()) return B2B_CATEGORIES_CONFIG;
    const query = catSearch.toLowerCase().trim();
    return B2B_CATEGORIES_CONFIG.filter((cat) =>
      cat.label.toLowerCase().includes(query) || cat.id.toLowerCase().includes(query)
    );
  }, [catSearch]);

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

  const [liveProducts, setLiveProducts] = useState<RawB2BProduct[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingPage, setIsLoadingPage] = useState(true);

  useEffect(() => {
    setSearchQuery(initialSearchQuery);
  }, [initialSearchQuery]);

  const loadDatabasePage = useCallback(async (cursor?: string, append = false) => {
    setIsLoadingPage(true);
    try {
      const url = new URL("/api/admin/products", window.location.origin);
      url.searchParams.set("status", "Approved");
      url.searchParams.set("limit", "30");
      if (cursor) url.searchParams.set("cursor", cursor);
      if (searchQuery.trim()) url.searchParams.set("search", searchQuery.trim());
      if (selectedCategory !== "All") url.searchParams.set("category", selectedCategory);

      const response = await fetch(url.toString());
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load B2B products");

      setLiveProducts((current) => append ? [...current, ...data.products] : data.products);
      setNextCursor(data.pagination?.nextCursor ?? null);
      setHasMore(Boolean(data.pagination?.hasMore));
    } catch (error) {
      console.warn("B2B database fetch error:", error);
    } finally {
      setIsLoadingPage(false);
    }
  }, [searchQuery, selectedCategory]);

  useEffect(() => {
    const timeout = setTimeout(() => void loadDatabasePage(), 300);
    return () => clearTimeout(timeout);
  }, [loadDatabasePage]);

  // Master Unified Products database strictly filtering for APPROVED status
  const masterProducts: B2BProductItem[] = useMemo(() => {
    const approvedOnly = liveProducts.filter(
      (raw) => !raw.status || raw.status.toLowerCase() === "approved"
    );

    return approvedOnly.map((raw) => {
      const cleanName = raw.productName ? raw.productName.trim() : "Export Commodity";
      const cleanQuality = raw.quality && raw.quality.trim() ? raw.quality.trim() : "Export Quality";
      // Real category, resolved from the categoryId the seller actually
      // picked in the Post Product wizard — not guessed from the title.
      const cat = raw.category || getB2bCategoryName(raw.categoryId);

      return {
        id: String(raw.id),
        title: cleanName,
        subtitle: cleanQuality,
        category: cat,
        price: raw.price && raw.price.trim() ? raw.price.trim() : "Inquire Bulk Price",
        priceNum: typeof raw.id === "number" ? raw.id : 999,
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

  // Filtering & Sorting Logic — category is already applied server-side via
  // loadDatabasePage, this re-checks client-side so the UI stays correct in
  // the brief window before a category change's refetch resolves.
  const filteredProducts = useMemo(() => {
    return masterProducts.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;

      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.subtitle.toLowerCase().includes(query) ||
        item.location.toLowerCase().includes(query) ||
        item.supplier.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    }).sort((a, b) => {
      if (sortBy === "id-desc") return Number(b.id) - Number(a.id);
      if (sortBy === "id-asc") return Number(a.id) - Number(b.id);
      return Number(b.id) - Number(a.id);
    });
  }, [masterProducts, selectedCategory, searchQuery, sortBy]);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans pt-[64px] md:pt-[104px] pb-0">

      {/* ═══════════════════════════════════════════════════════════
          COMPACT CLEAN SEARCH HERO BANNER (NO LONG BREADCRUMBS)
          ═══════════════════════════════════════════════════════════ */}
      <section className="relative w-full bg-[#0c244b] text-white py-12 px-4 sm:px-6 lg:px-12 border-b border-slate-800 shadow-md overflow-hidden">
        <div className="absolute inset-0 opacity-40 pointer-events-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/b2b-hero-banner.png" alt="B2B Banner Background" className="h-full w-full object-cover" />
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
              onClick={() => {
                const nextQuery = searchQuery.trim();
                router.push(nextQuery ? `/marketplace/b2b/products?q=${encodeURIComponent(nextQuery)}` : "/marketplace/b2b/products");
              }}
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
                onChange={(e) => setSortBy(e.target.value as SortOption)}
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

            <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-3.5">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#0d9488]" />
                  <span>Product Categories</span>
                </h3>
                {selectedCategory !== "All" && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("All")}
                    className="text-[11px] font-extrabold text-[#0d9488] hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Category Quick Search Input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter categories..."
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0d9488] focus:bg-white transition"
                />
                {catSearch && (
                  <button
                    type="button"
                    onClick={() => setCatSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Scrollable Container constrained to fit screen height */}
              <div
                className="space-y-1 max-h-[calc(100vh-290px)] min-h-[160px] overflow-y-auto pr-1 scroll-smooth"
                style={{ scrollbarWidth: "thin" }}
              >
                {filteredCategoriesConfig.map((cat) => {
                  const isSelected = selectedCategory === cat.id;
                  const countVal = cat.id === "All"
                    ? masterProducts.length
                    : masterProducts.filter((p) => p.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`w-full flex items-center justify-between p-2.5 rounded-2xl text-xs font-extrabold transition ${
                        isSelected
                          ? "bg-[#e6f4f1] text-[#0d9488] border border-teal-200/80 shadow-2xs"
                          : "text-slate-700 hover:bg-slate-50 border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <span className="shrink-0">{cat.icon}</span>
                        <span className="truncate">{cat.label}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-semibold shrink-0 ml-1.5">{countVal}</span>
                    </button>
                  );
                })}
                {filteredCategoriesConfig.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-4 font-medium">No categories match &ldquo;{catSearch}&rdquo;</p>
                )}
              </div>
            </div>

          </aside>

          {/* RIGHT PRODUCTS GRID AREA (9 COLS) */}
          <section className="lg:col-span-9 space-y-4">

            <div className="text-xs text-slate-500 font-medium">
              Showing <span className="font-extrabold text-slate-900">{filteredProducts.length}</span> of{" "}
              <span className="font-extrabold text-slate-900">{masterProducts.length}</span> products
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
                        <div className="relative w-full h-44 rounded-2xl overflow-hidden bg-slate-50 border border-slate-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.image}
                            alt={item.title}
                            className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/images/spices-bundle.png";
                            }}
                          />
                          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[9.5px] font-black flex items-center gap-1 shadow-xs">
                            <ShieldCheck className="w-3 h-3" /> {item.badge}
                          </span>
                          <SaveProductButton
                            b2bProductId={item.id}
                            className="absolute top-2.5 right-2.5 h-7 w-7"
                          />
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
                      <div className="relative w-full sm:w-44 h-36 rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "/images/spices-bundle.png";
                          }}
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[9px] font-black">
                          {item.badge}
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
      <SmartLeadModal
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
      />

      {/* ═══════════════════════════════════════════════════════════
          MOBILE CATEGORIES MODAL SHEET
          ═══════════════════════════════════════════════════════════ */}
      {mobileCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="relative w-full max-w-lg rounded-t-[2.5rem] sm:rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-in slide-in-from-bottom duration-200">
            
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

            {/* Quick Search Input inside Mobile Sheet */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search categories..."
                value={catSearch}
                onChange={(e) => setCatSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0d9488] focus:bg-white transition"
              />
              {catSearch && (
                <button
                  type="button"
                  onClick={() => setCatSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 max-h-[55vh] overflow-y-auto pr-1">
              {filteredCategoriesConfig.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                const countVal = cat.id === "All"
                  ? masterProducts.length
                  : masterProducts.filter((p) => p.category === cat.id).length;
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
                    <div className="flex items-center gap-3 truncate">
                      <span className="text-base shrink-0">{cat.icon}</span>
                      <span className="text-xs font-extrabold text-slate-900 truncate">{cat.label}</span>
                    </div>
                    <span className="text-xs text-[#0d9488] font-black shrink-0 ml-2">{countVal} Offers</span>
                  </button>
                );
              })}
              {filteredCategoriesConfig.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6 font-medium">No categories match &ldquo;{catSearch}&rdquo;</p>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
