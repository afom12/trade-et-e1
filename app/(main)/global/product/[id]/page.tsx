'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { 
  Star, 
  ShoppingCart, 
  Truck, 
  Store, 
  ChevronRight, 
  Plus, 
  Minus,
  Info,
  Lock,
  RefreshCw,
  Heart,
  Share2
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Check } from 'lucide-react';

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
  };
  product_id?: number;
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

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [product, setProduct] = useState<AEProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [selectedSku, setSelectedSku] = useState<AESKUInfo | null>(null);
  const [selectedProperties, setSelectedProperties] = useState<Record<string, string>>({});
  const [logistics, setLogistics] = useState<any[]>([]);
  const [selectedLogistics, setSelectedLogistics] = useState<any>(null);
  const [fetchingLogistics, setFetchingLogistics] = useState(false);
  const [showSizeChart, setShowSizeChart] = useState(false);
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
      } catch (e) {
        return null;
      }
    }
    return null;
  }, [product]);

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
    }
  };

  const handlePropertySelect = (propName: string, propValue: string) => {
    const updated = { ...selectedProperties, [propName]: propValue };
    setSelectedProperties(updated);
    updateMatchingSku(updated);
  };
  const handleAddToCart = () => {
    if (!product || !selectedSku) return;

    const productId = product.ae_item_base_info_dto?.product_id || product.product_id;
    const productName = product.ae_item_base_info_dto?.subject || product.subject;

    const cartItem = {
      cartId: `${productId}-${selectedSku.sku_id}-${JSON.stringify(selectedProperties)}`,
      productId: productId,
      skuId: selectedSku.sku_id,
      sku_attr: selectedSku.sku_attr,
      name: productName,
      price: selectedSku.offer_sale_price,
      currency: selectedSku.currency_code,
      quantity: quantity,
      image: selectedSku.ae_sku_property_dtos?.ae_sku_property_d_t_o.find(p => p.sku_image)?.sku_image || product.ae_multimedia_info_dto.image_urls.split(';')[0],
      properties: selectedProperties,
      logistics: selectedLogistics,
      logistics_service_name: selectedLogistics?.service_name || 'Aliexpress Selection Standard',
      storeName: product.ae_store_info.store_name,
      addedAt: new Date().toISOString()
    };

    try {
      const existingCart = JSON.parse(localStorage.getItem('cart') || '[]');
      const existingIdx = existingCart.findIndex((item: any) => item.cartId === cartItem.cartId);
      
      if (existingIdx > -1) {
        existingCart[existingIdx].quantity += quantity;
      } else {
        existingCart.push(cartItem);
      }
      
      localStorage.setItem('cart', JSON.stringify(existingCart));
      
      // Trigger a custom event so the navigation/header can update if needed
      window.dispatchEvent(new Event('cartUpdated'));

      toast({
        title: "Added to Cart",
        description: `${quantity} items added successfully`,
      });

      // Navigate to cart page
      router.push('/cart');
    } catch (e) {
      console.error('Failed to add to cart', e);
      toast({
        title: "Error",
        description: "Failed to save item to cart",
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    async function fetchProduct() {
      try {
        const response = await fetch(`/api/ae/product/${id}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.details || data.error || 'Failed to fetch product details');
        }
        
        const result = data.aliexpress_ds_product_get_response?.result;
        
        if (result) {
          setProduct(result);
          const images = result.ae_multimedia_info_dto.image_urls.split(';');
          setSelectedImage(images[0]);
          
          // Initialize default selection from first SKU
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
        const message = err instanceof Error ? err.message : 'Unable to load product information.';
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
      try {
        const res = await fetch('/api/ae/get-freight-info', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            product_id: id,
            sku_id: selectedSku.sku_id,
            product_num: quantity
          }),
        });
        
        if (!res.ok) throw new Error('Failed to fetch shipping info');
        
        const data = await res.json();
        console.log('Logistics Data Received:', data);
        
        const rawResults = data.aliexpress_logistics_buyer_freight_get_response?.result
            ?.aeop_freight_calculate_result_for_buyer_dtolist
            ?.aeop_freight_calculate_result_for_buyer_d_t_o;
            
        // Normalize results to always be an array
        const results = Array.isArray(rawResults) ? rawResults : (rawResults ? [rawResults] : []);
            
        setLogistics(results);
        if (results.length > 0) {
          setSelectedLogistics(results[0]);
        }
      } catch (err) {
        console.error('Logistics fetch error:', err);
        setLogistics([]);
      } finally {
        setFetchingLogistics(false);
      }
    }
    
    // Only fetch if we have the necessary info
    if (id && selectedSku) {
      fetchLogistics();
    }
  }, [id, selectedSku, quantity]);

  if (loading) return <DetailSkeleton />;
  if (error || !product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center space-y-4 px-4 dark:bg-slate-950 pt-40">
        <div className="bg-red-50 dark:bg-red-900/10 p-6 rounded-full">
          <Info className="w-12 h-12 text-red-500" />
        </div>
        <h2 className="text-2xl font-bold dark:text-white">{error || 'Product not found'}</h2>
        <button onClick={() => window.history.back()} className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline">
          Go Back
        </button>
      </div>
    );
  }

  const images = product.ae_multimedia_info_dto.image_urls.split(';');
  const skuInfo = product.ae_item_sku_info_dtos.ae_item_sku_info_d_t_o;
  const discountPercent = Math.round((1 - parseFloat(selectedSku?.offer_sale_price || '0') / parseFloat(selectedSku?.sku_price || '1')) * 100);

  const fullProductName = product.ae_item_base_info_dto?.subject || product.subject || '';
  const truncatedName = fullProductName.length > 50 ? fullProductName.substring(0, 50) + '...' : fullProductName;

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 pb-20 pt-40 font-sans transition-colors duration-300">
      
      <main className="container mx-auto px-4">
        {/* Breadcrumbs - Minimal */}
        <div className="flex items-center gap-2 text-[15px] sm:text-base text-slate-500 dark:text-slate-400 mb-8 overflow-hidden whitespace-nowrap">
          <Link href="/global" className="hover:text-indigo-600 transition-colors font-semibold">Global Marketplace</Link>
          <ChevronRight className="w-4 h-4" />
          <span className="truncate" title={fullProductName}>{truncatedName}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Gallery Section - Left (Thumbs + Main) */}
          <div className="lg:col-span-7 flex flex-col-reverse md:flex-row gap-4">
            {/* Vertical Thumbs */}
            <div className="flex flex-row md:flex-col gap-3 overflow-x-auto md:overflow-y-auto no-scrollbar md:max-h-[600px] w-full md:w-20 lg:w-24 shrink-0">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(img)}
                  className={cn(
                    "relative aspect-square w-16 md:w-full rounded-lg overflow-hidden border-2 transition-all shrink-0",
                    selectedImage === img 
                      ? "border-indigo-600 ring-2 ring-indigo-100 dark:ring-indigo-900/30" 
                      : "border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600"
                  )}
                >
                  <Image src={img} alt={`thumb ${idx}`} fill className="object-cover" />
                </button>
              ))}
            </div>

            {/* Main Image */}
            <div className="flex-1 relative aspect-square rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
              <Image
                src={selectedImage}
                alt={fullProductName}
                fill
                className="object-contain p-4 transition-transform duration-700 hover:scale-110"
                priority
              />
              <button className="absolute top-4 right-4 p-2.5 rounded-full bg-white/90 dark:bg-slate-800/90 shadow-md hover:text-red-500 transition-colors">
                <Heart className="w-5 h-5" />
              </button>
              <button className="absolute top-16 right-4 p-2.5 rounded-full bg-white/90 dark:bg-slate-800/90 shadow-md hover:text-indigo-600 transition-colors">
                <Share2 className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Center Info + Price */}
          <div className="lg:col-span-5 space-y-6">
              <div className="space-y-1">
                <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em]">Official Global Product</p>
                <h1 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white leading-[1.1] tracking-tight cursor-help" title={fullProductName}>
                  {truncatedName}
                </h1>
              </div>

            {/* Pricing Section */}
            <div className="space-y-1">
              <div className="flex items-baseline gap-3">
                <span className="text-4xl font-extrabold text-red-600 dark:text-red-500 tracking-tight">
                  {selectedSku?.currency_code}{selectedSku?.offer_sale_price}
                </span>
                {discountPercent > 0 && (
                  <Badge className="bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-none font-bold">
                    -{discountPercent}% off
                  </Badge>
                )}
                {parseFloat(selectedSku?.sku_price || '0') > parseFloat(selectedSku?.offer_sale_price || '0') && (
                  <span className="text-lg text-slate-400 line-through">
                    {selectedSku?.currency_code}{selectedSku?.sku_price}
                  </span>
                )}
              </div>
              <p className="text-[12px] text-red-500 dark:text-red-400 font-medium">Additional taxes & fees may apply to imported products</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-500">Tax excluded, add at checkout if applicable ; Extra 2% off with coins</p>
            </div>

            {/* Promotions Mockup */}
            <div className="p-3 bg-red-50/50 dark:bg-red-900/5 border border-red-100 dark:border-red-900/20 rounded-xl flex items-center justify-between group cursor-pointer">
              <div className="flex items-center gap-3">
                <div className="p-1.5 bg-red-500 text-white rounded-md">
                  <ShoppingCart className="w-4 h-4" />
                </div>
                <span className="text-[13px] font-medium text-red-700 dark:text-red-400">
                  ETB349.60 off on ETB2,621.97
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-red-400 group-hover:translate-x-1 transition-transform" />
            </div>

            {/* SKU / Options */}
            <div className="space-y-6 pt-4">
              {propertyGroups.map((group) => (
                <div key={group.name} className="space-y-3">
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                      {group.name}: <span className="text-slate-500 dark:text-slate-400 font-medium normal-case">
                        {selectedProperties[group.name]}
                      </span>
                    </h3>
                    {group.name.toLowerCase().includes('size') && sizeChartData && (
                      <button 
                        onClick={() => setShowSizeChart(true)}
                        className="text-[12px] text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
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
                            "relative transition-all border-2 rounded-lg overflow-hidden",
                            isSelected 
                              ? "border-indigo-600 ring-2 ring-indigo-100 dark:ring-indigo-900/30" 
                              : "border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700",
                            hasImage ? "w-14 h-14" : "px-4 py-2 min-w-[50px]"
                          )}
                        >
                          {v.image ? (
                            <Image src={v.image} alt={v.value} fill className="object-cover" />
                          ) : (
                            <span className="text-sm font-semibold">{v.value}</span>
                          )}
                          {isSelected && (
                            <div className="absolute inset-0 bg-indigo-600/5 pointer-events-none" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Quantity and Actions Bar */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-6 border-t border-slate-100 dark:border-slate-800">
               {/* Sidebar Info - Desktop Right / Mobile Bottom */}
              <div className="md:col-span-12 lg:col-span-12 space-y-6">
                <div className="flex flex-col md:flex-row gap-6 md:items-start">
                  
                  {/* Left part of the bar (Info) */}
                  <div className="flex-1 space-y-4 order-2 md:order-1">
                    {/* Store Card Compact */}
                    <div className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
                          <Store className="w-5 h-5 text-slate-500" />
                        </div>
                        <div>
                          <p className="text-[13px] font-bold text-slate-900 dark:text-white leading-none mb-1">
                            {product.ae_store_info.store_name}
                          </p>
                          <p className="text-[11px] text-slate-500">Verified Trader</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>

                    {/* Logistics Card */}
                    <div className="space-y-4 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                      <div className="flex items-center justify-between">
                        <h4 className="text-[12px] font-bold text-slate-400 uppercase tracking-widest">Shipping & Delivery</h4>
                        {fetchingLogistics && <RefreshCw className="w-3 h-3 text-indigo-500 animate-spin" />}
                      </div>

                      <div className="space-y-4">
                        {logistics.length > 0 ? (
                          logistics.map((shipping, i) => (
                            <div 
                              key={i} 
                              onClick={() => setSelectedLogistics(shipping)}
                              className={cn(
                                "flex items-start justify-between group cursor-pointer border rounded-xl p-4 transition-all hover:bg-slate-50 dark:hover:bg-slate-800/50",
                                selectedLogistics === shipping 
                                  ? "border-indigo-600 bg-indigo-50/30 dark:bg-indigo-900/10" 
                                  : "border-transparent"
                              )}
                            >
                              <div className="flex items-start gap-3">
                                <div className={cn(
                                  "p-2 rounded-lg mt-0.5",
                                  selectedLogistics === shipping ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                                )}>
                                  <Truck className="w-4 h-4" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="text-[14px] font-bold text-slate-900 dark:text-white">
                                      {shipping.freight.cent > 0 
                                        ? `${shipping.freight.currency.symbol}${(shipping.freight.cent / 100).toFixed(2)}` 
                                        : 'Free Shipping'}
                                    </p>
                                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-medium">
                                      {shipping.service_name}
                                    </span>
                                  </div>
                                  <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">
                                    Delivery: <span className="font-semibold text-slate-700 dark:text-slate-200">{shipping.estimated_delivery_time} days</span>
                                  </p>
                                </div>
                              </div>
                              <div className="flex flex-col items-end gap-1">
                                {selectedLogistics === shipping ? (
                                  <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center">
                                    <Check className="w-3 h-3 text-white" />
                                  </div>
                                ) : (
                                  <div className="w-5 h-5 rounded-full border-2 border-slate-200 dark:border-slate-700" />
                                )}
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="flex flex-col items-center justify-center py-4 text-center">
                            {fetchingLogistics ? (
                              <p className="text-xs text-slate-400 italic">Calculating shipping costs...</p>
                            ) : (
                              <>
                                <Info className="w-5 h-5 text-slate-300 mb-1" />
                                <p className="text-xs text-slate-500 dark:text-slate-400">Shipping not available for this quantity/country</p>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="pt-2 flex flex-col gap-3">
                        <div className="flex items-center justify-between group cursor-pointer">
                          <div className="flex items-center gap-3 text-indigo-500">
                            <RefreshCw className="w-4 h-4" />
                            <p className="text-[13px] font-bold">Return & Refund policy</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:translate-x-1" />
                        </div>
                        <div className="flex items-center justify-between group cursor-pointer text-green-600">
                          <div className="flex items-center gap-3">
                            <Lock className="w-4 h-4" />
                            <p className="text-[13px] font-bold">Security & Privacy</p>
                          </div>
                          <ChevronRight className="w-4 h-4 opacity-50" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right part (Sticky Sidebar Desktop/ Bottom Mobile) */}
                  <div className="w-full md:w-80 space-y-6 order-1 md:order-2">
                    <div className="space-y-4 bg-slate-50 dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                      <div className="space-y-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">Quantity</p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-800">
                            <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700">
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="w-10 text-center font-bold text-sm">{quantity}</span>
                            <button onClick={() => setQuantity(quantity + 1)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700">
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-[11px] text-slate-500">{selectedSku?.sku_available_stock} available</p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3">
                        <button 
                          onClick={handleAddToCart}
                          className="w-full h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-all shadow-md shadow-indigo-200 dark:shadow-none active:scale-95 flex items-center justify-center gap-2"
                        >
                          <ShoppingCart className="w-5 h-5" />
                          Add to Cart
                        </button>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Details Tabs Section */}
        <div className="mt-20">
          <Tabs defaultValue="description" className="w-full">
            <TabsList className="w-full justify-start border-b border-slate-100 dark:border-slate-800 rounded-none bg-transparent h-12 p-0 gap-8">
              <TabsTrigger 
                value="description" 
                className="data-[state=active]:border-indigo-600 dark:data-[state=active]:border-indigo-400 data-[state=active]:text-indigo-600 dark:data-[state=active]:text-indigo-400 border-b-2 border-transparent rounded-none px-0 h-full font-bold shadow-none text-slate-500 dark:text-slate-400"
              >
                Product Description
              </TabsTrigger>
              <TabsTrigger 
                value="specifications" 
                className="data-[state=active]:border-indigo-600 dark:data-[state=active]:border-indigo-400 data-[state=active]:text-indigo-600 dark:data-[state=active]:text-indigo-400 border-b-2 border-transparent rounded-none px-0 h-full font-bold shadow-none text-slate-500 dark:text-slate-400"
              >
                Specifications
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
          </Tabs>
        </div>
      </main>

      {/* Size Chart Modal */}
      {showSizeChart && sizeChartData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowSizeChart(false)} />
          <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Info className="w-5 h-5 text-indigo-500" />
                Size Information
              </h2>
              <button onClick={() => setShowSizeChart(false)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors">
                <Minus className="w-5 h-5" />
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
                    {sizeChartData.sizeInfoList?.map((row: any, idx: number) => (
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
