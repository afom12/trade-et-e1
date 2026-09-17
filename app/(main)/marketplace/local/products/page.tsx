"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Grid,
  List,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  X,
  MapPin,
  Phone,
  Star,
  ChevronDown,
  LayoutGrid,
  Plus,
  Loader2,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Tag,
  DollarSign,
  ChevronRight,
  Sliders,
  SlidersHorizontal,
  Layers,
  Building2,
} from "lucide-react";

import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";
import { LOCAL_MARKETPLACE_CATEGORIES } from "@/features/marketplaces/data/marketplace-categories";
import { getCategoryFacetConfig, CategoryFacetGroup } from "@/features/marketplaces/data/category-facets";
import { Skeleton } from "@/components/ui/skeleton";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { InfiniteScrollSentinel } from "@/components/ui/infinite-scroll-sentinel";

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
  postedBy?: string;
  sellerCompany?: string;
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
  postedBy: string;
}

const LOCAL_CATEGORIES = [
  { id: "All", label: "All Categories", icon: LayoutGrid },
  ...LOCAL_MARKETPLACE_CATEGORIES,
];

const CONDITIONS = ["All", "Brand New", "Like New", "Refurbished", "Used"];

const DISTRICTS_ADDIS = [
  "All Locations",
  "Bole",
  "CMC",
  "Summit",
  "Lebu",
  "Megenagna",
  "Piassa",
  "Mercato",
  "Adama",
  "Hawassa",
  "Bahir Dar",
];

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

function MobileFacetGroupAccordion({
  group,
  activeVal,
  onToggle,
  defaultOpen,
}: {
  group: { id: string; name: string; options: string[] };
  activeVal?: string;
  onToggle: (option: string) => void;
  defaultOpen: boolean;
}) {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(false);

  const filteredOptions = useMemo(() => {
    if (!search.trim()) return group.options;
    return group.options.filter((opt) =>
      opt.toLowerCase().includes(search.toLowerCase().trim())
    );
  }, [group.options, search]);

  const hasMany = group.options.length > 6;
  const displayOptions =
    hasMany && !expanded && !search.trim()
      ? filteredOptions.slice(0, 6)
      : filteredOptions;

  return (
    <details
      open={Boolean(activeVal) || defaultOpen}
      className="group rounded-2xl border border-slate-200/90 bg-white px-3.5 shadow-2xs transition-all"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between py-3 select-none">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-black uppercase tracking-wide text-slate-700">
            {group.name}
          </span>
          {activeVal && (
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
          )}
        </div>
        <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
          <span className="max-w-[120px] truncate">{activeVal || "Choose"}</span>
          <ChevronDown className="h-3.5 w-3.5 transition duration-200 group-open:rotate-180 text-slate-400" />
        </span>
      </summary>

      <div className="border-t border-slate-100 py-3 space-y-2.5">
        {/* Quick mini-search if > 6 options */}
        {hasMany && (
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder={`Search ${group.name.toLowerCase()}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-8 pl-8 pr-7 text-xs rounded-xl bg-slate-50 border border-slate-200/80 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium text-slate-800 placeholder:text-slate-400 transition"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* 2-column clean radio grid */}
        <div className="grid grid-cols-2 gap-1.5">
          {displayOptions.map((opt) => {
            const isSelected = activeVal === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onToggle(opt)}
                className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs transition-all text-left active:scale-98 ${
                  isSelected
                    ? "bg-emerald-50/90 border border-emerald-300 text-emerald-900 font-bold shadow-2xs ring-1 ring-emerald-400/20"
                    : "bg-slate-50/70 border border-slate-200/70 text-slate-700 font-medium hover:bg-slate-100"
                }`}
              >
                {/* Custom Radio Button Indicator */}
                <span
                  className={`w-4 h-4 rounded-full shrink-0 flex items-center justify-center border transition-colors ${
                    isSelected
                      ? "border-emerald-600 bg-white"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  )}
                </span>
                <span className="truncate flex-1">{opt}</span>
              </button>
            );
          })}
        </div>

        {/* Show More / Show Less toggle */}
        {hasMany && !search.trim() && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="w-full py-1.5 text-center text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50/50 rounded-lg transition"
          >
            {expanded
              ? "− Show less"
              : `+ Show ${group.options.length - 6} more`}
          </button>
        )}

        {filteredOptions.length === 0 && (
          <p className="text-center py-2 text-xs text-slate-400">No matching options</p>
        )}
      </div>
    </details>
  );
}

export default function LocalClassifiedProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    location?: string;
    category?: string;
    subcategory?: string;
    condition?: string;
    minPrice?: string;
    maxPrice?: string;
    panel?: string;
  }>;
}) {
  const resolvedParams = React.use(searchParams);
  const router = useRouter();

  // Primary filter states
  const [searchQuery, setSearchQuery] = useState(resolvedParams.q || "");
  const [selectedCategory, setSelectedCategory] = useState(resolvedParams.category || "All");
  const [selectedSubcategory, setSelectedSubcategory] = useState(resolvedParams.subcategory || "All");
  const [selectedDistrict, setSelectedDistrict] = useState(resolvedParams.location || "All Locations");
  const [selectedCondition, setSelectedCondition] = useState(resolvedParams.condition || "All");
  const [minPrice, setMinPrice] = useState(resolvedParams.minPrice || "");
  const [maxPrice, setMaxPrice] = useState(resolvedParams.maxPrice || "");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [selectedFacets, setSelectedFacets] = useState<Record<string, string>>({});

  // Layout states
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<"newest" | "price-asc" | "price-desc">("newest");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(() => {
    if (resolvedParams.panel === "filters") return true;
    if (typeof window !== "undefined") {
      if (new URLSearchParams(window.location.search).get("panel") === "filters") return true;
      const win = window as any;
      if (win.__tradeethiopia_pending_open_filters) return true;
      const ts = win.__tradeethiopia_open_filters_timestamp;
      if (ts && Date.now() - ts < 6000) return true;
    }
    return false;
  });
  const [showScrollTop, setShowScrollTop] = useState(false);
  const backdropPointerDownRef = useRef(false);

  useEffect(() => {
    setSearchQuery(resolvedParams.q || "");
  }, [resolvedParams.q]);

  useEffect(() => {
    setSelectedCategory(resolvedParams.category || "All");
  }, [resolvedParams.category]);

  useEffect(() => {
    setSelectedSubcategory(resolvedParams.subcategory || "All");
  }, [resolvedParams.subcategory]);

  useEffect(() => {
    setSelectedDistrict(resolvedParams.location || "All Locations");
  }, [resolvedParams.location]);

  useEffect(() => {
    setSelectedCondition(resolvedParams.condition || "All");
  }, [resolvedParams.condition]);

  useEffect(() => {
    setMinPrice(resolvedParams.minPrice || "");
  }, [resolvedParams.minPrice]);

  useEffect(() => {
    setMaxPrice(resolvedParams.maxPrice || "");
  }, [resolvedParams.maxPrice]);

  useEffect(() => {
    if (resolvedParams.panel === "filters") setMobileFilterOpen(true);
  }, [resolvedParams.panel]);

  const closeMobileFilters = () => {
    if (typeof window !== "undefined") {
      const win = window as any;
      delete win.__tradeethiopia_pending_open_filters;
      delete win.__tradeethiopia_open_filters_timestamp;
      try {
        const nextUrl = new URL(window.location.href);
        if (nextUrl.searchParams.has("panel")) {
          nextUrl.searchParams.delete("panel");
          window.history.replaceState(null, "", nextUrl.toString());
        }
      } catch {}
    }
    setMobileFilterOpen(false);
  };

  useEffect(() => {
    const openFilters = () => {
      if (typeof window !== "undefined") {
        (window as Window & { __tradeethiopia_open_filters_timestamp?: number }).__tradeethiopia_open_filters_timestamp = Date.now();
        try {
          const nextUrl = new URL(window.location.href);
          if (nextUrl.searchParams.get("panel") !== "filters") {
            nextUrl.searchParams.set("panel", "filters");
            window.history.replaceState(null, "", nextUrl.toString());
          }
        } catch {}
      }
      setMobileFilterOpen(true);
    };

    (window as Window & { __tradeethiopia_open_local_filters?: () => void }).__tradeethiopia_open_local_filters = openFilters;
    window.addEventListener("tradeethiopia:open-local-filters", openFilters);
    document.addEventListener("tradeethiopia:open-local-filters", openFilters);

    const onFilterBtnClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement)?.closest?.('#open-local-filters-btn, [aria-label="Open listing filters"]');
      if (target) {
        e.preventDefault();
        e.stopPropagation();
        openFilters();
      }
    };
    document.addEventListener("click", onFilterBtnClick);

    const handleCheck = () => {
      const win = window as Window & {
        __tradeethiopia_pending_open_filters?: boolean;
        __tradeethiopia_open_filters_timestamp?: number;
      };
      const hasPanelParam = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("panel") === "filters";
      if (hasPanelParam || win.__tradeethiopia_pending_open_filters || (win.__tradeethiopia_open_filters_timestamp && Date.now() - win.__tradeethiopia_open_filters_timestamp < 4000)) {
        delete win.__tradeethiopia_pending_open_filters;
        setMobileFilterOpen(true);
      }
    };
    handleCheck();
    const interval = setInterval(handleCheck, 100);

    const handlePopState = () => {
      if (new URLSearchParams(window.location.search).get("panel") === "filters") {
        setMobileFilterOpen(true);
      }
    };
    window.addEventListener("popstate", handlePopState);

    return () => {
      clearInterval(interval);
      delete (window as Window & { __tradeethiopia_open_local_filters?: () => void }).__tradeethiopia_open_local_filters;
      window.removeEventListener("tradeethiopia:open-local-filters", openFilters);
      document.removeEventListener("tradeethiopia:open-local-filters", openFilters);
      document.removeEventListener("click", onFilterBtnClick);
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  useEffect(() => {
    const searchListings = (event: Event) => {
      const detail = (event as CustomEvent<{ query?: string; location?: string }>).detail;
      setSearchQuery(detail?.query || "");
      if (detail?.location) setSelectedDistrict(detail.location);
    };
    window.addEventListener("tradeethiopia:search-local-listings", searchListings);
    return () => window.removeEventListener("tradeethiopia:search-local-listings", searchListings);
  }, []);

  // Dynamic Category Facet Configuration
  const currentFacetConfig = useMemo(() => {
    return getCategoryFacetConfig(selectedCategory);
  }, [selectedCategory]);

  const selectedCatObj = useMemo(() => {
    return LOCAL_CATEGORIES.find((c) => c.id === selectedCategory) || null;
  }, [selectedCategory]);

  // Current active subcategory config if chosen
  const activeSubcategoryConfig = useMemo(() => {
    if (selectedSubcategory === "All") return null;
    return currentFacetConfig.subcategories.find((s) => s.id === selectedSubcategory) || null;
  }, [currentFacetConfig, selectedSubcategory]);

  // Facet groups to display for this category & subcategory
  const activeFacetGroups = useMemo(() => {
    if (activeSubcategoryConfig && activeSubcategoryConfig.facets.length > 0) {
      return activeSubcategoryConfig.facets;
    }
    if (currentFacetConfig.subcategories.length > 0) {
      const unique = new Map<string, CategoryFacetGroup>();
      (currentFacetConfig.commonFacets || []).forEach((f) => unique.set(f.id, f));
      const allSubFacets = currentFacetConfig.subcategories.flatMap((s) => s.facets);
      allSubFacets.forEach((f) => {
        if (!unique.has(f.id)) {
          unique.set(f.id, f);
        } else {
          const existing = unique.get(f.id)!;
          const merged = Array.from(new Set([...existing.options, ...f.options]));
          unique.set(f.id, { ...existing, options: merged });
        }
      });
      return Array.from(unique.values());
    }
    if (currentFacetConfig.commonFacets && currentFacetConfig.commonFacets.length > 0) {
      return currentFacetConfig.commonFacets;
    }
    return [];
  }, [activeSubcategoryConfig, currentFacetConfig]);

  // Separated brand & spec facet groups for clean, manageable dropdowns
  const brandFacetGroup = useMemo(() => {
    return activeFacetGroups.find((g) => g.id === "make" || g.id === "brand") || null;
  }, [activeFacetGroups]);

  const specFacetGroups = useMemo(() => {
    return activeFacetGroups.filter((g) => g.id !== "make" && g.id !== "brand");
  }, [activeFacetGroups]);

  const activeSpecsCount = useMemo(() => {
    return specFacetGroups.filter((g) => Boolean(selectedFacets[g.id])).length;
  }, [specFacetGroups, selectedFacets]);

  // Filter Popovers State & Click-outside ref
  const [openFilterDropdown, setOpenFilterDropdown] = useState<string | null>(null);
  const [facetSearchQuery, setFacetSearchQuery] = useState("");
  const filterDropdownContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        filterDropdownContainerRef.current &&
        !filterDropdownContainerRef.current.contains(e.target as Node)
      ) {
        setOpenFilterDropdown(null);
        setFacetSearchQuery("");
      }
    };
    if (openFilterDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [openFilterDropdown]);

  // Scroll listener for floating scroll-to-top button
  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 480);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Database Products & Infinite Scroll State
  const [listings, setListings] = useState<RawProduct[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingPage, setIsLoadingPage] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Fetch from PostgreSQL with all active facets
  const loadDatabasePage = useCallback(
    async (cursor?: string, append = false) => {
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoadingPage(true);
      }
      try {
        const url = new URL("/api/marketplace/local/sync", window.location.origin);
        url.searchParams.set("limit", "36");
        url.searchParams.set("track", "B2C_RETAIL");
        if (cursor) url.searchParams.set("cursor", cursor);
        if (searchQuery.trim()) url.searchParams.set("search", searchQuery.trim());
        if (selectedCategory !== "All") url.searchParams.set("category", selectedCategory);
        if (selectedSubcategory !== "All") url.searchParams.set("subcategory", selectedSubcategory);
        if (selectedCondition !== "All") url.searchParams.set("condition", selectedCondition);
        if (selectedDistrict !== "All Locations") url.searchParams.set("city", selectedDistrict);
        if (verifiedOnly) url.searchParams.set("verifiedOnly", "true");
        if (minPrice && !isNaN(Number(minPrice))) url.searchParams.set("minPrice", minPrice);
        if (maxPrice && !isNaN(Number(maxPrice))) url.searchParams.set("maxPrice", maxPrice);

        const response = await fetch(url.toString());
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load products");

        const items = Array.isArray(data.listings) ? data.listings : Array.isArray(data.products) ? data.products : [];
        setListings((current) => {
          if (!append) return items;
          const existingIds = new Set(current.map((item) => item.id));
          const newUnique = items.filter((item: RawProduct) => !existingIds.has(item.id));
          return [...current, ...newUnique];
        });
        setNextCursor(data.pagination?.nextCursor ?? null);
        setHasMore(Boolean(data.pagination?.hasMore));
      } catch (error) {
        console.error("Error loading database listings:", error);
      } finally {
        setIsLoadingPage(false);
        setIsLoadingMore(false);
      }
    },
    [
      searchQuery,
      selectedCategory,
      selectedSubcategory,
      selectedCondition,
      selectedDistrict,
      verifiedOnly,
      minPrice,
      maxPrice,
    ]
  );

  // Debounced PostgreSQL load whenever filters change
  useEffect(() => {
    const timeout = setTimeout(() => void loadDatabasePage(), 300);
    return () => clearTimeout(timeout);
  }, [loadDatabasePage]);

  // Synchronize URL parameters seamlessly without full reload
  useEffect(() => {
    const currentParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
    const q = searchQuery.trim() || currentParams.get("q") || "";
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (selectedCategory !== "All") params.set("category", selectedCategory);
    if (selectedSubcategory !== "All") params.set("subcategory", selectedSubcategory);
    if (selectedDistrict !== "All Locations") params.set("location", selectedDistrict);
    if (selectedCondition !== "All") params.set("condition", selectedCondition);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (currentParams.get("panel")) params.set("panel", currentParams.get("panel")!);

    const qs = params.toString();
    const newUrl = qs ? `/marketplace/local/products?${qs}` : "/marketplace/local/products";
    if (typeof window !== "undefined" && window.location.pathname + window.location.search !== newUrl) {
      window.history.replaceState(null, "", newUrl);
    }
  }, [searchQuery, selectedCategory, selectedSubcategory, selectedDistrict, selectedCondition, minPrice, maxPrice]);

  // Construct master products (strictly retail B2C / consumer classifieds)
  const masterProducts: DisplayProduct[] = useMemo(() => {
    return listings
      .filter((item: any) => item.track !== "B2B_WHOLESALE")
      .map((item) => {
      const cleanPrice = item.price.replace(/[^\d]/g, "");
      const priceNum = cleanPrice ? parseInt(cleanPrice) : 0;

      let mappedCat = item.category || "Other";
      const catLower = mappedCat.toLowerCase();
      if (catLower.includes("vehicle") || catLower.includes("car")) mappedCat = "Vehicles";
      else if (
        catLower.includes("phone") ||
        catLower.includes("tablet") ||
        catLower.includes("electronic") ||
        catLower.includes("laptop")
      )
        mappedCat = "Electronics";
      else if (catLower.includes("property") || catLower.includes("real estate") || catLower.includes("housing"))
        mappedCat = "Real Estate";
      else if (catLower.includes("furniture") || catLower.includes("decor") || catLower.includes("home"))
        mappedCat = "Furniture & Decor";
      else if (catLower.includes("fashion") || catLower.includes("clothing") || catLower.includes("apparel"))
        mappedCat = "Fashion & Apparel";
      else if (catLower.includes("agri") || catLower.includes("food") || catLower.includes("coffee"))
        mappedCat = "Agriculture & Food";
      else if (catLower.includes("beauty") || catLower.includes("personal")) mappedCat = "Beauty & Personal Care";
      else if (catLower.includes("health") || catLower.includes("wellness")) mappedCat = "Health & Wellness";
      else if (catLower.includes("baby") || catLower.includes("kid")) mappedCat = "Baby & Kids";
      else if (catLower.includes("sport") || catLower.includes("outdoor")) mappedCat = "Sports & Outdoors";
      else if (catLower.includes("job") || catLower.includes("service")) mappedCat = "Jobs & Services";
      else if (catLower.includes("appliance")) mappedCat = "Home Appliances";

      const posterName = item.postedBy || item.sellerCompany || "Verified Member";
      return {
        id: item.id,
        title: item.title,
        subtitle: `${item.condition} • ${item.location}`,
        category: mappedCat,
        price: item.price,
        priceNum,
        image: item.image,
        brand: posterName !== "Verified Member" ? posterName : "Classified Ad",
        contact: item.contact,
        location: item.location,
        condition: item.condition,
        verified: item.verifiedSeller,
        description: item.description,
        rating: item.verifiedSeller ? 4.9 : 4.5,
        reviews: 8 + (item.title.charCodeAt(0) % 20),
        isJiji: true,
        postedBy: posterName,
      };
    });
  }, [listings]);

  // Client-side Multi-Faceted Instant Filtering
  const filteredProducts = useMemo(() => {
    const minP = minPrice && !isNaN(Number(minPrice)) ? Number(minPrice) : null;
    const maxP = maxPrice && !isNaN(Number(maxPrice)) ? Number(maxPrice) : null;
    const activeFacetEntries = Object.entries(selectedFacets).filter(([, val]) => Boolean(val) && val !== "All");

    const result = masterProducts.filter((item) => {
      // 1. Search Query
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q);

      // 2. Category Filter
      const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;

      // 3. Subcategory Filter
      const matchesSubcategory =
        selectedSubcategory === "All" ||
        item.subtitle.toLowerCase().includes(selectedSubcategory.toLowerCase()) ||
        item.title.toLowerCase().includes(selectedSubcategory.toLowerCase()) ||
        item.description.toLowerCase().includes(selectedSubcategory.toLowerCase());

      // 4. District/Location Filter
      const matchesLocation =
        selectedDistrict === "All Locations" || item.location.toLowerCase().includes(selectedDistrict.toLowerCase());

      // 5. Condition Filter
      const matchesCondition =
        selectedCondition === "All" || item.condition.toLowerCase() === selectedCondition.toLowerCase();

      // 6. Verified Sellers Filter
      const matchesVerified = !verifiedOnly || item.verified;

      // 7. Price Range Filter
      const matchesMin = minP === null || item.priceNum >= minP;
      const matchesMax = maxP === null || item.priceNum <= maxP;

      // 8. Deep Dynamic Facet Token Matching (e.g. Dell, 16GB, 512GB SSD, Automatic, Toyota, etc.)
      const combinedText = `${item.title} ${item.brand} ${item.subtitle} ${item.description}`.toLowerCase();
      const matchesFacets = activeFacetEntries.every(([, facetValue]) => {
        return combinedText.includes(facetValue.toLowerCase());
      });

      return (
        matchesSearch &&
        matchesCategory &&
        matchesSubcategory &&
        matchesLocation &&
        matchesCondition &&
        matchesVerified &&
        matchesMin &&
        matchesMax &&
        matchesFacets
      );
    });

    // Sort order
    if (sortBy === "price-asc") {
      result.sort((a, b) => a.priceNum - b.priceNum);
    } else if (sortBy === "price-desc") {
      result.sort((a, b) => b.priceNum - a.priceNum);
    }

    return result;
  }, [
    masterProducts,
    searchQuery,
    selectedCategory,
    selectedSubcategory,
    selectedDistrict,
    selectedCondition,
    verifiedOnly,
    minPrice,
    maxPrice,
    selectedFacets,
    sortBy,
  ]);

  // Active filters count for badge display
  const activeFacetCount = useMemo(() => {
    let count = 0;
    if (selectedCategory !== "All") count++;
    if (selectedSubcategory !== "All") count++;
    if (selectedDistrict !== "All Locations") count++;
    if (selectedCondition !== "All") count++;
    if (verifiedOnly) count++;
    if (minPrice || maxPrice) count++;
    count += Object.values(selectedFacets).filter((v) => Boolean(v) && v !== "All").length;
    return count;
  }, [selectedCategory, selectedSubcategory, selectedDistrict, selectedCondition, verifiedOnly, minPrice, maxPrice, selectedFacets]);

  // Reset all filters to default
  const handleResetAllFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All");
    setSelectedSubcategory("All");
    setSelectedDistrict("All Locations");
    setSelectedCondition("All");
    setMinPrice("");
    setMaxPrice("");
    setVerifiedOnly(false);
    setSelectedFacets({});
    setSortBy("newest");
  };

  // Switch category helper
  const handleCategorySelect = (catId: string) => {
    setSelectedCategory(catId);
    setSelectedSubcategory("All");
    setSelectedFacets({});
  };

  // Toggle facet helper
  const handleToggleFacet = (facetGroupId: string, option: string) => {
    setSelectedFacets((prev) => {
      const current = prev[facetGroupId];
      if (current === option) {
        const next = { ...prev };
        delete next[facetGroupId];
        return next;
      }
      return { ...prev, [facetGroupId]: option };
    });
  };

  // Clear specific facet helper
  const handleClearFacet = (facetGroupId: string) => {
    setSelectedFacets((prev) => {
      const next = { ...prev };
      delete next[facetGroupId];
      return next;
    });
  };

  // Standardized high-performance infinite scroll hook with milestone pausing
  const { sentinelRef, isPaused, resume } = useInfiniteScroll({
    hasMore: Boolean(hasMore && nextCursor),
    isLoading: isLoadingPage || isLoadingMore,
    totalLoadedCount: listings.length,
    pauseEvery: 108, // Pauses every 3 pages of 36 items (~100 products milestone)
    onLoadMore: () => {
      if (nextCursor) {
        return loadDatabasePage(nextCursor, true);
      }
    },
    rootMargin: "450px",
    threshold: 0.05,
  });

  const handleProductClick = (prod: DisplayProduct) => {
    router.push(`/marketplace/local/product/${prod.id}`);
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] text-slate-900 font-sans pb-0 pt-2.5 sm:pt-4">
      <div className="mx-auto w-full max-w-[1600px] px-3.5 sm:px-6 lg:px-10 space-y-3 sm:space-y-4 pb-6">

        {/* ── TOP BREADCRUMB & HEADER ROW ── */}
        <div
          data-testid="local-marketplace-summary"
          className="hidden flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-2xs sm:flex sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-slate-600 flex-wrap">
            <button
              type="button"
              onClick={() => handleCategorySelect("All")}
              className="hover:text-emerald-700 transition"
            >
              Marketplace
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className={selectedCategory === "All" ? "text-emerald-700 font-black" : "text-slate-700"}>
              {selectedCategory === "All" ? "All Categories" : selectedCategory}
            </span>
            {selectedSubcategory !== "All" && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-emerald-700 font-black">{selectedSubcategory}</span>
              </>
            )}
            {selectedDistrict !== "All Locations" && (
              <>
                <span className="text-slate-300">•</span>
                <span className="text-slate-600 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-emerald-600" /> {selectedDistrict}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs text-slate-500 font-medium">
              <span className="text-[#008751] font-black">{filteredProducts.length}</span> listings found
            </span>
            <Link
              href="/marketplace/local/post"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-black shadow-xs transition active:scale-95 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Post Free Ad
            </Link>
          </div>
        </div>

        {/* ── B2B WHOLESALE DISCOVERY BANNER ── */}
        <div
          data-testid="local-b2b-discovery-banner"
          className="hidden flex-col gap-3 rounded-2xl border border-teal-700/50 bg-gradient-to-r from-teal-900 via-teal-800 to-emerald-900 px-5 py-3.5 text-white shadow-xs sm:flex sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300 border border-teal-400/30">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-white flex items-center gap-1.5">
                Looking for Wholesale & Bulk Procurement?
                <span className="rounded-full bg-teal-400/20 px-2 py-0.5 text-[9.5px] font-bold text-teal-300 uppercase tracking-wider">Separate Market</span>
              </p>
              <p className="text-[11px] text-teal-200/80">
                Explore local Ethiopian manufacturers, factories, agricultural bulk lots, and domestic B2B wholesale pricing.
              </p>
            </div>
          </div>
          <Link
            href="/marketplace/local/wholesale/products"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-400 px-4 py-2 text-xs font-black text-teal-950 shadow-xs hover:bg-teal-300 transition active:scale-95 shrink-0"
          >
            <span>Browse Local B2B Market</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* ── MAIN LAYOUT WRAPPER: SIDEBAR + PRODUCTS FEED ── */}
        <div className="grid grid-cols-1 min-w-0 gap-3 sm:gap-4 lg:gap-6 lg:grid-cols-[300px_1fr]">

          {/* ══════════════════════════════════════════════════════════════
              1. DESKTOP DYNAMIC FACETED SIDEBAR
             ══════════════════════════════════════════════════════════════ */}
          <aside className="hidden lg:block space-y-4 sticky top-[90px] self-start max-h-[calc(100vh-110px)] overflow-y-auto pr-1.5 pb-6 no-scrollbar">

            {/* Sidebar Filter Header */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Smart Filters</h3>
                {activeFacetCount > 0 && (
                  <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                    {activeFacetCount}
                  </span>
                )}
              </div>
              {activeFacetCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetAllFilters}
                  className="flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-700 transition"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              )}
            </div>

            {/* Category Section */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Category</span>
                </h4>
                {selectedCategory !== "All" && (
                  <button
                    type="button"
                    onClick={() => handleCategorySelect("All")}
                    className="text-[10px] font-bold text-emerald-700 hover:underline"
                  >
                    View All
                  </button>
                )}
              </div>

              {/* If no category chosen: show full list of primary categories */}
              {selectedCategory === "All" ? (
                <div className="space-y-1 max-h-[320px] overflow-y-auto pr-1 no-scrollbar">
                  {LOCAL_CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleCategorySelect(cat.id)}
                        className="w-full flex items-center justify-between p-2 rounded-xl text-xs font-bold transition text-slate-700 hover:bg-slate-50 active:scale-[0.99]"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Icon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{cat.label}</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                      </button>
                    );
                  })}
                </div>
              ) : (
                /* When category is selected: show active category badge + subcategories */
                <div className="space-y-3">
                  <div className="flex items-center justify-between bg-emerald-50/80 border border-emerald-200/80 rounded-xl p-2.5">
                    <span className="text-xs font-black text-emerald-900 truncate">
                      {selectedCategory}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCategorySelect("All")}
                      className="p-1 rounded-lg text-emerald-700 hover:bg-emerald-100 transition"
                      title="Change category"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Subcategories */}
                  {currentFacetConfig.subcategories.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Subcategories</p>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSubcategory("All");
                          setSelectedFacets({});
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                          selectedSubcategory === "All"
                            ? "bg-[#008751] text-white"
                            : "text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        All in {selectedCategory}
                      </button>
                      {currentFacetConfig.subcategories.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            setSelectedSubcategory(sub.id);
                            setSelectedFacets({});
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-between ${
                            selectedSubcategory === sub.id
                              ? "bg-[#008751] text-white shadow-xs"
                              : "text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                          {selectedSubcategory === sub.id && <CheckCircle2 className="w-3 h-3 text-white shrink-0" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ── DYNAMIC DEEP BREAKDOWN FACETS (Brand, RAM, Storage, Inch, Transmission, etc.) ── */}
            {activeFacetGroups.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-4">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-widest">
                    Smart Specifications
                  </h4>
                </div>

                <div className="space-y-4">
                  {activeFacetGroups.map((group) => {
                    const activeVal = selectedFacets[group.id];
                    return (
                      <div key={group.id} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                            {group.name}
                          </span>
                          {activeVal && (
                            <button
                              type="button"
                              onClick={() => handleToggleFacet(group.id, activeVal)}
                              className="text-[9.5px] font-bold text-rose-500 hover:underline"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {group.options.map((opt) => {
                            const isSelected = activeVal === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => handleToggleFacet(group.id, opt)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition active:scale-95 ${
                                  isSelected
                                    ? "bg-[#008751] text-white shadow-xs"
                                    : "bg-slate-50 border border-slate-200/80 text-slate-700 hover:border-slate-300"
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Price Range Filter (ETB) */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-3">
              <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                <span>Price (ETB)</span>
              </h4>

              {/* Category-Adaptive Quick Presets */}
              <div className="flex flex-wrap gap-1.5">
                {currentFacetConfig.pricePresets.map((preset) => {
                  const isPresetActive =
                    String(preset.min ?? "") === minPrice && String(preset.max ?? "") === maxPrice;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        if (isPresetActive) {
                          setMinPrice("");
                          setMaxPrice("");
                        } else {
                          setMinPrice(preset.min !== undefined ? String(preset.min) : "");
                          setMaxPrice(preset.max !== undefined ? String(preset.max) : "");
                        }
                      }}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                        isPresetActive
                          ? "bg-[#008751] text-white"
                          : "bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Custom Min / Max Inputs */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="text-[9.5px] font-extrabold text-slate-400 uppercase">Min</label>
                  <input
                    type="number"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-[#008751]"
                  />
                </div>
                <div>
                  <label className="text-[9.5px] font-extrabold text-slate-400 uppercase">Max</label>
                  <input
                    type="number"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="Any"
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-[#008751]"
                  />
                </div>
              </div>
            </div>

            {/* Condition Filter */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-2.5">
              <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-emerald-600" />
                <span>Condition</span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {CONDITIONS.map((cond) => (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => setSelectedCondition(cond)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition active:scale-95 ${
                      selectedCondition === cond
                        ? "bg-[#008751] text-white shadow-xs"
                        : "bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {cond}
                  </button>
                ))}
              </div>
            </div>

            {/* Location & District */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-2.5">
              <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                <span>Location</span>
              </h4>
              <div className="flex flex-wrap gap-1.5 max-h-[160px] overflow-y-auto no-scrollbar">
                {DISTRICTS_ADDIS.map((dist) => (
                  <button
                    key={dist}
                    type="button"
                    onClick={() => setSelectedDistrict(dist)}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition active:scale-95 ${
                      selectedDistrict === dist
                        ? "bg-[#008751] text-white shadow-xs"
                        : "bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {dist}
                  </button>
                ))}
              </div>
            </div>

            {/* Verified Seller Toggle */}
            <button
              type="button"
              onClick={() => setVerifiedOnly((prev) => !prev)}
              className="w-full bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center justify-between text-left active:scale-[0.99] transition"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-xs font-black text-slate-800">Verified Sellers Only</span>
                  <span className="block text-[9.5px] text-slate-400 font-medium">Checked by TradeEthiopia</span>
                </div>
              </div>
              <span
                className={`relative shrink-0 w-8 h-4.5 rounded-full transition-colors ${
                  verifiedOnly ? "bg-[#008751]" : "bg-slate-200"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform ${
                    verifiedOnly ? "translate-x-3.5" : ""
                  }`}
                />
              </span>
            </button>
          </aside>

          {/* ══════════════════════════════════════════════════════════════
              2. PRODUCTS GRID / CONTENT LISTINGS
             ══════════════════════════════════════════════════════════════ */}
          <div className="space-y-2.5 sm:space-y-3.5 min-w-0">

            {/* ── 1. PRIMARY CATEGORY SHOWCASE STRIP (Shown ONLY when no category is selected) ── */}
            {selectedCategory === "All" && (
              <div className="relative">
                <div className="flex gap-2 overflow-x-auto py-1 scrollbar-none snap-x snap-mandatory px-1 sm:px-2 lg:px-0">
                  {LOCAL_CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const isAll = cat.id === "All";
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleCategorySelect(cat.id)}
                        className={`group flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap snap-start active:scale-95 shrink-0 ${
                          isAll
                            ? "bg-[#008751] text-white shadow-xs"
                            : "bg-white border border-slate-200/90 text-slate-700 hover:border-emerald-500 hover:bg-emerald-50/40 hover:text-emerald-900 shadow-2xs"
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors ${
                            isAll ? "bg-white/20 text-white" : "bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100"
                          }`}
                        >
                          <Icon className="w-3 h-3 shrink-0" />
                        </span>
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── 2. PROFESSIONAL COMPACT FILTER DROPDOWNS BAR (Shown ON TOP when a category is selected) ── */}
            {selectedCategory !== "All" && (
              <div ref={filterDropdownContainerRef} className="relative z-30">
                {/* Pills horizontal scroll strip */}
                <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none px-1 sm:px-2 lg:px-0">

                  {/* Active Category Indicator / Return to All Categories Pill */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCategorySelect("All")}
                      className="group inline-flex items-center gap-1.5 pl-2 pr-2.5 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold bg-[#008751] hover:bg-[#007043] text-white transition-all shadow-xs shrink-0 active:scale-95"
                      title="Return to All Categories"
                    >
                      <span className="flex items-center justify-center w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-white/20 group-hover:bg-white/30 transition-colors">
                        <ArrowLeft className="w-2.5 h-2.5 group-hover:-translate-x-0.5 transition-transform" />
                      </span>
                      {selectedCatObj?.icon && (
                        <selectedCatObj.icon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-white/90" />
                      )}
                      <span className="font-extrabold tracking-tight">
                        {selectedCatObj?.label || selectedCategory}
                      </span>
                      <span className="w-4 h-4 rounded-full bg-white/20 group-hover:bg-rose-500 group-hover:text-white flex items-center justify-center transition-all ml-0.5">
                        <X className="w-2.5 h-2.5" />
                      </span>
                    </button>
                  </div>

                  {/* Filter Pill: Subcategories Dropdown */}
                {currentFacetConfig.subcategories.length > 0 && (
                  <div className="relative shrink-0">
                    <div
                      className={`inline-flex items-center rounded-full text-xs font-bold border shadow-2xs transition-all ${
                        selectedSubcategory !== "All"
                          ? "bg-[#f0fdf4] border-[#4ade80] text-[#006039]"
                          : openFilterDropdown === "subcategory"
                          ? "bg-slate-100 border-slate-300 text-slate-900"
                          : "bg-white border-slate-200/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setOpenFilterDropdown((prev) => (prev === "subcategory" ? null : "subcategory"));
                          setFacetSearchQuery("");
                        }}
                        className="flex items-center gap-1.5 pl-3.5 pr-2 py-1.5 active:scale-95 transition whitespace-nowrap"
                      >
                        <Layers className={`w-3.5 h-3.5 shrink-0 ${selectedSubcategory !== "All" ? "text-emerald-600" : "text-slate-400"}`} />
                        <span>
                          {selectedSubcategory !== "All"
                            ? `Subcategory: ${selectedSubcategory}`
                            : selectedCategory !== "All"
                            ? `Subcategories (${currentFacetConfig.subcategories.length})`
                            : "Subcategories"}
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            openFilterDropdown === "subcategory"
                              ? "rotate-180 text-emerald-600"
                              : selectedSubcategory !== "All"
                              ? "text-emerald-600"
                              : "text-slate-400"
                          }`}
                        />
                      </button>
                      {selectedSubcategory !== "All" && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSubcategory("All");
                            setSelectedFacets({});
                          }}
                          className="pr-2.5 pl-1 py-1.5 text-emerald-600 hover:text-rose-600 transition"
                          title="Clear subcategory"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Dynamic Category Facet Pills (e.g. Brand, RAM, Storage, Transmission, Fuel, etc.) */}
                {activeFacetGroups.map((group) => {
                  const activeVal = selectedFacets[group.id];
                  const isFacetActive = Boolean(activeVal) && activeVal !== "All";
                  const isOpen = openFilterDropdown === group.id;

                  return (
                    <div key={group.id} className="relative shrink-0">
                      <div
                        className={`inline-flex items-center rounded-full text-xs font-bold border shadow-2xs transition-all ${
                          isFacetActive
                            ? "bg-[#f0fdf4] border-[#4ade80] text-[#006039]"
                            : isOpen
                            ? "bg-slate-100 border-slate-300 text-slate-900"
                            : "bg-white border-slate-200/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setOpenFilterDropdown((prev) => (prev === group.id ? null : group.id));
                            setFacetSearchQuery("");
                          }}
                          className="flex items-center gap-1.5 pl-3.5 pr-2 py-1.5 active:scale-95 transition whitespace-nowrap"
                        >
                          <span>{isFacetActive ? `${group.name}: ${activeVal}` : group.name}</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              isOpen ? "rotate-180 text-emerald-600" : isFacetActive ? "text-emerald-600" : "text-slate-400"
                            }`}
                          />
                        </button>
                        {isFacetActive && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleClearFacet(group.id);
                            }}
                            className="pr-2.5 pl-1 py-1.5 text-emerald-600 hover:text-rose-600 transition"
                            title={`Clear ${group.name}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Filter Pill: Price Range */}
                <div className="relative shrink-0">
                  <div
                    className={`inline-flex items-center rounded-full text-xs font-bold border shadow-2xs transition-all ${
                      minPrice || maxPrice
                        ? "bg-[#f0fdf4] border-[#4ade80] text-[#006039]"
                        : openFilterDropdown === "price"
                        ? "bg-slate-100 border-slate-300 text-slate-900"
                        : "bg-white border-slate-200/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFilterDropdown((prev) => (prev === "price" ? null : "price"))}
                      className="flex items-center gap-1.5 pl-3.5 pr-2 py-1.5 active:scale-95 transition whitespace-nowrap"
                    >
                      <DollarSign className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>
                        {minPrice || maxPrice
                          ? `ETB ${minPrice || "0"} - ${maxPrice || "Any"}`
                          : "Price Range"}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          openFilterDropdown === "price" ? "rotate-180 text-emerald-600" : "text-slate-400"
                        }`}
                      />
                    </button>
                    {(minPrice || maxPrice) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMinPrice("");
                          setMaxPrice("");
                        }}
                        className="pr-2.5 pl-1 py-1.5 text-emerald-600 hover:text-rose-600 transition"
                        title="Clear price filter"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Filter Pill: Location */}
                <div className="relative shrink-0">
                  <div
                    className={`inline-flex items-center rounded-full text-xs font-bold border shadow-2xs transition-all ${
                      selectedDistrict !== "All Locations"
                        ? "bg-[#f0fdf4] border-[#4ade80] text-[#006039]"
                        : openFilterDropdown === "location"
                        ? "bg-slate-100 border-slate-300 text-slate-900"
                        : "bg-white border-slate-200/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFilterDropdown((prev) => (prev === "location" ? null : "location"))}
                      className="flex items-center gap-1.5 pl-3.5 pr-2 py-1.5 active:scale-95 transition whitespace-nowrap"
                    >
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{selectedDistrict}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          openFilterDropdown === "location" ? "rotate-180 text-emerald-600" : "text-slate-400"
                        }`}
                      />
                    </button>
                    {selectedDistrict !== "All Locations" && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDistrict("All Locations");
                        }}
                        className="pr-2.5 pl-1 py-1.5 text-emerald-600 hover:text-rose-600 transition"
                        title="Clear location filter"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Filter Pill: Condition */}
                <div className="relative shrink-0">
                  <div
                    className={`inline-flex items-center rounded-full text-xs font-bold border shadow-2xs transition-all ${
                      selectedCondition !== "All"
                        ? "bg-[#f0fdf4] border-[#4ade80] text-[#006039]"
                        : openFilterDropdown === "condition"
                        ? "bg-slate-100 border-slate-300 text-slate-900"
                        : "bg-white border-slate-200/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFilterDropdown((prev) => (prev === "condition" ? null : "condition"))}
                      className="flex items-center gap-1.5 pl-3.5 pr-2 py-1.5 active:scale-95 transition whitespace-nowrap"
                    >
                      <Tag className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Condition: {selectedCondition}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          openFilterDropdown === "condition" ? "rotate-180 text-emerald-600" : "text-slate-400"
                        }`}
                      />
                    </button>
                    {selectedCondition !== "All" && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCondition("All");
                        }}
                        className="pr-2.5 pl-1 py-1.5 text-emerald-600 hover:text-rose-600 transition"
                        title="Clear condition filter"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Filter Pill: Verified Only */}
                <button
                  type="button"
                  onClick={() => setVerifiedOnly((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border whitespace-nowrap shadow-2xs active:scale-95 shrink-0 ${
                    verifiedOnly
                      ? "bg-[#f0fdf4] border-[#4ade80] text-[#006039]"
                      : "bg-white border-slate-200/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <ShieldCheck className={`w-3.5 h-3.5 ${verifiedOnly ? "text-emerald-600" : "text-slate-400"}`} />
                  <span>Verified Only</span>
                </button>

                {/* All Filters button */}
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== "undefined" && window.innerWidth < 1024) {
                      setMobileFilterOpen(true);
                    } else {
                      setOpenFilterDropdown((prev) => (prev === "all" ? null : "all"));
                      setFacetSearchQuery("");
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black transition-all border whitespace-nowrap shadow-2xs active:scale-95 shrink-0 ${
                    openFilterDropdown === "all" || activeFacetCount > 0
                      ? "bg-[#f0fdf4] border-[#4ade80] text-[#006039]"
                      : "bg-white border-slate-200/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5 text-emerald-600" />
                  <span>All Filters</span>
                  {activeFacetCount > 0 && (
                    <span className="inline-flex items-center justify-center h-4.5 w-4.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                      {activeFacetCount}
                    </span>
                  )}
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      openFilterDropdown === "all" ? "rotate-180 text-emerald-600" : "text-slate-400"
                    }`}
                  />
                </button>

              </div>

              {/* ── EXPANDED COMFORTABLE SUB-FILTER PANEL (renders unclipped directly below pills) ── */}
              {openFilterDropdown && (
                <div className="mt-2.5 w-full bg-white rounded-2xl border border-slate-200/90 shadow-xl p-4 animate-in fade-in-0 slide-in-from-top-2 duration-150">
                  {/* Dynamic Facet Group or Subcategories Panel */}
                  {(() => {
                    if (openFilterDropdown === "subcategory") {
                      const filteredSubcategories = currentFacetConfig.subcategories.filter(
                        (sub) => !facetSearchQuery || sub.label.toLowerCase().includes(facetSearchQuery.toLowerCase())
                      );

                      return (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                              <Layers className="w-4 h-4 text-emerald-600" />
                              <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                                {selectedCategory !== "All" ? `Subcategories in ${selectedCategory}` : "Select Subcategory"}
                              </span>
                              {selectedSubcategory !== "All" && (
                                <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                                  Current: {selectedSubcategory}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              {selectedSubcategory !== "All" && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedSubcategory("All");
                                    setSelectedFacets({});
                                  }}
                                  className="text-xs font-bold text-rose-600 hover:underline"
                                >
                                  Clear
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenFilterDropdown(null);
                                  setFacetSearchQuery("");
                                }}
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Search bar if > 6 subcategories */}
                          {currentFacetConfig.subcategories.length > 6 && (
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                              <input
                                type="text"
                                value={facetSearchQuery}
                                onChange={(e) => setFacetSearchQuery(e.target.value)}
                                placeholder="Search subcategories..."
                                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 font-medium"
                              />
                            </div>
                          )}

                          {/* Subcategories Grid */}
                          <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSubcategory("All");
                                setSelectedFacets({});
                                setOpenFilterDropdown(null);
                              }}
                              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition active:scale-95 ${
                                selectedSubcategory === "All"
                                  ? "bg-[#008751] text-white shadow-xs"
                                  : "bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300"
                              }`}
                            >
                              All {selectedCategory !== "All" ? selectedCategory : "Subcategories"}
                            </button>
                            {filteredSubcategories.map((sub) => {
                              const isSelected = selectedSubcategory === sub.id;
                              return (
                                <button
                                  key={sub.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedSubcategory(sub.id);
                                    setSelectedFacets({});
                                    setOpenFilterDropdown(null);
                                  }}
                                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition active:scale-95 flex items-center gap-1.5 ${
                                    isSelected
                                      ? "bg-[#008751] text-white shadow-xs"
                                      : "bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300"
                                  }`}
                                >
                                  <span>{sub.label}</span>
                                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    const activeGroup = activeFacetGroups.find((g) => g.id === openFilterDropdown);
                    if (activeGroup) {
                      const activeVal = selectedFacets[activeGroup.id];
                      const filteredOptions = activeGroup.options.filter(
                        (opt) => !facetSearchQuery || opt.toLowerCase().includes(facetSearchQuery.toLowerCase())
                      );

                      return (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-4 h-4 text-emerald-600" />
                              <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                                Select {activeGroup.name}
                              </span>
                              {activeVal && (
                                <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                                  Current: {activeVal}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              {activeVal && (
                                <button
                                  type="button"
                                  onClick={() => handleClearFacet(activeGroup.id)}
                                  className="text-xs font-bold text-rose-600 hover:underline"
                                >
                                  Clear
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenFilterDropdown(null);
                                  setFacetSearchQuery("");
                                }}
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Search bar if > 6 options */}
                          {activeGroup.options.length > 6 && (
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                              <input
                                type="text"
                                value={facetSearchQuery}
                                onChange={(e) => setFacetSearchQuery(e.target.value)}
                                placeholder={`Search ${activeGroup.name.toLowerCase()}...`}
                                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500 font-medium"
                              />
                            </div>
                          )}

                          {/* Options Grid / Chips */}
                          <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
                            <button
                              type="button"
                              onClick={() => {
                                handleClearFacet(activeGroup.id);
                                setOpenFilterDropdown(null);
                              }}
                              className={`px-3 py-2 rounded-xl text-xs font-bold transition active:scale-95 ${
                                !activeVal
                                  ? "bg-[#008751] text-white shadow-xs"
                                  : "bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300"
                              }`}
                            >
                              All {activeGroup.name}
                            </button>
                            {filteredOptions.map((opt) => {
                              const isSelected = activeVal === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => {
                                    handleToggleFacet(activeGroup.id, opt);
                                    setOpenFilterDropdown(null);
                                  }}
                                  className={`px-3 py-2 rounded-xl text-xs font-bold transition active:scale-95 flex items-center gap-1.5 ${
                                    isSelected
                                      ? "bg-[#008751] text-white shadow-xs"
                                      : "bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300"
                                  }`}
                                >
                                  <span>{opt}</span>
                                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    if (openFilterDropdown === "price") {
                      return (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                              <DollarSign className="w-4 h-4 text-emerald-600" />
                              <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                                Price Range (ETB)
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {(minPrice || maxPrice) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMinPrice("");
                                    setMaxPrice("");
                                  }}
                                  className="text-xs font-bold text-rose-600 hover:underline"
                                >
                                  Clear
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setOpenFilterDropdown(null)}
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Quick Presets */}
                          <div className="space-y-1.5">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                              Category Presets
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {currentFacetConfig.pricePresets.map((preset) => {
                                const isPresetActive =
                                  String(preset.min ?? "") === minPrice && String(preset.max ?? "") === maxPrice;
                                return (
                                  <button
                                    key={preset.label}
                                    type="button"
                                    onClick={() => {
                                      if (isPresetActive) {
                                        setMinPrice("");
                                        setMaxPrice("");
                                      } else {
                                        setMinPrice(preset.min !== undefined ? String(preset.min) : "");
                                        setMaxPrice(preset.max !== undefined ? String(preset.max) : "");
                                      }
                                    }}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 ${
                                      isPresetActive
                                        ? "bg-[#008751] text-white shadow-xs"
                                        : "bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100"
                                    }`}
                                  >
                                    {preset.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Custom min/max inputs */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">
                                Minimum (ETB)
                              </label>
                              <input
                                type="number"
                                value={minPrice}
                                onChange={(e) => setMinPrice(e.target.value)}
                                placeholder="0"
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">
                                Maximum (ETB)
                              </label>
                              <input
                                type="number"
                                value={maxPrice}
                                onChange={(e) => setMaxPrice(e.target.value)}
                                placeholder="Any"
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex justify-end">
                            <button
                              type="button"
                              onClick={() => setOpenFilterDropdown(null)}
                              className="px-4 py-2 bg-[#008751] hover:bg-[#007043] text-white text-xs font-black rounded-xl transition shadow-xs"
                            >
                              Apply Price Filter
                            </button>
                          </div>
                        </div>
                      );
                    }

                    if (openFilterDropdown === "location") {
                      return (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                              <MapPin className="w-4 h-4 text-emerald-600" />
                              <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                                Select Location
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setOpenFilterDropdown(null)}
                              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto pr-1">
                            {DISTRICTS_ADDIS.map((dist) => {
                              const isDistSelected = selectedDistrict === dist;
                              return (
                                <button
                                  key={dist}
                                  type="button"
                                  onClick={() => {
                                    setSelectedDistrict(dist);
                                    setOpenFilterDropdown(null);
                                  }}
                                  className={`px-3 py-2 rounded-xl text-xs font-bold transition active:scale-95 flex items-center gap-1.5 ${
                                    isDistSelected
                                      ? "bg-[#008751] text-white shadow-xs"
                                      : "bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100"
                                  }`}
                                >
                                  {dist !== "All Locations" && <MapPin className="w-3 h-3 text-emerald-600" />}
                                  <span>{dist}</span>
                                  {isDistSelected && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    if (openFilterDropdown === "condition") {
                      return (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                              <Tag className="w-4 h-4 text-emerald-600" />
                              <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                                Item Condition
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setOpenFilterDropdown(null)}
                              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {CONDITIONS.map((cond) => {
                              const isCondSelected = selectedCondition === cond;
                              return (
                                <button
                                  key={cond}
                                  type="button"
                                  onClick={() => {
                                    setSelectedCondition(cond);
                                    setOpenFilterDropdown(null);
                                  }}
                                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition active:scale-95 flex items-center gap-1.5 ${
                                    isCondSelected
                                      ? "bg-[#008751] text-white shadow-xs"
                                      : "bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100"
                                  }`}
                                >
                                  <span>{cond}</span>
                                  {isCondSelected && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    if (openFilterDropdown === "all") {
                      return (
                        <div className="space-y-4">
                          {/* Header */}
                          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Sliders className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                                All Filters & Detailed Specifications
                              </span>
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-bold">
                                <span>{selectedCategory}</span>
                                {selectedSubcategory !== "All" && (
                                  <>
                                    <span className="text-emerald-400">›</span>
                                    <span>{selectedSubcategory}</span>
                                  </>
                                )}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              {activeFacetCount > 0 && (
                                <button
                                  type="button"
                                  onClick={handleResetAllFilters}
                                  className="text-xs font-bold text-rose-600 hover:underline"
                                >
                                  Reset All
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenFilterDropdown(null);
                                  setFacetSearchQuery("");
                                }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Subcategory switcher if category has subcategories */}
                          {currentFacetConfig.subcategories.length > 0 && (
                            <div className="space-y-1.5 bg-slate-50/70 p-3 rounded-xl border border-slate-100">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider">
                                  Subcategories in {selectedCategory}
                                </span>
                                {selectedSubcategory !== "All" && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedSubcategory("All");
                                      setSelectedFacets({});
                                    }}
                                    className="text-[10px] font-bold text-emerald-700 hover:underline"
                                  >
                                    Show all in {selectedCategory}
                                  </button>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedSubcategory("All");
                                    setSelectedFacets({});
                                  }}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition active:scale-95 ${
                                    selectedSubcategory === "All"
                                      ? "bg-[#008751] text-white shadow-xs"
                                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                                  }`}
                                >
                                  All {selectedCategory}
                                </button>
                                {currentFacetConfig.subcategories.map((sub) => {
                                  const isSubActive = selectedSubcategory === sub.id;
                                  return (
                                    <button
                                      key={sub.id}
                                      type="button"
                                      onClick={() => {
                                        setSelectedSubcategory(sub.id);
                                        setSelectedFacets({});
                                      }}
                                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition active:scale-95 flex items-center gap-1.5 ${
                                        isSubActive
                                          ? "bg-[#008751] text-white shadow-xs"
                                          : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                                      }`}
                                    >
                                      <span>{sub.label}</span>
                                      {isSubActive && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* ── DETAILED SPECIFICATIONS SECTION ── */}
                          {activeFacetGroups.length > 0 ? (
                            <div className="space-y-3">
                              <div className="flex items-center gap-2">
                                <Sparkles className="w-4 h-4 text-amber-500" />
                                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                                  Detailed Specifications
                                </h4>
                                <span className="text-[11px] text-slate-400 font-medium">
                                  ({selectedSubcategory !== "All" ? selectedSubcategory : selectedCategory})
                                </span>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                {activeFacetGroups.map((group) => {
                                  const activeVal = selectedFacets[group.id];
                                  return (
                                    <div
                                      key={group.id}
                                      className="bg-slate-50/60 rounded-xl border border-slate-200/80 p-3 space-y-2 flex flex-col justify-between"
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-black text-slate-700 uppercase">
                                          {group.name}
                                        </span>
                                        {activeVal && (
                                          <button
                                            type="button"
                                            onClick={() => handleClearFacet(group.id)}
                                            className="text-[10px] font-bold text-rose-600 hover:underline"
                                          >
                                            Clear
                                          </button>
                                        )}
                                      </div>

                                      <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1 scrollbar-thin">
                                        {group.options.map((opt) => {
                                          const isSelected = activeVal === opt;
                                          return (
                                            <button
                                              key={opt}
                                              type="button"
                                              onClick={() => handleToggleFacet(group.id, opt)}
                                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition active:scale-95 flex items-center gap-1 ${
                                                isSelected
                                                  ? "bg-[#008751] text-white shadow-xs"
                                                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300"
                                              }`}
                                            >
                                              <span>{opt}</span>
                                              {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            <div className="p-4 rounded-xl bg-slate-50 text-center text-xs text-slate-500 font-medium">
                              Select a category or subcategory above to unlock detailed specifications.
                            </div>
                          )}

                          {/* Quick Other Filters Bar (Price, Location, Condition) */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
                            {/* Price */}
                            <div className="space-y-1.5">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                                Price (ETB)
                              </span>
                              <div className="flex gap-1.5">
                                <input
                                  type="number"
                                  value={minPrice}
                                  onChange={(e) => setMinPrice(e.target.value)}
                                  placeholder="Min"
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500"
                                />
                                <input
                                  type="number"
                                  value={maxPrice}
                                  onChange={(e) => setMaxPrice(e.target.value)}
                                  placeholder="Max"
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500"
                                />
                              </div>
                            </div>

                            {/* Location */}
                            <div className="space-y-1.5">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                                Location
                              </span>
                              <select
                                value={selectedDistrict}
                                onChange={(e) => setSelectedDistrict(e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500 bg-white"
                              >
                                {DISTRICTS_ADDIS.map((dist) => (
                                  <option key={dist} value={dist}>
                                    {dist}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Condition */}
                            <div className="space-y-1.5">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                                Condition
                              </span>
                              <select
                                value={selectedCondition}
                                onChange={(e) => setSelectedCondition(e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500 bg-white"
                              >
                                {CONDITIONS.map((cond) => (
                                  <option key={cond} value={cond}>
                                    {cond}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {/* Footer action buttons */}
                          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                            <button
                              type="button"
                              onClick={handleResetAllFilters}
                              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                            >
                              Reset All Filters
                            </button>
                            <button
                              type="button"
                              onClick={() => setOpenFilterDropdown(null)}
                              className="px-5 py-2 bg-[#008751] hover:bg-[#007043] text-white text-xs font-black rounded-xl transition shadow-xs flex items-center gap-1.5"
                            >
                              <span>Show Results</span>
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return null;
                  })()}
                </div>
              )}
            </div>
          )}



            {/* Toolbar: Sort & View Mode controls */}
            <div
              data-testid="local-catalog-toolbar"
              className="flex items-center justify-between sm:justify-end gap-3"
            >
              {/* Sort Option (Pill) */}
              <div className="relative inline-flex items-center">
                <SlidersHorizontal className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#008751] shrink-0" />
                <select
                  aria-label="Sort local marketplace listings"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "newest" | "price-asc" | "price-desc")}
                  className="appearance-none cursor-pointer rounded-full border border-slate-200/90 bg-white py-2 pl-9.5 pr-9 text-xs sm:text-sm font-semibold text-slate-800 shadow-2xs outline-none transition hover:border-slate-300 focus:border-[#008751] focus:ring-1 focus:ring-[#008751]"
                >
                  <option value="newest">Most Active / Newest</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 h-4 w-4 text-slate-700 shrink-0" />
              </div>

              {/* View Mode controls (Pill) */}
              <div className="inline-flex items-center rounded-full border border-slate-200/90 bg-white p-1 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Show listings as a grid"
                  aria-pressed={viewMode === "grid"}
                  className={`rounded-full p-2 transition-all ${
                    viewMode === "grid"
                      ? "bg-[#008751] text-white shadow-xs"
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
                      ? "bg-[#008751] text-white shadow-xs"
                      : "text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Product Card Grid / List Container */}
            {isLoadingPage && filteredProducts.length === 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4">
                {Array.from({ length: 12 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center max-w-lg mx-auto space-y-3.5">
                <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">No Listings Found</h3>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  We couldn&apos;t find any listings matching your active filters. Try broadening your criteria or resetting filters.
                </p>
                <button
                  type="button"
                  onClick={handleResetAllFilters}
                  className="rounded-xl bg-[#008751] text-white px-5 py-2.5 text-xs font-bold shadow-md hover:bg-[#007043]"
                >
                  Reset All Filters
                </button>
              </div>
            ) : viewMode === "grid" ? (
              /* GRID VIEW — 4 COLUMNS ON DESKTOP, 2 ON MOBILE */
              <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4">
                {filteredProducts.map((prod) => {
                  return (
                    <div
                      key={prod.id}
                      onClick={() => handleProductClick(prod)}
                      className="group relative flex flex-col justify-between rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:shadow-lg hover:border-emerald-500/40 active:scale-[0.98] transition-all duration-300 overflow-hidden cursor-pointer h-full"
                    >
                      {/* Image block */}
                      <div className="relative aspect-square w-full overflow-hidden bg-slate-50/90 flex items-center justify-center p-3">
                        <Image
                          src={prod.image}
                          alt={prod.title}
                          fill
                          className="object-contain p-3.5 transition duration-500 group-hover:scale-105"
                          unoptimized
                        />

                        {/* Top badges row */}
                        <div className="absolute top-2 left-2 right-2 flex items-start justify-between gap-1 pointer-events-none">
                          <div className="flex flex-col gap-1 pointer-events-auto">
                            {prod.verified && (
                              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[8.5px] font-black uppercase shadow-xs">
                                <ShieldCheck className="w-2.5 h-2.5" /> Verified
                              </span>
                            )}
                            {prod.isJiji && !prod.verified && (
                              <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[8.5px] font-black uppercase shadow-xs">
                                Classified
                              </span>
                            )}
                          </div>

                          <SaveProductButton
                            localProductId={prod.id}
                            className="pointer-events-auto h-7 w-7 shrink-0"
                          />
                        </div>

                        {/* Condition badge bottom-left */}
                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-slate-900/80 backdrop-blur-xs text-white text-[8px] font-extrabold tracking-wider uppercase">
                          {prod.condition}
                        </span>
                      </div>

                      {/* Content block */}
                      <div className="flex flex-col justify-between p-3 sm:p-3.5 flex-1 border-t border-slate-100">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                            <span className="truncate max-w-[110px]">{prod.brand}</span>
                            <span className="flex items-center gap-0.5 text-amber-500 font-bold shrink-0">
                              <Star className="w-2.5 h-2.5 fill-current" />
                              <span>{prod.rating.toFixed(1)}</span>
                            </span>
                          </div>
                          <h3 className="text-xs sm:text-[13px] font-extrabold text-slate-900 line-clamp-2 leading-snug group-hover:text-emerald-700 transition-colors">
                            {prod.title}
                          </h3>
                        </div>

                        <div className="pt-2.5 mt-2 border-t border-slate-100/80 space-y-2">
                          <div className="flex items-baseline justify-between gap-1">
                            <span className="text-xs sm:text-sm font-black text-emerald-700 tracking-tight">
                              {prod.price}
                            </span>
                            <span className="text-[9.5px] text-slate-400 font-medium truncate flex items-center gap-0.5">
                              <MapPin className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                              {prod.location}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 pt-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleProductClick(prod);
                              }}
                              className="flex-1 rounded-full bg-slate-900 text-white py-1.5 text-[10px] font-extrabold text-center hover:bg-emerald-700 active:scale-95 transition"
                            >
                              Details
                            </button>
                            {prod.contact && (
                              <a
                                href={`tel:${prod.contact}`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-full bg-emerald-50 text-emerald-800 text-[9.5px] font-extrabold border border-emerald-200/80 active:scale-95 transition shrink-0"
                              >
                                <Phone className="w-2.5 h-2.5" />
                                <span>Call</span>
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
              /* LIST VIEW — ROW CARDS */
              <div className="space-y-3">
                {filteredProducts.map((prod) => {
                  return (
                    <div
                      key={prod.id}
                      onClick={() => handleProductClick(prod)}
                      className="group bg-white rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-md hover:border-emerald-500/40 active:scale-[0.99] transition-all duration-300 flex gap-3 p-3 cursor-pointer"
                    >
                      <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden bg-slate-50 flex-shrink-0 flex items-center justify-center p-2 border border-slate-100">
                        <Image
                          src={prod.image}
                          alt={prod.title}
                          fill
                          className="object-contain p-2"
                          unoptimized
                        />
                        {prod.verified && (
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[7.5px] font-black uppercase shadow-xs">
                            ✓ Verified
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-[9px] font-black text-emerald-700 uppercase tracking-widest">
                                {prod.brand}
                              </span>
                              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-2 leading-snug">
                                {prod.title}
                              </h3>
                            </div>
                            <SaveProductButton
                              localProductId={prod.id}
                              className="h-8 w-8 shrink-0 border-none bg-transparent shadow-none"
                            />
                          </div>
                          <p className="text-[11px] text-slate-500 font-medium line-clamp-1">{prod.subtitle}</p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-emerald-700">{prod.price}</span>
                            <div className="flex items-center gap-0.5 text-[10px] text-amber-700 font-bold px-1.5 py-0.5 bg-amber-50 rounded-md border border-amber-200/60">
                              <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                              <span>{prod.rating.toFixed(1)}</span>
                            </div>
                          </div>

                          {prod.contact && (
                            <a
                              href={`tel:${prod.contact}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 text-white px-3 py-1.5 text-xs font-extrabold shadow-xs active:scale-95 transition shrink-0"
                            >
                              <Phone className="w-3 h-3" />
                              <span>Call Seller</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── AUTOMATIC INFINITE SCROLL SENTINEL & REAL-TIME STATUS ── */}
            <InfiniteScrollSentinel
              sentinelRef={sentinelRef}
              hasMore={Boolean(hasMore && nextCursor)}
              isLoading={isLoadingMore}
              isPaused={isPaused}
              onResume={resume}
              resumeButtonLabel="View More Products (Continue Scrolling)"
              totalLoaded={filteredProducts.length}
              itemLabel="listings"
              loadingContent={
                viewMode === "grid" ? (
                  <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <ProductCardSkeleton key={`infinite-skeleton-${i}`} />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div
                        key={`infinite-list-skeleton-${i}`}
                        className="bg-white rounded-2xl border border-slate-200/80 p-3 flex gap-3 animate-pulse"
                      >
                        <div className="w-28 h-28 rounded-xl bg-slate-100 shrink-0" />
                        <div className="flex-1 space-y-2 py-2">
                          <div className="h-4 bg-slate-100 rounded w-3/4" />
                          <div className="h-3 bg-slate-100 rounded w-1/2" />
                          <div className="h-4 bg-slate-100 rounded w-1/4 pt-4" />
                        </div>
                      </div>
                    ))}
                  </div>
                )
              }
              onRetry={() => {
                if (nextCursor) void loadDatabasePage(nextCursor, true);
              }}
            />

          </div>
        </div>

      </div>

      {/* ══════════════════════════════════════════════════════════════
          3. MOBILE SLIDING FILTERS MODAL DRAWER
         ══════════════════════════════════════════════════════════════ */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] lg:hidden"
          onPointerDown={(e) => {
            backdropPointerDownRef.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            const ts = typeof window !== "undefined" ? (window as Window & { __tradeethiopia_open_filters_timestamp?: number }).__tradeethiopia_open_filters_timestamp : 0;
            if (ts && Date.now() - ts < 600) return;
            if (e.target === e.currentTarget && backdropPointerDownRef.current) {
              closeMobileFilters();
            }
            backdropPointerDownRef.current = false;
          }}
        >
          <div
            data-testid="mobile-filter-drawer"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-h-[88vh] flex flex-col bg-white rounded-t-[28px] shadow-2xl animate-in slide-in-from-bottom duration-250"
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1 shrink-0">
              <div className="h-1.5 w-10 rounded-full bg-slate-200" />
            </div>

            <div className="flex items-center justify-between px-4 pt-1 pb-2 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <Sliders className="w-3.5 h-3.5 text-emerald-600" />
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Smart Filters</h3>
                {activeFacetCount > 0 && (
                  <span className="inline-flex items-center justify-center h-4.5 w-4.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                    {activeFacetCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={closeMobileFilters}
                className="p-1 rounded-full hover:bg-slate-100 active:scale-90 text-slate-500 transition"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Scrollable filter body */}
            <div className="flex-1 space-y-3 sm:space-y-3.5 overflow-y-auto px-3.5 py-3 no-scrollbar sm:px-4">

              {/* Active filter summary */}
              {activeFacetCount > 0 && (
                <section aria-label="Active filters" className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-2.5">
                  <div className="mb-1.5 flex items-center justify-between">
                    <h4 className="text-[9.5px] font-black uppercase tracking-widest text-emerald-800">Active filters</h4>
                    <button type="button" onClick={handleResetAllFilters} className="text-[9.5px] font-black text-emerald-700 underline underline-offset-2">
                      Clear all
                    </button>
                  </div>
                  <div className="flex gap-1 overflow-x-auto pb-0.5 no-scrollbar">
                    {selectedCategory !== "All" && (
                      <button type="button" onClick={() => handleCategorySelect("All")} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-1 text-[10.5px] font-bold text-slate-700 shadow-xs ring-1 ring-emerald-200">
                        {selectedCatObj?.label || selectedCategory}<X className="h-2.5 w-2.5" />
                      </button>
                    )}
                    {selectedSubcategory !== "All" && (
                      <button type="button" onClick={() => setSelectedSubcategory("All")} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-1 text-[10.5px] font-bold text-slate-700 shadow-xs ring-1 ring-emerald-200">
                        {activeSubcategoryConfig?.label || selectedSubcategory}<X className="h-2.5 w-2.5" />
                      </button>
                    )}
                    {selectedCondition !== "All" && (
                      <button type="button" onClick={() => setSelectedCondition("All")} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-1 text-[10.5px] font-bold text-slate-700 shadow-xs ring-1 ring-emerald-200">
                        {selectedCondition}<X className="h-2.5 w-2.5" />
                      </button>
                    )}
                    {selectedDistrict !== "All Locations" && (
                      <button type="button" onClick={() => setSelectedDistrict("All Locations")} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-1 text-[10.5px] font-bold text-slate-700 shadow-xs ring-1 ring-emerald-200">
                        {selectedDistrict}<X className="h-2.5 w-2.5" />
                      </button>
                    )}
                    {(minPrice || maxPrice) && (
                      <button type="button" onClick={() => { setMinPrice(""); setMaxPrice(""); }} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-1 text-[10.5px] font-bold text-slate-700 shadow-xs ring-1 ring-emerald-200">
                        ETB {minPrice || "0"}–{maxPrice || "Any"}<X className="h-2.5 w-2.5" />
                      </button>
                    )}
                    {Object.entries(selectedFacets).map(([groupId, value]) => (
                      <button key={groupId} type="button" onClick={() => handleClearFacet(groupId)} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-1 text-[10.5px] font-bold text-slate-700 shadow-xs ring-1 ring-emerald-200">
                        {value}<X className="h-2.5 w-2.5" />
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* All Categories Sliding Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-500">All Categories</h4>
                  {selectedCategory !== "All" && (
                    <button
                      type="button"
                      onClick={() => handleCategorySelect("All")}
                      className="text-[10.5px] font-extrabold text-[#008751] hover:underline"
                    >
                      Reset Category
                    </button>
                  )}
                </div>
                <div data-testid="mobile-category-rail" className="flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 py-1 no-scrollbar">
                  {LOCAL_CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const isSelected = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleCategorySelect(cat.id)}
                        className={`flex min-w-[92px] sm:min-w-[100px] snap-start flex-col items-center justify-center gap-1.5 rounded-2xl border px-2.5 py-2.5 text-center text-xs font-bold transition active:scale-95 shrink-0 ${
                          isSelected
                            ? "border-emerald-500 bg-emerald-50 text-[#008751] shadow-xs ring-1.5 ring-emerald-400/40"
                            : "border-slate-200/90 bg-white text-slate-700 shadow-2xs hover:border-slate-300"
                        }`}
                      >
                        <span className={`flex h-8 w-8 items-center justify-center rounded-full mx-auto transition-colors ${isSelected ? "bg-[#008751] text-white shadow-2xs" : "bg-slate-100 text-slate-600"}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="line-clamp-2 leading-tight text-[11px] font-bold text-center">{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subcategories (if selected category has subcategories) */}
              {currentFacetConfig.subcategories.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-1">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                      Subcategories
                    </h4>
                  </div>
                  <div data-testid="mobile-subcategory-rail" className="flex snap-x gap-1.5 overflow-x-auto px-1 py-1 no-scrollbar">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSubcategory("All");
                        setSelectedFacets({});
                      }}
                      className={`shrink-0 snap-start px-3 py-1.5 rounded-xl text-[11px] font-bold transition active:scale-95 ${
                        selectedSubcategory === "All"
                          ? "bg-[#008751] text-white shadow-xs"
                          : "bg-slate-50 border border-slate-100 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      All
                    </button>
                    {currentFacetConfig.subcategories.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          setSelectedSubcategory(sub.id);
                          setSelectedFacets({});
                        }}
                        className={`shrink-0 snap-start px-3 py-1.5 rounded-xl text-[11px] font-bold transition active:scale-95 ${
                          selectedSubcategory === sub.id
                            ? "bg-[#008751] text-white shadow-xs"
                            : "bg-slate-50 border border-slate-100 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Deep Facets (Brand, Storage, RAM, etc.) */}
              {activeFacetGroups.length > 0 && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-black text-emerald-800 uppercase tracking-widest flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Specifications & Features</span>
                    </h4>
                    {Object.keys(selectedFacets).length > 0 && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        {Object.keys(selectedFacets).length} selected
                      </span>
                    )}
                  </div>
                  {activeFacetGroups.map((group, groupIndex) => {
                    const activeVal = selectedFacets[group.id];
                    return (
                      <MobileFacetGroupAccordion
                        key={`${selectedCategory}-${selectedSubcategory}-${group.id}`}
                        group={group}
                        activeVal={activeVal}
                        onToggle={(opt) => handleToggleFacet(group.id, opt)}
                        defaultOpen={Boolean(activeVal) || groupIndex === 0}
                      />
                    );
                  })}
                </div>
              )}

              {/* Price Presets + Range */}
              <details open={Boolean(minPrice || maxPrice)} className="group rounded-2xl border border-slate-200 bg-white px-3.5 shadow-xs">
                <summary className="flex cursor-pointer list-none items-center justify-between py-3">
                  <span className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wide text-slate-700"><DollarSign className="h-4 w-4 text-emerald-600" />Price range</span>
                  <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700">{minPrice || maxPrice ? "Applied" : "Any price"}<ChevronDown className="h-4 w-4 transition group-open:rotate-180" /></span>
                </summary>
                <div className="space-y-2 border-t border-slate-100 py-3">
                  <div className="flex flex-wrap gap-1.5">
                  {currentFacetConfig.pricePresets.map((preset) => {
                    const isPresetActive =
                      String(preset.min ?? "") === minPrice && String(preset.max ?? "") === maxPrice;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          if (isPresetActive) {
                            setMinPrice("");
                            setMaxPrice("");
                          } else {
                            setMinPrice(preset.min !== undefined ? String(preset.min) : "");
                            setMaxPrice(preset.max !== undefined ? String(preset.max) : "");
                          }
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ${
                          isPresetActive
                            ? "bg-[#008751] text-white"
                            : "bg-slate-50 border border-slate-200 text-slate-600"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                  <input
                    type="number"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="Min ETB"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800"
                  />
                  <input
                    type="number"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="Max ETB"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800"
                  />
                  </div>
                </div>
              </details>

              {/* Condition */}
              <details open={selectedCondition !== "All"} className="group rounded-2xl border border-slate-200 bg-white px-3.5 shadow-2xs">
                <summary className="flex cursor-pointer list-none items-center justify-between py-3 select-none">
                  <span className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wide text-slate-700">
                    <Tag className="h-3.5 w-3.5 text-emerald-600" />Condition
                  </span>
                  <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    {selectedCondition}
                    <ChevronDown className="h-3.5 w-3.5 transition duration-200 group-open:rotate-180 text-slate-400" />
                  </span>
                </summary>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 border-t border-slate-100 py-3">
                  {CONDITIONS.map((cond) => {
                    const isSelected = selectedCondition === cond;
                    return (
                      <button
                        key={cond}
                        type="button"
                        onClick={() => setSelectedCondition(cond)}
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs transition-all text-left active:scale-98 ${
                          isSelected
                            ? "bg-emerald-50/90 border border-emerald-300 text-emerald-900 font-bold shadow-2xs ring-1 ring-emerald-400/20"
                            : "bg-slate-50/70 border border-slate-200/70 text-slate-700 font-medium hover:bg-slate-100"
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full shrink-0 flex items-center justify-center border transition-colors ${
                            isSelected ? "border-emerald-600 bg-white" : "border-slate-300 bg-white"
                          }`}
                        >
                          {isSelected && <span className="w-2 h-2 rounded-full bg-emerald-600" />}
                        </span>
                        <span className="truncate">{cond}</span>
                      </button>
                    );
                  })}
                </div>
              </details>

              {/* Location */}
              <details open={selectedDistrict !== "All Locations"} className="group rounded-2xl border border-slate-200 bg-white px-3.5 shadow-xs">
                <summary className="flex cursor-pointer list-none items-center justify-between py-3">
                  <span className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wide text-slate-700"><MapPin className="h-4 w-4 text-emerald-600" />Location</span>
                  <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700">{selectedDistrict}<ChevronDown className="h-4 w-4 transition group-open:rotate-180" /></span>
                </summary>
                <div className="flex flex-wrap gap-1.5 border-t border-slate-100 py-3">
                  {DISTRICTS_ADDIS.map((district) => (
                    <button
                      key={district}
                      type="button"
                      onClick={() => setSelectedDistrict(district)}
                      className={`px-3 py-2 rounded-full text-xs font-bold transition active:scale-95 ${
                        selectedDistrict === district
                          ? "bg-[#008751] text-white shadow-xs"
                          : "bg-slate-50 border border-slate-100 text-slate-600"
                      }`}
                    >
                      {district !== "All Locations" && <MapPin className="w-3 h-3 shrink-0 inline mr-1" />}
                      {district}
                    </button>
                  ))}
                </div>
              </details>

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
                  className={`relative shrink-0 w-9 h-5 rounded-full transition-colors ${
                    verifiedOnly ? "bg-[#008751]" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                      verifiedOnly ? "translate-x-4" : ""
                    }`}
                  />
                </span>
              </button>
            </div>

            {/* Sticky footer actions */}
            <div
              className="shrink-0 flex items-center gap-3 px-5 pt-3 border-t border-slate-100"
              style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 16px)" }}
            >
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="flex-1 text-center py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black rounded-xl transition active:scale-[0.98]"
              >
                Reset All
              </button>
              <button
                type="button"
                onClick={closeMobileFilters}
                className="flex-[1.5] text-center py-3 bg-[#008751] hover:bg-[#007043] text-white text-xs font-black rounded-xl shadow-md transition active:scale-[0.98]"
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
