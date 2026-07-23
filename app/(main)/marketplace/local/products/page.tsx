"use client";

import React, { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  Search,
  Grid,
  List,
  ShieldCheck,
  Package,
  ArrowRight,
  Heart,
  X,
  SlidersHorizontal,
  MapPin,
  Phone,
  PhoneCall,
  Star,
  ShieldAlert,
  ChevronDown,
  ArrowLeft,
  LayoutGrid,
  RefreshCw,
} from "lucide-react";

// Directly import products from files/jiji-ethiopia-products.json
import jijiProductsJson from "@/files/jiji-ethiopia-products.json";

import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { LOCAL_MARKETPLACE_CATEGORIES } from "@/features/marketplaces/data/marketplace-categories";

interface RawProduct {
  id: string;
  title: string;
  price: string;
  category: string;
  location: string;
  condition: string;
  image: string;
  contact: string;
  verifiedSeller: boolean;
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
  isJiji: boolean;
}

// Map the local marketplace non-classified items for a rich consolidated listing database
const localMarketplaceItems = [
  {
    id: "prod-2",
    title: "Leather Handbag Made in Ethiopia",
    subtitle: "100% Genuine Full-Grain Calfskin",
    brand: "Sheba Leather",
    price: "ETB 2,450",
    rating: 4.6,
    reviews: 86,
    image: "/leather_backpack.png",
    category: "Fashion & Apparel",
    location: "Hawassa",
    condition: "Brand New",
    contact: "+251912456780",
    verifiedSeller: true,
    description: "Crafted by master artisans in Addis Ababa. 100% high-grade genuine Ethiopian leather, durable and stylish."
  },
  {
    id: "prod-4",
    title: "Handwoven Basket Ethiopian Craft",
    subtitle: "Traditional Decorative Mesob Craft",
    brand: "Habesha Crafts",
    price: "ETB 1,200",
    rating: 4.7,
    reviews: 64,
    image: "/mesob_basket.png",
    category: "Furniture & Decor",
    location: "Lalibela",
    condition: "Brand New",
    contact: "+251914456782",
    verifiedSeller: false,
    description: "Authentic handwoven traditional Mesob basket, beautifully colored with natural dyes. Excellent for home decor."
  },
  {
    id: "prod-5",
    title: "Men's Casual Shoes High Quality",
    subtitle: "Handcrafted Premium Leather Sneakers",
    brand: "Addis Footwear",
    price: "ETB 1,800",
    rating: 4.5,
    reviews: 92,
    image: "/casual_sneakers.png",
    category: "Fashion & Apparel",
    location: "Mojo",
    condition: "Brand New",
    contact: "+251915456783",
    verifiedSeller: true,
    description: "Highly comfortable and durable leather sneakers. Handcrafted locally using premium calf leather."
  },
  {
    id: "prod-6",
    title: "Wooden Coffee Table Modern Design",
    subtitle: "Solid Handcrafted Wanza Wood Table",
    brand: "Lomi Furniture",
    price: "ETB 3,900",
    rating: 4.8,
    reviews: 71,
    image: "/wooden-coffee-table.png",
    category: "Furniture & Decor",
    location: "Addis Ababa",
    condition: "Brand New",
    contact: "+251916456784",
    verifiedSeller: true,
    description: "Beautiful modern design coffee table made from solid native Wanza wood. Treated and polished."
  },
];

const LOCAL_CATEGORIES = [
  { id: "All", label: "All Categories", icon: LayoutGrid },
  ...LOCAL_MARKETPLACE_CATEGORIES,
];

const DISTRICTS_ADDIS = [
  "All Locations",
  "Bole",
  "CMC",
  "Summit",
  "Lebu",
  "Megenagna",
  "Piassa",
  "Adama",
  "Hawassa",
];

const formatPhoneNumber = (num?: string) => {
  if (!num) return "";
  if (num.startsWith("+251") && num.length === 13) {
    return `${num.slice(0, 4)} ${num.slice(4, 6)} ${num.slice(6, 9)} ${num.slice(9)}`;
  }
  return num;
};

export default function LocalClassifiedProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; location?: string; category?: string }> }) {
  const resolvedParams = React.use(searchParams);
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const initialQuery = resolvedParams.q || "";
  const initialLocation = resolvedParams.location || "All Locations";
  const initialCategory = resolvedParams.category || "All";
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedDistrict, setSelectedDistrict] = useState(initialLocation);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<"newest" | "price-asc" | "price-desc">("newest");
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});
  const [selectedProduct, setSelectedProduct] = useState<DisplayProduct | null>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 480);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [listings, setListings] = useState<RawProduct[]>(jijiProductsJson as RawProduct[]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  useEffect(() => {
    // Initial fetch to load any new items since static build
    fetch("/api/marketplace/local/sync")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.listings) {
          setListings(data.listings);
        }
      })
      .catch((err) => console.error("Error loading synced listings:", err));
  }, []);

  const handleSyncListings = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/marketplace/local/sync", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setSyncStatus(`Successfully synced! Found ${data.newItemsScraped} new listings.`);
        
        const getRes = await fetch("/api/marketplace/local/sync");
        const getData = await getRes.json();
        if (getData.success && getData.listings) {
          setListings(getData.listings);
        }
        
        setTimeout(() => setSyncStatus(null), 5000);
      } else {
        setSyncStatus(`Sync issue: ${data.error}`);
      }
    } catch (err: any) {
      setSyncStatus(`Sync error: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const [trackedSearchParams, setTrackedSearchParams] = useState({
    q: resolvedParams.q,
    location: resolvedParams.location,
    category: resolvedParams.category,
  });
  if (
    resolvedParams.q !== trackedSearchParams.q ||
    resolvedParams.location !== trackedSearchParams.location ||
    resolvedParams.category !== trackedSearchParams.category
  ) {
    setTrackedSearchParams({ q: resolvedParams.q, location: resolvedParams.location, category: resolvedParams.category });
    if (resolvedParams.q !== undefined) {
      setSearchQuery(resolvedParams.q || "");
    }
    if (resolvedParams.location !== undefined) {
      setSelectedDistrict(resolvedParams.location || "All Locations");
    }
    if (resolvedParams.category !== undefined) {
      setSelectedCategory(resolvedParams.category || "All");
    }
  }

  // Background sync for selected category or search query
  useEffect(() => {
    if (!searchQuery && selectedCategory === "All") return;

    const controller = new AbortController();
    const triggerBgSync = async () => {
      try {
        const url = new URL("/api/marketplace/local/sync", window.location.origin);
        if (selectedCategory !== "All") {
          url.searchParams.set("category", selectedCategory);
        }
        if (searchQuery) {
          url.searchParams.set("q", searchQuery);
        }

        const res = await fetch(url.toString(), {
          method: "POST",
          signal: controller.signal,
        });
        const data = await res.json();
        if (data.success && data.newItemsScraped > 0) {
          const getRes = await fetch("/api/marketplace/local/sync");
          const getData = await getRes.json();
          if (getData.success && getData.listings) {
            setListings(getData.listings);
          }
        }
      } catch (err: any) {
        if (err.name !== "AbortError") {
          console.error("Background sync error:", err);
        }
      }
    };

    const timeout = setTimeout(triggerBgSync, 1200);
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [searchQuery, selectedCategory]);

  // Construct master unified database
  const masterProducts: DisplayProduct[] = useMemo(() => {
    // 1. Map dynamic local listings items
    const rawListingsings = listings.map((item) => {
      // Parse price to numeric value for sorting
      const cleanPrice = item.price.replace(/[^\d]/g, "");
      const priceNum = cleanPrice ? parseInt(cleanPrice) : 0;
      
      // Map JSON category to standardized LOCAL_CATEGORIES
      let mappedCat = "Electronics";
      if (item.category === "Vehicles") mappedCat = "Vehicles";
      else if (item.category === "Mobile Phones" || item.category === "Electronics") mappedCat = "Electronics";
      else if (item.category === "Real Estate") mappedCat = "Real Estate";
      else if (item.category === "Furniture") mappedCat = "Furniture & Decor";
      else if (item.category === "Fashion") mappedCat = "Fashion & Apparel";

      return {
        id: item.id,
        title: item.title,
        subtitle: `${item.condition} • ${item.location}`,
        category: mappedCat,
        price: item.price,
        priceNum,
        image: item.image,
        brand: "Classified Ad",
        contact: item.contact,
        location: item.location,
        condition: item.condition,
        verified: item.verifiedSeller,
        description: item.description,
        rating: item.verifiedSeller ? 4.9 : 4.5,
        reviews: 8 + (item.title.charCodeAt(0) % 20),
        isJiji: true,
      };
    });

    // 2. Map standard marketplace items
    const mappedLocalItems = localMarketplaceItems.map((item) => {
      const cleanPrice = item.price.replace(/[^\d]/g, "");
      const priceNum = cleanPrice ? parseInt(cleanPrice) : 0;

      return {
        id: item.id,
        title: item.title,
        subtitle: item.subtitle,
        category: item.category,
        price: item.price,
        priceNum,
        image: item.image,
        brand: item.brand,
        contact: item.contact,
        location: item.location,
        condition: item.condition,
        verified: item.verifiedSeller,
        description: item.description,
        rating: item.rating,
        reviews: item.reviews,
        isJiji: false,
      };
    });

    return [...rawListingsings, ...mappedLocalItems];
  }, [listings]);

  // Filter & Sort Logic
  const filteredProducts = useMemo(() => {
    const result = masterProducts.filter((item) => {
      // 1. Search Query
      const matchesSearch =
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.brand.toLowerCase().includes(searchQuery.toLowerCase());

      // 2. Category Filter
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;

      // 3. District/Location Filter
      const matchesLocation =
        selectedDistrict === "All Locations" ||
        item.location.toLowerCase().includes(selectedDistrict.toLowerCase());

      const matchesVerified = !verifiedOnly || item.verified;

      return matchesSearch && matchesCategory && matchesLocation && matchesVerified;
    });

    // Sort
    if (sortBy === "newest") {
      result.sort((a, b) => b.reviews - a.reviews); // Simulate newest by sorting reviews/activity
    } else if (sortBy === "price-asc") {
      result.sort((a, b) => a.priceNum - b.priceNum);
    } else if (sortBy === "price-desc") {
      result.sort((a, b) => b.priceNum - a.priceNum);
    }

    return result;
  }, [masterProducts, searchQuery, selectedCategory, selectedDistrict, sortBy, verifiedOnly]);

  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 36;

  const [trackedFilters, setTrackedFilters] = useState({ searchQuery, selectedCategory, selectedDistrict, sortBy, verifiedOnly });
  if (
    searchQuery !== trackedFilters.searchQuery ||
    selectedCategory !== trackedFilters.selectedCategory ||
    selectedDistrict !== trackedFilters.selectedDistrict ||
    sortBy !== trackedFilters.sortBy ||
    verifiedOnly !== trackedFilters.verifiedOnly
  ) {
    setTrackedFilters({ searchQuery, selectedCategory, selectedDistrict, sortBy, verifiedOnly });
    setCurrentPage(1);
  }

  const activeFilterCount =
    (selectedCategory !== "All" ? 1 : 0) +
    (selectedDistrict !== "All Locations" ? 1 : 0) +
    (verifiedOnly ? 1 : 0);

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
    router.push(`/marketplace/local/product/${prod.id}`);
  };

  const handleWishlistClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!session?.user) {
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] text-slate-900 font-sans pb-0 pt-6">
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-10 space-y-6 pb-6">

        {/* ── MAIN LAYOUT WRAPPER ── */}
        <div className="grid grid-cols-1 min-w-0 gap-6 lg:grid-cols-[280px_1fr]">
          
          {/* 1. SIDEBAR FILTER OPTIONS (Desktop only) */}
          <aside className="hidden lg:block space-y-5 sticky top-[126px] self-start max-h-[calc(100vh-160px)] overflow-y-auto pr-1 pb-4 no-scrollbar">
            {/* Category selection */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-4">
                Categories
              </h3>
              <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1 no-scrollbar" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
                {LOCAL_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                      selectedCategory === cat.id
                        ? "bg-emerald-50 text-[#008751]"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <cat.icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{cat.label}</span>
                    </span>
                    <ArrowRight className={`w-3.5 h-3.5 text-slate-300 transition-transform ${selectedCategory === cat.id ? "translate-x-0.5 text-[#008751]" : "opacity-0"}`} />
                  </button>
                ))}
              </div>
            </div>

            {/* Quick trust metrics */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">
                Verification Status
              </h3>
              <div className="space-y-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-black text-slate-800 uppercase tracking-wider leading-none">Verified Advertisers</h4>
                    <p className="text-[9.5px] text-slate-400 font-medium mt-0.5">Checked by TradeEthiopia</p>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* 2. PRODUCTS GRID / CONTENT LISTINGS */}
          <div className="space-y-4 min-w-0">
            
            {/* Mobile App-style Search Bar (Mobile only) */}
            <div className="lg:hidden flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search classifieds, brands, categories..."
                  className="w-full rounded-2xl border border-slate-200/80 bg-white pl-10 pr-9 py-3 text-xs font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-medium shadow-2xs outline-none focus:border-[#008751] focus:ring-2 focus:ring-[#008751]/15 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full bg-slate-100 text-slate-500 active:scale-90 transition-transform"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="relative shrink-0 flex items-center justify-center w-11 h-11 rounded-2xl bg-[#008751] text-white shadow-md shadow-emerald-900/10 active:scale-95 transition-transform"
              >
                <SlidersHorizontal className="w-4.5 h-4.5" />
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-[9px] font-black text-slate-900 border-2 border-[#f4f6f8]">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Scrollable Categories Strip (Mobile only) */}
            <div className="lg:hidden flex gap-2 overflow-x-auto pb-1 scrollbar-none snap-x snap-mandatory -mx-4 px-4">
              {LOCAL_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[11px] font-black transition-all whitespace-nowrap snap-start active:scale-95 ${
                      isSelected
                        ? "bg-[#008751] text-white shadow-md shadow-emerald-900/15"
                        : "bg-white border border-slate-200/80 text-slate-600"
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-white" : "text-emerald-600"}`} />
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Active Filter Chips (Mobile only) */}
            {activeFilterCount > 0 && (
              <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto scrollbar-none -mx-4 px-4">
                {selectedCategory !== "All" && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("All")}
                    className="flex items-center gap-1 shrink-0 pl-3 pr-2 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#008751] text-[10px] font-bold whitespace-nowrap"
                  >
                    {selectedCategory} <X className="w-3 h-3" />
                  </button>
                )}
                {selectedDistrict !== "All Locations" && (
                  <button
                    type="button"
                    onClick={() => setSelectedDistrict("All Locations")}
                    className="flex items-center gap-1 shrink-0 pl-3 pr-2 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#008751] text-[10px] font-bold whitespace-nowrap"
                  >
                    <MapPin className="w-3 h-3" /> {selectedDistrict} <X className="w-3 h-3" />
                  </button>
                )}
                {verifiedOnly && (
                  <button
                    type="button"
                    onClick={() => setVerifiedOnly(false)}
                    className="flex items-center gap-1 shrink-0 pl-3 pr-2 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#008751] text-[10px] font-bold whitespace-nowrap"
                  >
                    <ShieldCheck className="w-3 h-3" /> Verified only <X className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("All");
                    setSelectedDistrict("All Locations");
                    setVerifiedOnly(false);
                  }}
                  className="shrink-0 px-2.5 py-1.5 rounded-full text-[10px] font-black text-slate-400 whitespace-nowrap"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Filter toolbar showing search results status */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
              <div className="space-y-0.5 flex items-center justify-between sm:block">
                <div>
                  <p className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                    Classified listings
                  </p>
                  <p className="text-[10.5px] text-slate-500 font-medium">
                    <span className="text-[#008751] font-black">{filteredProducts.length}</span> listings in {selectedDistrict} ({selectedCategory})
                  </p>
                </div>
                {/* Sync Button — icon only on mobile */}
                <button
                  type="button"
                  onClick={handleSyncListings}
                  disabled={isSyncing}
                  className="sm:hidden flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 bg-white active:scale-90 transition-all disabled:opacity-50 shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${isSyncing ? "animate-spin" : ""}`} />
                </button>
              </div>

              {/* Toolbar Controls */}
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">

                {/* Sync Button — full label on tablet/desktop */}
                <button
                  type="button"
                  onClick={handleSyncListings}
                  disabled={isSyncing}
                  className="hidden sm:flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:scale-95 transition-all px-3.5 py-2 text-xs font-bold text-slate-700 disabled:opacity-50 shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${isSyncing ? "animate-spin" : ""}`} />
                  {isSyncing ? "Syncing..." : "Sync"}
                </button>

                {/* Mobile Filter Button (tablet only — phones use the search-row icon) */}
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="hidden sm:flex lg:hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 active:scale-95 transition-all"
                >
                  <SlidersHorizontal className="w-4 h-4 text-emerald-600" />
                  Filters
                </button>

                {/* Sort Option */}
                <div className="flex items-center gap-1.5 flex-1 sm:flex-initial">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider hidden sm:inline">Sort:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as "newest" | "price-asc" | "price-desc")}
                    className="flex-1 sm:flex-initial rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 outline-none cursor-pointer focus:border-[#008751]"
                  >
                    <option value="newest">Most Active</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>
                </div>

                <div className="h-5 w-px bg-slate-200 hidden sm:block" />

                {/* View Mode controls */}
                <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200 shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={`p-1.5 rounded-lg transition-all ${
                      viewMode === "grid" ? "bg-white text-emerald-700 shadow-2xs" : "text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    <Grid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`p-1.5 rounded-lg transition-all ${
                      viewMode === "list" ? "bg-white text-emerald-700 shadow-2xs" : "text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {syncStatus && (
              <div className="bg-emerald-50/90 backdrop-blur-xs border border-emerald-200/80 text-emerald-800 text-xs font-bold px-4 py-3 rounded-2xl flex items-center gap-2.5 animate-fade-in shadow-2xs">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
                {syncStatus}
              </div>
            )}

            {/* Product card Grid / List container */}
            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center max-w-lg mx-auto space-y-3.5">
                <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">No Listings Found</h3>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  We couldn&apos;t find any listings matching your search parameters. Try updating your filters or changing your location.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("All");
                    setSelectedDistrict("All Locations");
                  }}
                  className="rounded-xl bg-[#008751] text-white px-5 py-2.5 text-xs font-bold shadow-md hover:bg-[#007043]"
                >
                  Reset All Filters
                </button>
              </div>
            ) : viewMode === "grid" ? (
              /* GRID VIEW — MOBILE APP STYLE PRODUCT CARDS */
              <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4">
                {paginatedProducts.map((prod) => {
                  const isWishlisted = !!wishlist[prod.id];
                  return (
                    <div
                      key={prod.id}
                      onClick={() => handleProductClick(prod)}
                      className="group relative flex flex-col justify-between rounded-[20px] bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(15,23,42,0.06)] hover:shadow-xl hover:border-[#008751]/40 active:scale-[0.98] transition-all duration-200 overflow-hidden cursor-pointer h-full"
                    >
                      {/* Image block */}
                      <div className="relative aspect-square w-full overflow-hidden bg-gradient-to-b from-slate-50 to-slate-100 flex items-center justify-center">
                        <Image
                          src={prod.image}
                          alt={prod.title}
                          fill
                          className="object-contain p-3 transition duration-500 group-hover:scale-105"
                          unoptimized
                        />

                        {/* Top badges row */}
                        <div className="absolute top-2 left-2 right-2 flex items-start justify-between">
                          <div className="flex flex-col gap-1">
                            {prod.isJiji && (
                              <span className="px-1.5 py-0.5 rounded-md bg-[#008751] text-white text-[7.5px] font-black tracking-wider uppercase shadow-sm w-fit">
                                Classified
                              </span>
                            )}
                            {prod.verified && (
                              <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-white/95 backdrop-blur-sm text-emerald-700 text-[7.5px] font-black uppercase shadow-sm w-fit">
                                <ShieldCheck className="w-2.5 h-2.5" /> Verified
                              </span>
                            )}
                          </div>

                          <button
                            onClick={(e) => handleWishlistClick(e, prod.id)}
                            className="p-1.5 rounded-full bg-white/90 backdrop-blur-sm border border-slate-100 text-slate-400 hover:text-red-500 active:scale-90 transition-all shadow-2xs shrink-0"
                          >
                            <Heart className={`h-3.5 w-3.5 ${isWishlisted ? "fill-red-500 text-red-500" : ""}`} />
                          </button>
                        </div>

                        {/* Condition ribbon bottom-left of image */}
                        <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded-md bg-amber-50/95 backdrop-blur-sm text-amber-800 text-[7.5px] font-extrabold border border-amber-200/60 shadow-sm">
                          {prod.condition}
                        </span>
                      </div>

                      {/* Content block */}
                      <div className="flex-1 flex flex-col justify-between gap-1.5 p-2.5 sm:p-3">
                        <div className="space-y-0.5">
                          <span className="text-[8.5px] font-black text-[#008751] uppercase tracking-wider line-clamp-1">{prod.brand}</span>
                          <h3 className="text-[12px] sm:text-xs font-bold text-slate-900 line-clamp-2 leading-snug min-h-[2.2em] group-hover:text-[#008751] transition-colors">{prod.title}</h3>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-end justify-between gap-1">
                            <p className="text-sm sm:text-base font-black text-[#008751] leading-none">{prod.price}</p>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              <span className="text-[10px] font-bold text-slate-700">{prod.rating.toFixed(1)}</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-100">
                            {prod.location && (
                              <span className="flex items-center gap-0.5 text-[9.5px] text-slate-400 font-bold truncate">
                                <MapPin className="w-2.5 h-2.5 text-emerald-600 shrink-0" /> <span className="truncate">{prod.location.split(",")[0]}</span>
                              </span>
                            )}
                            {prod.contact && (
                              <a
                                href={`tel:${prod.contact}`}
                                onClick={(e) => e.stopPropagation()}
                                className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-700 active:scale-90 transition-transform shrink-0"
                              >
                                <Phone className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* LIST VIEW — MOBILE APP STYLE ROW CARDS */
              <div className="space-y-3">
                {paginatedProducts.map((prod) => {
                  const isWishlisted = !!wishlist[prod.id];
                  return (
                    <div
                      key={prod.id}
                      onClick={() => handleProductClick(prod)}
                      className="group bg-white rounded-2xl border border-slate-200/70 shadow-[0_1px_3px_rgba(15,23,42,0.06)] hover:shadow-lg hover:border-[#008751]/30 active:scale-[0.99] transition-all duration-200 flex gap-3 p-2.5 sm:p-4 cursor-pointer"
                    >
                      {/* Image column */}
                      <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-xl overflow-hidden bg-gradient-to-b from-slate-50 to-slate-100 flex-shrink-0 flex items-center justify-center p-2 border border-slate-100">
                        <Image
                          src={prod.image}
                          alt={prod.title}
                          fill
                          className="object-contain p-2"
                          unoptimized
                        />
                        {prod.isJiji && (
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#008751] text-white text-[7px] sm:text-[8px] font-black tracking-wider uppercase shadow-sm">
                            Classified
                          </span>
                        )}
                      </div>

                      {/* Content column */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="space-y-0.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[9px] sm:text-[9.5px] font-black text-[#008751] uppercase tracking-wider">{prod.brand}</span>
                                <span className="text-[8px] sm:text-[8.5px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200/40 font-extrabold">
                                  {prod.condition}
                                </span>
                                {prod.verified && (
                                  <span className="hidden sm:flex items-center gap-0.5 text-[8.5px] px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200/50 font-extrabold">
                                    <ShieldCheck className="w-2.5 h-2.5" /> Verified
                                  </span>
                                )}
                              </div>
                              <h3 className="text-[13px] sm:text-base font-bold text-slate-900 group-hover:text-[#008751] transition-colors mt-0.5 leading-tight line-clamp-2 sm:line-clamp-1">{prod.title}</h3>
                              <p className="hidden sm:block text-xs text-slate-500 font-medium line-clamp-1 mt-0.5">{prod.subtitle}</p>
                              {prod.location && (
                                <span className="sm:hidden flex items-center gap-0.5 text-[9.5px] text-slate-400 font-bold mt-0.5">
                                  <MapPin className="w-2.5 h-2.5 text-emerald-600 shrink-0" /> <span className="truncate">{prod.location}</span>
                                </span>
                              )}
                            </div>
                            <button
                              onClick={(e) => handleWishlistClick(e, prod.id)}
                              className="p-1.5 sm:p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-red-500 active:scale-90 transition-all shrink-0"
                            >
                              <Heart className={`h-4 w-4 sm:h-4.5 sm:w-4.5 ${isWishlisted ? "fill-red-500 text-red-500" : ""}`} />
                            </button>
                          </div>

                          <p className="hidden sm:block text-xs text-slate-600 line-clamp-2 leading-relaxed pt-1.5 font-medium">
                            {prod.description}
                          </p>
                        </div>

                        {/* Bottom Row */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 sm:pt-3 mt-1 border-t border-slate-100/80">
                          <div className="flex items-center gap-2.5 sm:gap-4">
                            <span className="text-sm sm:text-base font-black text-[#008751]">{prod.price}</span>
                            <div className="flex items-center gap-1 text-[10px] sm:text-xs text-slate-500">
                              <Star className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-amber-400 text-amber-400" />
                              <span className="font-extrabold text-slate-800">{prod.rating.toFixed(1)}</span>
                            </div>
                            {prod.location && (
                              <span className="hidden sm:flex items-center gap-0.5 text-xs text-slate-500 font-bold">
                                <MapPin className="w-3 h-3 text-emerald-600" /> {prod.location}
                              </span>
                            )}
                          </div>
                          {prod.contact && (
                            <a
                              href={`tel:${prod.contact}`}
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-1 text-[10px] font-bold active:scale-95 transition-transform shrink-0"
                            >
                              <Phone className="w-3 h-3" />
                              <span className="hidden xs:inline sm:inline">{formatPhoneNumber(prod.contact)}</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between sm:justify-center gap-2 pt-6">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white h-10 w-10 sm:h-auto sm:w-auto sm:px-4 sm:py-2 text-xs font-black text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 hover:bg-slate-50 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5 sm:hidden" />
                  <span className="hidden sm:inline">Previous</span>
                </button>

                {/* Compact "Page X of Y" — mobile only */}
                <span className="sm:hidden text-xs font-black text-slate-600">
                  Page {currentPage} <span className="text-slate-300 font-medium">of</span> {totalPages}
                </span>

                {/* Numbered pages — tablet/desktop only */}
                <div className="hidden sm:flex items-center gap-2">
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
                            ? "bg-[#008751] text-white"
                            : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {page}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white h-10 w-10 sm:h-auto sm:w-auto sm:px-4 sm:py-2 text-xs font-black text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 hover:bg-slate-50 transition"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ArrowRight className="w-3.5 h-3.5 sm:hidden" />
                </button>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* ── MOBILE SLIDING FILTERS MODAL Drawer ── */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileFilterOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-h-[86vh] flex flex-col bg-white rounded-t-[28px] shadow-2xl animate-in slide-in-from-bottom duration-250"
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1 shrink-0">
              <div className="h-1.5 w-10 rounded-full bg-slate-200" />
            </div>

            <div className="flex items-center justify-between px-5 pt-1 pb-3 border-b border-slate-100 shrink-0">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">Filter Classifieds</h3>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 active:scale-90 text-slate-500 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable filter body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6 no-scrollbar" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>

              {/* Categories */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Category</h4>
                <div className="grid grid-cols-2 gap-2">
                  {LOCAL_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition text-left active:scale-95 ${
                        selectedCategory === cat.id
                          ? "bg-emerald-50 border border-emerald-300 text-[#008751]"
                          : "bg-slate-50 border border-slate-100 text-slate-600"
                      }`}
                    >
                      <cat.icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{cat.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Location */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Location</h4>
                <div className="flex flex-wrap gap-2">
                  {DISTRICTS_ADDIS.map((district) => (
                    <button
                      key={district}
                      type="button"
                      onClick={() => setSelectedDistrict(district)}
                      className={`flex items-center gap-1 px-3 py-2 rounded-full text-xs font-bold transition active:scale-95 ${
                        selectedDistrict === district
                          ? "bg-[#008751] text-white shadow-sm"
                          : "bg-slate-50 border border-slate-100 text-slate-600"
                      }`}
                    >
                      {district !== "All Locations" && <MapPin className="w-3 h-3 shrink-0" />}
                      {district}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sort */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Sort By</h4>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { id: "newest", label: "Most Active" },
                    { id: "price-asc", label: "Price: Low to High" },
                    { id: "price-desc", label: "Price: High to Low" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSortBy(opt.id as "newest" | "price-asc" | "price-desc")}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition active:scale-[0.98] ${
                        sortBy === opt.id
                          ? "bg-emerald-50 border border-emerald-300 text-[#008751]"
                          : "bg-slate-50 border border-slate-100 text-slate-600"
                      }`}
                    >
                      {opt.label}
                      {sortBy === opt.id && <span className="w-2 h-2 rounded-full bg-[#008751]" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Verified sellers toggle */}
              <button
                type="button"
                onClick={() => setVerifiedOnly((prev) => !prev)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-emerald-50/70 border border-emerald-200/70 active:scale-[0.98] transition"
              >
                <span className="flex items-center gap-2.5 text-left">
                  <ShieldCheck className="w-4.5 h-4.5 text-emerald-700 shrink-0" />
                  <span>
                    <span className="block text-xs font-black text-slate-800">Verified sellers only</span>
                    <span className="block text-[10px] text-slate-500 font-medium">Checked by TradeEthiopia</span>
                  </span>
                </span>
                <span
                  className={`relative shrink-0 w-9 h-5 rounded-full transition-colors ${verifiedOnly ? "bg-[#008751]" : "bg-slate-300"}`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${verifiedOnly ? "translate-x-4" : ""}`}
                  />
                </span>
              </button>
            </div>

            {/* Sticky footer actions */}
            <div className="shrink-0 flex items-center gap-3 px-5 pt-3 border-t border-slate-100" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 16px)" }}>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("All");
                  setSelectedDistrict("All Locations");
                  setVerifiedOnly(false);
                  setSortBy("newest");
                }}
                className="flex-1 text-center py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black rounded-xl transition active:scale-[0.98]"
              >
                Reset All
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-[1.4] text-center py-3 bg-[#008751] hover:bg-[#007043] text-white text-xs font-black rounded-xl shadow-md transition active:scale-[0.98]"
              >
                Show {filteredProducts.length} Results
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating scroll-to-top button (Mobile only) */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="lg:hidden fixed right-4 z-40 flex items-center justify-center w-11 h-11 rounded-full bg-white text-[#008751] border border-slate-200 shadow-lg active:scale-90 transition-transform animate-in fade-in"
          style={{ bottom: "calc(env(safe-area-inset-bottom) + 76px)" }}
        >
          <ChevronDown className="w-5 h-5 rotate-180" />
        </button>
      )}

      {/* World-Class footer */}
      <MarketplaceFooter />
    </div>
  );
}
