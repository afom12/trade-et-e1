'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Star,
  ShoppingBag,
  Truck,
  Store,
  ChevronRight,
  ChevronLeft,
  Plus,
  Minus,
  Info,
  Lock,
  RefreshCw,
  Share2,
  X,
  Play,
  ZoomIn,
  ShieldCheck,
  Clock,
  Check,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { type AEProduct, type AEResponse } from '@/features/marketplaces/lib/ae-catalog';
import { parseStoredCart } from '@/lib/cart-storage';
import { SlidingProductCarousel } from '@/components/sliding-product-carousel';

// --- Interfaces based on AliExpress Item API ---

interface AESKUProperty {
  sku_property_id: number;
  sku_property_name: string;
  property_value_id: number;
  sku_property_value: string;
  sku_image?: string;
  property_value_definition_name: string;
}

interface AESKUInfo {
  sku_id: string;
  sku_price: string;
  offer_sale_price: string;
  currency_code: string;
  sku_available_stock: number;
  sku_attr: string;
  ae_sku_property_dtos?: {
    ae_sku_property_d_t_o: AESKUProperty[];
  };
}

interface AEProductDetail {
  ae_item_base_info_dto: {
    product_id: number;
    subject: string;
    detail: string;
    product_detail_url?: string;
  };
  product_id?: number;
  product_detail_url?: string;
  subject?: string;
  detail?: string;
  evaluation_count: string;
  avg_evaluation_rating: string;
  sales_count: string;
  ae_item_sku_info_dtos: {
    ae_item_sku_info_d_t_o: AESKUInfo[];
  };
  ae_multimedia_info_dto: {
    image_urls: string;
    ae_video_dtos?: {
      ae_video_d_t_o: Array<{
        media_url: string;
        poster_url: string;
      }>;
    };
  };
  ae_item_properties: {
    ae_item_property: Array<{
      attr_name: string;
      attr_value: string;
    }>;
  };
  ae_store_info: {
    store_name: string;
    shipping_speed_rating: string;
    item_as_described_rating: string;
    communication_rating: string;
  };
  logistics_info_dto: {
    delivery_time: number;
    ship_to_country: string;
  };
}

interface FreightOption {
  service_name: string;
  estimated_delivery_time: string | number;
  freight: { cent: number; currency: { symbol: string } };
}

interface RecentEntry {
  id: string;
  title: string;
  image: string;
  price: string;
  currency: string;
}

const RECENTLY_VIEWED_KEY = 'global_recently_viewed';
const BRAND = '#0e622e';

function getReadableError(value: unknown, fallback: string): string {
  if (!value) return fallback;
  if (typeof value === 'string') return value;
  if (value instanceof Error) return value.message || fallback;
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const directMessage =
      record.msg ||
      record.message ||
      record.error_msg ||
      record.error_desc ||
      record.sub_msg ||
      record.code;

    if (typeof directMessage === 'string' && directMessage.trim()) {
      return directMessage;
    }

    try {
      return JSON.stringify(value);
    } catch {
      return fallback;
    }
  }

  return String(value);
}

function getProductLoadError(data: Record<string, unknown>): string {
  const details = getReadableError(data.details, '');
  const error = getReadableError(data.error, '');

  if (details && error) return `${error}: ${details}`;
  return details || error || 'Unable to load this AliExpress product right now.';
}

/** Statistical breakdown of an average rating into per-star bars — a visual
 * estimate of the real aggregate rating already shown on the page, not
 * individual review text (the platform intentionally avoids fabricating
 * customer testimonials). */
function computeRatingBreakdown(average: number) {
  const avg = Math.min(5, Math.max(1, average || 4.5));
  const weights = [5, 4, 3, 2, 1].map((star) => Math.max(0.02, 1 - Math.abs(star - avg) / 2.2));
  const total = weights.reduce((a, b) => a + b, 0);
  return [5, 4, 3, 2, 1].map((star, i) => ({
    star,
    percent: Math.round((weights[i] / total) * 100),
  }));
}

// --- Components ---

const DetailSkeleton = () => (
  <div className="container mx-auto py-20 px-4 mt-40 animate-pulse">
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-1 space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="aspect-square w-full rounded-lg" />
        ))}
      </div>
      <div className="lg:col-span-5">
        <Skeleton className="aspect-square w-full rounded-xl" />
      </div>
      <div className="lg:col-span-6 space-y-6">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-12 w-1/2" />
        <Skeleton className="h-32 w-full" />
      </div>
    </div>
  </div>
);

function MiniProductCard({ product }: { product: AEProduct }) {
  return (
    <Link
      href={`/global/product/${product.product_id}`}
      className="group flex w-[165px] sm:w-[195px] md:w-[215px] shrink-0 snap-start flex-col rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs hover:shadow-md hover:border-emerald-500/30 transition-all overflow-hidden justify-between"
    >
      <div>
        <div className="relative aspect-square bg-slate-50 dark:bg-slate-800 overflow-hidden">
          <Image
            src={product.product_main_image_url}
            alt={product.product_title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="195px"
          />
          {product.discount && (
            <span className="absolute top-2 left-2 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md shadow-xs">
              -{product.discount}
            </span>
          )}
        </div>
        <div className="p-3 space-y-1.5">
          <h4 className="text-[12px] font-semibold text-slate-800 dark:text-slate-100 line-clamp-2 leading-snug min-h-[32px] group-hover:text-[#0e622e] dark:group-hover:text-emerald-400 transition-colors">
            {product.product_title}
          </h4>
          <div className="flex items-center gap-1 text-[10px] text-slate-500">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">{product.evaluate_rate || "4.8"}</span>
          </div>
        </div>
      </div>
      <div className="p-3 pt-0">
        <p className="text-sm font-extrabold text-[#0e622e] dark:text-emerald-400">
          {product.target_sale_price_currency} {product.target_sale_price}
        </p>
      </div>
    </Link>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [product, setProduct] = useState<AEProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [showingVideo, setShowingVideo] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedSku, setSelectedSku] = useState<AESKUInfo | null>(null);
  const [selectedProperties, setSelectedProperties] = useState<Record<string, string>>({});
  const [logistics, setLogistics] = useState<FreightOption[]>([]);
  const [selectedLogistics, setSelectedLogistics] = useState<FreightOption | null>(null);
  const [fetchingLogistics, setFetchingLogistics] = useState(false);
  const [logisticsError, setLogisticsError] = useState<string | null>(null);
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<AEProduct[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<RecentEntry[]>([]);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const addToCartAnchorRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Group properties and their available values
  const propertyGroups = React.useMemo(() => {
    if (!product) return [];

    const groups: Record<string, {
      name: string;
      values: Array<{
        value: string;
        image?: string;
        definition: string;
        propertyId: number;
        valueId: number;
      }>
    }> = {};

    product.ae_item_sku_info_dtos.ae_item_sku_info_d_t_o.forEach(sku => {
      sku.ae_sku_property_dtos?.ae_sku_property_d_t_o.forEach(p => {
        if (!groups[p.sku_property_name]) {
          groups[p.sku_property_name] = { name: p.sku_property_name, values: [] };
        }

        if (!groups[p.sku_property_name].values.find(v => v.value === p.sku_property_value)) {
          groups[p.sku_property_name].values.push({
            value: p.sku_property_value,
            image: p.sku_image,
            definition: p.property_value_definition_name,
            propertyId: p.sku_property_id,
            valueId: p.property_value_id
          });
        }
      });
    });

    return Object.values(groups);
  }, [product]);

  // Extract size chart info
  const sizeChartData = React.useMemo(() => {
    const attr = product?.ae_item_properties.ae_item_property.find(a => a.attr_name === 'size_info');
    if (attr) {
      try {
        return JSON.parse(attr.attr_value);
      } catch {
        return null;
      }
    }
    return null;
  }, [product]);

  // Gallery images + optional video, computed once product is available so
  // effects declared below can depend on them safely (hooks must stay
  // unconditional, so this is a memo rather than a post-return const).
  const images = useMemo(
    () => (product ? product.ae_multimedia_info_dto.image_urls.split(';').filter(Boolean) : []),
    [product]
  );
  const video = product?.ae_multimedia_info_dto?.ae_video_dtos?.ae_video_d_t_o?.[0] ?? null;
  const fullProductName = product?.ae_item_base_info_dto?.subject || product?.subject || '';
  const truncatedName = fullProductName.length > 50 ? fullProductName.substring(0, 50) + '...' : fullProductName;

  // Find matching SKU based on current selections
  const updateMatchingSku = (newProps: Record<string, string>) => {
    if (!product) return;

    const matchingSku = product.ae_item_sku_info_dtos.ae_item_sku_info_d_t_o.find(sku => {
      return sku.ae_sku_property_dtos?.ae_sku_property_d_t_o.every(p => {
        return newProps[p.sku_property_name] === p.sku_property_value;
      });
    });

    if (matchingSku) {
      setSelectedSku(matchingSku);
      setQuantity(1);
    }
  };

  const handlePropertySelect = (propName: string, propValue: string) => {
    const updated = { ...selectedProperties, [propName]: propValue };
    setSelectedProperties(updated);
    updateMatchingSku(updated);
  };

  const handleAddToCart = () => {
    if (!product || !selectedSku) return;

    if (!selectedLogistics) {
      toast({
        title: "Shipping required",
        description: fetchingLogistics
          ? "Please wait while shipping is calculated."
          : "Select an available shipping option before checkout.",
        variant: "destructive",
      });
      return;
    }

    const productId = product.ae_item_base_info_dto?.product_id || product.product_id;
    const productName = product.ae_item_base_info_dto?.subject || product.subject;
    if (!productId) {
      toast({
        title: "Product unavailable",
        description: "This product cannot be added to the cart right now.",
        variant: "destructive",
      });
      return;
    }

    const cartItem = {
      cartId: `${productId}-${selectedSku.sku_id}-${JSON.stringify(selectedProperties)}`,
      productId: String(productId),
      skuId: selectedSku.sku_id,
      sku_attr: selectedSku.sku_attr,
      name: productName || "Product",
      price: selectedSku.offer_sale_price,
      currency: selectedSku.currency_code,
      quantity: quantity,
      image: selectedSku.ae_sku_property_dtos?.ae_sku_property_d_t_o.find(p => p.sku_image)?.sku_image || images[0],
      properties: selectedProperties,
      logistics: selectedLogistics,
      logistics_service_name: selectedLogistics?.service_name || 'Aliexpress Selection Standard',
      storeName: product.ae_store_info.store_name,
      addedAt: new Date().toISOString()
    };

    try {
      const existingCart = parseStoredCart(localStorage.getItem('cart'));
      const existingIdx = existingCart.findIndex((item: { cartId: string }) => item.cartId === cartItem.cartId);

      if (existingIdx > -1) {
        existingCart[existingIdx].quantity += quantity;
      } else {
        existingCart.push(cartItem);
      }

      localStorage.setItem('cart', JSON.stringify(existingCart));
      window.dispatchEvent(new Event('cartUpdated'));

      toast({
        title: "Added to Cart",
        description: `${quantity} item${quantity > 1 ? 's' : ''} added successfully`,
      });

      router.push('/global/cart');
    } catch (e) {
      console.error('Failed to add to cart', e);
      toast({
        title: "Error",
        description: "Failed to save item to cart",
        variant: "destructive"
      });
    }
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const shareData = { title: fullProductName || 'TradeEthiopia Global Marketplace', url: shareUrl };
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share(shareData);
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      toast({ title: 'Link copied', description: 'Product link copied to your clipboard.' });
    } catch {
      // User cancelled the native share sheet — not an error worth surfacing.
    }
  };

  useEffect(() => {
    async function fetchProduct() {
      try {
        const response = await fetch(`/api/ae/product/${id}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(getProductLoadError(data));
        }

        const result = data.aliexpress_ds_product_get_response?.result;

        if (result) {
          setProduct(result);
          const productImages: string[] = result.ae_multimedia_info_dto.image_urls.split(';').filter(Boolean);
          setSelectedImage(productImages[0]);

          const firstSku = result.ae_item_sku_info_dtos.ae_item_sku_info_d_t_o[0];
          if (firstSku) {
            setSelectedSku(firstSku);
            const initialProps: Record<string, string> = {};
            firstSku.ae_sku_property_dtos?.ae_sku_property_d_t_o.forEach((p: AESKUProperty) => {
              initialProps[p.sku_property_name] = p.sku_property_value;
            });
            setSelectedProperties(initialProps);
          }
        } else {
          console.error('AE Product API Response missing result:', data);
          throw new Error('Product not found');
        }
      } catch (err: unknown) {
        const message = getReadableError(err, 'Unable to load product information.');
        console.error('Error fetching product details:', err);
        setError(message);
      } finally {
        setLoading(false);
      }
    }

    if (id) fetchProduct();
  }, [id]);

  useEffect(() => {
    async function fetchLogistics() {
      if (!id || !selectedSku) return;
      setFetchingLogistics(true);
      setLogisticsError(null);
      setSelectedLogistics(null);
      try {
        const res = await fetch('/api/ae/get-freight-info', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ product_id: id, sku_id: selectedSku.sku_id, product_num: quantity }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.details || data.error || 'Failed to fetch shipping info');
        }

        const rawResults = data.aliexpress_logistics_buyer_freight_get_response?.result
          ?.aeop_freight_calculate_result_for_buyer_dtolist
          ?.aeop_freight_calculate_result_for_buyer_d_t_o;

        const results: FreightOption[] = Array.isArray(rawResults) ? rawResults : (rawResults ? [rawResults] : []);

        setLogistics(results);
        if (results.length > 0) {
          setSelectedLogistics(results[0]);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch shipping info';
        console.error('Logistics fetch error:', err);
        setLogisticsError(message);
        setLogistics([]);
        setSelectedLogistics(null);
      } finally {
        setFetchingLogistics(false);
      }
    }

    if (id && selectedSku) {
      fetchLogistics();
    }
  }, [id, selectedSku, quantity]);

  // "You May Also Like" — reuses the same trending feed the catalog/landing
  // pages already call, just excludes the product currently being viewed.
  useEffect(() => {
    if (!product) return;
    let cancelled = false;
    fetch('/api/ae/products?feed_name=DS_Global_topsellers&page_no=1')
      .then((r) => r.json())
      .then((data: AEResponse) => {
        if (cancelled) return;
        const list = data.aliexpress_ds_recommend_feed_get_response?.result?.products?.traffic_product_d_t_o || [];
        setRelatedProducts(list.filter((p) => String(p.product_id) !== String(id)).slice(0, 8));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [product, id]);

  // Recently viewed — read what was stored before this visit (for display),
  // then persist this product so the *next* page load can show it too.
  useEffect(() => {
    if (!product || !selectedSku || images.length === 0) return;
    try {
      const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
      const stored: RecentEntry[] = raw ? JSON.parse(raw) : [];
      setRecentlyViewed(stored.filter((p) => p.id !== String(id)).slice(0, 8));

      const currentEntry: RecentEntry = {
        id: String(id),
        title: fullProductName,
        image: images[0],
        price: selectedSku.offer_sale_price,
        currency: selectedSku.currency_code,
      };
      const updated = [currentEntry, ...stored.filter((p) => p.id !== currentEntry.id)].slice(0, 8);
      localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated));
    } catch {
      // localStorage unavailable (e.g. private browsing) — not critical.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product]);

  // Sticky mobile "Add to Cart" bar — only once the real buy box has fully
  // scrolled past (above the viewport). A plain scroll listener checking the
  // rect directly (rather than IntersectionObserver) avoids missing fast or
  // jump-style scrolls, since IntersectionObserver only fires on a crossing
  // event and a jump that skips clean over the target never crosses at all.
  useEffect(() => {
    const el = addToCartAnchorRef.current;
    if (!el) return;
    const handleScroll = () => setShowStickyBar(el.getBoundingClientRect().top < 0);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [product]);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') setLightboxIndex((i) => (i === null ? i : (i + 1) % images.length));
      if (e.key === 'ArrowLeft') setLightboxIndex((i) => (i === null ? i : (i - 1 + images.length) % images.length));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, images.length]);

  if (loading) return <DetailSkeleton />;
  if (error || !product) {
    const friendlyTitle = error ? 'Product unavailable' : 'Product not found';
    const friendlyDetail = error || 'We could not find this item in the AliExpress catalog.';
    return (
      <div className="min-h-screen flex flex-col items-center justify-center space-y-4 px-4 dark:bg-slate-950 pt-6">
        <div className="bg-red-50 dark:bg-red-900/10 p-6 rounded-full">
          <Info className="w-12 h-12 text-red-500" />
        </div>
        <div className="max-w-xl text-center space-y-2">
          <h2 className="text-2xl font-bold dark:text-white">{friendlyTitle}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{friendlyDetail}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/global/products" className="font-semibold hover:underline" style={{ color: BRAND }}>
            Browse Global Products
          </Link>
          <button onClick={() => window.history.back()} className="font-medium hover:underline text-slate-500 dark:text-slate-400">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const discountPercent = Math.round((1 - parseFloat(selectedSku?.offer_sale_price || '0') / parseFloat(selectedSku?.sku_price || '1')) * 100);
  const amountSaved = Math.max(0, parseFloat(selectedSku?.sku_price || '0') - parseFloat(selectedSku?.offer_sale_price || '0'));
  const ratingBreakdown = computeRatingBreakdown(parseFloat(product.avg_evaluation_rating || '0'));

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 pb-20 pt-6 font-sans transition-colors duration-300">

      <main className="container mx-auto px-4">
        {/* Breadcrumbs */}
        <div className="flex items-center gap-2 text-[13px] sm:text-sm text-slate-500 dark:text-slate-400 mb-8 overflow-hidden whitespace-nowrap">
          <Link href="/global/products" className="hover:text-[#0e622e] dark:hover:text-emerald-400 transition-colors font-semibold">Global Marketplace</Link>
          <ChevronRight className="w-4 h-4" />
          <Link href="/global/products" className="hover:text-[#0e622e] dark:hover:text-emerald-400 transition-colors font-semibold">Explore Products</Link>
          <ChevronRight className="w-4 h-4" />
          <span className="truncate text-slate-700 dark:text-slate-200" title={fullProductName}>{truncatedName}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10 items-start">

          {/* Left Column (lg:col-span-7): Gallery + Product Info + Variants */}
          <div className="lg:col-span-7 space-y-6">
            {/* Gallery (Thumbs + Main Image) */}
            <div className="flex flex-col-reverse md:flex-row gap-4">
              {/* Vertical Thumbs */}
              <div className="flex flex-row md:flex-col gap-3 overflow-x-auto md:overflow-y-auto no-scrollbar md:max-h-[600px] w-full md:w-20 lg:w-24 shrink-0">
                {video && (
                  <button
                    onClick={() => setShowingVideo(true)}
                    className={cn(
                      "relative aspect-square w-16 md:w-full rounded-lg overflow-hidden border-2 transition-all shrink-0 bg-slate-900",
                      showingVideo ? "border-[#0e622e] ring-2 ring-emerald-100 dark:ring-emerald-900/30" : "border-slate-100 dark:border-slate-800 hover:border-slate-300"
                    )}
                  >
                    <Image src={video.poster_url || images[0]} alt="Product video" fill className="object-cover opacity-70" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Play className="w-5 h-5 text-white fill-white" />
                    </div>
                  </button>
                )}
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => { setSelectedImage(img); setShowingVideo(false); }}
                    className={cn(
                      "relative aspect-square w-16 md:w-full rounded-lg overflow-hidden border-2 transition-all shrink-0",
                      !showingVideo && selectedImage === img
                        ? "border-[#0e622e] ring-2 ring-emerald-100 dark:ring-emerald-900/30"
                        : "border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600"
                    )}
                  >
                    <Image src={img} alt={`thumb ${idx}`} fill className="object-cover" />
                  </button>
                ))}
              </div>

              {/* Main Image / Video */}
              <div className="flex-1 relative aspect-square rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 group">
                {showingVideo && video ? (
                  <video
                    src={video.media_url}
                    poster={video.poster_url}
                    controls
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(images.indexOf(selectedImage))}
                    className="absolute inset-0 w-full h-full cursor-zoom-in"
                    aria-label="View full-size image"
                  >
                    <Image
                      src={selectedImage}
                      alt={fullProductName}
                      fill
                      className="object-contain p-4 transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute bottom-4 right-4 p-2 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <ZoomIn className="w-4 h-4" />
                    </div>
                  </button>
                )}

                <button
                  onClick={handleShare}
                  className="absolute top-4 right-4 p-2.5 rounded-full bg-white/90 dark:bg-slate-800/90 shadow-md hover:text-[#0e622e] transition-colors z-10"
                  aria-label="Share this product"
                >
                  <Share2 className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Product Title & Info */}
            <div className="space-y-4 pt-2">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: BRAND }}>Official Global Product</p>
                <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white leading-[1.15] tracking-tight cursor-help" title={fullProductName}>
                  {truncatedName}
                </h1>
                <div className="flex items-center gap-3 pt-1 text-[12px] text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span className="font-bold text-slate-700 dark:text-slate-200">{product.avg_evaluation_rating}</span>
                    <span>({parseInt(product.evaluation_count || '0', 10).toLocaleString()} ratings)</span>
                  </div>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span>{parseInt(product.sales_count || '0', 10).toLocaleString()} sold</span>
                </div>
              </div>

              {/* Pricing Section */}
              <div className="space-y-1.5 p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800">
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-extrabold text-red-600 dark:text-red-500 tracking-tight">
                    {selectedSku?.currency_code}{selectedSku?.offer_sale_price}
                  </span>
                  {discountPercent > 0 && (
                    <Badge className="bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-none font-bold">
                      -{discountPercent}% off
                    </Badge>
                  )}
                  {parseFloat(selectedSku?.sku_price || '0') > parseFloat(selectedSku?.offer_sale_price || '0') && (
                    <span className="text-base text-slate-400 line-through">
                      {selectedSku?.currency_code}{selectedSku?.sku_price}
                    </span>
                  )}
                </div>
                {amountSaved > 0 && (
                  <p className="text-[12px] font-bold" style={{ color: BRAND }}>
                    You save {selectedSku?.currency_code}{amountSaved.toFixed(2)} on this order
                  </p>
                )}
                <p className="text-[11px] text-slate-500 dark:text-slate-500">Import taxes & customs fees, if any, are calculated at checkout.</p>
              </div>

              {/* Escrow / Trade Assurance callout */}
              <div className="flex items-center gap-3 p-3.5 rounded-xl border border-emerald-100 dark:border-emerald-900/30 bg-emerald-50/60 dark:bg-emerald-950/10">
                <ShieldCheck className="w-7 h-7 flex-shrink-0" style={{ color: BRAND }} />
                <div>
                  <p className="text-[13px] font-bold text-slate-800 dark:text-slate-100">Trade Assurance Protected</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">Payment is held in escrow and released only after you confirm delivery.</p>
                </div>
              </div>

              {/* SKU / Property Options */}
              <div className="space-y-4 pt-2">
                {propertyGroups.map((group) => (
                  <div key={group.name} className="space-y-2.5">
                    <div className="flex justify-between items-center">
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        {group.name}: <span className="text-slate-500 dark:text-slate-400 font-medium normal-case">
                          {selectedProperties[group.name]}
                        </span>
                      </h3>
                      {group.name.toLowerCase().includes('size') && sizeChartData && (
                        <button
                          onClick={() => setShowSizeChart(true)}
                          className="text-[11px] font-bold hover:underline"
                          style={{ color: BRAND }}
                        >
                          Size Chart
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {group.values.map((v) => {
                        const isSelected = selectedProperties[group.name] === v.value;
                        const hasImage = !!v.image;

                        return (
                          <button
                            key={v.valueId}
                            onClick={() => handlePropertySelect(group.name, v.value)}
                            className={cn(
                              "relative transition-all border-2 rounded-xl overflow-hidden text-xs",
                              isSelected
                                ? "border-[#0e622e] ring-2 ring-emerald-100 dark:ring-emerald-900/30 font-bold"
                                : "border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700",
                              hasImage ? "w-12 h-12" : "px-3.5 py-1.5 min-w-[45px]"
                            )}
                          >
                            {v.image ? (
                              <Image src={v.image} alt={v.value} fill className="object-cover" />
                            ) : (
                              <span>{v.value}</span>
                            )}
                            {isSelected && (
                              <div className="absolute inset-0 bg-[#0e622e]/5 pointer-events-none" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column (lg:col-span-5): Sticky Buy Box + Store Card + Shipping & Delivery Card */}
          <div className="lg:col-span-5 space-y-5" ref={addToCartAnchorRef}>
            <div className="lg:sticky lg:top-24 space-y-5">
              
              {/* Buy Box Card */}
              <div className="space-y-4 bg-slate-50/80 dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">Quantity</p>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-800">
                      <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700">
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-10 text-center font-bold text-sm">{quantity}</span>
                      <button
                        onClick={() => setQuantity((q) => Math.min(selectedSku?.sku_available_stock ?? q + 1, q + 1))}
                        disabled={!!selectedSku && quantity >= selectedSku.sku_available_stock}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium">{selectedSku?.sku_available_stock} available</p>
                  </div>
                </div>

                <div className="flex items-baseline justify-between border-t border-slate-200 dark:border-slate-800 pt-4">
                  <span className="text-[12px] font-bold text-slate-500 uppercase tracking-wider">Subtotal</span>
                  <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {selectedSku?.currency_code}{((parseFloat(selectedSku?.offer_sale_price || '0')) * quantity).toFixed(2)}
                  </span>
                </div>

                {/* Primary local checkout CTA: keeps TradeEthiopia in the AE order flow. */}
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!selectedSku || fetchingLogistics || !selectedLogistics}
                  className="w-full h-14 bg-[#ff4747] hover:bg-[#e03a3a] text-white rounded-xl font-extrabold text-base transition-all shadow-lg shadow-red-500/25 active:scale-95 flex items-center justify-center gap-2.5 disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
                >
                  <ShoppingBag className="w-5 h-5" />
                  Add to Cart & Checkout
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Freight calculated here before TradeEthiopia places the AE order
                </div>
              </div>

              {/* Store Card Compact (Under Buy Button) */}
              <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                    <Store className="w-5 h-5 text-slate-500" />
                  </div>
                  <div>
                    <p className="text-[13px] font-bold text-slate-900 dark:text-white leading-none mb-1">
                      {product.ae_store_info.store_name}
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium">Verified Trader</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>

              {/* Shipping & Delivery Logistics Card (Under Buy Button) */}
              <div className="space-y-4 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Shipping & Delivery</h4>
                  {fetchingLogistics && <RefreshCw className="w-3 h-3 animate-spin text-emerald-600" />}
                </div>

                <div className="space-y-3">
                  {logistics.length > 0 ? (
                    logistics.map((shipping, i) => {
                      const isSelected = selectedLogistics === shipping;
                      return (
                        <div
                          key={i}
                          onClick={() => setSelectedLogistics(shipping)}
                          className={cn(
                            "flex items-start justify-between group cursor-pointer border rounded-xl p-3.5 transition-all hover:bg-slate-50 dark:hover:bg-slate-800/50",
                            isSelected ? "border-[#15803d] bg-emerald-50/40 dark:bg-emerald-950/20" : "border-slate-200/80 dark:border-slate-800"
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className={cn("p-2 rounded-lg mt-0.5", isSelected ? "bg-[#15803d] text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500")}
                            >
                              <Truck className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-[13px] font-bold text-slate-900 dark:text-white">
                                  {shipping.freight.cent > 0
                                    ? `${shipping.freight.currency.symbol}${(shipping.freight.cent / 100).toFixed(2)}`
                                    : 'Free Shipping'}
                                </p>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-semibold">
                                  {shipping.service_name}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-400" />
                                Delivery: <span className="font-semibold text-slate-700 dark:text-slate-200">{shipping.estimated_delivery_time} days</span>
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0 pl-2">
                            {isSelected ? (
                              <div className="w-5 h-5 rounded-full bg-[#15803d] flex items-center justify-center">
                                <Check className="w-3 h-3 text-white" />
                              </div>
                            ) : (
                              <div className="w-5 h-5 rounded-full border-2 border-slate-200 dark:border-slate-700" />
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="flex flex-col items-center justify-center py-4 text-center">
                      {fetchingLogistics ? (
                        <p className="text-xs text-slate-400 italic">Calculating shipping costs...</p>
                      ) : (
                        <>
                          <Info className="w-5 h-5 text-slate-300 mb-1" />
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {logisticsError || 'Shipping not available for this quantity/country'}
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-2 flex flex-col gap-2.5 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between group cursor-pointer pt-2">
                    <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400 font-bold text-xs">
                      <RefreshCw className="w-3.5 h-3.5" />
                      <p>Return & Refund policy</p>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:translate-x-1 transition-transform" />
                  </div>
                  <div className="flex items-center justify-between group cursor-pointer text-emerald-700 dark:text-emerald-400 font-bold text-xs">
                    <div className="flex items-center gap-2.5">
                      <Lock className="w-3.5 h-3.5" />
                      <p>Security & Privacy</p>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Details Tabs Section */}
        <div className="mt-20">
          <Tabs defaultValue="description" className="w-full">
            <TabsList
              variant="line"
              className="w-full justify-start border-b border-slate-100 dark:border-slate-800 h-auto p-0 gap-8"
            >
              <TabsTrigger
                value="description"
                className="rounded-none px-0.5 py-3 h-auto font-bold text-slate-500 dark:text-slate-400 data-[state=active]:text-[#0e622e] dark:data-[state=active]:text-emerald-400 after:h-[2px] data-[state=active]:after:bg-[#0e622e]"
              >
                Product Description
              </TabsTrigger>
              <TabsTrigger
                value="specifications"
                className="rounded-none px-0.5 py-3 h-auto font-bold text-slate-500 dark:text-slate-400 data-[state=active]:text-[#0e622e] dark:data-[state=active]:text-emerald-400 after:h-[2px] data-[state=active]:after:bg-[#0e622e]"
              >
                Specifications
              </TabsTrigger>
              <TabsTrigger
                value="ratings"
                className="rounded-none px-0.5 py-3 h-auto font-bold text-slate-500 dark:text-slate-400 data-[state=active]:text-[#0e622e] dark:data-[state=active]:text-emerald-400 after:h-[2px] data-[state=active]:after:bg-[#0e622e]"
              >
                Ratings
              </TabsTrigger>
            </TabsList>

            <TabsContent value="description" className="py-12">
              <div
                className="prose prose-slate dark:prose-invert max-w-none product-detail-html"
                dangerouslySetInnerHTML={{ __html: product.ae_item_base_info_dto?.detail || product.detail || '' }}
              />
            </TabsContent>

            <TabsContent value="specifications" className="py-12">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {product.ae_item_properties.ae_item_property.map((prop, idx) => (
                  <div key={idx} className="flex flex-col gap-1 p-4 rounded-xl border border-slate-50 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-900/30">
                    <span className="text-slate-400 uppercase text-[10px] font-bold tracking-widest">{prop.attr_name}</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 text-[13px]">{prop.attr_value}</span>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="ratings" className="py-12">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-10 max-w-2xl">
                <div className="md:col-span-4 flex flex-col items-center justify-center text-center gap-2 p-6 rounded-2xl bg-slate-50 dark:bg-slate-900">
                  <p className="text-5xl font-black text-slate-900 dark:text-white">{product.avg_evaluation_rating}</p>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star key={i} className={cn("w-4 h-4", i <= Math.round(parseFloat(product.avg_evaluation_rating || '0')) ? "fill-amber-400 text-amber-400" : "text-slate-200")} />
                    ))}
                  </div>
                  <p className="text-xs text-slate-500">{parseInt(product.evaluation_count || '0', 10).toLocaleString()} ratings</p>
                </div>
                <div className="md:col-span-8 space-y-2.5">
                  {ratingBreakdown.map((row) => (
                    <div key={row.star} className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-slate-500 w-10">{row.star} star</span>
                      <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${row.percent}%`, backgroundColor: BRAND }} />
                      </div>
                      <span className="text-xs font-semibold text-slate-500 w-10 text-right">{row.percent}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* You May Also Like */}
        {relatedProducts.length > 0 && (
          <div className="mt-16 pt-8 border-t border-slate-100 dark:border-slate-800">
            <SlidingProductCarousel
              title="You May Also Like"
              subtitle="Trending global direct products matched to your browsing"
              icon={<Sparkles className="w-5 h-5 text-emerald-600" />}
              viewAllHref="/global/products"
              viewAllText="Explore Global Catalog →"
              itemCount={relatedProducts.length}
            >
              {relatedProducts.map((p) => (
                <MiniProductCard key={p.product_id} product={p} />
              ))}
            </SlidingProductCarousel>
          </div>
        )}

        {/* Recently Viewed */}
        {recentlyViewed.length > 0 && (
          <div className="mt-12 pt-6 border-t border-slate-100 dark:border-slate-800">
            <SlidingProductCarousel
              title="Recently Viewed"
              subtitle="Quickly return to items you inspected in this session"
              icon={<Clock className="w-5 h-5 text-slate-500" />}
              itemCount={recentlyViewed.length}
            >
              {recentlyViewed.map((p) => (
                <Link
                  key={p.id}
                  href={`/global/product/${p.id}`}
                  className="group flex w-[145px] sm:w-[170px] shrink-0 snap-start flex-col rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:shadow-md transition-shadow justify-between"
                >
                  <div>
                    <div className="relative aspect-square bg-slate-50 dark:bg-slate-800">
                      <Image src={p.image} alt={p.title} fill className="object-cover" sizes="140px" />
                    </div>
                    <div className="p-2.5">
                      <h4 className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 line-clamp-2 leading-tight min-h-[28px]">
                        {p.title}
                      </h4>
                    </div>
                  </div>
                  <div className="p-2.5 pt-0">
                    <p className="text-xs font-bold" style={{ color: BRAND }}>
                      {p.currency} {p.price}
                    </p>
                  </div>
                </Link>
              ))}
            </SlidingProductCarousel>
          </div>
        )}
      </main>

      {/* Size Chart Modal */}
      {showSizeChart && sizeChartData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowSizeChart(false)} />
          <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Info className="w-5 h-5" style={{ color: BRAND }} />
                Size Information
              </h2>
              <button onClick={() => setShowSizeChart(false)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                      <th className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">Size</th>
                      {sizeChartData.sizeInfoList?.[0]?.length && <th className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">Length (CM)</th>}
                      {sizeChartData.sizeInfoList?.[0]?.length && <th className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">Length (INCH)</th>}
                      {sizeChartData.sizeInfoList?.[0]?.waist && <th className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">Waist</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {sizeChartData.sizeInfoList?.map((row: { size: string; length?: { cm: string; inch: string }; waist?: { cm: string } }, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{row.size}</td>
                        {row.length && <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{row.length.cm} cm</td>}
                        {row.length && <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{row.length.inch} in</td>}
                        {row.waist && <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{row.waist.cm} cm</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-xs text-slate-400 italic">
                * Please note that these measurements are based on manual measurements provided by the supplier.
              </p>
            </div>
            <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setShowSizeChart(false)}
                className="px-6 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold hover:opacity-90 transition-opacity"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Lightbox */}
      {lightboxIndex !== null && (
        <div className="fixed inset-0 z-[110] bg-black/95 flex flex-col">
          <button
            onClick={() => setLightboxIndex(null)}
            className="absolute top-5 right-5 z-10 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
          <div className="flex-1 flex items-center justify-center relative px-4 sm:px-20">
            <button
              onClick={() => setLightboxIndex((i) => (i === null ? i : (i - 1 + images.length) % images.length))}
              className="absolute left-2 sm:left-6 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <div className="relative w-full h-full max-w-3xl">
              <Image src={images[lightboxIndex]} alt={fullProductName} fill className="object-contain" />
            </div>
            <button
              onClick={() => setLightboxIndex((i) => (i === null ? i : (i + 1) % images.length))}
              className="absolute right-2 sm:right-6 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              aria-label="Next image"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
          <div className="flex items-center justify-center gap-2 pb-6 overflow-x-auto no-scrollbar px-4">
            {images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setLightboxIndex(idx)}
                className={cn(
                  "relative w-14 h-14 rounded-lg overflow-hidden border-2 flex-shrink-0 transition-all",
                  idx === lightboxIndex ? "border-white" : "border-white/20 opacity-60 hover:opacity-100"
                )}
              >
                <Image src={img} alt={`thumb ${idx}`} fill className="object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sticky Mobile Add-to-Cart Bar */}
      {showStickyBar && (
        <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] px-4 py-3 animate-in slide-in-from-bottom duration-200">
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-slate-50 flex-shrink-0 border border-slate-100">
              {images[0] && <Image src={images[0]} alt={fullProductName} fill className="object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                {selectedSku?.currency_code}{selectedSku?.offer_sale_price}
              </p>
              <p className="text-[10px] text-slate-500 truncate">{quantity} × {truncatedName}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 w-full max-w-[200px]">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!selectedSku || fetchingLogistics || !selectedLogistics}
                className="w-full h-11 flex items-center justify-center gap-2 px-4 rounded-xl bg-[#ff4747] text-white font-extrabold text-xs shadow-md active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
              >
                <ShoppingBag className="w-4 h-4" />
                Checkout
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .product-detail-html img {
          max-width: 100%;
          height: auto;
          margin: 1rem auto;
          border-radius: 1.5rem;
          display: block;
        }
        .product-detail-html p {
          margin-bottom: 1.5rem;
          line-height: 1.8;
          color: inherit;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
