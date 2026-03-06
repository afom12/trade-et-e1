'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Star, ShoppingCart, Globe, TrendingUp, ShieldCheck, ChevronLeft, ChevronRight } from 'lucide-react';

// --- Interfaces based on AliExpress API Sample ---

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

// --- Components ---

const ProductSkeleton = () => (
  <Card className="overflow-hidden border-none shadow-sm bg-white dark:bg-slate-900 animate-pulse">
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

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setActiveSearch(searchQuery);
    setPage(1); 
  };

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      setError(null);
      try {
        let url = '';
        if (activeSearch) {
          url = `/api/ae/search?q=${encodeURIComponent(activeSearch)}&pageIndex=${page}&pageSize=20`;
        } else {
          url = `/api/ae/products?feed_name=DS_Global_topsellers&page_no=${page}`;
        }

        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch products');
        const data = await response.json();
        
        if (activeSearch) {
          const searchData = data as AESearchResponse;
          const result = searchData.aliexpress_ds_text_search_response?.data;
          
          // AliExpress search responses can use either 'product' or 'selection_search_product' arrays
          const productsContainer = result?.products;
          const searchProducts: AESearchProduct[] = productsContainer?.product || 
                                                     productsContainer?.selection_search_product || 
                                                     [];
          
          // Map search result to common AEProduct interface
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
        }
      } catch (err) {
        console.error('Error fetching global products:', err);
        setError('Unable to load products. Please try again later.');
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, [page, activeSearch]);

  const totalPages = Math.ceil(totalCount / 20) || 1; // Assuming 20 items per page based on standard feed results

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 transition-colors duration-300">
      {/* Search / Category Header */}
      <header className="pt-40 pb-8 border-b border-slate-100 dark:border-slate-800 sticky top-0 z-40 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-200 dark:shadow-indigo-900/20">
                  <Globe className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Global Marketplace</span>
              </div>
              <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">International Bestsellers</h1>
              <p className="text-slate-500 dark:text-slate-400 text-sm max-w-lg">Discover curated items from global markets, managed with escrow protection for safe delivery to Ethiopia.</p>
            </div>
            
            <form 
              onSubmit={handleSearch}
              className="flex flex-col sm:flex-row items-center gap-3"
            >
              <div className="relative w-full sm:w-80 group">
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search global products..." 
                  className="w-full h-12 pl-12 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900/20 transition-all outline-none text-sm dark:text-white group-hover:border-slate-300 dark:group-hover:border-slate-600"
                />
                <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              </div>
              <div className="flex gap-2 w-full sm:w-auto">
                <button 
                  type="submit"
                  className="h-12 px-8 rounded-xl bg-indigo-600 dark:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-100 dark:shadow-none hover:bg-indigo-700 dark:hover:bg-indigo-600 transition-all flex items-center justify-center gap-2"
                >
                  <Globe className="w-4 h-4" />
                  Search
                </button>
              </div>
            </form>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto py-12 px-4">
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              {activeSearch ? `Results for "${activeSearch}"` : 'Trending Worldwide'}
            </h2>
            <p className="text-slate-500 dark:text-slate-400">
              {activeSearch ? `Found ${totalCount.toLocaleString()} products` : 'Hand-picked bestsellers from our global partners'}. Page {page} of {totalPages}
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
              className="px-6 py-2 bg-indigo-600 dark:bg-indigo-500 text-white rounded-lg hover:bg-indigo-700 dark:hover:bg-indigo-600 transition-colors shadow-lg shadow-indigo-200 dark:shadow-none"
            >
              Try Again
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {loading
                ? Array.from({ length: 12 }).map((_, i) => <ProductSkeleton key={i} />)
                : products.map((product) => (
                    <Link 
                      key={product.product_id} 
                      href={`/global/product/${product.product_id}`}
                      className="group flex flex-col h-full"
                    >
                      <Card 
                        className="overflow-hidden border-none shadow-sm group-hover:shadow-xl transition-all duration-300 bg-white dark:bg-slate-900 flex flex-col h-full"
                      >
                        {/* Image Section */}
                        <div className="relative aspect-square overflow-hidden bg-slate-50 dark:bg-slate-800">
                          <Image
                            src={product.product_main_image_url}
                            alt={product.product_title}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                          />
                          {product.discount && (
                            <div className="absolute top-3 left-3 z-10">
                              <Badge className="bg-red-600 hover:bg-red-700 text-white font-bold border-none shadow-md">
                                -{product.discount}
                              </Badge>
                            </div>
                          )}
                          
                          {/* Hover Overlay Effect (No button needed now) */}
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors duration-300" />
                        </div>

                        <CardContent className="p-4 flex flex-col flex-1 gap-1">
                          <div className="space-y-1">
                            <p className="text-[10px] uppercase font-bold text-indigo-500 dark:text-indigo-400 tracking-wider">
                              {product.second_level_category_name || product.first_level_category_name}
                            </p>
                            <CardTitle className="text-[13px] font-semibold text-slate-800 dark:text-slate-100 line-clamp-2 leading-snug min-h-[34px]">
                              {product.product_title}
                            </CardTitle>
                          </div>

                          <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                            <div className="flex items-center gap-1">
                              <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                              <span className="font-medium">{product.evaluate_rate}</span>
                            </div>
                            <span>{product.lastest_volume?.toLocaleString()} sold</span>
                          </div>

                          <div className="mt-auto pt-3 flex items-center justify-between">
                            <div className="space-y-0">
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 line-through">
                                {product.target_sale_price_currency} {product.target_original_price}
                              </p>
                              <p className="text-base font-bold text-slate-900 dark:text-white">
                                {product.target_sale_price_currency} {product.target_sale_price}
                              </p>
                            </div>
                            <button 
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                // cart functionality here
                              }}
                              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-indigo-600 dark:hover:bg-indigo-500 hover:text-white transition-all flex items-center justify-center relative z-20"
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
                <span className="text-sm font-bold w-12 h-12 flex items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-200 dark:shadow-none">
                  {page}
                </span>
                <span className="text-slate-400">of</span>
                <span className="text-sm font-bold text-slate-600 dark:text-slate-400">
                  {totalPages > 50 ? '50+' : totalPages}
                </span>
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

      {/* Trust Section */}
      <section className="bg-slate-50 dark:bg-slate-900 py-16 transition-colors font-sans mt-20">
        <div className="container mx-auto px-4 text-center space-y-8">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Trusted Global Shopping</h2>
            <p className="text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
              TradeEthiopia ensures escrow protection and localized support for all your international orders.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-6">
            <div className="flex items-center gap-3 bg-white dark:bg-slate-800 px-6 py-3 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
              <ShieldCheck className="w-5 h-5 text-green-500" />
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Verified Sellers</span>
            </div>
            <div className="flex items-center gap-3 bg-white dark:bg-slate-800 px-6 py-3 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
              <Globe className="w-5 h-5 text-indigo-500" />
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Escrow Protection</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
