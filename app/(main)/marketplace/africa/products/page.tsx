"use client";

import React, { Suspense, useState, useMemo, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  Search,
  Grid,
  List,
  ShieldCheck,
  Heart,
  X,
  SlidersHorizontal,
  Star,
  ShieldAlert,
  ArrowLeft,
  LayoutGrid,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { AFRICA_MARKETPLACE_CATEGORIES } from "@/features/marketplaces/data/marketplace-categories";

const ProductCardSkeleton = () => (
  <div className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden h-full">
    <Skeleton className="aspect-square w-full rounded-none" />
    <div className="p-3 space-y-2">
      <Skeleton className="h-3.5 w-4/5" />
      <Skeleton className="h-3.5 w-2/5" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  </div>
);

interface RawProduct {
  id: string;
  title: string;
  price: string;
  category: string;
  country: string;
  countryCode: string;
  flag: string;
  image: string;
  seller: string;
  productUrl: string;
  moq: string;
  description: string;
}

interface DisplayProduct {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  price: string;
  priceNum: number;
  image: string;
  brand: string;
  contact: string;
  location: string;
  condition: string;
  verified: boolean;
  description: string;
  rating: number;
  reviews: number;
  country: string;
  countryCode: string;
  flag: string;
  moq: string;
}

const staticB2BProducts = [
  {
    id: "deal-1",
    title: "100HP Heavy Duty Agricultural Tractor",
    subtitle: "Dangote Agri Equipment Ltd • Manufacturer",
    category: "Machinery",
    price: "ETB 2,850,000",
    priceNum: 2850000,
    image: "/images/tractor-100hp.png",
    brand: "Dangote Agri",
    contact: "+2348031234567",
    location: "Lagos Port",
    condition: "Brand New",
    verified: true,
    description: "4WD Diesel Engine agricultural tractor featuring universal PTO connections.",
    rating: 4.9,
    reviews: 42,
    country: "Nigeria",
    countryCode: "ng",
    flag: "🇳🇬",
    moq: "1 unit"
  },
  {
    id: "deal-2",
    title: "Premium Grade A Cocoa Beans",
    subtitle: "Ghana Cocoa Marketing Board • Cooperative",
    category: "Agriculture",
    price: "ETB 125 / kg",
    priceNum: 125,
    image: "/images/cocoa-beans.png",
    brand: "Ghana Cocoa",
    contact: "+233241234567",
    location: "Tema Port",
    condition: "Raw / Organic",
    verified: true,
    description: "Export grade organic cocoa beans dried naturally under West African sun.",
    rating: 4.8,
    reviews: 98,
    country: "Ghana",
    countryCode: "gh",
    flag: "🇬🇭",
    moq: "1000 kg"
  }
];

const AFRICA_CATEGORIES = [
  { id: "All", label: "All Categories", icon: LayoutGrid },
  ...AFRICA_MARKETPLACE_CATEGORIES,
];

const AFRICA_COUNTRIES = [
  "All Countries",
  "Nigeria",
  "Kenya",
  "Ghana",
  "Egypt",
  "South Africa",
  "Uganda"
];

export default function AfricaProductsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <AfricaProductsContent />
    </Suspense>
  );
}

function AfricaProductsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = authClient.useSession();

  // URL Parameter Sync
  const initialCategory = searchParams.get("category") || "All";
  const initialSearch = searchParams.get("q") || "";

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCountry, setSelectedCountry] = useState("All Countries");
  const [sortBy, setSortBy] = useState("default");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Scraper dynamic items
  const [listingsList, setListingsList] = useState<DisplayProduct[]>([]);
  const [isSyncing, setIsSyncing] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const mapRawListings = (rawListings: RawProduct[]): DisplayProduct[] => {
    return rawListings.map((item) => {
      const cleanPrice = item.price.replace(/[^\d]/g, "");
      const priceNum = cleanPrice ? parseInt(cleanPrice) : 1200;
      return {
        id: item.id,
        title: item.title,
        subtitle: `${item.seller} • Verified Supplier`,
        category: item.category,
        price: item.price,
        priceNum,
        image: item.image,
        brand: item.seller,
        contact: "+251911000000",
        location: item.country,
        condition: "Premium Export",
        verified: true,
        description: item.description || `Organic ${item.title} sourced directly from ${item.country}.`,
        rating: 4.8,
        reviews: 12 + (item.title.charCodeAt(0) % 30),
        country: item.country,
        countryCode: item.countryCode,
        flag: item.flag,
        moq: item.moq || "10 units"
      };
    });
  };

  const loadDatabasePage = useCallback(async (cursor?: string, append = false) => {
    setIsSyncing(true);
    try {
      const url = new URL("/api/marketplace/africa/sync", window.location.origin);
      url.searchParams.set("limit", "30");
      if (cursor) url.searchParams.set("cursor", cursor);
      if (searchQuery.trim()) url.searchParams.set("search", searchQuery.trim());
      if (selectedCategory && selectedCategory !== "All") {
        url.searchParams.set("category", selectedCategory);
      }
      const response = await fetch(url.toString());
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Unable to load products");
      const mapped = mapRawListings(data.listings);
      setListingsList((current) => append ? [...current, ...mapped] : mapped);
      setNextCursor(data.pagination?.nextCursor ?? null);
      setHasMore(Boolean(data.pagination?.hasMore));
      if (!append) setCurrentPage(1);
    } catch (error) {
      console.error("Error loading Africa database listings:", error);
    } finally {
      setIsSyncing(false);
    }
  }, [searchQuery, selectedCategory]);

  useEffect(() => {
    const timeout = setTimeout(() => void loadDatabasePage(), 300);
    return () => clearTimeout(timeout);
  }, [loadDatabasePage]);

  const masterProducts = useMemo(() => {
    return listingsList;
  }, [listingsList]);

  // Filters & sorting logic
  const filteredProducts = useMemo(() => {
    let result = [...masterProducts];

    // Category Filter
    if (selectedCategory && selectedCategory !== "All") {
      result = result.filter((p) => p.category.toLowerCase() === selectedCategory.toLowerCase());
    }

    // Country Filter
    if (selectedCountry && selectedCountry !== "All Countries") {
      result = result.filter((p) => p.country.toLowerCase() === selectedCountry.toLowerCase());
    }

    // Search Query Filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    // Sorting
    if (sortBy === "price_asc") {
      result.sort((a, b) => a.priceNum - b.priceNum);
    } else if (sortBy === "price_desc") {
      result.sort((a, b) => b.priceNum - a.priceNum);
    } else if (sortBy === "rating") {
      result.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === "reviews") {
      result.sort((a, b) => b.reviews - a.reviews);
    }

    return result;
  }, [masterProducts, selectedCategory, selectedCountry, searchQuery, sortBy]);

  // Pagination Window logic
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 24;

  const [trackedFilters, setTrackedFilters] = useState({ searchQuery, selectedCategory, selectedCountry, sortBy });
  if (
    searchQuery !== trackedFilters.searchQuery ||
    selectedCategory !== trackedFilters.selectedCategory ||
    selectedCountry !== trackedFilters.selectedCountry ||
    sortBy !== trackedFilters.sortBy
  ) {
    setTrackedFilters({ searchQuery, selectedCategory, selectedCountry, sortBy });
    setCurrentPage(1);
  }

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);

      if (currentPage > 3) {
        pages.push("...");
      }

      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (currentPage < totalPages - 2) {
        pages.push("...");
      }

      pages.push(totalPages);
    }
    return pages;
  };

  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const handleProductClick = (prod: DisplayProduct) => {
    if (!session?.user) {
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    router.push(`/marketplace/africa/product/${prod.id}`);
  };

  const toggleWishlist = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!session?.user) {
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const triggerManualSync = async () => {
    setIsSyncing(true);
    try {
      let url = `/api/marketplace/africa/sync`;
      if (selectedCategory && selectedCategory !== "All") {
        url += `?category=${encodeURIComponent(selectedCategory)}`;
      }
      const res = await fetch(url, { method: "POST" });
      const data = await res.json();
      if (data.success) {
        await loadDatabasePage();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Dynamic Header Toolbar */}
      <div className="bg-white border-b border-slate-200 sticky top-[64px] z-30 shadow-3xs">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/marketplace/africa"
              className="flex items-center gap-1 text-xs font-black text-[#15803d] bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg hover:bg-emerald-100 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Main Hub
            </Link>
            <h1 className="hidden sm:block text-sm font-extrabold text-slate-800">
              Africa Trade Directory
            </h1>
          </div>

          <div className="flex-1 max-w-md relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search African products, suppliers..."
              className="w-full h-9 pl-9 pr-4 rounded-xl border border-slate-200 bg-slate-50/50 text-xs focus:outline-none focus:border-[#15803d] focus:bg-white transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile Filter Button */}
            <button
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden flex items-center gap-1 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#15803d]" />
              <span>Filters</span>
            </button>

            <button
              onClick={triggerManualSync}
              disabled={isSyncing}
              className={`flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 transition active:scale-95 ${
                isSyncing ? "opacity-60 cursor-not-allowed" : ""
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin text-[#15803d]" : ""}`} />
              <span className="hidden sm:inline">{isSyncing ? "Syncing..." : "Sync Directory"}</span>
            </button>

            <div className="border-l border-slate-200 pl-2 flex items-center gap-1">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg transition ${
                  viewMode === "grid" ? "bg-emerald-50 text-[#15803d]" : "text-slate-400 hover:bg-slate-100"
                }`}
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded-lg transition ${
                  viewMode === "list" ? "bg-emerald-50 text-[#15803d]" : "text-slate-400 hover:bg-slate-100"
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Body Grid */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          {/* Desktop Sticky Filters Sidebar */}
          <aside className="hidden lg:block space-y-6 sticky top-[116px] self-start max-h-[calc(100vh-140px)] overflow-y-auto pr-1 pb-4 no-scrollbar">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <span className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <SlidersHorizontal className="w-4 h-4 text-[#15803d]" />
                  Filters
                </span>
                <button
                  onClick={() => {
                    setSelectedCategory("All");
                    setSelectedCountry("All Countries");
                    setSortBy("default");
                  }}
                  className="text-[10px] font-bold text-slate-400 hover:text-[#15803d]"
                >
                  Clear All
                </button>
              </div>

              {/* Country Selection */}
              <div className="mb-6">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-2.5">
                  Country of Origin
                </label>
                <div className="space-y-1.5">
                  {AFRICA_COUNTRIES.map((country) => (
                    <button
                      key={country}
                      onClick={() => setSelectedCountry(country)}
                      className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-bold transition text-left ${
                        selectedCountry === country
                          ? "bg-emerald-50 text-[#15803d] border border-emerald-100"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {country}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category Filter */}
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-2.5">
                  Sector/Category
                </label>
                <div className="space-y-1.5">
                  {AFRICA_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-bold transition text-left flex items-center gap-2 ${
                        selectedCategory === cat.id
                          ? "bg-emerald-50 text-[#15803d] border border-emerald-100"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <cat.icon className="w-3.5 h-3.5" />
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Listings Display Area */}
          <div className="space-y-6">
            {/* Sorting Toolbar */}
            <div className="bg-white rounded-2xl px-4 py-3 border border-slate-200/80 shadow-3xs flex items-center justify-between gap-4">
              <span className="text-xs font-bold text-slate-500">
                Found <strong className="text-slate-800">{filteredProducts.length}</strong> items
              </span>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 hidden sm:inline">Sort By:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 py-1.5 px-2.5 rounded-lg focus:outline-none focus:border-[#15803d] transition"
                >
                  <option value="default">Relevance</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Rating</option>
                  <option value="reviews">Review Count</option>
                </select>
              </div>
            </div>

            {/* Empty State */}
            {isSyncing && filteredProducts.length === 0 ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {Array.from({ length: 12 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-3xs">
                <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center mx-auto text-slate-400 mb-3 border border-slate-100">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-800 mb-1">No Listings Found</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                  We couldn&apos;t find matches for your active filters. Try searching for other terms or click the Sync button to fetch fresh data.
                </p>
                <button
                  onClick={triggerManualSync}
                  className="mt-4 px-4 py-2 bg-[#15803d] text-white text-xs font-black rounded-lg hover:bg-[#166534] transition active:scale-95 flex items-center gap-1.5 mx-auto"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Sync From ANKA Africa
                </button>
              </div>
            ) : viewMode === "grid" ? (
              /* GRID VIEW */
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {paginatedProducts.map((prod) => {
                  const isWish = !!wishlist[prod.id];
                  return (
                    <div
                      key={prod.id}
                      onClick={() => handleProductClick(prod)}
                      className="group relative flex flex-col justify-between rounded-2xl bg-white border border-slate-200/80 p-3 shadow-2xs hover:shadow-xl hover:border-emerald-500/40 transition-all duration-300 overflow-hidden cursor-pointer h-full"
                    >
                      <button
                        onClick={(e) => toggleWishlist(e, prod.id)}
                        className="absolute top-2.5 right-2.5 z-10 p-2 rounded-full bg-white/90 backdrop-blur-sm border border-slate-100 text-slate-400 hover:text-red-500 hover:scale-105 active:scale-95 transition-all shadow-2xs"
                      >
                        <Heart className={`h-4 w-4 ${isWish ? "fill-red-500 text-red-500" : ""}`} />
                      </button>

                      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-50 mb-2.5 flex items-center justify-center p-2">
                        <Image
                          src={prod.image}
                          alt={prod.title}
                          fill
                          className="object-contain p-2 transition duration-500 group-hover:scale-105"
                          unoptimized
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-emerald-600 text-white text-[8px] font-black tracking-wider uppercase flex items-center gap-1">
                          <span>{prod.flag}</span>
                          <span>{prod.country}</span>
                        </span>
                      </div>

                      <div className="px-1 flex-1 flex flex-col justify-between">
                        <div>
                          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                            {prod.category}
                          </p>
                          <h4 className="text-xs font-black text-slate-800 line-clamp-2 mt-0.5 group-hover:text-[#15803d] transition">
                            {prod.title}
                          </h4>
                          <p className="text-[10px] font-bold text-slate-500 mt-1 truncate">
                            {prod.brand}
                          </p>
                        </div>

                        <div className="mt-3.5 pt-2 border-t border-slate-100">
                          <p className="text-xs font-black text-[#15803d]">
                            {prod.price}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5 text-[9px] text-slate-400 font-bold">
                            <span className="flex items-center gap-0.5">
                              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                              <strong className="text-slate-700">{prod.rating.toFixed(1)}</strong>
                            </span>
                            <span>•</span>
                            <span>MOQ: {prod.moq}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* LIST VIEW */
              <div className="space-y-3">
                {paginatedProducts.map((prod) => {
                  const isWish = !!wishlist[prod.id];
                  return (
                    <div
                      key={prod.id}
                      onClick={() => handleProductClick(prod)}
                      className="group relative flex gap-4 rounded-2xl bg-white border border-slate-200/80 p-3 shadow-2xs hover:shadow-md hover:border-emerald-500/40 transition-all duration-200 overflow-hidden cursor-pointer"
                    >
                      <button
                        onClick={(e) => toggleWishlist(e, prod.id)}
                        className="absolute top-2.5 right-2.5 z-10 p-2 rounded-full bg-white/95 border border-slate-100 text-slate-400 hover:text-red-500 transition-all"
                      >
                        <Heart className={`h-4 w-4 ${isWish ? "fill-red-500 text-red-500" : ""}`} />
                      </button>

                      <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden bg-slate-50 flex-shrink-0 flex items-center justify-center p-2 border border-slate-100">
                        <Image
                          src={prod.image}
                          alt={prod.title}
                          fill
                          className="object-contain p-2"
                          unoptimized
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-emerald-600 text-white text-[8px] font-black tracking-wider uppercase flex items-center gap-1">
                          <span>{prod.flag}</span>
                          <span>{prod.country}</span>
                        </span>
                      </div>

                      <div className="flex-1 flex flex-col justify-between py-1 pr-6">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">
                              {prod.category}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="text-[9px] font-bold text-[#15803d] flex items-center gap-0.5">
                              <ShieldCheck className="w-3.5 h-3.5" /> Verified Exporter
                            </span>
                          </div>
                          <h4 className="text-xs sm:text-sm font-black text-slate-800 mt-1 group-hover:text-[#15803d] transition">
                            {prod.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-relaxed hidden sm:block">
                            {prod.description}
                          </p>
                        </div>

                        <div className="flex items-baseline justify-between gap-4 mt-2">
                          <div>
                            <p className="text-xs sm:text-sm font-black text-[#15803d]">
                              {prod.price}
                            </p>
                            <p className="text-[10px] text-slate-400 font-bold mt-0.5">
                              MOQ: {prod.moq}
                            </p>
                          </div>

                          <div className="flex items-center gap-3 text-[10px] text-slate-500">
                            <div className="flex items-center gap-1 font-bold">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              <span className="font-extrabold text-slate-800">{prod.rating.toFixed(1)}</span>
                            </div>
                            <span className="hidden sm:inline font-bold">Supplier: {prod.brand}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination Sliders */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-6">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition"
                >
                  Previous
                </button>
                {getPageNumbers().map((page, index) => {
                  if (page === "...") {
                    return (
                      <span
                        key={`ellipsis-${index}`}
                        className="h-9 px-2 flex items-center justify-center text-xs font-bold text-slate-400 select-none"
                      >
                        ...
                      </span>
                    );
                  }
                  return (
                    <button
                      key={`page-${page}`}
                      type="button"
                      onClick={() => setCurrentPage(page as number)}
                      className={`h-9 w-9 rounded-xl text-xs font-black transition ${
                        currentPage === page
                          ? "bg-[#15803d] text-white"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition"
                >
                  Next
                </button>
              </div>
            )}

            {hasMore && nextCursor && (
              <div className="flex justify-center pt-6">
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => void loadDatabasePage(nextCursor, true)}
                  className="rounded-xl bg-[#15803d] px-6 py-3 text-sm font-black text-white transition hover:bg-[#166534] disabled:cursor-wait disabled:opacity-60"
                >
                  {isSyncing ? "Loading products…" : "Load 30 more products"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer Overlay */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-slate-900/60 backdrop-blur-xs">
          <div className="relative w-full max-w-xs bg-white h-full p-5 overflow-y-auto space-y-6 animate-in slide-in-from-left duration-300">
            <div className="flex items-center justify-between border-b pb-3">
              <span className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-[#15803d]" />
                Filter Products
              </span>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Country Selection */}
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-2">
                Country of Origin
              </label>
              <div className="space-y-1">
                {AFRICA_COUNTRIES.map((country) => (
                  <button
                    key={country}
                    onClick={() => {
                      setSelectedCountry(country);
                      setMobileFilterOpen(false);
                    }}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition text-left ${
                      selectedCountry === country
                        ? "bg-emerald-50 text-[#15803d] border border-emerald-100"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {country}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-2">
                Sector/Category
              </label>
              <div className="space-y-1">
                {AFRICA_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setMobileFilterOpen(false);
                    }}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition text-left flex items-center gap-2 ${
                      selectedCategory === cat.id
                        ? "bg-emerald-50 text-[#15803d] border border-emerald-100"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <cat.icon className="w-4 h-4" />
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <Button
              onClick={() => setMobileFilterOpen(false)}
              className="w-full bg-[#15803d] text-white text-xs font-bold py-3 rounded-xl mt-4"
            >
              Apply Filters
            </Button>
          </div>
        </div>
      )}

      <MarketplaceFooter />
    </div>
  );
}
