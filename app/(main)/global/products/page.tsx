'use client';

import React, { useEffect, useState, useMemo, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Star,
  ShoppingCart,
  Globe,
  TrendingUp,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Filter,
  SlidersHorizontal,
  Truck,
  Award,
  DollarSign,
  Grid,
  List,
  Check,
  RotateCcw,
  Sparkles,
  Search,
  Zap,
  ShoppingBag,
  ArrowUpDown,
  Flame,
  Tag,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  type AEProduct,
  type AEResponse,
  type AESearchResponse,
  mapSearchProducts,
  sortByDiscountDesc,
  readCatalogCache,
  writeCatalogCache,
} from '@/features/marketplaces/lib/ae-catalog';

// --- Categories Config (Left Sidebar Category Tree) ---
const GLOBAL_CATEGORIES = [
  { id: 'all', label: 'All Categories', icon: '🌐', count: '1,200+' },
  { id: 'electronics', label: 'Consumer Electronics', icon: '📱', count: '340+' },
  { id: 'fashion', label: 'Fashion & Apparel', icon: '👗', count: '280+' },
  { id: 'home', label: 'Home & Kitchen', icon: '🏠', count: '210+' },
  { id: 'toys', label: 'Toys & Hobbies', icon: '🧸', count: '120+' },
  { id: 'auto', label: 'Auto Accessories', icon: '🚗', count: '150+' },
  { id: 'beauty', label: 'Beauty & Health', icon: '💄', count: '180+' },
  { id: 'machinery', label: 'Machinery & Solar', icon: '⚙️', count: '90+' },
];

// --- Dynamic Top Subcategory & AliExpress Deal Filter Tags ---
const DYNAMIC_TOP_FILTERS: Record<string, Array<{ id: string; label: string; icon: string; badge?: string }>> = {
  all: [
    { id: 'all_items', label: 'All Global Items', icon: '🌐' },
    { id: 'super_deals', label: 'SuperDeals (-30%+)', icon: '⚡', badge: 'HOT' },
    { id: 'bestsellers', label: 'Top Bestsellers', icon: '🏆', badge: 'POPULAR' },
    { id: 'free_shipping', label: 'Free Air Shipping', icon: '📦' },
    { id: 'verified_factories', label: 'Verified Factories', icon: '💎' },
    { id: 'under_50', label: 'Under $50 Deals', icon: '🏷️' },
    { id: 'new_arrivals', label: 'New Arrivals', icon: '✨' },
  ],
  electronics: [
    { id: 'all_elec', label: 'All Electronics', icon: '📱' },
    { id: 'smartphones', label: 'Smartphones & 5G', icon: '📲', badge: 'TOP' },
    { id: 'audio', label: 'Audio & ANC Headphones', icon: '🎧' },
    { id: 'drones', label: '4K Quadcopter Drones', icon: '🛸' },
    { id: 'smartwatches', label: 'Smartwatches & Fitness', icon: '⌚' },
    { id: 'gaming', label: 'Gaming Controllers & Gear', icon: '🎮' },
    { id: 'cameras', label: 'Action Cameras 4K', icon: '📷' },
    { id: 'chargers', label: 'Fast GaN Chargers & Hubs', icon: '🔌' },
  ],
  fashion: [
    { id: 'all_fashion', label: 'All Fashion', icon: '👗' },
    { id: 'bags', label: 'Leather Bags & Backpacks', icon: '🎒', badge: 'POPULAR' },
    { id: 'shoes', label: 'Sneakers & Running Shoes', icon: '👟' },
    { id: 'eyewear', label: 'Polarized Sunglasses', icon: '🕶️' },
    { id: 'textiles', label: 'Kente & African Textiles', icon: '🧵' },
    { id: 'watches', label: 'Quartz Chronograph Watches', icon: '⌚' },
    { id: 'jackets', label: 'Blazers & Outerwear', icon: '🧥' },
  ],
  home: [
    { id: 'all_home', label: 'All Home', icon: '🏠' },
    { id: 'coffee', label: 'Espresso Coffee Machines', icon: '☕', badge: 'BEST' },
    { id: 'robot_vac', label: 'LiDAR Robot Vacuums', icon: '🤖' },
    { id: 'cookware', label: 'Granite Cookware Sets', icon: '🍳' },
    { id: 'air_fryer', label: 'Air Fryer Convection Ovens', icon: '🍟' },
    { id: 'lighting', label: 'Smart Ambient Floor Lamps', icon: '💡' },
    { id: 'furniture', label: 'Ergonomic Desk Chairs', icon: '🪑' },
  ],
  toys: [
    { id: 'all_toys', label: 'All Toys', icon: '🧸' },
    { id: 'rc_cars', label: '4WD RC Monster Trucks', icon: '🏎️', badge: 'HOT' },
    { id: 'stem_kits', label: 'STEM Solar Robot 12-in-1', icon: '🤖' },
    { id: 'musical', label: 'Kids Electronic Pianos', icon: '🎹' },
    { id: 'puzzles', label: '3D Wooden Puzzles', icon: '🧩' },
  ],
  auto: [
    { id: 'all_auto', label: 'All Auto', icon: '🚗' },
    { id: 'dashcams', label: '4K Dual Dash Cams', icon: '📹', badge: 'TOP' },
    { id: 'tire_inflators', label: 'Cordless Tire Inflators', icon: '🛞' },
    { id: 'jump_starters', label: '20000mAh Jump Starters', icon: '🔋' },
    { id: 'obd_scanners', label: 'Bluetooth OBD2 Scanners', icon: '💻' },
  ],
  beauty: [
    { id: 'all_beauty', label: 'All Beauty', icon: '💄' },
    { id: 'skin_scrubbers', label: 'Ultrasonic Skin Scrubbers', icon: '✨', badge: 'TRENDING' },
    { id: 'massage_guns', label: 'Deep Tissue Massage Guns', icon: '💆' },
    { id: 'organic_oils', label: 'Organic Argan & Shea Oils', icon: '🌿' },
    { id: 'toothbrushes', label: 'Sonic Electric Toothbrushes', icon: '🪥' },
  ],
  machinery: [
    { id: 'all_machinery', label: 'All Industrial', icon: '⚙️' },
    { id: 'grain_milling', label: 'Commercial Grain Millers', icon: '🌾', badge: 'HEAVY' },
    { id: 'solar_pumps', label: 'Deep Well Solar Pumps', icon: '☀️' },
    { id: 'coffee_beans', label: 'Bulk Coffee Beans 5kg', icon: '☕' },
    { id: 'tractors', label: 'Utility Farm Tractors', icon: '🚜' },
  ],
};

// USD to ETB conversion rate estimate
const USD_TO_ETB = 125.0;

const ProductSkeleton = () => (
  <Card className="overflow-hidden border border-slate-100 dark:border-slate-800 shadow-xs bg-white dark:bg-slate-900 animate-pulse rounded-2xl">
    <Skeleton className="h-56 w-full" />
    <CardContent className="p-4 space-y-3">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <div className="flex justify-between items-center pt-2">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-8 w-8 rounded-full" />
      </div>
    </CardContent>
  </Card>
);

function GlobalProductsContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const dealsMode = searchParams.get('deals') === '1';

  const [products, setProducts] = useState<AEProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [activeSearch, setActiveSearch] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeTopFilter, setActiveTopFilter] = useState('all_items');

  // Filter States (Alibaba / AliExpress style)
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<'sales' | 'price_asc' | 'price_desc' | 'rating'>('sales');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [tradeAssurance, setTradeAssurance] = useState(true);
  const [freeShipping, setFreeShipping] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);


  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setActiveCategory('all');
    setActiveTopFilter('all_items');
    setActiveSearch(searchQuery);
    setPage(1);
  };

  const resetFilters = () => {
    setMinPrice('');
    setMaxPrice('');
    setVerifiedOnly(false);
    setFreeShipping(false);
    setSortBy('sales');
    setActiveCategory('all');
    setActiveTopFilter('all_items');
    setActiveSearch('');
    setSearchQuery('');
    setPage(1);
  };

  // Synchronize search query whenever URL search params change (e.g. from Categories sheet)
  useEffect(() => {
    const q = searchParams.get('q') || '';
    setSearchQuery(q);
    setActiveSearch(q);
    if (q) {
      setActiveCategory('all');
      setActiveTopFilter('all_items');
      setPage(1);
    }
  }, [searchParams]);

  const cacheKey = `${activeCategory}|${activeSearch}|${page}|${sortBy}|${minPrice}|${maxPrice}|${dealsMode ? 'deals' : 'std'}`;

  // 1. Stale-While-Revalidate (SWR): show cached results instantly
  useEffect(() => {
    const cached = readCatalogCache(cacheKey);
    if (cached) {
      setProducts(dealsMode ? sortByDiscountDesc(cached.products) : cached.products);
      setTotalCount(cached.totalCount);
      setLoading(false);
    }
  }, [cacheKey, dealsMode]);

  // 2. Fetch fresh catalog items
  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      setError(null);
      try {
        let url = '';
        const pageSize = 32; // AliExpress / Alibaba high-density items per page

        if (activeCategory !== 'all') {
          url = `/api/ae/search?q=${encodeURIComponent(activeCategory)}&pageIndex=${page}&pageSize=${pageSize}`;
        } else if (activeSearch) {
          url = `/api/ae/search?q=${encodeURIComponent(activeSearch)}&pageIndex=${page}&pageSize=${pageSize}`;
        } else {
          url = `/api/ae/products?feed_name=DS_Global_topsellers&page_no=${page}&pageSize=${pageSize}`;
        }

        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch global products');
        const data = await response.json();

        let fetchedProducts: AEProduct[] = [];
        let fetchedTotal = 0;

        if (activeCategory !== 'all' || activeSearch) {
          const searchData = data as AESearchResponse;
          const result = searchData.aliexpress_ds_text_search_response?.data;
          const productsContainer = result?.products;
          const searchProducts = productsContainer?.product || productsContainer?.selection_search_product || [];
          fetchedProducts = mapSearchProducts(searchProducts);
          fetchedTotal = result?.totalCount || 0;
        } else {
          const feedData = data as AEResponse;
          const result = feedData.aliexpress_ds_recommend_feed_get_response?.result;
          fetchedProducts = result?.products?.traffic_product_d_t_o || [];
          fetchedTotal = result?.total_record_count || 0;
        }

        writeCatalogCache(cacheKey, fetchedProducts, fetchedTotal);
        setProducts(dealsMode ? sortByDiscountDesc(fetchedProducts) : fetchedProducts);
        setTotalCount(fetchedTotal || 128);
      } catch (err) {
        console.error('Error fetching global products:', err);
        setError('Unable to load products. Please check your internet connection.');
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, [page, activeSearch, activeCategory, dealsMode, cacheKey]);

  // Dynamic top filter chips for current active category
  const currentTopFilters = useMemo(() => {
    return DYNAMIC_TOP_FILTERS[activeCategory] || DYNAMIC_TOP_FILTERS.all;
  }, [activeCategory]);

  // Apply Client Side Filters & Sorting
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Top dynamic filter sub-matching
    if (activeTopFilter && activeTopFilter !== 'all_items' && activeTopFilter !== 'all_elec' && activeTopFilter !== 'all_fashion' && activeTopFilter !== 'all_home' && activeTopFilter !== 'all_toys' && activeTopFilter !== 'all_auto' && activeTopFilter !== 'all_beauty' && activeTopFilter !== 'all_machinery') {
      if (activeTopFilter === 'super_deals') {
        result = result.filter((p) => parseFloat((p.discount || '').replace(/[^0-9.]/g, '')) >= 25);
      } else if (activeTopFilter === 'bestsellers') {
        result = result.filter((p) => (p.lastest_volume || 0) >= 1000);
      } else if (activeTopFilter === 'under_50') {
        result = result.filter((p) => parseFloat(p.target_sale_price || '0') <= 50);
      } else if (activeTopFilter === 'verified_factories') {
        result = result.filter((p) => parseFloat(p.evaluate_rate || '0') >= 4.7);
      } else {
        const tagLower = activeTopFilter.toLowerCase();
        result = result.filter(
          (p) =>
            p.product_title.toLowerCase().includes(tagLower) ||
            p.second_level_category_name.toLowerCase().includes(tagLower) ||
            p.first_level_category_name.toLowerCase().includes(tagLower)
        );
      }
    }

    // Price Filtering
    if (minPrice) {
      const min = parseFloat(minPrice);
      if (!isNaN(min)) {
        result = result.filter((p) => parseFloat(p.target_sale_price || '0') >= min);
      }
    }
    if (maxPrice) {
      const max = parseFloat(maxPrice);
      if (!isNaN(max)) {
        result = result.filter((p) => parseFloat(p.target_sale_price || '0') <= max);
      }
    }

    // Verified / Free shipping filters
    if (verifiedOnly) {
      result = result.filter((p) => parseFloat(p.evaluate_rate || '0') >= 4.7);
    }

    // Sorting Logic
    if (sortBy === 'price_asc') {
      result.sort((a, b) => parseFloat(a.target_sale_price || '0') - parseFloat(b.target_sale_price || '0'));
    } else if (sortBy === 'price_desc') {
      result.sort((a, b) => parseFloat(b.target_sale_price || '0') - parseFloat(a.target_sale_price || '0'));
    } else if (sortBy === 'rating') {
      result.sort((a, b) => parseFloat(b.evaluate_rate || '0') - parseFloat(a.evaluate_rate || '0'));
    } else if (sortBy === 'sales') {
      result.sort((a, b) => (b.lastest_volume || 0) - (a.lastest_volume || 0));
    }

    return result;
  }, [products, minPrice, maxPrice, verifiedOnly, sortBy, activeTopFilter]);

  const totalPages = Math.ceil(totalCount / 32) || 1;

  return (
    <div className="min-h-screen bg-[#f5f7fa] dark:bg-slate-950 transition-colors duration-300 font-sans">
      {/* 1. AliExpress / Alibaba Global Trade Bar Banner */}
      <div className="bg-[#0b1f17] text-white border-b border-emerald-900/50 py-2.5 px-4 text-xs font-semibold">
        <div className="container mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-6 overflow-x-auto scrollbar-none whitespace-nowrap">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 animate-pulse" />
              100% Escrow Protection
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <Truck className="w-4 h-4 text-emerald-400" />
              Direct Customs Clearance to Addis Ababa
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <Award className="w-4 h-4 text-amber-400" />
              Verified Factory Direct Suppliers
            </span>
          </div>
          <div className="flex items-center gap-4 text-slate-300 text-[11px] shrink-0">
            <span>Currency: <strong className="text-white">USD ($) / ETB (Br)</strong></span>
            <span>Language: <strong className="text-white">EN / AM</strong></span>
          </div>
        </div>
      </div>

      {/* 2. Top Header & AliExpress Subcategory Deal Filter Chips */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 shadow-xs sticky top-0 z-30">
        <div className="container mx-auto px-4 py-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Breadcrumbs */}
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Link href="/global/products" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors font-semibold">
                Global Marketplace
              </Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-slate-800 dark:text-slate-200 font-bold">
                {dealsMode ? 'Global Hot Deals' : 'Wholesale Catalog'}
              </span>
            </div>

            {/* AliExpress / Alibaba High-Power Search Input */}
            <form onSubmit={handleSearch} className="flex items-center gap-2 max-w-xl w-full">
              <div className="relative w-full">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search over 1,000+ verified global factory items..."
                  className="w-full h-10 pl-10 pr-4 rounded-full border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white focus:border-[#15803d] focus:ring-2 focus:ring-[#15803d]/15 transition-all outline-none text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 font-medium"
                />
                <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              </div>
              <button
                type="submit"
                className="h-10 px-6 rounded-full bg-[#15803d] hover:bg-[#0e622e] text-white font-extrabold text-xs transition-all flex items-center gap-1.5 flex-shrink-0 shadow-md active:scale-95 hover:scale-105"
              >
                <Search className="w-3.5 h-3.5" />
                Search
              </button>
            </form>
          </div>

          {/* DYNAMIC TOP SUBCATEGORY & DEAL CHIPS BAR (Smooth Animated Pills) */}
          <div className="flex items-center gap-2 overflow-x-auto pt-3 pb-1 scrollbar-none">
            <span className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider shrink-0 flex items-center gap-1 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-spin" style={{ animationDuration: '6s' }} /> Quick Filters:
            </span>
            {currentTopFilters.map((filter) => {
              const isActive = activeTopFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  onClick={() => {
                    setActiveTopFilter(filter.id);
                  }}
                  className={cn(
                    "flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-300 border active:scale-95 hover:scale-105",
                    isActive
                      ? "bg-[#15803d] text-white border-transparent shadow-md font-extrabold"
                      : "bg-slate-100/90 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:border-emerald-500/40 hover:bg-emerald-50/60"
                  )}
                >
                  <span className="text-sm">{filter.icon}</span>
                  <span>{filter.label}</span>
                  {filter.badge && (
                    <span className={cn(
                      "text-[9px] px-1.5 py-0.2 rounded-full font-black uppercase tracking-wider",
                      isActive ? "bg-amber-400 text-slate-950 animate-pulse" : "bg-red-500 text-white animate-pulse"
                    )}>
                      {filter.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Main Catalog Section (Smart Sticky Sidebar + Dynamic Grid) */}
      <main className="container mx-auto px-4 py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          
          {/* SMART STICKY DESKTOP SIDEBAR FILTERS (Aligns directly below top sticky bar) */}
          <aside className="w-full lg:w-64 shrink-0 hidden lg:block sticky top-[132px] max-h-[calc(100vh-145px)] overflow-y-auto scrollbar-none pr-1 transition-all z-20">
            {/* Glassmorphic Classical Filter Card */}
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-lg shadow-slate-900/5 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-extrabold text-xs text-slate-900 dark:text-white flex items-center gap-2 tracking-wide uppercase">
                  <Filter className="w-3.5 h-3.5 text-[#15803d]" />
                  Category Tree
                </h3>
                <button
                  onClick={resetFilters}
                  className="text-[11px] font-bold text-[#15803d] hover:underline transition-colors flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>

              {/* Category Tree Navigation */}
              <div className="space-y-2">
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span>Main Categories</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-extrabold text-[9px]">Live Catalog</span>
                </label>
                <div className="space-y-1">
                  {GLOBAL_CATEGORIES.map((cat) => {
                    const isActive = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setActiveCategory(cat.id);
                          setActiveTopFilter('all_items');
                          setPage(1);
                        }}
                        className={cn(
                          "w-full flex items-center justify-between text-xs py-2 px-3 rounded-2xl transition-all font-semibold text-left border hover:scale-[1.02]",
                          isActive
                            ? "bg-[#15803d] text-white border-transparent shadow-xs font-bold"
                            : "text-slate-700 dark:text-slate-300 border-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800"
                        )}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span className="text-sm shrink-0">{cat.icon}</span>
                          <span className="truncate">{cat.label}</span>
                        </span>
                        <span className={cn("text-[9px] px-1.5 py-0.5 rounded-full font-bold shrink-0", isActive ? "bg-white/20 text-white" : "bg-slate-200/60 dark:bg-slate-800 text-slate-500")}>
                          {cat.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price Range & Quick Presets */}
              <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span>Price Range (USD $)</span>
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-full h-8 px-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:border-[#15803d] font-bold"
                  />
                  <span className="text-slate-400 font-bold">-</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full h-8 px-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:border-[#15803d] font-bold"
                  />
                </div>

                {/* Price Presets */}
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {[
                    { label: '< $50', min: '', max: '50' },
                    { label: '$50 - $150', min: '50', max: '150' },
                    { label: '$150 - $500', min: '150', max: '500' },
                    { label: '$500+', min: '500', max: '' },
                  ].map((preset, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setMinPrice(preset.min);
                        setMaxPrice(preset.max);
                      }}
                      className={cn(
                        "py-1 px-2 rounded-full text-[10px] font-bold transition-all border text-center hover:scale-105 active:scale-95",
                        minPrice === preset.min && maxPrice === preset.max
                          ? "bg-[#15803d] text-white border-transparent"
                          : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 hover:border-emerald-500/40"
                      )}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Supplier Assurance & Verification */}
              <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Supplier Assurance
                </label>
                <div className="space-y-2 text-xs">
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={tradeAssurance}
                      onChange={(e) => setTradeAssurance(e.target.checked)}
                      className="rounded-md border-slate-300 text-[#15803d] focus:ring-[#15803d]"
                    />
                    <span className="flex items-center gap-1.5 font-bold">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Trade Assurance
                    </span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={verifiedOnly}
                      onChange={(e) => setVerifiedOnly(e.target.checked)}
                      className="rounded-md border-slate-300 text-[#15803d] focus:ring-[#15803d]"
                    />
                    <span className="flex items-center gap-1.5 font-bold">
                      <Award className="w-3.5 h-3.5 text-amber-500" /> Verified Factory (4.7★+)
                    </span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={freeShipping}
                      onChange={(e) => setFreeShipping(e.target.checked)}
                      className="rounded-md border-slate-300 text-[#15803d] focus:ring-[#15803d]"
                    />
                    <span className="flex items-center gap-1.5 font-bold">
                      <Truck className="w-3.5 h-3.5 text-blue-500" /> Free Air Shipping
                    </span>
                  </label>
                </div>
              </div>

              {/* AliExpress Direct Purchase Guidance Notice */}
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/20 text-[11px] space-y-1 text-emerald-900 dark:text-emerald-200">
                <p className="font-extrabold flex items-center gap-1.5 text-xs">
                  <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0 animate-bounce" /> One-Click AliExpress Link
                </p>
                <p className="text-[10px] leading-relaxed text-emerald-800 dark:text-emerald-300">
                  Click any product to buy on AliExpress or complete local Escrow.
                </p>
              </div>
            </div>
          </aside>

          {/* RIGHT PRODUCT GRID AREA */}
          <div className="flex-1 space-y-4">
            
            {/* Top Sort & Toolbar Controls */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600 animate-spin" style={{ animationDuration: '4s' }} />
                  {activeCategory !== 'all'
                    ? `${GLOBAL_CATEGORIES.find((c) => c.id === activeCategory)?.label}`
                    : activeSearch
                      ? `Search: "${activeSearch}"`
                      : dealsMode
                        ? 'Top Global Discounts'
                        : 'Global Bestsellers Catalog'}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Showing {filteredProducts.length} items on Page {page} of {totalPages} (1,000+ total in catalog)
                </p>
              </div>

              {/* Controls Right */}
              <div className="flex items-center gap-3 shrink-0 flex-wrap">
                {/* Mobile Filter Button */}
                <button
                  onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
                  className="lg:hidden flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 active:scale-95"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
                </button>

                {/* Sort Dropdown */}
                <div className="flex items-center gap-1.5 text-xs">
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-slate-500 font-medium hidden sm:inline">Sort:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="h-9 px-3 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="sales">Top Sales / Volume</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="rating">Highest Rating (★)</option>
                  </select>
                </div>

                {/* View Mode Grid/List */}
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-full p-1 gap-1">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={cn(
                      "p-1.5 rounded-full transition-all hover:scale-105 active:scale-95",
                      viewMode === 'grid' ? "bg-white dark:bg-slate-900 text-[#15803d] shadow-xs font-bold" : "text-slate-400"
                    )}
                  >
                    <Grid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={cn(
                      "p-1.5 rounded-full transition-all hover:scale-105 active:scale-95",
                      viewMode === 'list' ? "bg-white dark:bg-slate-900 text-[#15803d] shadow-xs font-bold" : "text-slate-400"
                    )}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile Filters Dropdown */}
            {mobileFilterOpen && (
              <div className="lg:hidden p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-md">
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <h4 className="font-extrabold text-xs">Filter Products</h4>
                  <button onClick={resetFilters} className="text-xs text-emerald-600 font-bold">Reset</button>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <input
                    type="number"
                    placeholder="Min Price ($)"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="p-2 border rounded-full"
                  />
                  <input
                    type="number"
                    placeholder="Max Price ($)"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="p-2 border rounded-full"
                  />
                </div>
              </div>
            )}

            {/* Error Banner */}
            {error ? (
              <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 bg-white dark:bg-slate-900 rounded-3xl border">
                <Globe className="w-12 h-12 text-red-500 opacity-50 animate-pulse" />
                <p className="text-slate-600 dark:text-slate-400 font-medium text-sm">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="px-6 py-2 bg-[#15803d] text-white font-bold rounded-full text-xs"
                >
                  Reload Page
                </button>
              </div>
            ) : (
              <>
                {/* HIGH-DENSITY PRODUCT LIST (GRID / LIST VIEWS) */}
                <div
                  className={cn(
                    "grid gap-4.5",
                    viewMode === 'grid'
                      ? "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
                      : "grid-cols-1"
                  )}
                >
                  {loading && filteredProducts.length === 0
                    ? Array.from({ length: 16 }).map((_, i) => <ProductSkeleton key={i} />)
                    : filteredProducts.map((product) => {
                        const priceUSD = parseFloat(product.target_sale_price || '0');
                        const priceETB = (priceUSD * USD_TO_ETB).toLocaleString('en-US', { maximumFractionDigits: 0 });
                        return (
                          <div
                            key={product.product_id}
                            className="group bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-3xl overflow-hidden hover:shadow-xl hover:border-emerald-500/30 transition-all duration-300 flex flex-col justify-between"
                          >
                            {/* Card Top / Image Container */}
                            <div className="relative aspect-square overflow-hidden bg-slate-50 dark:bg-slate-800">
                              <Link href={`/global/product/${product.product_id}`}>
                                <Image
                                  src={product.product_main_image_url}
                                  alt={product.product_title}
                                  fill
                                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 33vw, 25vw"
                                />
                              </Link>

                              {/* Badges Overlay */}
                              <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1.5 items-start">
                                {product.discount && (
                                  <Badge className="bg-[#ff4747] text-white font-extrabold border-none shadow-md text-[10px] px-2.5 py-0.5 rounded-full animate-bounce" style={{ animationDuration: '3s' }}>
                                    -{product.discount}
                                  </Badge>
                                )}
                                <span className="bg-emerald-900/90 backdrop-blur-md text-emerald-300 text-[9px] font-extrabold px-2 py-0.5 rounded-full border border-emerald-500/30">
                                  Wholesale
                                </span>
                              </div>

                              {/* Quick checkout starts on detail page so SKU and freight are calculated first. */}
                              <Link
                                href={`/global/product/${product.product_id}`}
                                title="Choose options and calculate shipping"
                                className="absolute bottom-2.5 right-2.5 z-20 bg-[#ff4747] hover:bg-[#e03a3a] text-white text-[10px] font-extrabold px-3 py-1 rounded-full shadow-md transition-all flex items-center gap-1 opacity-95 group-hover:opacity-100 hover:scale-105 active:scale-95"
                              >
                                <ShoppingBag className="w-3 h-3" />
                                Checkout
                              </Link>
                            </div>

                            {/* Card Content Body */}
                            <div className="p-4 flex flex-col flex-1 gap-2">
                              <div className="space-y-1">
                                <span className="text-[10px] font-extrabold uppercase text-[#15803d] dark:text-emerald-400 tracking-wider">
                                  {product.second_level_category_name || product.first_level_category_name || 'Global Direct'}
                                </span>
                                <Link href={`/global/product/${product.product_id}`}>
                                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 line-clamp-2 leading-tight group-hover:text-[#15803d] transition-colors">
                                    {product.product_title}
                                  </h3>
                                </Link>
                              </div>

                              {/* Rating & Sold count */}
                              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                                <div className="flex items-center gap-1 text-amber-500 font-bold">
                                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                  <span>{product.evaluate_rate}</span>
                                </div>
                                <span className="text-[10px] font-medium">{product.lastest_volume?.toLocaleString()} Sold</span>
                              </div>

                              {/* Price Display: USD + Local ETB Conversion */}
                              <div className="mt-auto pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                <div>
                                  <div className="flex items-baseline gap-1.5">
                                    <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                                      ${product.target_sale_price}
                                    </span>
                                    {product.target_original_price && (
                                      <span className="text-[10px] text-slate-400 line-through">
                                        ${product.target_original_price}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                                    ~{priceETB} ETB
                                  </p>
                                </div>

                                {/* Choose SKU + shipping before adding to cart. */}
                                <Link
                                  href={`/global/product/${product.product_id}`}
                                  className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-slate-800 text-[#15803d] hover:bg-[#15803d] hover:text-white transition-all flex items-center justify-center shadow-xs hover:scale-110 active:scale-95 shrink-0"
                                  title="Choose options and shipping"
                                >
                                  <ShoppingCart className="w-3.5 h-3.5" />
                                </Link>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                </div>

                {/* Alibaba Style High-Capacity Pagination Bar */}
                <div className="mt-12 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-xs text-slate-500 font-medium">
                    Showing Page <strong className="text-slate-900 dark:text-white">{page}</strong> of <strong className="text-slate-900 dark:text-white">{totalPages > 50 ? '50+' : totalPages}</strong> (32 products per page)
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1 || loading}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 dark:bg-slate-800 disabled:opacity-30 hover:bg-slate-200 transition-all text-xs font-extrabold text-slate-800 dark:text-slate-200 active:scale-95"
                    >
                      <ChevronLeft className="w-4 h-4" /> Previous
                    </button>

                    <div className="flex items-center gap-1">
                      {Array.from(new Set([Math.max(1, page - 1), page, Math.min(totalPages, page + 1)])).map((pNum) => (
                        <button
                          key={pNum}
                          onClick={() => setPage(pNum)}
                          className={cn(
                            "w-8 h-8 rounded-full text-xs font-extrabold transition-all hover:scale-105 active:scale-95",
                            pNum === page
                              ? "bg-[#15803d] text-white shadow-xs"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                          )}
                        >
                          {pNum}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => setPage((p) => p + 1)}
                      disabled={loading || page >= totalPages}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#15803d] hover:bg-[#0e622e] disabled:opacity-30 transition-all text-xs font-extrabold text-white shadow-xs active:scale-95 hover:scale-105"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Mobile Filters Drawer */}
        <div
          className={cn(
            "fixed inset-0 z-[80] transition-all duration-300 lg:hidden",
            mobileFilterOpen ? "pointer-events-auto bg-black/50 opacity-100" : "pointer-events-none opacity-0 invisible"
          )}
          onClick={() => setMobileFilterOpen(false)}
        >
          <div
            className={cn(
              "absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white dark:bg-slate-900 p-5 shadow-2xl transition-transform duration-300",
              mobileFilterOpen ? "translate-y-0" : "translate-y-full"
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#15803d]" />
                Filters &amp; Categories
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-bold text-[#15803d] hover:underline flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200"
                  aria-label="Close filters"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-4 pt-3">
              {/* Category Tree */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Categories
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {GLOBAL_CATEGORIES.map((cat) => {
                    const isActive = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setActiveCategory(cat.id);
                          setActiveTopFilter('all_items');
                          setPage(1);
                          setMobileFilterOpen(false);
                        }}
                        className={cn(
                          "flex items-center justify-between text-xs py-2 px-2.5 rounded-xl transition-all font-semibold text-left border",
                          isActive
                            ? "bg-[#15803d] text-white border-transparent font-bold"
                            : "text-slate-700 dark:text-slate-300 border-slate-200/70 dark:border-slate-800 hover:bg-slate-50"
                        )}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span>{cat.icon}</span>
                          <span className="truncate">{cat.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price Range */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Price Range (USD $)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="Min"
                    className="w-full h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                  <span className="text-slate-400 text-xs">-</span>
                  <input
                    type="number"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="Max"
                    className="w-full h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
              </div>

              {/* Verification Toggles */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300 font-bold">
                  <input
                    type="checkbox"
                    checked={verifiedOnly}
                    onChange={(e) => setVerifiedOnly(e.target.checked)}
                    className="rounded-md border-slate-300 text-[#15803d] focus:ring-[#15803d]"
                  />
                  <Award className="w-3.5 h-3.5 text-amber-500" /> Verified Factory Only
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300 font-bold">
                  <input
                    type="checkbox"
                    checked={freeShipping}
                    onChange={(e) => setFreeShipping(e.target.checked)}
                    className="rounded-md border-slate-300 text-[#15803d] focus:ring-[#15803d]"
                  />
                  <Truck className="w-3.5 h-3.5 text-blue-500" /> Free Air Shipping
                </label>
              </div>

              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-full py-2.5 rounded-2xl bg-[#15803d] text-white font-bold text-xs shadow-md active:scale-95"
              >
                Apply Filters ({filteredProducts.length} items)
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* 4. AliExpress / Alibaba Global Trust Ribbon */}
      <section className="bg-white dark:bg-slate-900 py-12 border-t border-slate-200/80 dark:border-slate-800 transition-colors mt-16">
        <div className="container mx-auto px-4 text-center space-y-8">
          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Trade Assurance & Global Freight Logistics
            </h2>
            <p className="text-slate-500 dark:text-slate-400 max-w-lg mx-auto text-xs leading-relaxed">
              TradeEthiopia provides end-to-end import security, custom duty calculation, and direct supplier verification for all global purchases.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto text-left">
            <div className="bg-[#fafbfc] dark:bg-slate-800/50 p-5 rounded-3xl border border-slate-200/60 dark:border-slate-800 space-y-2 shadow-xs">
              <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs">100% Escrow Protection</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">Payments are securely locked in escrow until customs inspection in Addis Ababa is approved.</p>
            </div>
            <div className="bg-[#fafbfc] dark:bg-slate-800/50 p-5 rounded-3xl border border-slate-200/60 dark:border-slate-800 space-y-2 shadow-xs">
              <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center">
                <Globe className="w-4 h-4 text-emerald-600" />
              </div>
              <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs">Direct AliExpress Sourcing</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">Verified links directly to top global factory sellers with official export certificates.</p>
            </div>
            <div className="bg-[#fafbfc] dark:bg-slate-800/50 p-5 rounded-3xl border border-slate-200/60 dark:border-slate-800 space-y-2 shadow-xs">
              <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
              <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs">Customs Duty Handled</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">No custom paperwork hassle. Port duty and clearance fees are calculated automatically.</p>
            </div>
            <div className="bg-[#fafbfc] dark:bg-slate-800/50 p-5 rounded-3xl border border-slate-200/60 dark:border-slate-800 space-y-2 shadow-xs">
              <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center">
                <Truck className="w-4 h-4 text-emerald-600" />
              </div>
              <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs">Local Freight Support</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">24/7 logistics hub in Addis Ababa tracking container freight & air shipments.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function GlobalProductsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fafbfc] dark:bg-slate-950" />}>
      <GlobalProductsContent />
    </Suspense>
  );
}
