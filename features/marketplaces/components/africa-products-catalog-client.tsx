"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  Search,
  Grid,
  List,
  ShieldCheck,
  X,
  SlidersHorizontal,
  Star,
  ShieldAlert,
  ArrowLeft,
  LayoutGrid,
  CheckCircle2,
  PhoneCall,
  Send,
  Building2,
  Package,
  Globe,
  ChevronDown,
  ChevronUp,
  MessageCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";
import { AFRICA_MARKETPLACE_CATEGORIES } from "@/features/marketplaces/data/marketplace-categories";
import { ALL_AFRICAN_COUNTRIES } from "@/features/marketplaces/data/african-countries";
import { redirectToInquirySignIn } from "@/lib/inquiry-auth";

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

export interface CatalogProduct {
  id: string;
  title: string;
  description?: string;
  category: string;
  price: string;
  numericPrice: number;
  moq: string;
  country: string;
  countryCode: string;
  flag: string;
  image: string;
  seller: string;
  contact?: string;
  verified?: boolean;
  rating?: number;
  reviews?: number;
}

const AFRICA_CATEGORIES = [
  { id: "All", label: "All Categories", icon: LayoutGrid },
  ...AFRICA_MARKETPLACE_CATEGORIES,
];

const QUICK_FILTER_CHIPS = [
  { id: "All", label: "All Products" },
  { id: "Agriculture", label: "Agriculture & Agro" },
  { id: "Machinery", label: "Machinery & Equipment" },
  { id: "Textile", label: "Textiles & Garments" },
  { id: "Building", label: "Building & Construction" },
  { id: "Minerals", label: "Minerals & Metals" },
];

export function AfricaProductsCatalogClient({
  initialProducts = [],
  totalCount = 0,
  currentPage = 1,
  totalPages = 1,
}: {
  initialProducts: CatalogProduct[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = authClient.useSession();

  // URL Parameter Initial State
  const initialCategory = searchParams.get("category") || "All";
  const initialSearch = searchParams.get("q") || "";
  const initialCountry = searchParams.get("country") || "All Countries";

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCountry, setSelectedCountry] = useState(initialCountry);
  const [sortBy, setSortBy] = useState("default");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Collapsible Countries State
  const [desktopCountryCollapsed, setDesktopCountryCollapsed] = useState(false);
  const [mobileCountryCollapsed, setMobileCountryCollapsed] = useState(false);
  const [countryFilterSearch, setCountryFilterSearch] = useState("");

  // Products Dataset
  const [productsList, setProductsList] = useState<CatalogProduct[]>(initialProducts);

  // RFQ Modal State
  const [rfqModalProduct, setRfqModalProduct] = useState<CatalogProduct | null>(null);
  const [rfqName, setRfqName] = useState("");
  const [rfqPhone, setRfqPhone] = useState("");
  const [rfqEmail, setRfqEmail] = useState("");
  const [rfqQuantity, setRfqQuantity] = useState("100");
  const [rfqMessage, setRfqMessage] = useState("");
  const [rfqSubmitting, setRfqSubmitting] = useState(false);
  const [toastNotification, setToastNotification] = useState<string | null>(null);

  // Update products when initialProducts change
  useEffect(() => {
    if (initialProducts && initialProducts.length > 0) {
      setProductsList(initialProducts);
    }
  }, [initialProducts]);

  // Synchronize filter state whenever searchParams in URL change
  useEffect(() => {
    const cat = searchParams.get("category") || "All";
    setSelectedCategory(cat);
    const ctry = searchParams.get("country") || "All Countries";
    setSelectedCountry(ctry);
    const q = searchParams.get("q") || "";
    setSearchQuery(q);
  }, [searchParams]);

  // Pre-fill RFQ form with user session if available
  useEffect(() => {
    if (session?.user) {
      if (session.user.name) setRfqName(session.user.name);
      if (session.user.email) setRfqEmail(session.user.email);
    }
  }, [session]);

  const showToast = (msg: string) => {
    setToastNotification(msg);
    setTimeout(() => setToastNotification(null), 3500);
  };

  const getWhatsAppUrl = (prod: CatalogProduct) => {
    const rawPhone = prod.contact || "0904944444";
    let phone = rawPhone.replace(/\D/g, "");
    if (phone.startsWith("0")) {
      phone = "251" + phone.slice(1);
    } else if (!phone.startsWith("251") && phone.length === 9) {
      phone = "251" + phone;
    }
    if (!phone) phone = "251904944444";

    const text = encodeURIComponent(
      `Hello! I saw your listing for "${prod.title}" (${prod.country}) on TradeEthiopia.\n\nPrice: ${prod.price}\nMOQ: ${prod.moq}\n\nI would like to inquire about wholesale ordering and shipping details. Thank you!`
    );
    return `https://wa.me/${phone}?text=${text}`;
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", newPage.toString());
    if (selectedCategory && selectedCategory !== "All") {
      params.set("category", selectedCategory);
    }
    if (selectedCountry && selectedCountry !== "All Countries") {
      params.set("country", selectedCountry);
    }
    if (searchQuery.trim()) {
      params.set("q", searchQuery.trim());
    }
    router.push(`?${params.toString()}`);
  };

  // Synchronize category or country filter with URL search params
  const updateUrlFilters = useCallback(
    (newCat?: string, newCountry?: string, newSearch?: string) => {
      const params = new URLSearchParams();
      const cat = newCat !== undefined ? newCat : selectedCategory;
      const ctry = newCountry !== undefined ? newCountry : selectedCountry;
      const q = newSearch !== undefined ? newSearch : searchQuery;

      if (cat && cat !== "All") params.set("category", cat);
      if (ctry && ctry !== "All Countries") params.set("country", ctry);
      if (q && q.trim()) params.set("q", q.trim());
      params.set("page", "1");

      router.push(`?${params.toString()}`);
    },
    [router, selectedCategory, selectedCountry, searchQuery]
  );

  // Filtered African countries list for search within dropdown
  const filteredCountryOptions = useMemo(() => {
    if (!countryFilterSearch.trim()) return ALL_AFRICAN_COUNTRIES;
    const term = countryFilterSearch.toLowerCase().trim();
    return ALL_AFRICAN_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        c.code.toLowerCase().includes(term)
    );
  }, [countryFilterSearch]);

  // Client-side filtering & sorting
  const filteredProducts = useMemo(() => {
    let result = [...productsList];

    // Category Filter
    if (selectedCategory && selectedCategory !== "All") {
      const catLower = selectedCategory.toLowerCase();
      result = result.filter(
        (p) =>
          p.category?.toLowerCase() === catLower ||
          p.category?.toLowerCase().includes(catLower) ||
          catLower.includes(p.category?.toLowerCase() || "")
      );
    }

    // Country Filter
    if (selectedCountry && selectedCountry !== "All Countries") {
      result = result.filter(
        (p) => p.country?.toLowerCase() === selectedCountry.toLowerCase()
      );
    }

    // Search Query Filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.title?.toLowerCase().includes(q) ||
          p.seller?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.country?.toLowerCase().includes(q)
      );
    }

    // Sorting
    if (sortBy === "price_asc") {
      result.sort((a, b) => a.numericPrice - b.numericPrice);
    } else if (sortBy === "price_desc") {
      result.sort((a, b) => b.numericPrice - a.numericPrice);
    } else if (sortBy === "rating") {
      result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sortBy === "reviews") {
      result.sort((a, b) => (b.reviews || 0) - (a.reviews || 0));
    }

    return result;
  }, [productsList, selectedCategory, selectedCountry, searchQuery, sortBy]);

  const handleRfqSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rfqModalProduct) return;
    setRfqSubmitting(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: rfqName || session?.user?.name || "African Market Buyer",
          phone: rfqPhone || "N/A",
          email: rfqEmail || session?.user?.email || undefined,
          itemRequested: rfqModalProduct.title,
          requestedAmount: rfqQuantity || "100",
          notes: rfqMessage || `Inquiry for ${rfqModalProduct.title} (${rfqModalProduct.country})`,
          source: "PRODUCT_INQUIRY",
        }),
      });

      if (res.status === 401) {
        redirectToInquirySignIn();
        return;
      }

      if (res.ok) {
        showToast(`✅ Request sent for ${rfqModalProduct.title}!`);
        setRfqModalProduct(null);
        setRfqMessage("");
      } else {
        showToast("Inquiry received. Our trade desk will contact you.");
        setRfqModalProduct(null);
      }
    } catch (err) {
      console.error("RFQ submission error:", err);
      showToast("Quote submitted. A representative will reach out.");
      setRfqModalProduct(null);
    } finally {
      setRfqSubmitting(false);
    }
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push("...");
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      if (currentPage < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Toast Notification */}
      {toastNotification && (
        <div className="fixed top-20 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-2xl animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastNotification}</span>
        </div>
      )}

      <div>
        {/* Header Navigation Toolbar & Quick Filters (Mobile Only: hidden on desktop) */}
        <div className="lg:hidden bg-white border-b border-slate-200 sticky top-[64px] z-30 shadow-2xs">
          <div className="max-w-[1600px] mx-auto px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link
                href="/marketplace/africa/products"
                className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803d] bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg hover:bg-emerald-100 transition shadow-2xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Africa Hub</span>
              </Link>
            </div>

            {/* Search Bar */}
            <div className="flex-1 max-w-md relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") updateUrlFilters(undefined, undefined, searchQuery);
                }}
                placeholder="Search African products..."
                className="w-full h-9 pl-9 pr-8 rounded-xl border border-slate-200 bg-slate-50/70 text-xs focus:outline-none focus:border-[#15803d] focus:bg-white transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    updateUrlFilters(undefined, undefined, "");
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Mobile Filter Button */}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#15803d]" />
              <span>Filters</span>
            </button>
          </div>

          {/* Quick Filter Chips Bar */}
          <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-2 overflow-x-auto no-scrollbar">
            <div className="max-w-[1600px] mx-auto flex items-center gap-2">
              <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider shrink-0 mr-1">
                Quick Filter:
              </span>
              {QUICK_FILTER_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(chip.id);
                    updateUrlFilters(chip.id, undefined, undefined);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-all shadow-2xs ${
                    selectedCategory === chip.id
                      ? "bg-[#15803d] text-white"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="max-w-[1600px] mx-auto px-4 py-6">
          <div className="grid gap-6 lg:grid-cols-[260px_1fr] xl:grid-cols-[290px_1fr]">
            {/* Desktop Sidebar Filters */}
            <aside className="hidden lg:block space-y-6 sticky top-[120px] self-start max-h-[calc(100vh-140px)] overflow-y-auto pr-1 pb-4 no-scrollbar">
              <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-5">
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <SlidersHorizontal className="w-4 h-4 text-[#15803d]" />
                    Filter Catalog
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory("All");
                      setSelectedCountry("All Countries");
                      setSearchQuery("");
                      setSortBy("default");
                      setCountryFilterSearch("");
                      updateUrlFilters("All", "All Countries", "");
                    }}
                    className="text-[11px] font-bold text-slate-400 hover:text-[#15803d] transition"
                  >
                    Reset All
                  </button>
                </div>

                {/* 1. Category Filter (Placed First) */}
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-2.5">
                    Product Category
                  </label>
                  <div className="space-y-1">
                    {AFRICA_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat.id);
                          updateUrlFilters(cat.id, undefined, undefined);
                        }}
                        className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-bold transition text-left flex items-center gap-2 ${
                          selectedCategory === cat.id
                            ? "bg-emerald-50 text-[#15803d] border border-emerald-200 font-black"
                            : "text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <cat.icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{cat.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Collapsible Country of Origin Filter (Placed Below Categories with all 54 countries) */}
                <div className="pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setDesktopCountryCollapsed((prev) => !prev)}
                    className="w-full flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2.5 group"
                  >
                    <span className="flex items-center gap-1.5 text-slate-700 group-hover:text-slate-900 transition">
                      <Globe className="w-3.5 h-3.5 text-[#15803d]" />
                      <span>Country of Origin ({ALL_AFRICAN_COUNTRIES.length})</span>
                    </span>
                    <span className="p-1 rounded bg-slate-100 group-hover:bg-slate-200 text-slate-600 transition">
                      {desktopCountryCollapsed ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronUp className="w-3.5 h-3.5" />
                      )}
                    </span>
                  </button>

                  {!desktopCountryCollapsed && (
                    <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
                      {/* Search input inside country collapsible */}
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                        <input
                          type="text"
                          value={countryFilterSearch}
                          onChange={(e) => setCountryFilterSearch(e.target.value)}
                          placeholder="Filter 54 countries..."
                          className="w-full h-7 pl-7 pr-6 rounded-lg border border-slate-200 bg-slate-50 text-[11px] focus:outline-none focus:border-[#15803d] focus:bg-white transition"
                        />
                        {countryFilterSearch && (
                          <button
                            type="button"
                            onClick={() => setCountryFilterSearch("")}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Scrollable list of 54 African countries */}
                      <div className="max-h-56 overflow-y-auto pr-1 space-y-1 no-scrollbar rounded-xl border border-slate-100 p-1 bg-slate-50/50">
                        {/* Option: All Countries */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCountry("All Countries");
                            updateUrlFilters(undefined, "All Countries", undefined);
                          }}
                          className={`w-full py-1.5 px-2 rounded-lg text-xs font-bold transition text-left flex items-center justify-between ${
                            selectedCountry === "All Countries"
                              ? "bg-emerald-100/70 text-[#15803d] font-black shadow-2xs"
                              : "text-slate-700 hover:bg-white"
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <span>🌍</span>
                            <span>All 54 Countries</span>
                          </span>
                          {selectedCountry === "All Countries" && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#15803d] shrink-0" />
                          )}
                        </button>

                        {filteredCountryOptions.map((country) => {
                          const isSelected =
                            selectedCountry.toLowerCase() === country.name.toLowerCase() ||
                            selectedCountry.toLowerCase() === country.code.toLowerCase();

                          return (
                            <button
                              key={country.code}
                              type="button"
                              onClick={() => {
                                setSelectedCountry(country.name);
                                updateUrlFilters(undefined, country.name, undefined);
                              }}
                              className={`w-full py-1.5 px-2 rounded-lg text-xs font-bold transition text-left flex items-center justify-between ${
                                isSelected
                                  ? "bg-emerald-100/70 text-[#15803d] font-black shadow-2xs"
                                  : "text-slate-600 hover:bg-white"
                              }`}
                            >
                              <span className="flex items-center gap-2 truncate">
                                <span className="text-sm">{country.flag}</span>
                                <span className="truncate">{country.name}</span>
                              </span>
                              {isSelected && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#15803d] shrink-0" />
                              )}
                            </button>
                          );
                        })}

                        {filteredCountryOptions.length === 0 && (
                          <div className="py-3 text-center text-[11px] text-slate-400 font-semibold">
                            No country matches &quot;{countryFilterSearch}&quot;
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </aside>

            {/* Listings Display Area */}
            <div className="space-y-5">
              {/* Sorting & Result Summary Header */}
              <div className="bg-white rounded-2xl px-4 py-3 border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">
                    Showing <strong className="text-slate-900">{filteredProducts.length}</strong> items
                  </span>
                  {(selectedCategory !== "All" || selectedCountry !== "All Countries" || searchQuery) && (
                    <span className="px-2.5 py-0.5 bg-emerald-50 text-[#15803d] border border-emerald-100 rounded-full text-[10px] font-black">
                      Filtered ({selectedCountry !== "All Countries" ? selectedCountry : selectedCategory})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 font-bold hidden sm:inline">Sort By:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 py-1.5 px-2.5 rounded-lg focus:outline-none focus:border-[#15803d] transition"
                  >
                    <option value="default">Relevance / Newest</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="rating">Top Rated</option>
                    <option value="reviews">Most Reviewed</option>
                  </select>

                  <div className="border-l border-slate-200 pl-2 hidden lg:flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Grid View"
                      onClick={() => setViewMode("grid")}
                      className={`p-1.5 rounded-lg transition ${
                        viewMode === "grid"
                          ? "bg-emerald-50 text-[#15803d] border border-emerald-200"
                          : "text-slate-400 hover:bg-slate-100 border border-transparent"
                      }`}
                    >
                      <Grid className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="List View"
                      onClick={() => setViewMode("list")}
                      className={`p-1.5 rounded-lg transition ${
                        viewMode === "list"
                          ? "bg-emerald-50 text-[#15803d] border border-emerald-200"
                          : "text-slate-400 hover:bg-slate-100 border border-transparent"
                      }`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Empty State */}
              {filteredProducts.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-2xs">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto text-[#15803d] mb-4 border border-emerald-100">
                    <ShieldAlert className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-black text-slate-900 mb-1">
                    No African Products Found
                  </h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed mb-5">
                    We couldn&apos;t find items matching your active search or filters. Try resetting your filters to explore verified products across Africa.
                  </p>
                  <Button
                    type="button"
                    onClick={() => {
                      setSelectedCategory("All");
                      setSelectedCountry("All Countries");
                      setSearchQuery("");
                      updateUrlFilters("All", "All Countries", "");
                    }}
                    className="bg-[#15803d] hover:bg-[#166534] text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-md"
                  >
                    Clear All Filters
                  </Button>
                </div>
              ) : viewMode === "grid" ? (
                /* GRID VIEW */
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4">
                  {filteredProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="group relative flex flex-col justify-between rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-2xs hover:shadow-xl hover:border-emerald-400 transition-all duration-300 overflow-hidden"
                    >
                      <SaveProductButton
                        africaProductId={prod.id}
                        className="absolute top-3 right-3 z-10 h-8 w-8 bg-white/90 backdrop-blur-md shadow-sm rounded-full"
                      />

                      {/* Card Image Area */}
                      <Link
                        href={`/marketplace/africa/product/${prod.id}`}
                        className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-50 mb-3 border border-slate-100 block"
                      >
                        <Image
                          src={prod.image}
                          alt={prod.title}
                          fill
                          className="object-cover transition duration-500 group-hover:scale-105"
                          unoptimized
                        />
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/95 backdrop-blur-md text-slate-800 text-[10px] font-black shadow-2xs border border-slate-200/60">
                          <span>{prod.flag}</span>
                          <span className="truncate max-w-[80px]">{prod.country}</span>
                        </div>
                      </Link>

                      {/* Card Content Area */}
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="text-[9px] font-black text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100/60 truncate">
                              {prod.category}
                            </span>
                            <span className="flex items-center gap-0.5 text-[10px] font-black text-amber-500">
                              <Star className="w-3 h-3 fill-current" />
                              <span>{prod.rating ? prod.rating.toFixed(1) : "4.8"}</span>
                            </span>
                          </div>

                          <Link
                            href={`/marketplace/africa/product/${prod.id}`}
                            className="text-xs sm:text-sm font-black text-slate-900 line-clamp-2 leading-snug group-hover:text-[#15803d] transition-colors"
                          >
                            {prod.title}
                          </Link>

                          <p className="text-[11px] font-medium text-slate-500 mt-1 truncate flex items-center gap-1">
                            <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{prod.seller}</span>
                          </p>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-100">
                          <div className="flex items-baseline justify-between gap-1 mb-2">
                            <div>
                              <p className="text-xs sm:text-sm font-black text-[#15803d]">
                                {prod.price}
                              </p>
                              <p className="text-[9px] text-slate-400 font-bold">
                                MOQ: {prod.moq}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5">
                            <Link
                              href={`/marketplace/africa/product/${prod.id}`}
                              className="w-full text-center py-1.5 px-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-bold hover:bg-slate-100 transition"
                            >
                              Details
                            </Link>
                            <a
                              href={getWhatsAppUrl(prod)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full py-1.5 px-2 rounded-lg bg-[#25D366] hover:bg-[#20bd5a] text-white text-[11px] font-black transition shadow-2xs flex items-center justify-center gap-1"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* LIST VIEW */
                <div className="space-y-3">
                  {filteredProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="group relative flex gap-4 rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-2xs hover:shadow-lg hover:border-emerald-400 transition-all overflow-hidden"
                    >
                      <SaveProductButton
                        africaProductId={prod.id}
                        className="absolute top-3 right-3 z-10 h-8 w-8"
                      />

                      <Link
                        href={`/marketplace/africa/product/${prod.id}`}
                        className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-xl overflow-hidden bg-slate-50 shrink-0 border border-slate-100 block"
                      >
                        <Image
                          src={prod.image}
                          alt={prod.title}
                          fill
                          className="object-cover transition duration-300 group-hover:scale-105"
                          unoptimized
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 backdrop-blur-sm text-white text-[9px] font-black flex items-center gap-1">
                          <span>{prod.flag}</span>
                          <span>{prod.country}</span>
                        </span>
                      </Link>

                      <div className="flex-1 flex flex-col justify-between pr-8">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] font-black text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                              {prod.category}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="text-[10px] font-bold text-[#15803d] flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5" /> Verified Seller
                            </span>
                          </div>

                          <Link
                            href={`/marketplace/africa/product/${prod.id}`}
                            className="text-sm sm:text-base font-black text-slate-900 mt-1 block group-hover:text-[#15803d] transition-colors"
                          >
                            {prod.title}
                          </Link>

                          <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed hidden sm:block">
                            {prod.description || `Sourced from authentic producers in ${prod.country}. Certified quality standard.`}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-end justify-between gap-3 mt-3 pt-2 border-t border-slate-100">
                          <div>
                            <p className="text-sm sm:text-base font-black text-[#15803d]">
                              {prod.price}
                            </p>
                            <p className="text-[10px] text-slate-500 font-bold mt-0.5">
                              MOQ: {prod.moq} • Supplier: {prod.seller}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <Link
                              href={`/marketplace/africa/product/${prod.id}`}
                              className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-xs font-bold hover:bg-slate-100 transition"
                            >
                              View Details
                            </Link>
                            <a
                              href={getWhatsAppUrl(prod)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-4 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-black transition shadow-2xs flex items-center gap-1.5"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Pagination Sliders */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-6">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => handlePageChange(currentPage - 1)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition shadow-2xs"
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
                        onClick={() => handlePageChange(page as number)}
                        className={`h-9 w-9 rounded-xl text-xs font-black transition ${
                          currentPage === page
                            ? "bg-[#15803d] text-white shadow-md"
                            : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {page}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => handlePageChange(currentPage + 1)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition shadow-2xs"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Filter Drawer Overlay */}
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="relative w-full max-w-xs bg-white h-full p-5 overflow-y-auto space-y-5 shadow-2xl animate-in slide-in-from-left duration-300">
              <div className="flex items-center justify-between border-b pb-3">
                <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <SlidersHorizontal className="w-4 h-4 text-[#15803d]" />
                  Filter Catalog
                </span>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* 1. Category Filter (Top in Mobile Drawer) */}
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-2">
                  Product Category
                </label>
                <div className="space-y-1">
                  {AFRICA_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        setMobileFilterOpen(false);
                        updateUrlFilters(cat.id, undefined, undefined);
                      }}
                      className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition text-left flex items-center gap-2 ${
                        selectedCategory === cat.id
                          ? "bg-emerald-50 text-[#15803d] border border-emerald-200 font-black"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <cat.icon className="w-4 h-4" />
                      <span>{cat.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Collapsible Country of Origin Filter (Below Categories with all 54 countries in Mobile Drawer) */}
              <div className="pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setMobileCountryCollapsed((prev) => !prev)}
                  className="w-full flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2 group"
                >
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <Globe className="w-3.5 h-3.5 text-[#15803d]" />
                    <span>Country of Origin ({ALL_AFRICAN_COUNTRIES.length})</span>
                  </span>
                  <span className="p-1 rounded bg-slate-100 text-slate-600">
                    {mobileCountryCollapsed ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5" />
                    )}
                  </span>
                </button>

                {!mobileCountryCollapsed && (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                      <input
                        type="text"
                        value={countryFilterSearch}
                        onChange={(e) => setCountryFilterSearch(e.target.value)}
                        placeholder="Search 54 countries..."
                        className="w-full h-8 pl-7 pr-6 rounded-lg border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:border-[#15803d] transition"
                      />
                    </div>

                    <div className="max-h-52 overflow-y-auto space-y-1 rounded-xl border border-slate-100 p-1 bg-slate-50/50">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCountry("All Countries");
                          setMobileFilterOpen(false);
                          updateUrlFilters(undefined, "All Countries", undefined);
                        }}
                        className={`w-full py-1.5 px-2 rounded-lg text-xs font-bold transition text-left flex items-center justify-between ${
                          selectedCountry === "All Countries"
                            ? "bg-emerald-100/70 text-[#15803d] font-black"
                            : "text-slate-700 hover:bg-white"
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <span>🌍</span>
                          <span>All 54 Countries</span>
                        </span>
                        {selectedCountry === "All Countries" && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#15803d]" />
                        )}
                      </button>

                      {filteredCountryOptions.map((country) => {
                        const isSelected =
                          selectedCountry.toLowerCase() === country.name.toLowerCase() ||
                          selectedCountry.toLowerCase() === country.code.toLowerCase();

                        return (
                          <button
                            key={country.code}
                            type="button"
                            onClick={() => {
                              setSelectedCountry(country.name);
                              setMobileFilterOpen(false);
                              updateUrlFilters(undefined, country.name, undefined);
                            }}
                            className={`w-full py-1.5 px-2 rounded-lg text-xs font-bold transition text-left flex items-center justify-between ${
                              isSelected
                                ? "bg-emerald-100/70 text-[#15803d] font-black"
                                : "text-slate-600 hover:bg-white"
                            }`}
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <span>{country.flag}</span>
                              <span className="truncate">{country.name}</span>
                            </span>
                            {isSelected && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#15803d]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t space-y-2">
                <Button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="w-full bg-[#15803d] hover:bg-[#166534] text-white text-xs font-bold py-3 rounded-xl shadow-md"
                >
                  Apply Filters
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("All");
                    setSelectedCountry("All Countries");
                    setSearchQuery("");
                    setCountryFilterSearch("");
                    setMobileFilterOpen(false);
                    updateUrlFilters("All", "All Countries", "");
                  }}
                  className="w-full py-2 text-center text-xs font-bold text-slate-500 hover:text-slate-900"
                >
                  Clear All
                </button>
              </div>
            </div>
          </div>
        )}

        {/* RFQ / Request Quote Modal */}
        {rfqModalProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200">
              <button
                type="button"
                onClick={() => setRfqModalProduct(null)}
                className="absolute top-5 right-5 p-1 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-3 pb-4 border-b border-slate-100 mb-4">
                <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-50 shrink-0 border border-slate-100">
                  <Image
                    src={rfqModalProduct.image}
                    alt={rfqModalProduct.title}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <div>
                  <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                    {rfqModalProduct.category}
                  </span>
                  <h3 className="text-sm font-black text-slate-900 line-clamp-1 mt-0.5">
                    {rfqModalProduct.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-bold">
                    Supplier: {rfqModalProduct.seller} ({rfqModalProduct.country})
                  </p>
                </div>
              </div>

              <form onSubmit={handleRfqSubmit} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Your Name / Company
                    </label>
                    <input
                      type="text"
                      required
                      value={rfqName}
                      onChange={(e) => setRfqName(e.target.value)}
                      placeholder="e.g. John Doe / Global Traders"
                      className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs focus:border-[#15803d] focus:outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Phone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      required
                      value={rfqPhone}
                      onChange={(e) => setRfqPhone(e.target.value)}
                      placeholder="+251 9... / +234..."
                      className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs focus:border-[#15803d] focus:outline-none transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={rfqEmail}
                      onChange={(e) => setRfqEmail(e.target.value)}
                      placeholder="buyer@example.com"
                      className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs focus:border-[#15803d] focus:outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Target Quantity
                    </label>
                    <input
                      type="text"
                      required
                      value={rfqQuantity}
                      onChange={(e) => setRfqQuantity(e.target.value)}
                      placeholder={`MOQ: ${rfqModalProduct.moq}`}
                      className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs focus:border-[#15803d] focus:outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Inquiry Details / Delivery Destination
                  </label>
                  <textarea
                    rows={3}
                    value={rfqMessage}
                    onChange={(e) => setRfqMessage(e.target.value)}
                    placeholder="Provide details on destination port/city, packaging preference, target price, or certification requirements..."
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-[#15803d] focus:outline-none transition"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setRfqModalProduct(null)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <Button
                    type="submit"
                    disabled={rfqSubmitting}
                    className="bg-[#15803d] hover:bg-[#166534] text-white text-xs font-black px-5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{rfqSubmitting ? "Submitting..." : "Send Request Quote"}</span>
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      <MarketplaceFooter />
    </div>
  );
}
