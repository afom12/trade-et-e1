"use client";

import React, { useMemo, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  MapPin,
  Phone,
  PhoneCall,
  Star,
  ShieldCheck,
  ShieldAlert,
  ArrowLeft,
  MessageCircle,
  Share2,
  AlertTriangle,
  User,
  Clock,
  ChevronRight,
  ShoppingCart,
  Zap,
  Globe2,
  Truck,
  CheckCircle2,
  HelpCircle,
} from "lucide-react";

import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";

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

const formatPhoneNumber = (num?: string) => {
  if (!num) return "";
  if (num.startsWith("+251") && num.length === 13) {
    return `${num.slice(0, 4)} ${num.slice(4, 6)} ${num.slice(6, 9)} ${num.slice(9)}`;
  }
  return num;
};

export default function LocalProductDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const { data: session, isPending } = authClient.useSession();
  const [showNumber, setShowNumber] = useState(false);
  const [listingState, setListingState] = useState<{
    loadedId: string | null;
    listings: RawProduct[];
  }>({ loadedId: null, listings: [] });
  const isLoading = listingState.loadedId !== id;
  const listings = isLoading ? [] : listingState.listings;

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/marketplace/local/sync?id=${encodeURIComponent(id)}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setListingState({
          loadedId: id,
          listings: data.success && data.listings ? data.listings : [],
        });
      })
      .catch((err) => {
        console.error("Error loading Jiji items:", err);
        if (!cancelled) setListingState({ loadedId: id, listings: [] });
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Auth Redirect Guard
  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
    }
  }, [session, isPending, router]);

  // Construct master database lookup
  const masterProducts: DisplayProduct[] = useMemo(() => {
    const fallbackListings: DisplayProduct[] = localMarketplaceItems.map((item) => {
      const cleanPrice = item.price.replace(/[^\d]/g, "");
      return {
        id: item.id,
        title: item.title,
        subtitle: item.subtitle,
        category: item.category,
        price: item.price,
        priceNum: cleanPrice ? parseInt(cleanPrice) : 0,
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

    const rawListings = listings.map((item) => {
      const cleanPrice = item.price.replace(/[^\d]/g, "");
      const priceNum = cleanPrice ? parseInt(cleanPrice) : 0;

      let mappedCat = "Electronics";
      if (item.category === "Vehicles") mappedCat = "Vehicles";
      else if (item.category === "Mobile Phones" || item.category === "Electronics" || item.category === "Laptops") mappedCat = "Electronics";
      else if (item.category === "Real Estate") mappedCat = "Real Estate";
      else if (item.category === "Home & Furniture" || item.category === "Furniture") mappedCat = "Furniture & Decor";
      else if (item.category === "Fashion") mappedCat = "Fashion & Apparel";
      else if (item.category === "Agriculture") mappedCat = "Agriculture & Food";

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

    return [...fallbackListings, ...rawListings];
  }, [listings]);

  const product = useMemo(() => {
    return masterProducts.find((p) => p.id === id);
  }, [masterProducts, id]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return masterProducts
      .filter((p) => p.category === product.category && p.id !== product.id)
      .slice(0, 4);
  }, [masterProducts, product]);

  if (isPending || isLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans pt-24 pb-16">
        <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10 space-y-6">
          <div className="h-6 w-72 bg-slate-200/80 rounded-lg animate-pulse" />
          <div className="grid gap-8 lg:grid-cols-[480px_1fr_320px]">
            <div className="aspect-square w-full rounded-2xl bg-slate-200/80 animate-pulse" />
            <div className="space-y-4">
              <div className="h-8 w-3/4 bg-slate-200/80 rounded-xl animate-pulse" />
              <div className="h-6 w-1/3 bg-slate-200/80 rounded-lg animate-pulse" />
              <div className="h-28 w-full bg-slate-200/80 rounded-2xl animate-pulse" />
              <div className="h-36 w-full bg-slate-200/80 rounded-2xl animate-pulse" />
            </div>
            <div className="space-y-4">
              <div className="h-56 w-full bg-slate-200/80 rounded-2xl animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#f4f6f8] text-slate-900 pt-24 pb-16">
        <div className="mx-auto w-full max-w-lg text-center p-8 bg-white rounded-3xl border border-slate-200 mt-12 space-y-4 shadow-sm">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-800">Product Not Found</h2>
          <p className="text-xs text-slate-500 font-medium">
            The product listing you are looking for does not exist or has been removed.
          </p>
          <Link
            href="/marketplace/local/products"
            className="inline-block bg-[#008751] text-white px-6 py-2.5 rounded-xl text-xs font-bold shadow-md hover:bg-[#007043]"
          >
            Back to Catalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans pb-0 pt-6">
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10 space-y-6 pb-6">

        {/* Navigation Breadcrumb Row (Responsive & Scrollable on Mobile) */}
        <div className="flex items-center justify-between gap-3 text-xs border-b border-slate-100 pb-3 min-w-0">
          <div className="flex items-center gap-1.5 text-slate-500 font-semibold overflow-x-auto no-scrollbar whitespace-nowrap py-0.5 min-w-0">
            <Link href="/marketplace/local" className="hover:text-[#ff6600] transition shrink-0">
              Home
            </Link>
            <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
            <Link href="/marketplace/local/products" className="hover:text-[#ff6600] transition shrink-0 hidden sm:inline-flex">
              Local Marketplace
            </Link>
            <Link href="/marketplace/local/products" className="hover:text-[#ff6600] transition shrink-0 sm:hidden">
              Local
            </Link>
            <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
            <Link href={"/marketplace/local/products?category=" + encodeURIComponent(product.category)} className="hover:text-[#ff6600] transition shrink-0">
              {product.category}
            </Link>
            <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="text-slate-400 font-bold truncate max-w-[140px] sm:max-w-xs shrink-0">
              {product.title}
            </span>
          </div>

          <Link
            href="/marketplace/local/products"
            className="hidden sm:flex items-center gap-1 text-[11px] font-black text-slate-600 hover:text-[#ff6600] transition bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Catalog
          </Link>
        </div>

        {/* ── 3-COLUMN UBUY LAYOUT ── */}
        <div className="grid gap-8 lg:grid-cols-[480px_1fr_320px]">

          {/* COLUMN 1: Image Gallery */}
          <div className="space-y-4">
            {/* Main Picture Frame */}
            <div className="relative aspect-square w-full rounded-xl border border-slate-200 bg-white shadow-3xs flex items-center justify-center p-6 group overflow-hidden">
              <Image
                src={product.image}
                alt={product.title}
                fill
                className="object-contain p-4 transition-transform duration-500 group-hover:scale-105"
                unoptimized
              />

              {/* Share & Wishlist overlay */}
              <div className="absolute top-4 right-4 flex flex-col gap-2">
                <SaveProductButton localProductId={id} className="h-10 w-10 shadow-md" />
                <button
                  type="button"
                  className="p-2.5 rounded-full bg-white shadow-md border border-slate-100 text-slate-400 hover:text-[#ff6600] transition active:scale-90"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>

              {/* Verified Seller overlay badge */}
              {product.verified && (
                <div className="absolute bottom-4 left-4 flex items-center gap-1 bg-[#008751]/90 backdrop-blur-xs text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg border border-emerald-500">
                  <ShieldCheck className="w-3.5 h-3.5 fill-white text-emerald-800" />
                  <span>Verified Listing</span>
                </div>
              )}
            </div>

            {/* Thumbnail selector (Preview Strip) */}
            <div className="grid grid-cols-5 gap-2">
              <div className="aspect-square rounded-lg border-2 border-[#ff6600] overflow-hidden bg-slate-50 relative p-1 cursor-pointer">
                <Image src={product.image} alt="thumbnail" fill className="object-contain p-1" unoptimized />
              </div>
              <div className="aspect-square rounded-lg border border-slate-200 overflow-hidden bg-slate-50 relative p-1 opacity-60 hover:opacity-100 cursor-pointer">
                <Image src={product.image} alt="thumbnail" fill className="object-contain p-1 filter grayscale" unoptimized />
              </div>
              <div className="aspect-square rounded-lg border border-slate-200 overflow-hidden bg-slate-50 relative p-1 opacity-60 hover:opacity-100 cursor-pointer flex items-center justify-center">
                <span className="text-[10px] font-bold text-slate-400">Angle 2</span>
              </div>
              <div className="aspect-square rounded-lg border border-slate-200 overflow-hidden bg-slate-50 relative p-1 opacity-60 hover:opacity-100 cursor-pointer flex items-center justify-center">
                <span className="text-[10px] font-bold text-slate-400">Angle 3</span>
              </div>
              <div className="aspect-square rounded-lg border border-slate-200 overflow-hidden bg-slate-50 relative p-1 opacity-60 hover:opacity-100 cursor-pointer flex items-center justify-center">
                <span className="text-[10px] font-bold text-slate-400">Box Art</span>
              </div>
            </div>
          </div>

          {/* COLUMN 2: Specifications, Title, Features */}
          <div className="space-y-6">
            {/* Title / Brand */}
            <div className="space-y-2 border-b border-slate-100 pb-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-bold text-[#ff6600] uppercase tracking-wider hover:underline cursor-pointer">
                  Visit the {product.brand === "Classified Ad" ? "Store" : product.brand}
                </span>
                <span className="h-3.5 w-px bg-slate-200" />
                <span className="text-xs text-slate-400 font-semibold">Category: {product.category}</span>
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
                {product.title}
              </h1>

              {/* Rating block */}
              <div className="flex items-center gap-3">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${i < Math.floor(product.rating)
                          ? "fill-[#ffc200] text-[#ffc200]"
                          : "text-slate-200"
                        }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-extrabold text-[#ff6600] hover:underline cursor-pointer">
                  {product.rating.toFixed(1)} Ratings
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-xs font-bold text-slate-500">{product.reviews} customer reviews</span>
              </div>
            </div>

            {/* Core features block */}
            <div className="space-y-4 border-b border-slate-100 pb-5">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">About this item</h3>

              <ul className="space-y-3 text-xs sm:text-sm text-slate-600 font-medium">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>100% Authentic Quality:</strong> Double-checked and vetted before upload.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Condition Type:</strong> Authentic {product.condition} product listing.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Secure Transactions:</strong> Direct developer escrow and safe physical inspect-before-pay validation.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Item Origin:</strong> Listed directly from {product.location}, Ethiopia.</span>
                </li>
              </ul>
            </div>

            {/* Product Specifications Table */}
            <div className="space-y-4">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Product Specifications</h3>

              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-3xs">
                <table className="w-full text-xs text-left border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <td className="bg-slate-50 px-4 py-3 font-black text-slate-700 w-1/3 border-r border-slate-200">Brand Name</td>
                      <td className="px-4 py-3 font-semibold text-slate-600">{product.brand}</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="bg-slate-50 px-4 py-3 font-black text-slate-700 border-r border-slate-200">Item Condition</td>
                      <td className="px-4 py-3 font-semibold text-slate-600">{product.condition}</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="bg-slate-50 px-4 py-3 font-black text-slate-700 border-r border-slate-200">Primary Location</td>
                      <td className="px-4 py-3 font-semibold text-slate-600">{product.location}</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="bg-slate-50 px-4 py-3 font-black text-slate-700 border-r border-slate-200">Verified Lister</td>
                      <td className="px-4 py-3 font-semibold text-slate-600">{product.verified ? "Yes (Verified Seller)" : "No (Standard Advertiser)"}</td>
                    </tr>
                    <tr>
                      <td className="bg-slate-50 px-4 py-3 font-black text-slate-700 border-r border-slate-200">Product Code</td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-500 uppercase">{product.id}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          {/* COLUMN 3: Ubuy Checkout panel */}
          <div className="space-y-6">

            {/* Purchase Action Box */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-5 sticky top-28">

              {/* Pricing section */}
              <div className="space-y-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Price</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black text-[#ff6600]">{product.price}</span>
                  <span className="text-[10px] font-extrabold text-slate-400">(Inclusive of local taxes)</span>
                </div>

                {/* Stock status */}
                <div className="pt-2">
                  <span className="text-xs font-black text-emerald-600 block">✔ In Stock</span>
                  <span className="text-[10px] text-slate-400 font-bold block">Ready for pickup / direct delivery</span>
                </div>
              </div>

              {/* Delivery Speed / Logistics */}
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3 space-y-2 text-xs">
                <div className="flex items-start gap-2 text-slate-600 font-semibold">
                  <Truck className="w-4 h-4 text-[#ff6600] shrink-0 mt-0.5" />
                  <div>
                    <span className="block font-black text-slate-800">Local Delivery Available</span>
                    <span className="text-[10px] text-slate-500 font-medium">Delivered within 24-48 hours.</span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-slate-600 font-semibold">
                  <Globe2 className="w-4 h-4 text-[#ff6600] shrink-0 mt-0.5" />
                  <div>
                    <span className="block font-black text-slate-800">Sourced Directly in Ethiopia</span>
                    <span className="text-[10px] text-slate-500 font-medium">Verify physical item before making payment.</span>
                  </div>
                </div>
              </div>

              {/* Quantity Selector */}
              <div className="flex items-center justify-between text-xs font-bold border-t border-b border-slate-100 py-3">
                <span className="text-slate-500">Qty:</span>
                <select className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 outline-none text-slate-800 font-extrabold cursor-pointer">
                  <option>1 (Single Item)</option>
                </select>
              </div>

              {/* Action buttons matching Ubuy design */}
              <div className="space-y-3.5">

                {/* BUY BUTTON: styled in Ubuy Orange Add-to-cart style */}
                {showNumber ? (
                  <a
                    href={`tel:${product.contact}`}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#ff6600] hover:bg-[#e05600] py-3.5 text-xs font-black text-white transition shadow-md active:scale-95 text-center"
                  >
                    <PhoneCall className="w-4 h-4 fill-white" />
                    <span>Call: {formatPhoneNumber(product.contact)}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowNumber(true)}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#ff6600] hover:bg-[#e05600] py-3.5 text-xs font-black text-white transition shadow-md active:scale-95 cursor-pointer"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Call Seller (Show Contact)</span>
                  </button>
                )}

                {/* CHAT BUTTON: Disabled for Retail B2C products */}
                <button
                  type="button"
                  disabled
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-100 border border-slate-200 py-3.5 text-xs font-bold text-slate-400 cursor-not-allowed select-none transition opacity-70"
                  title="Direct chat is currently unavailable for this listing. Please use the Call Seller button above to contact the seller."
                >
                  <MessageCircle className="w-4 h-4 text-slate-400 fill-slate-300" />
                  <span>Start Chat with Seller (Disabled)</span>
                </button>

              </div>

              {/* Secure Transaction Assurances */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2 text-[10px] text-slate-400 font-black uppercase tracking-wider justify-center">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" /> Secure Escrow Payment
                </div>
                <p className="text-[10px] text-slate-400 font-semibold text-center leading-normal">
                  Your funds are protected. Sellers only receive payment when you confirm inspection receipt.
                </p>
              </div>

            </div>

          </div>

        </div>

        {/* Ubuy style Product Description section below the fold */}
        <div className="border-t border-slate-200 pt-8 space-y-4">
          <h2 className="text-base font-black text-slate-900 uppercase tracking-widest border-l-4 border-[#ff6600] pl-3">
            Product Description
          </h2>

          <div className="bg-slate-50/50 rounded-xl border border-slate-200/80 p-6 shadow-3xs space-y-3.5 text-slate-700 text-sm font-medium leading-relaxed">
            <p>{product.description}</p>
            <p>
              This item is part of the local classifieds inventory at TradeEthiopia. Please ensure safe trade practices: always inspect items in person in a secure public environment before exchanging funds.
            </p>
          </div>
        </div>

        {/* Classified safety Tips */}
        <div className="bg-amber-50/60 border border-amber-200/60 rounded-xl p-5 shadow-3xs flex items-start gap-4">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-2">
            <h4 className="text-xs font-black text-amber-800 uppercase tracking-wider">Classifieds Safety Advice</h4>
            <ul className="list-disc pl-4 text-xs text-amber-700 font-bold space-y-1.5 leading-relaxed">
              <li>Do NOT pay in advance or send deposits before inspection.</li>
              <li>Meet the advertiser in a highly public, secure place (e.g. Bole Medhanialem cafe).</li>
              <li>Inspect the product physically and make sure it meets your standards before handing over cash.</li>
            </ul>
          </div>
        </div>

        {/* ── RELATED ADS SECTION (Ubuy Style Slider) ── */}
        {relatedProducts.length > 0 && (
          <div className="space-y-4 pt-6">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest border-l-4 border-[#ff6600] pl-3 pb-0.5">
              Related Product Recommendations
            </h3>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {relatedProducts.map((prod) => (
                <Link
                  key={prod.id}
                  href={`/marketplace/local/product/${prod.id}`}
                  className="group rounded-xl bg-white border border-slate-200 p-3 shadow-3xs hover:shadow-md hover:border-[#ff6600]/30 transition duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-slate-50 mb-2 flex items-center justify-center p-2 border border-slate-100">
                      <Image
                        src={prod.image}
                        alt={prod.title}
                        fill
                        className="object-contain p-2 transition duration-300 group-hover:scale-105"
                        unoptimized
                      />
                    </div>

                    <div className="space-y-1">
                      <span className="text-[8.5px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 font-extrabold border border-amber-200/40">
                        {prod.condition}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 line-clamp-1 group-hover:text-[#ff6600] transition mt-1">
                        {prod.title}
                      </h4>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 mt-2">
                    <p className="text-xs font-black text-[#ff6600]">{prod.price}</p>
                    <p className="text-[9.5px] text-slate-400 font-bold mt-0.5">📍 {prod.location.split(",")[0]}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* Footer */}
      <MarketplaceFooter />
    </div>
  );
}
