'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Star, ShoppingCart, Globe, TrendingUp, ShieldCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

// --- Interfaces ---

interface AEProduct {
  product_id: number;
  product_title: string;
  product_main_image_url: string;
  target_sale_price: string;
  target_sale_price_currency: string;
  target_original_price: string;
  discount: string;
  evaluate_rate: string;
  lastest_volume: number;
  first_level_category_name: string;
  second_level_category_name: string;
  product_detail_url: string;
  shop_url: string;
}

interface AEResponse {
  aliexpress_ds_recommend_feed_get_response?: {
    result?: {
      products?: {
        traffic_product_d_t_o?: AEProduct[];
      };
      total_record_count?: number;
    };
  };
}

interface AESearchProduct {
  itemId: string;
  title: string;
  itemMainPic: string;
  targetSalePrice: string;
  targetSalePriceCurrency: string;
  targetOriginalPrice: string;
  targetOriginalPriceCurrency: string;
  discount: string;
  evaluateRate: string;
  orders: string;
  cateId: string;
}

interface AESearchResponse {
  aliexpress_ds_text_search_response?: {
    code?: string;
    data?: {
      products?: {
        product?: AESearchProduct[];
        selection_search_product?: AESearchProduct[];
      };
      totalCount?: number;
    };
  };
}

// --- Categories Config ---
const GLOBAL_CATEGORIES = [
  { id: 'all', label: 'All Products', icon: '🌐' },
  { id: 'electronics', label: 'Electronics', icon: '📱' },
  { id: 'fashion', label: 'Fashion & Apparel', icon: '👗' },
  { id: 'home', label: 'Home & Kitchen', icon: '🏠' },
  { id: 'toys', label: 'Toys & Hobbies', icon: '🧸' },
  { id: 'auto', label: 'Auto Accessories', icon: '🚗' },
  { id: 'beauty', label: 'Beauty & Health', icon: '💄' },
];

const ProductSkeleton = () => (
  <Card className="overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900 animate-pulse">
    <Skeleton className="h-64 w-full" />
    <CardContent className="p-4 space-y-3">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <div className="flex justify-between items-center pt-2">
        <Skeleton className="h-6 w-1/4" />
        <Skeleton className="h-8 w-8 rounded-full" />
      </div>
    </CardContent>
  </Card>
);

export default function GlobalProductsPage() {
  const [products, setProducts] = useState<AEProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const { toast } = useToast();

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setActiveCategory('all');
    setActiveSearch(searchQuery);
    setPage(1); 
  };

  // 1. Stale-While-Revalidate (SWR): Load cached products instantly on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem('ae_products_cache');
      if (cached && !activeSearch && activeCategory === 'all' && page === 1) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.products && parsed.products.length > 0) {
            setProducts(parsed.products);
            setTotalCount(parsed.totalCount || 0);
            setLoading(false);
          }
        } catch (e) {
          console.error("Failed to parse local cache", e);
        }
      }
    }
  }, [activeSearch, activeCategory, page]);

  // 2. Fetch fresh catalog items
  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      setError(null);
      try {
        let url = '';
        if (activeCategory !== 'all') {
          url = `/api/ae/search?q=${encodeURIComponent(activeCategory)}&pageIndex=${page}&pageSize=20`;
        } else if (activeSearch) {
          url = `/api/ae/search?q=${encodeURIComponent(activeSearch)}&pageIndex=${page}&pageSize=20`;
        } else {
          url = `/api/ae/products?feed_name=DS_Global_topsellers&page_no=${page}`;
        }

        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch products');
        const data = await response.json();
        
        if (activeCategory !== 'all' || activeSearch) {
          const searchData = data as AESearchResponse;
          const result = searchData.aliexpress_ds_text_search_response?.data;
          
          const productsContainer = result?.products;
          const searchProducts: AESearchProduct[] = productsContainer?.product || 
                                                     productsContainer?.selection_search_product || 
                                                     [];
          
          const mappedProducts: AEProduct[] = searchProducts.map((p) => ({
            product_id: parseInt(p.itemId),
            product_title: p.title,
            product_main_image_url: p.itemMainPic,
            target_sale_price: p.targetSalePrice,
            target_sale_price_currency: p.targetSalePriceCurrency || 'USD',
            target_original_price: p.targetOriginalPrice,
            discount: p.discount,
            evaluate_rate: p.evaluateRate,
            lastest_volume: parseInt(p.orders) || 0,
            first_level_category_name: '',
            second_level_category_name: '',
            product_detail_url: '',
            shop_url: ''
          }));
          
          setProducts(mappedProducts);
          setTotalCount(result?.totalCount || 0);
        } else {
          const feedData = data as AEResponse;
          const result = feedData.aliexpress_ds_recommend_feed_get_response?.result;
          const fetchedProducts = result?.products?.traffic_product_d_t_o || [];
          setProducts(fetchedProducts);
          setTotalCount(result?.total_record_count || 0);

          if (page === 1) {
            localStorage.setItem('ae_products_cache', JSON.stringify({
              products: fetchedProducts,
              totalCount: result?.total_record_count || 0
            }));
          }
        }
      } catch (err) {
        console.error('Error fetching global products:', err);
        setError('Unable to load products. Please try again later.');
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, [page, activeSearch, activeCategory]);

  const totalPages = Math.ceil(totalCount / 20) || 1;

  return (
    <div className="min-h-screen bg-[#fafbfc] dark:bg-slate-950 transition-colors duration-300">
      
      {/* 1. Global Hero Section */}
      <div className="container mx-auto px-4 pt-36 pb-4">
        <div className="relative rounded-3xl overflow-hidden min-h-[300px] sm:min-h-[340px] p-6 sm:p-10 md:p-12 flex flex-col justify-between shadow-xl border border-emerald-500/10">
          <div className="absolute inset-0 z-0 select-none pointer-events-none">
            <Image
              src="/global_marketplace_hero_bg.png?v=4"
              alt="Global Marketplace World Trade Background"
              fill
              className="object-cover object-center opacity-100"
              priority
              unoptimized
            />
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-950 via-emerald-900/85 to-transparent z-10" />
          </div>

          <div className="relative z-20 flex-1 flex flex-col justify-between gap-6">
            <div className="space-y-3.5 max-w-2xl text-white">
              <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-500/30 rounded-full px-3 py-1 text-xs font-bold text-emerald-300 uppercase tracking-widest">
                <Globe className="w-3.5 h-3.5 animate-pulse" />
                Global Marketplace
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
                Discover. Buy Global.<br />
                <span className="text-emerald-400">Grow Ethiopia.</span>
              </h1>
              <form 
                onSubmit={handleSearch}
                className="relative z-20 flex flex-col sm:flex-row items-center gap-3 max-w-xl w-full mt-2"
              >
                <div className="relative w-full group">
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search over 100M+ global products..." 
                    className="w-full h-12 pl-12 pr-4 rounded-xl border border-white/10 bg-white/10 backdrop-blur-md focus:bg-white focus:text-slate-900 focus:ring-4 focus:ring-emerald-500/20 transition-all outline-none text-sm text-white placeholder-slate-300"
                  />
                  <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-slate-500" />
                </div>
                <button 
                  type="submit"
                  className="w-full sm:w-auto h-12 px-8 rounded-xl bg-emerald-600 hover:bg-[#0e622e] active:scale-95 text-white font-extrabold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20"
                >
                  <Globe className="w-4 h-4" />
                  Search
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Category Scrollbar */}
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center gap-3 overflow-x-auto pb-3 scrollbar-none">
          {GLOBAL_CATEGORIES.map((cat) => {
            const isActive = activeCategory.toLowerCase() === cat.id.toLowerCase() || 
                             (cat.id === 'all' && activeCategory === 'all');
            return (
              <button
                key={cat.id}
                onClick={() => {
                  setActiveCategory(cat.id);
                  setActiveSearch('');
                  setSearchQuery('');
                  setPage(1);
                }}
                className={cn(
                  "flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold whitespace-nowrap shadow-sm border transition-all duration-300 active:scale-95",
                  isActive
                    ? "bg-[#0e622e] text-white border-transparent shadow-emerald-950/20"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200/60 dark:border-slate-800 hover:border-emerald-500/30"
                )}
              >
                <span className="text-base leading-none">{cat.icon}</span>
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto py-4 px-4">
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              {activeCategory !== 'all' 
                ? `${GLOBAL_CATEGORIES.find(c => c.id === activeCategory)?.label} Catalog`
                : activeSearch 
                  ? `Results for "${activeSearch}"` 
                  : 'Trending Worldwide'}
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              {activeSearch || activeCategory !== 'all' ? `Found ${totalCount.toLocaleString()} products` : 'Hand-picked bestsellers from our global partners'}. Page {page} of {totalPages}
            </p>
          </div>
        </div>

        {error ? (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
            <div className="bg-red-50 dark:bg-red-900/10 p-4 rounded-full">
              <Globe className="w-12 h-12 text-red-500 opacity-50" />
            </div>
            <p className="text-slate-600 dark:text-slate-400 font-medium">{error}</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-[#0e622e] hover:bg-[#0a4822] text-white rounded-lg transition-colors shadow-lg shadow-[#0e622e]/10"
            >
              Try Again
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {loading && products.length === 0
                ? Array.from({ length: 12 }).map((_, i) => <ProductSkeleton key={i} />)
                : products.map((product) => (
                    <Link 
                      key={product.product_id} 
                      href={`/global/product/${product.product_id}`}
                      className="group flex flex-col h-full"
                    >
                      <Card 
                        className="overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm group-hover:shadow-[0_15px_30px_rgba(14,98,46,0.06)] group-hover:border-emerald-500/20 transition-all duration-300 bg-white dark:bg-slate-900 flex flex-col h-full"
                      >
                        <div className="relative aspect-square overflow-hidden bg-slate-50 dark:bg-slate-800">
                          <Image
                            src={product.product_main_image_url}
                            alt={product.product_title}
                            fill
                            className="object-cover group-hover:scale-[1.03] transition-transform duration-500"
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                          />
                          {product.discount && (
                            <div className="absolute top-3 left-3 z-10">
                              <Badge className="bg-red-600 hover:bg-red-700 text-white font-bold border-none shadow-md">
                                -{product.discount}
                              </Badge>
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors duration-300" />
                        </div>

                        <CardContent className="p-4 flex flex-col flex-1 gap-1">
                          <div className="space-y-1">
                            <p className="text-[10px] uppercase font-extrabold text-[#0e622e] dark:text-emerald-400 tracking-wider">
                              {product.second_level_category_name || product.first_level_category_name || 'Bestseller'}
                            </p>
                            <CardTitle className="text-[13px] font-semibold text-slate-800 dark:text-slate-100 line-clamp-2 leading-snug min-h-[34px] group-hover:text-[#0e622e] transition-colors">
                              {product.product_title}
                            </CardTitle>
                          </div>

                          <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                            <div className="flex items-center gap-1">
                              <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                              <span className="font-semibold">{product.evaluate_rate}</span>
                            </div>
                            <span>{product.lastest_volume?.toLocaleString()} sold</span>
                          </div>

                          <div className="mt-auto pt-3 flex items-center justify-between">
                            <div className="space-y-0">
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 line-through">
                                {product.target_sale_price_currency} {product.target_original_price}
                              </p>
                              <p className="text-base font-extrabold text-slate-900 dark:text-white">
                                {product.target_sale_price_currency} {product.target_sale_price}
                              </p>
                            </div>
                            <button 
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                toast({
                                  title: "🛒 Added to Cart",
                                  description: `${product.product_title.slice(0, 30)}... added to your escrow cart.`,
                                  duration: 3000,
                                });
                              }}
                              className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-slate-800 text-[#0e622e] dark:text-emerald-400 hover:bg-[#0e622e] dark:hover:bg-[#0a4822] hover:text-white transition-all flex items-center justify-center relative z-20 shadow-sm"
                            >
                              <ShoppingCart className="w-4 h-4" />
                            </button>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
            </div>
            
            {/* Pagination Controls */}
            <div className="mt-16 flex items-center justify-center gap-4">
              <button 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1 || loading}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 disabled:opacity-30 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all font-bold text-sm"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold w-12 h-12 flex items-center justify-center rounded-xl bg-[#0e622e] text-white shadow-lg shadow-emerald-950/20">
                  {page}
                </span>
                <span className="text-slate-400">of</span>
                <span className="text-sm font-bold text-slate-600 dark:text-slate-400">{totalPages > 50 ? '50+' : totalPages}</span>
              </div>
              <button 
                onClick={() => setPage(p => p + 1)}
                disabled={loading}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 disabled:opacity-30 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all font-bold text-sm"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </main>

      {/* 3. Global Trust ribbon */}
      <section className="bg-white dark:bg-slate-900 py-16 border-t border-slate-100 dark:border-slate-800 transition-colors font-sans mt-20">
        <div className="container mx-auto px-4 text-center space-y-10">
          <div className="space-y-3">
            <h2 className="text-3xl font-extrabold text-[#0c244b] dark:text-white tracking-tight">Safe. Secure. Worldwide.</h2>
            <p className="text-slate-500 dark:text-slate-400 max-w-xl mx-auto text-sm leading-relaxed">
              TradeEthiopia handles direct imports from global partners with integrated customs clearance and custom security.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto text-left">
            <div className="bg-[#fafbfc] dark:bg-slate-800/50 p-6 rounded-2xl border border-slate-100 dark:border-slate-800/80 space-y-3 shadow-sm hover:shadow-md transition-all">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
              </div>
              <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Escrow Protection</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Your payment is securely held in escrow and released only after customs inspection in Addis Ababa.</p>
            </div>
            <div className="bg-[#fafbfc] dark:bg-slate-800/50 p-6 rounded-2xl border border-slate-100 dark:border-slate-800/80 space-y-3 shadow-sm hover:shadow-md transition-all">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center">
                <Globe className="w-5 h-5 text-emerald-600" />
              </div>
              <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Verified Suppliers</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">All manufacturers are verified AliExpress/dropshipping sources with proven shipping quality logs.</p>
            </div>
            <div className="bg-[#fafbfc] dark:bg-slate-800/50 p-6 rounded-2xl border border-slate-100 dark:border-slate-800/80 space-y-3 shadow-sm hover:shadow-md transition-all">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
              </div>
              <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Customs Handled</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">No custom paperwork hassle. Customs duty and clearance fees are calculated and fully managed by us.</p>
            </div>
            <div className="bg-[#fafbfc] dark:bg-slate-800/50 p-6 rounded-2xl border border-slate-100 dark:border-slate-800/80 space-y-3 shadow-sm hover:shadow-md transition-all">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center">
                <Globe className="w-5 h-5 text-emerald-600" />
              </div>
              <h4 className="font-bold text-[#0c244b] dark:text-slate-100 text-sm">Local Support</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">24/7 dedicated support desk in Addis Ababa to track shipping containers and handle logistics disputes.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
