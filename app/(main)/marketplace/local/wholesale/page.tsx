"use client";

import React, { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  ArrowRight,
  MapPin,
  Phone,
  Share2,
  Check,
  LayoutGrid,
  Building2,
  Store,
  X,
  SlidersHorizontal,
} from "lucide-react";

import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { LOCAL_B2B_MARKETPLACE_CATEGORIES } from "@/features/marketplaces/data/marketplace-categories";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";
import { resolveLocalB2BCategory } from "@/lib/marketplace-product-categories";

interface LocalB2BProductItem {
  id: string;
  companyId?: string | null;
  title: string;
  subtitle: string;
  category: string;
  price: string;
  priceNum: number;
  moq: string;
  unit: string;
  image: string;
  brand: string;
  contact: string;
  district: string;
  city: string;
  condition: string;
  verified: boolean;
  description: string;
  sellerCompany: string;
}

interface LocalB2BApiProduct {
  id: string | number;
  companyId?: string | null;
  title?: string | null;
  subtitle?: string | null;
  category?: string | null;
  price?: string | null;
  moq?: string | null;
  unit?: string | null;
  image?: string | null;
  brand?: string | null;
  contact?: string | null;
  district?: string | null;
  city?: string | null;
  condition?: string | null;
  isVerified?: boolean | null;
  status?: string | null;
  description?: string | null;
  sellerCompany?: string | null;
}

const DISTRICTS_ETHIOPIA = [
  "All Locations",
  "Addis Ababa",
  "Bole",
  "Kality Industrial Zone",
  "Mercato",
  "Adama",
  "Hawassa",
  "Dire Dawa",
  "Bahir Dar",
  "Mekelle",
];

// Categories list
const LOCAL_B2B_CATEGORIES_LIST = [
  { id: "All", label: "All Wholesale Items", icon: LayoutGrid },
  ...LOCAL_B2B_MARKETPLACE_CATEGORIES,
];

function matchesWholesaleCategory(itemCategory: string, filterCategory: string): boolean {
  if (!filterCategory || filterCategory === "All") return true;
  const filter = filterCategory.toLowerCase().trim();
  const item = itemCategory.toLowerCase().trim();
  if (filter === item) return true;

  if (filter.includes("agri") || filter.includes("food") || filter.includes("produce") || filter.includes("coffee") || filter.includes("teff")) {
    return item.includes("agri") || item.includes("food") || item.includes("produce") || item.includes("coffee") || item.includes("teff");
  }
  if (filter.includes("construction") || filter.includes("building") || filter.includes("material") || filter.includes("cement") || filter.includes("steel")) {
    return item.includes("construction") || item.includes("building") || item.includes("material") || item.includes("cement") || item.includes("steel");
  }
  if (filter.includes("machin") || filter.includes("tool") || filter.includes("equipment")) {
    return item.includes("machin") || item.includes("tool") || item.includes("equipment");
  }
  if (filter.includes("textile") || filter.includes("garment") || filter.includes("apparel") || filter.includes("cotton")) {
    return item.includes("textile") || item.includes("garment") || item.includes("apparel") || item.includes("cotton");
  }
  if (filter.includes("chemical") || filter.includes("resin") || filter.includes("plastic")) {
    return item.includes("chemical") || item.includes("resin") || item.includes("plastic") || item.includes("material");
  }
  if (filter.includes("packaging") || filter.includes("printing") || filter.includes("carton") || filter.includes("box") || filter.includes("sack")) {
    return item.includes("packaging") || item.includes("printing") || item.includes("carton") || item.includes("box") || item.includes("sack");
  }
  if (filter.includes("auto") || filter.includes("transport") || filter.includes("part") || filter.includes("tire") || filter.includes("vehicle")) {
    return item.includes("auto") || item.includes("transport") || item.includes("part") || item.includes("vehicle") || item.includes("tire");
  }
  if (filter.includes("electronic") || filter.includes("electrical") || filter.includes("tech") || filter.includes("solar")) {
    return item.includes("electronic") || item.includes("electrical") || item.includes("tech") || item.includes("solar");
  }

  return item.includes(filter) || filter.includes(item);
}

export default function LocalWholesaleProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; location?: string; category?: string }>;
}) {
  const resolvedParams = React.use(searchParams);
  const initialQuery = resolvedParams.q || "";
  const initialLocation = resolvedParams.location || "All Locations";
  const initialCategory = resolvedParams.category || "All";

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedDistrict, setSelectedDistrict] = useState(initialLocation);
  const [sortBy, setSortBy] = useState<"newest" | "price-asc" | "price-desc">("newest");
  const [copiedProductId, setCopiedProductId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const verifiedOnly = false;

  const [liveProducts, setLiveProducts] = useState<LocalB2BApiProduct[]>([]);
  const [prevParams, setPrevParams] = useState(resolvedParams);

  useEffect(() => {
    const openFilters = () => setMobileFilterOpen(true);
    window.addEventListener("tradeethiopia:open-local-filters", openFilters);
    return () => window.removeEventListener("tradeethiopia:open-local-filters", openFilters);
  }, []);

  // Synchronize URL search parameters into component state during render
  if (
    prevParams.category !== resolvedParams.category ||
    prevParams.q !== resolvedParams.q ||
    prevParams.location !== resolvedParams.location
  ) {
    setPrevParams(resolvedParams);
    if (resolvedParams.category !== undefined) {
      setSelectedCategory(resolvedParams.category || "All");
    }
    if (resolvedParams.q !== undefined) {
      setSearchQuery(resolvedParams.q || "");
    }
    if (resolvedParams.location !== undefined) {
      setSelectedDistrict(resolvedParams.location || "All Locations");
    }
  }

  useEffect(() => {
    fetch("/api/admin/local-products?track=B2B_WHOLESALE&status=Approved&limit=40")
      .then((res) => res.json())
      .then((data) => {
        if (data.products && Array.isArray(data.products) && data.products.length > 0) {
          setLiveProducts(data.products);
        } else {
          return fetch("/api/marketplace/local/sync?track=B2B_WHOLESALE&limit=40")
            .then((r) => r.json())
            .then((syncData) => {
              const items = Array.isArray(syncData.listings) ? syncData.listings : Array.isArray(syncData.products) ? syncData.products : [];
              if (items.length > 0) setLiveProducts(items);
            });
        }
      })
      .catch(() => {
        fetch("/api/marketplace/local/sync?track=B2B_WHOLESALE&limit=40")
          .then((r) => r.json())
          .then((syncData) => {
            const items = Array.isArray(syncData.listings) ? syncData.listings : Array.isArray(syncData.products) ? syncData.products : [];
            if (items.length > 0) setLiveProducts(items);
          })
          .catch((err) => console.error("Error fetching local B2B products:", err));
      })
      .finally(() => setIsLoading(false));
  }, []);

  const masterProducts: LocalB2BProductItem[] = useMemo(() => {
    return liveProducts.map((p) => {
      const cleanPrice = p.price ? String(p.price).replace(/[^\d]/g, "") : "0";
      const priceNum = cleanPrice ? parseInt(cleanPrice, 10) : 0;
      return {
        id: String(p.id),
        companyId: p.companyId || null,
        title: p.title || "Local Wholesale Item",
        subtitle: p.subtitle || `${p.district || p.city || "Ethiopia"} • Wholesale`,
        category: resolveLocalB2BCategory(p),
        price: p.price || "Inquire Price",
        priceNum,
        moq: p.moq || "10 Units",
        unit: p.unit || "UNIT",
        image: p.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
        brand: p.brand || p.sellerCompany || "Local Manufacturer",
        contact: p.contact || "+251911000000",
        district: p.district || p.city || "Addis Ababa",
        city: p.city || "Addis Ababa",
        condition: p.condition || "Factory Grade",
        verified: Boolean(p.isVerified || p.status === "APPROVED"),
        description: p.description || "Domestic wholesale product available for bulk procurement in Ethiopia.",
        sellerCompany: p.sellerCompany || p.brand || "Verified Local Supplier",
      };
    });
  }, [liveProducts]);

  const filteredProducts = useMemo(() => {
    const result = masterProducts.filter((item) => {
      const matchesSearch =
        !searchQuery ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sellerCompany.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory = matchesWholesaleCategory(item.category, selectedCategory);

      const matchesLocation =
        selectedDistrict === "All Locations" ||
        item.district.toLowerCase().includes(selectedDistrict.toLowerCase()) ||
        item.city.toLowerCase().includes(selectedDistrict.toLowerCase());

      const matchesVerified = !verifiedOnly || item.verified;

      return matchesSearch && matchesCategory && matchesLocation && matchesVerified;
    });

    if (sortBy === "newest") {
      result.sort((a, b) => {
        const numA = parseInt(String(a.id).replace(/[^\d]/g, ""), 10) || 0;
        const numB = parseInt(String(b.id).replace(/[^\d]/g, ""), 10) || 0;
        return numB - numA;
      });
    } else if (sortBy === "price-asc") {
      result.sort((a, b) => a.priceNum - b.priceNum);
    } else if (sortBy === "price-desc") {
      result.sort((a, b) => b.priceNum - a.priceNum);
    }

    return result;
  }, [masterProducts, searchQuery, selectedCategory, selectedDistrict, sortBy, verifiedOnly]);

  const handleShareProduct = async (product: LocalB2BProductItem) => {
    const url = `${window.location.origin}/marketplace/local/product/${product.id}`;
    const shareData = {
      title: product.title,
      text: `View ${product.title} from ${product.sellerCompany} on TradeEthiopia.`,
      url,
    };

    if (navigator.share && (!navigator.canShare || navigator.canShare(shareData))) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // A cancelled or unavailable share sheet falls back to copying the URL.
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopiedProductId(product.id);
      window.setTimeout(() => setCopiedProductId(null), 2500);
    } catch {
      // Clipboard access can be denied by the browser; navigation remains available.
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100">
      <section data-testid="local-b2b-mobile-discovery" className="bg-[#f5f6f8] px-3 pb-5 pt-3 md:hidden">
        <div className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
          <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-emerald-100/70 blur-2xl" />
          <div className="relative space-y-4">
            <div className="max-w-[85%] space-y-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-widest text-[#0e622e]">
                <Building2 className="h-3 w-3" /> Local B2B Marketplace
              </span>
              <h1 className="text-[19px] font-extrabold leading-tight tracking-tight text-[#0c244b]">
                Source Wholesale.<br /><span className="text-[#0e622e]">Grow Locally.</span>
              </h1>
              <p className="text-[10px] font-medium leading-relaxed text-slate-500">
                Find Ethiopian factories, farms, and verified bulk suppliers.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg">
              <Search className="ml-2 h-4 w-4 shrink-0 text-slate-400" />
              <input
                aria-label="Search Local B2B marketplace"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search products or suppliers..."
                className="min-w-0 flex-1 py-2 text-xs text-slate-800 outline-none placeholder:text-slate-400"
              />
              <button type="button" aria-label="Search Local B2B" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0e622e] text-white">
                <Search className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div data-testid="local-b2b-mobile-categories" className="mt-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#0c244b]">Shop by Category</h2>
            <button type="button" onClick={() => setSelectedCategory("All")} className="text-[11px] font-bold text-[#0e622e]">View All</button>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
            {LOCAL_B2B_CATEGORIES_LIST.slice(1).map((cat) => {
              const Icon = cat.icon;
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(active ? "All" : cat.id)}
                  className={`flex w-[86px] shrink-0 flex-col items-center gap-2 rounded-2xl border p-3 text-center transition active:scale-95 ${active ? "border-[#0e622e] bg-[#0e622e] text-white" : "border-slate-100 bg-white text-slate-800"}`}
                >
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${active ? "bg-white/15" : "bg-emerald-50 text-[#0e622e]"}`}><Icon className="h-4.5 w-4.5" /></span>
                  <span className="text-[9.5px] font-extrabold leading-tight">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* --- HERO HEADER --- */}
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-teal-900 via-emerald-900 to-slate-900 py-12 px-4 sm:px-6 lg:px-8 text-white md:block">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-bold text-teal-300 border border-teal-500/30">
                <Building2 className="h-3.5 w-3.5" />
                <span>Local Marketplace • B2B Wholesale</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Ethiopian Domestic B2B Wholesale & Factory Direct
              </h1>
              <p className="text-sm sm:text-base text-teal-100/90 leading-relaxed">
                Connect directly with verified Ethiopian manufacturers, commercial farms, and bulk suppliers. Order wholesale with transparent ETB pricing and MOQs.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/marketplace/local/products"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-bold text-white border border-white/20 hover:bg-white/20 transition"
              >
                <Store className="h-4 w-4 text-emerald-300" />
                <span>Retail & Classifieds Market</span>
              </Link>
              <Link
                href="/mydashboard/seller/post-product?tab=local"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg hover:bg-teal-400 transition"
              >
                <span>Post Wholesale Listing</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Search bar */}
          <div className="mt-8 rounded-2xl bg-white/10 p-3 backdrop-blur-md border border-white/10">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search local wholesale products, factories, or suppliers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border-0 bg-white px-4 py-3 pl-10 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="rounded-xl border-0 bg-white px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 dark:bg-slate-900 dark:text-white"
              >
                {DISTRICTS_ETHIOPIA.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* --- CONTENT CONTAINER --- */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Categories Bar */}
        <div className="mb-8 hidden items-center gap-2 overflow-x-auto pb-2 scrollbar-none md:flex">
          {LOCAL_B2B_CATEGORIES_LIST.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap transition ${
                  isSelected
                    ? "bg-teal-600 text-white shadow-md"
                    : "bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Toolbar Header */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Local Wholesale Products ({filteredProducts.length})
            </h2>
            <p className="text-xs text-slate-500">
              Showing verified domestic Ethiopian B2B wholesale listings
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "newest" | "price-asc" | "price-desc")}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              <option value="newest">Newest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, index) => (
              <div
                key={`b2b-skeleton-${index}`}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 animate-pulse"
              >
                <div className="aspect-[4/3] w-full bg-slate-200 dark:bg-slate-800" />
                <div className="p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-3 w-16 rounded bg-slate-200 dark:bg-slate-800" />
                  </div>
                  <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                    <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-8 w-8 rounded-xl bg-slate-200 dark:bg-slate-800" />
                  </div>
                </div>
              </div>
            ))
          ) : filteredProducts.length === 0 ? (
            <div className="col-span-full py-16 px-4 text-center rounded-2xl border border-dashed border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/50">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 mb-4 dark:bg-teal-950/50 dark:text-teal-400">
                <Building2 className="h-7 w-7" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
                No wholesale listings found
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mb-6">
                {selectedCategory !== "All"
                  ? `No products currently match "${selectedCategory}". Try selecting another category or viewing all wholesale items.`
                  : searchQuery
                  ? `No products found for "${searchQuery}". Try broadening your search terms.`
                  : "No domestic wholesale products currently available for this selection."}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("All");
                    setSearchQuery("");
                    setSelectedDistrict("All Locations");
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-500 transition active:scale-95 cursor-pointer"
                >
                  <span>View All Wholesale Items</span>
                </button>
                <Link
                  href="/mydashboard/seller/post-product?tab=local"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  <span>Post Wholesale Listing</span>
                </Link>
              </div>
            </div>
          ) : (
            filteredProducts.map((prod) => (
              <div
                key={prod.id}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
              >
                <Link
                  href={`/marketplace/local/product/${prod.id}`}
                  aria-label={`View details for ${prod.title}`}
                  className="absolute inset-0 z-10 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                />
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <Image
                    src={prod.image}
                    alt={prod.title}
                    fill
                    className="object-cover transition duration-300 group-hover:scale-105"
                    unoptimized
                  />
                  <div className="absolute right-3 top-3 z-20">
                    <SaveProductButton localProductId={prod.id} />
                  </div>
                  <div className="absolute top-3 left-3 flex flex-col gap-1">
                    <span className="rounded-md bg-teal-600/90 px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider backdrop-blur-sm">
                      MOQ: {prod.moq}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-teal-600 dark:text-teal-400">
                      {prod.category}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {prod.district}
                    </span>
                  </div>

                  <h3 className="mb-1 text-sm font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-teal-600 transition">
                    {prod.title}
                  </h3>
                  <p className="mb-3 text-xs text-slate-500 line-clamp-2">
                    {prod.subtitle}
                  </p>

                  <div className="mt-auto border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs text-slate-400">Wholesale Price</div>
                        <div className="text-base font-extrabold text-slate-900 dark:text-white">
                          {prod.price}
                        </div>
                      </div>
                      <div className="relative z-20 flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Share ${prod.title}`}
                          title={copiedProductId === prod.id ? "Product link copied" : "Share product"}
                          onClick={(event) => {
                            event.stopPropagation();
                            void handleShareProduct(prod);
                          }}
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-slate-800 hover:text-white dark:bg-slate-800 dark:text-slate-300"
                        >
                          {copiedProductId === prod.id ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                        </button>
                        <a
                          href={`tel:${prod.contact}`}
                          aria-label={`Call supplier for ${prod.title}`}
                          onClick={(event) => event.stopPropagation()}
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 hover:bg-teal-600 hover:text-white transition dark:bg-teal-500/10 dark:text-teal-400"
                        >
                          <Phone className="h-4 w-4" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {mobileFilterOpen ? (
        <div
          className="fixed inset-0 z-[70] flex items-end bg-slate-950/50 backdrop-blur-[2px] md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Local B2B product filters"
          onClick={(event) => {
            if (event.target === event.currentTarget) setMobileFilterOpen(false);
          }}
        >
          <div className="max-h-[86dvh] w-full overflow-y-auto rounded-t-3xl bg-white px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 shadow-2xl dark:bg-slate-950">
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200 dark:bg-slate-700" />
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#0e622e] dark:bg-emerald-950/50 dark:text-emerald-400">
                  <SlidersHorizontal className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-[#0c244b] dark:text-white">Filter Local B2B products</h2>
                  <p className="text-[10px] text-slate-500">Refine wholesale listings</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFilterOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 py-5">
              <label className="block space-y-2">
                <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">Category</span>
                <select
                  value={selectedCategory}
                  onChange={(event) => setSelectedCategory(event.target.value)}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {LOCAL_B2B_CATEGORIES_LIST.map((category) => (
                    <option key={category.id} value={category.id}>{category.label}</option>
                  ))}
                </select>
              </label>

              <label className="block space-y-2">
                <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">Supplier location</span>
                <select
                  value={selectedDistrict}
                  onChange={(event) => setSelectedDistrict(event.target.value)}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {DISTRICTS_ETHIOPIA.map((district) => (
                    <option key={district} value={district}>{district}</option>
                  ))}
                </select>
              </label>

              <label className="block space-y-2">
                <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">Sort results</span>
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value as "newest" | "price-asc" | "price-desc")}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="newest">Newest first</option>
                  <option value="price-asc">Price: low to high</option>
                  <option value="price-desc">Price: high to low</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("All");
                  setSelectedDistrict("All Locations");
                  setSortBy("newest");
                }}
                className="h-12 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="h-12 rounded-xl bg-[#0e622e] text-sm font-extrabold text-white shadow-lg shadow-emerald-900/15"
              >
                Show {filteredProducts.length} results
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <MarketplaceFooter />
    </div>
  );
}
