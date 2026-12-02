"use client";

import React, { useMemo, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  MapPin,
  PhoneCall,
  ShieldCheck,
  ShieldAlert,
  ArrowLeft,
  MessageCircle,
  Share2,
  AlertTriangle,
  Clock,
  ChevronRight,
  ChevronLeft,
  Eye,
  Tag,
  Building2,
  Sparkles,
  CheckCircle2,
  Check,
  PackageCheck,
  ShoppingBasket,
} from "lucide-react";

import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";
import { SlidingProductCarousel } from "@/components/sliding-product-carousel";

interface RawProduct {
  id: string;
  title: string;
  subtitle?: string;
  price: string;
  category: string;
  subcategory?: string;
  location?: string;
  district?: string;
  city?: string;
  region?: string;
  condition?: string;
  image: string;
  images?: string[] | string | unknown;
  contact?: string;
  sellerPhone?: string;
  sellerName?: string;
  sellerCompany?: string;
  postedBy?: string;
  brand?: string;
  verifiedSeller?: boolean;
  isVerified?: boolean;
  description?: string;
  viewCount?: number;
  createdAt?: string;
  moq?: string;
  unit?: string;
  track?: "B2B_WHOLESALE" | "B2C_RETAIL";
}

interface DisplayProduct {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  subcategory?: string;
  price: string;
  priceNum: number;
  image: string;
  images: string[];
  brand: string;
  sellerName: string;
  contact: string;
  location: string;
  condition: string;
  verified: boolean;
  description: string;
  rating: number;
  reviews: number;
  viewCount: number;
  createdAt?: string;
  moq?: string;
  unit?: string;
  track: "B2B_WHOLESALE" | "B2C_RETAIL";
}

// Fallback items in case database has no items for this ID
const FALLBACK_MARKETPLACE_ITEMS: RawProduct[] = [
  {
    id: "prod-2",
    title: "Leather Handbag Made in Ethiopia",
    subtitle: "100% Genuine Full-Grain Calfskin",
    brand: "Sheba Leather",
    price: "ETB 2,450",
    image: "/leather_backpack.png",
    category: "Fashion & Apparel",
    subcategory: "Bags & Wallets",
    location: "Hawassa, Ethiopia",
    condition: "Brand New",
    contact: "+251912456780",
    sellerName: "Sheba Leather Crafts",
    verifiedSeller: true,
    description: "Crafted by master artisans in Addis Ababa. 100% high-grade genuine Ethiopian leather, durable and stylish.",
    viewCount: 128,
  },
  {
    id: "prod-4",
    title: "Handwoven Basket Ethiopian Craft",
    subtitle: "Traditional Decorative Mesob Craft",
    brand: "Habesha Crafts",
    price: "ETB 1,200",
    image: "/mesob_basket.png",
    category: "Furniture & Decor",
    subcategory: "Traditional Art",
    location: "Lalibela, Ethiopia",
    condition: "Brand New",
    contact: "+251914456782",
    sellerName: "Lalibela Crafts Collective",
    verifiedSeller: false,
    description: "Authentic handwoven traditional Mesob basket, beautifully colored with natural dyes. Excellent for home decor.",
    viewCount: 94,
  },
  {
    id: "prod-5",
    title: "Men's Casual Shoes High Quality",
    subtitle: "Handcrafted Premium Leather Sneakers",
    brand: "Addis Footwear",
    price: "ETB 1,800",
    image: "/casual_sneakers.png",
    category: "Fashion & Apparel",
    subcategory: "Men's Shoes",
    location: "Mojo, Ethiopia",
    condition: "Brand New",
    contact: "+251915456783",
    sellerName: "Addis Footwear",
    verifiedSeller: true,
    description: "Highly comfortable and durable leather sneakers. Handcrafted locally using premium calf leather.",
    viewCount: 215,
  },
  {
    id: "prod-6",
    title: "Wooden Coffee Table Modern Design",
    subtitle: "Solid Handcrafted Wanza Wood Table",
    brand: "Lomi Furniture",
    price: "ETB 3,900",
    image: "/wooden-coffee-table.png",
    category: "Furniture & Decor",
    subcategory: "Tables",
    location: "Addis Ababa, Ethiopia",
    condition: "Brand New",
    contact: "+251916456784",
    sellerName: "Lomi Furniture Workshop",
    verifiedSeller: true,
    description: "Beautiful modern design coffee table made from solid native Wanza wood. Treated and polished.",
    viewCount: 167,
  },
];

function normalizeCategory(rawCat?: string): string {
  if (!rawCat) return "Other";
  const catLower = rawCat.toLowerCase();
  if (catLower.includes("vehicle") || catLower.includes("car")) return "Vehicles";
  if (
    catLower.includes("phone") ||
    catLower.includes("tablet") ||
    catLower.includes("electronic") ||
    catLower.includes("laptop")
  )
    return "Electronics";
  if (catLower.includes("property") || catLower.includes("real estate") || catLower.includes("housing"))
    return "Real Estate";
  if (catLower.includes("furniture") || catLower.includes("decor") || catLower.includes("home"))
    return "Furniture & Decor";
  if (catLower.includes("fashion") || catLower.includes("clothing") || catLower.includes("apparel"))
    return "Fashion & Apparel";
  if (
    catLower.includes("agri") ||
    catLower.includes("food") ||
    catLower.includes("grain") ||
    catLower.includes("farming") ||
    catLower.includes("produce")
  )
    return "Agriculture & Food";
  if (catLower.includes("beauty") || catLower.includes("personal")) return "Beauty & Personal Care";
  if (catLower.includes("health") || catLower.includes("wellness")) return "Health & Wellness";
  if (catLower.includes("baby") || catLower.includes("kid") || catLower.includes("toy")) return "Baby & Kids";
  if (catLower.includes("sport") || catLower.includes("outdoor")) return "Sports & Outdoors";
  if (catLower.includes("job") || catLower.includes("service")) return "Jobs & Services";
  if (catLower.includes("appliance")) return "Home Appliances";
  return rawCat;
}

function parseImages(primaryImage: string, rawImages: unknown): string[] {
  const list: string[] = [];
  if (primaryImage && typeof primaryImage === "string" && primaryImage.trim()) {
    list.push(primaryImage.trim());
  }
  if (Array.isArray(rawImages)) {
    rawImages.forEach((img) => {
      if (typeof img === "string" && img.trim() && !list.includes(img.trim())) {
        list.push(img.trim());
      }
    });
  } else if (typeof rawImages === "string" && rawImages.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(rawImages);
      if (Array.isArray(parsed)) {
        parsed.forEach((img) => {
          if (typeof img === "string" && img.trim() && !list.includes(img.trim())) {
            list.push(img.trim());
          }
        });
      }
    } catch {
      // ignore
    }
  }
  return list.length > 0 ? list : [primaryImage || "/placeholder-product.png"];
}

function formatPhoneNumber(num?: string) {
  if (!num) return "";
  if (num.startsWith("+251") && num.length === 13) {
    return `${num.slice(0, 4)} ${num.slice(4, 6)} ${num.slice(6, 9)} ${num.slice(9)}`;
  }
  return num;
}

function formatTimeAgo(dateStr?: string) {
  if (!dateStr) return "Recently";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "Recently";
  const diffMs = Date.now() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} week${Math.floor(diffDays / 7) > 1 ? "s" : ""} ago`;
  return `${Math.floor(diffDays / 30)} month${Math.floor(diffDays / 30) > 1 ? "s" : ""} ago`;
}

function mapRawToDisplay(item: RawProduct): DisplayProduct {
  const cleanPrice = item.price.replace(/[^\d]/g, "");
  const priceNum = cleanPrice ? parseInt(cleanPrice, 10) : 0;
  const isVerified = Boolean(item.isVerified || item.verifiedSeller);
  const seller = item.sellerName || item.sellerCompany || item.postedBy || "Verified Seller";
  const brandDisplay = item.brand && item.brand.trim() ? item.brand : seller;
  const storedLocation = item.track === "B2B_WHOLESALE"
    ? item.district || item.city
    : [item.district, item.city].filter(Boolean).join(", ");
  const locationDisplay = item.location || storedLocation || item.region || "Addis Ababa, Ethiopia";
  const images = parseImages(item.image, item.images);

  return {
    id: item.id,
    title: item.title,
    subtitle: item.subtitle || `${item.condition || "Brand New"} • ${locationDisplay}`,
    category: normalizeCategory(item.category),
    subcategory: item.subcategory,
    price: item.price,
    priceNum,
    image: images[0] || item.image,
    images,
    brand: brandDisplay,
    sellerName: seller,
    contact: item.sellerPhone || item.contact || "+251900000000",
    location: locationDisplay,
    condition: item.condition || "Brand New",
    verified: isVerified,
    description: item.description || item.subtitle || "No additional description provided for this listing.",
    rating: isVerified ? 4.9 : 4.6,
    reviews: 6 + (item.title.charCodeAt(0) % 18),
    viewCount: Math.max(item.viewCount ?? 0, 1),
    createdAt: item.createdAt,
    moq: item.moq,
    unit: item.unit,
    track: item.track || "B2C_RETAIL",
  };
}

export default function LocalProductDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [copiedShare, setCopiedShare] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const [listingState, setListingState] = useState<{
    loadedId: string | null;
    listings: RawProduct[];
  }>({ loadedId: null, listings: [] });

  const [relatedListings, setRelatedListings] = useState<DisplayProduct[]>([]);

  const isLoading = listingState.loadedId !== id;
  const listings = useMemo(
    () => (isLoading ? [] : listingState.listings),
    [isLoading, listingState.listings],
  );

  // Fetch product from database
  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    fetch(`/api/marketplace/local/sync?id=${encodeURIComponent(id)}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setSelectedImageIndex(0);
        setListingState({
          loadedId: id,
          listings: data.success && Array.isArray(data.listings) ? data.listings : [],
        });
      })
      .catch((err) => {
        console.error("Error loading local product listing:", err);
        if (!cancelled) setListingState({ loadedId: id, listings: [] });
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Real-time View Counter: Increment on ad page visit
  useEffect(() => {
    if (!id) return;
    fetch(`/api/marketplace/local/${encodeURIComponent(id)}/view`, {
      method: "POST",
    }).catch(() => {
      // Non-blocking atomic view increment
    });
  }, [id]);

  // Master product resolution
  const masterProducts: DisplayProduct[] = useMemo(() => {
    const rawDisplays = listings.map(mapRawToDisplay);
    const fallbackDisplays = FALLBACK_MARKETPLACE_ITEMS.map(mapRawToDisplay);
    return [...rawDisplays, ...fallbackDisplays];
  }, [listings]);

  const product = useMemo(() => {
    return masterProducts.find((p) => p.id === id);
  }, [masterProducts, id]);

  // Fetch genuine related products from database within same category
  useEffect(() => {
    if (!product?.category) return;
    let cancelled = false;

    fetch(`/api/marketplace/local/sync?category=${encodeURIComponent(product.category)}&limit=12`)
      .then((res) => res.json())
      .then(async (data) => {
        if (cancelled) return;
        let items: DisplayProduct[] = [];
        if (data.success && Array.isArray(data.listings)) {
          items = data.listings
            .filter((item: RawProduct) => item.id !== product.id)
            .slice(0, 10)
            .map(mapRawToDisplay);
        }
        if (items.length < 4) {
          try {
            const extraRes = await fetch("/api/marketplace/local/sync?limit=10");
            const extraData = await extraRes.json();
            if (extraData.success && Array.isArray(extraData.listings)) {
              const extraItems = extraData.listings
                .filter((item: RawProduct) => item.id !== product.id && !items.some((existing) => existing.id === item.id))
                .map(mapRawToDisplay);
              items = [...items, ...extraItems].slice(0, 10);
            }
          } catch {
            // Keep existing
          }
        }
        if (!cancelled) setRelatedListings(items);
      })
      .catch(() => {
        if (!cancelled) setRelatedListings([]);
      });

    return () => {
      cancelled = true;
    };
  }, [product?.id, product?.category]);

  const whatsappUrl = useMemo(() => {
    if (!product?.contact) return null;
    const cleanNumber = product.contact.replace(/[^\d]/g, "");
    const text = encodeURIComponent(
      `Hello! I saw your ad on TradeEthiopia: "${product.title}" (${product.price}). Is it still available?`
    );
    return `https://wa.me/${cleanNumber}?text=${text}`;
  }, [product]);

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const shareData = {
      title: product?.title || "Classified Ad on TradeEthiopia",
      text: `Check out "${product?.title}" on TradeEthiopia:`,
      url,
    };
    if (typeof navigator !== "undefined" && navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
      } catch {
        // Fallback or user cancelled
      }
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    }
  };

  // Safe active image calculation
  const activeImage = useMemo(() => {
    if (!product) return "/placeholder-product.png";
    return product.images[selectedImageIndex] || product.image || "/placeholder-product.png";
  }, [product, selectedImageIndex]);

  const isWholesale = product?.track === "B2B_WHOLESALE";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans pt-6 sm:pt-8 pb-16">
        <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10 space-y-6">
          <div className="h-6 w-72 bg-slate-200/80 rounded-lg animate-pulse" />
          <div className="grid gap-8 lg:grid-cols-[500px_1fr_360px]">
            <div className="aspect-square w-full rounded-2xl bg-slate-200/80 animate-pulse" />
            <div className="space-y-4">
              <div className="h-8 w-3/4 bg-slate-200/80 rounded-xl animate-pulse" />
              <div className="h-6 w-1/3 bg-slate-200/80 rounded-lg animate-pulse" />
              <div className="h-28 w-full bg-slate-200/80 rounded-2xl animate-pulse" />
              <div className="h-36 w-full bg-slate-200/80 rounded-2xl animate-pulse" />
            </div>
            <div className="space-y-4">
              <div className="h-72 w-full bg-slate-200/80 rounded-2xl animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#f4f6f8] text-slate-900 pt-6 sm:pt-8 pb-16">
        <div className="mx-auto w-full max-w-lg text-center p-8 bg-white rounded-3xl border border-slate-200 mt-12 space-y-4 shadow-sm">
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-800">Product Listing Not Found</h2>
          <p className="text-xs text-slate-500 font-medium leading-relaxed">
            The classified ad you are looking for does not exist or may have been concluded by the advertiser.
          </p>
          <Link
            href="/marketplace/local/products"
            className="inline-block bg-[#008751] text-white px-6 py-2.5 rounded-xl text-xs font-bold shadow-md hover:bg-[#007043] transition"
          >
            Browse Active Listings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans pb-0 pt-6">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 space-y-6 pb-12">

        {/* ── BREADCRUMB & BACK ROW ── */}
        <div className="flex items-center justify-between gap-3 text-xs border-b border-slate-200/80 pb-3 min-w-0">
          <div className="flex items-center gap-1.5 text-slate-500 font-semibold overflow-x-auto no-scrollbar whitespace-nowrap py-0.5 min-w-0">
            <Link href="/marketplace/local/products" className="hover:text-[#008751] transition shrink-0">
              Local Marketplace
            </Link>
            <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
            <Link
              href={"/marketplace/local/products?category=" + encodeURIComponent(product.category)}
              className="hover:text-[#008751] transition shrink-0 text-slate-700 font-bold"
            >
              {product.category}
            </Link>
            {product.subcategory && (
              <>
                <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="text-slate-600 font-semibold shrink-0">{product.subcategory}</span>
              </>
            )}
            <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="text-slate-400 font-bold truncate max-w-[160px] sm:max-w-xs shrink-0">
              {product.title}
            </span>
          </div>

          <Link
            href="/marketplace/local/products"
            className="hidden sm:flex items-center gap-1.5 text-xs font-black text-slate-700 hover:text-[#008751] hover:border-emerald-300 transition bg-white border border-slate-200/90 px-3.5 py-1.5 rounded-full shadow-2xs shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-emerald-600" />
            <span>Back to Listings</span>
          </Link>
        </div>

        {/* ── 3-COLUMN CLASSIFIEDS LAYOUT ── */}
        {isWholesale && (
          <section
            aria-label="Local B2B listing summary"
            className="relative overflow-hidden rounded-3xl border border-emerald-200 bg-linear-to-r from-emerald-950 via-emerald-900 to-teal-800 px-5 py-5 text-white shadow-lg sm:px-7"
          >
            <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-amber-300/15 blur-2xl" />
            <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="rounded-2xl bg-white/10 p-2.5 ring-1 ring-white/20">
                  <ShoppingBasket className="h-5 w-5 text-amber-300" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.22em] text-emerald-200">Local B2B wholesale</p>
                  <h2 className="mt-1 text-lg font-black sm:text-xl">Source locally. Order with confidence.</h2>
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-emerald-100/80">
                    Review the order terms, verify the supplier, and contact them directly to confirm pricing and delivery.
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2 text-[10px] font-bold">
                <span className="rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">ETB pricing</span>
                <span className="rounded-full bg-amber-300 px-3 py-1.5 text-emerald-950">Ethiopia supply</span>
              </div>
            </div>
          </section>
        )}

        <div className="grid gap-8 lg:grid-cols-[480px_1fr_360px] items-start">

          {/* ════ COLUMN 1: INTERACTIVE IMAGE GALLERY ════ */}
          <div className="space-y-4">
            {/* Main Picture Frame */}
            <div className="relative aspect-square w-full rounded-2xl border border-slate-200/90 bg-white shadow-xs flex items-center justify-center p-4 group overflow-hidden">
              <Image
                src={activeImage}
                alt={product.title}
                fill
                className="object-contain p-4 transition-transform duration-500 group-hover:scale-105"
                unoptimized
              />

              {/* Verified Seller badge overlay */}
              {product.verified && (
                <div className="absolute top-4 left-4 flex items-center gap-1 bg-[#008751] text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow-xs">
                  <ShieldCheck className="w-3.5 h-3.5 fill-white text-emerald-800" />
                  <span>Verified Seller</span>
                </div>
              )}

              {/* Share & Wishlist overlay */}
              <div className="absolute top-4 right-4 flex flex-col gap-2 z-10">
                <SaveProductButton localProductId={id} className="h-10 w-10 shadow-md bg-white hover:bg-slate-50" />
                <button
                  type="button"
                  onClick={handleShare}
                  className="p-2.5 rounded-full bg-white shadow-md border border-slate-100 text-slate-500 hover:text-[#008751] transition active:scale-90 relative"
                  title="Share this ad"
                >
                  {copiedShare ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
                  {copiedShare && (
                    <span className="absolute -bottom-7 right-0 bg-slate-900 text-white text-[9px] font-bold px-2 py-0.5 rounded-md shadow whitespace-nowrap">
                      Link Copied!
                    </span>
                  )}
                </button>
              </div>

              {/* Condition Tag bottom-left */}
              <div className="absolute bottom-4 left-4">
                <span className="px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-xs text-white text-[9px] font-black tracking-wider uppercase shadow-xs">
                  {product.condition}
                </span>
              </div>

              {product.images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Show previous product photo"
                    onClick={() => setSelectedImageIndex((current) => (current - 1 + product.images.length) % product.images.length)}
                    className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-lg ring-1 ring-slate-200 backdrop-blur-sm transition hover:bg-emerald-600 hover:text-white"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Show next product photo"
                    onClick={() => setSelectedImageIndex((current) => (current + 1) % product.images.length)}
                    className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-lg ring-1 ring-slate-200 backdrop-blur-sm transition hover:bg-emerald-600 hover:text-white"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <span className="absolute bottom-4 right-4 z-10 rounded-full bg-slate-950/75 px-3 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
                    {selectedImageIndex + 1} / {product.images.length} photos
                  </span>
                </>
              )}
            </div>

            {/* Real Image Thumbnails Strip (Rendered ONLY when 2+ real photos exist) */}
            {product.images.length > 1 && (
              <div className="grid grid-flow-col auto-cols-[4.75rem] gap-2 overflow-x-auto pb-2 sm:auto-cols-[5.5rem] scrollbar-none" aria-label="Product photo gallery">
                {product.images.map((imgUrl, index) => {
                  const isSelected = index === selectedImageIndex;
                  return (
                    <button
                      key={`${imgUrl}-${index}`}
                      type="button"
                      aria-label={`Show product photo ${index + 1}`}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedImageIndex(index)}
                      className={`relative aspect-square w-full rounded-xl overflow-hidden bg-white border-2 transition-all p-1 ${
                        isSelected
                          ? "border-[#008751] shadow-xs scale-100"
                          : "border-slate-200 hover:border-slate-300 opacity-70 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={imgUrl}
                        alt={`${product.title}, view ${index + 1}`}
                        fill
                        className="object-contain p-1"
                        unoptimized
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ════ COLUMN 2: TITLE, SPECS & AD DETAILS ════ */}
          <div className="space-y-6">
            {/* Header / Category & Views bar */}
            <div className="space-y-2.5 border-b border-slate-200/80 pb-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  {isWholesale && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-emerald-800">
                      <PackageCheck className="h-3 w-3" /> Wholesale
                    </span>
                  )}
                  <span className="font-extrabold text-[#008751] uppercase tracking-wider">
                    {product.category}
                  </span>
                  {product.subcategory && (
                    <>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-500 font-semibold">{product.subcategory}</span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-400 font-medium">
                  <span className="flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                    <span>{product.viewCount} views</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{formatTimeAgo(product.createdAt)}</span>
                  </span>
                </div>
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
                {product.title}
              </h1>

              {/* Location pin & seller line */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-600 font-semibold">
                <span className="flex items-center gap-1 text-slate-500">
                  <MapPin className="w-3.5 h-3.5 text-[#008751] shrink-0" />
                  <span>{product.location}</span>
                </span>
                <span className="text-slate-300">|</span>
                <span className="flex items-center gap-1 text-slate-500">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Listed by <strong className="text-slate-800">{product.sellerName}</strong></span>
                </span>
              </div>
            </div>

            {isWholesale && (
              <section aria-labelledby="order-details-heading" className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 id="order-details-heading" className="text-xs font-black uppercase tracking-widest text-slate-900">
                    Wholesale order details
                  </h2>
                  <span className="text-right text-[10px] font-semibold text-slate-400">Confirm final terms with supplier</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <p className="text-[9px] font-black uppercase tracking-widest text-emerald-700">Minimum order</p>
                    <p className="mt-1.5 text-base font-black text-slate-900">{product.moq || "Contact supplier"}</p>
                    <p className="mt-1 text-[10px] text-slate-500">Starting quantity for this listing</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">Selling unit</p>
                    <p className="mt-1.5 text-base font-black text-slate-900">{product.unit || "As listed"}</p>
                    <p className="mt-1 text-[10px] text-slate-500">Use this unit when requesting a quote</p>
                  </div>
                </div>
              </section>
            )}

            {/* Core Genuine Specifications Table */}
            <div className="space-y-3">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-emerald-600" />
                <span>Ad Specifications</span>
              </h3>

              <div className="border border-slate-200/90 rounded-2xl overflow-hidden shadow-2xs bg-white">
                <table className="w-full text-xs text-left border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-100">
                      <td className="bg-slate-50/70 px-4 py-3 font-bold text-slate-600 w-1/3 border-r border-slate-100">
                        Brand / Make
                      </td>
                      <td className="px-4 py-3 font-extrabold text-slate-800">{product.brand}</td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="bg-slate-50/70 px-4 py-3 font-bold text-slate-600 border-r border-slate-100">
                        Condition
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-700">{product.condition}</td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="bg-slate-50/70 px-4 py-3 font-bold text-slate-600 border-r border-slate-100">
                        Category
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-700">
                        {product.category} {product.subcategory ? `(${product.subcategory})` : ""}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="bg-slate-50/70 px-4 py-3 font-bold text-slate-600 border-r border-slate-100">
                        Location
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-700">{product.location}</td>
                    </tr>
                    {product.moq && (
                      <tr className="border-b border-slate-100">
                        <td className="bg-slate-50/70 px-4 py-3 font-bold text-slate-600 border-r border-slate-100">
                          Minimum Order (MOQ)
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-700">{product.moq}</td>
                      </tr>
                    )}
                    <tr className="border-b border-slate-100">
                      <td className="bg-slate-50/70 px-4 py-3 font-bold text-slate-600 border-r border-slate-100">
                        Seller Verification
                      </td>
                      <td className="px-4 py-3 font-bold">
                        {product.verified ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-extrabold">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Verified TradeEthiopia Member
                          </span>
                        ) : (
                          <span className="text-slate-500 font-semibold">Standard Member Classified</span>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="bg-slate-50/70 px-4 py-3 font-bold text-slate-600 border-r border-slate-100">
                        Ad ID Reference
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-400 text-[11px] uppercase">
                        {product.id}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Description Card */}
            <div className="space-y-3">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">
                Item Description
              </h3>

              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3 text-slate-700 text-xs sm:text-sm font-normal leading-relaxed whitespace-pre-line">
                <p>{product.description}</p>
              </div>
            </div>

            {/* Classified Safety Advice */}
            <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 shadow-2xs flex items-start gap-3.5">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <h4 className="text-xs font-black text-amber-900 uppercase tracking-wider">
                  {isWholesale ? "Safe wholesale sourcing" : "Safe Trading Guidelines"}
                </h4>
                <ul className="list-disc pl-4 text-xs text-amber-800/90 font-medium space-y-1 leading-relaxed">
                  {isWholesale ? (
                    <>
                      <li>Request a written quote covering quantity, unit price, lead time, and delivery.</li>
                      <li>Verify samples and the supplier identity before committing to a large order.</li>
                      <li>Use documented payment terms and keep all order records.</li>
                    </>
                  ) : (
                    <>
                      <li>Always inspect the item in person before transferring any payment.</li>
                      <li>Arrange meetings in public, secure venues such as busy cafes or mall lobbies.</li>
                      <li>Never pay upfront deposits for goods you have not physically confirmed.</li>
                    </>
                  )}
                </ul>
              </div>
            </div>
          </div>

          {/* ════ COLUMN 3: PRICE, SELLER CARD & ACTION PANEL ════ */}
          <div className="space-y-5 lg:sticky lg:top-24">

            {/* Main Action Box */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-5">

              {/* Price Banner */}
              <div className="space-y-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                  {isWholesale ? "Listed wholesale price" : "Price"}
                </span>
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="text-2xl sm:text-3xl font-black text-[#008751] tracking-tight">
                    {product.price}
                  </span>
                </div>
                <span className="text-[10px] font-bold text-slate-400 block pt-0.5">
                  {isWholesale ? "Contact supplier to confirm volume pricing" : "Direct deal with advertiser in Ethiopia"}
                </span>
              </div>

              {/* Seller Profile Card */}
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 flex items-center justify-center font-black text-sm shrink-0">
                    {product.sellerName.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-black text-slate-900 truncate">
                      {product.sellerName}
                    </h4>
                    <p className="text-[10px] text-slate-500 font-semibold truncate">
                      📍 {product.location}
                    </p>
                  </div>
                </div>

                {product.verified && (
                  <div className="flex items-center gap-1.5 text-[10px] font-black text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Verified Seller Profile</span>
                  </div>
                )}
              </div>

              {/* Direct Communication Buttons */}
              <div className="space-y-2.5">

                <a
                  href={`tel:${product.contact}`}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#008751] hover:bg-[#007043] py-3.5 text-xs font-black text-white transition shadow-xs active:scale-95 text-center"
                >
                  <PhoneCall className="w-4 h-4 fill-white" />
                  <span>
                    {isWholesale ? "Call Supplier" : "Call Seller"}: {formatPhoneNumber(product.contact)}
                  </span>
                </a>

                {/* WHATSAPP DIRECT CHAT */}
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#20ba59] py-3 text-xs font-black text-white transition shadow-2xs active:scale-95 text-center"
                  >
                    <MessageCircle className="w-4 h-4 fill-white" />
                    <span>Chat on WhatsApp</span>
                  </a>
                )}
              </div>

              {/* Secure Transaction Assurances */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-black uppercase tracking-wider justify-center">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>{isWholesale ? "Verified local sourcing" : "Protected Classifieds Trade"}</span>
                </div>
                <p className="text-[10px] text-slate-400 font-medium text-center leading-normal">
                  {isWholesale
                    ? "Confirm quantity, lead time, delivery, and payment terms before placing a wholesale order."
                    : "Connect directly with verified local suppliers. Confirm physical item condition before completing payment."}
                </p>
              </div>

            </div>

          </div>

        </div>

        {/* ════ RELATED PRODUCT RECOMMENDATIONS (Responsive Sliding Carousel) ════ */}
        {relatedListings.length > 0 && (
          <div className="border-t border-slate-200/80 pt-8 pb-4">
            <SlidingProductCarousel
              title={`More in ${product.category}`}
              subtitle={
                isWholesale
                  ? "Explore related wholesale supplies from verified Ethiopian distributors"
                  : "Explore related listings from active Ethiopian sellers"
              }
              icon={<Sparkles className="w-4 h-4 text-emerald-600" />}
              viewAllHref={
                isWholesale
                  ? `/marketplace/local/wholesale/products?category=${encodeURIComponent(product.category)}`
                  : `/marketplace/local/products?category=${encodeURIComponent(product.category)}`
              }
              viewAllText="View All in Category →"
              itemCount={relatedListings.length}
            >
              {relatedListings.map((prod) => (
                <Link
                  key={prod.id}
                  href={`/marketplace/local/product/${prod.id}`}
                  className="group flex flex-col justify-between w-[170px] sm:w-[205px] md:w-[225px] shrink-0 snap-start rounded-2xl bg-white border border-slate-200/80 p-3 shadow-2xs hover:shadow-md hover:border-emerald-500/40 transition duration-300"
                >
                  <div>
                    <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-50/80 mb-2.5 flex items-center justify-center p-2 border border-slate-100">
                      <Image
                        src={prod.image}
                        alt={prod.title}
                        fill
                        className="object-contain p-2 transition duration-300 group-hover:scale-105"
                        unoptimized
                      />
                      {prod.track === "B2B_WHOLESALE" && (
                        <span className="absolute top-2 left-2 text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-700 text-white shadow-xs">
                          Wholesale
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-1">
                        <span className="text-[8.5px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-extrabold border border-emerald-200/40 uppercase">
                          {prod.condition || "Available"}
                        </span>
                        {prod.verified && (
                          <span className="text-[8.5px] text-emerald-700 flex items-center gap-0.5 font-bold">
                            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 line-clamp-2 group-hover:text-[#008751] transition mt-1 min-h-[32px]">
                        {prod.title}
                      </h4>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 mt-2 flex items-baseline justify-between gap-1">
                    <p className="text-xs font-black text-[#008751] truncate">{prod.price}</p>
                    <p className="text-[9.5px] text-slate-400 font-medium truncate">📍 {prod.location.split(",")[0]}</p>
                  </div>
                </Link>
              ))}
            </SlidingProductCarousel>
          </div>
        )}

      </div>

      {/* Footer */}
      <MarketplaceFooter />
    </div>
  );
}
