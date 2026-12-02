"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Lock,
  Truck,
  Sprout,
  ShoppingCart,
  Shirt,
  Sparkles,
  Home,
  Tv,
  Settings,
  Car,
  Grid,
  LayoutGrid,
  Star,
  Medal,
  ThumbsUp,
  Tag,
  PhoneCall,
  Phone,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Store,
  Users,
  TrendingUp,
  Globe,
  Handshake,
  GraduationCap,
  Ship,
  Package,
  MapPin,
  PackageCheck,
  X,
  ShieldAlert,
  Coffee,
  MoreHorizontal,
  Plus,
  Flame,
} from "lucide-react";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";
import { getMarketplaceProductUrl } from "@/lib/marketplace-product-url";
import { SmartLeadModal } from "@/components/smart-lead-modal";
import { LOCAL_MARKETPLACE_CATEGORIES } from "@/features/marketplaces/data/marketplace-categories";

// Types
interface Product {
  id: string;
  title: string;
  subtitle?: string;
  brand: string;
  price: string;
  rating: number;
  reviews: number;
  imageUrl: string;
  category: string;
  location?: string;
  stock?: string;
  isJiji?: boolean;
  contact?: string;
  description?: string;
  condition?: string;
}

interface Brand {
  name: string;
  icon: string;
}

const promoCards = [
  {
    title: "Made in Ethiopia",
    description: "Buy quality local products made with pride.",
    linkText: "Shop Now →",
    href: "#why-buy-local",
    icon: Medal,
    iconColor: "text-emerald-600 bg-emerald-50",
  },
  {
    title: "Top Rated Sellers",
    description: "Trusted sellers with great customer feedback.",
    linkText: "View Sellers →",
    href: "#local-brands",
    icon: ThumbsUp,
    iconColor: "text-blue-600 bg-blue-50",
  },
  {
    title: "Special Offers",
    description: "Exclusive deals & discounts on top products.",
    linkText: "Shop Deals →",
    href: "#promo-cards",
    icon: Tag,
    iconColor: "text-amber-600 bg-amber-50",
  },
  {
    title: "Need Something?",
    description: "We help you find the right product or service.",
    linkText: "Request Now →",
    href: "#explore-services",
    icon: PhoneCall,
    iconColor: "text-purple-600 bg-purple-50",
  },
];

const featuredProducts: Product[] = [
  {
    id: "prod-1",
    title: "BunaTale Coffee Premium Roast",
    subtitle: "Grade 1 Organic Arabica Beans (1kg)",
    brand: "BunaTale Coffee",
    price: "ETB 850",
    rating: 4.8,
    reviews: 128,
    imageUrl: "/ethiopian_coffee.png",
    category: "Coffee",
    location: "Addis Ababa",
    stock: "In Stock",
  },
  {
    id: "prod-2",
    title: "Leather Handbag Made in Ethiopia",
    subtitle: "100% Genuine Full-Grain Calfskin",
    brand: "Sheba Leather",
    price: "ETB 2,450",
    rating: 4.6,
    reviews: 86,
    imageUrl: "/leather_backpack.png",
    category: "Bags",
    location: "Hawassa",
    stock: "In Stock",
  },
  {
    id: "prod-3",
    title: "Natural Honey 100% Pure",
    subtitle: "Raw Organic Wildflower Honey (500g)",
    brand: "Yegna Honey",
    price: "ETB 600",
    rating: 4.9,
    reviews: 153,
    imageUrl: "/honey_jar.png",
    category: "Honey",
    location: "Jimma",
    stock: "In Stock",
  },
  {
    id: "prod-4",
    title: "Handwoven Basket Ethiopian Craft",
    subtitle: "Traditional Decorative Mesob Craft",
    brand: "Habesha Crafts",
    price: "ETB 1,200",
    rating: 4.7,
    reviews: 64,
    imageUrl: "/mesob_basket.png",
    category: "Crafts",
    location: "Lalibela",
    stock: "Limited Stock",
  },
  {
    id: "prod-5",
    title: "Men's Casual Shoes High Quality",
    subtitle: "Handcrafted Premium Leather Sneakers",
    brand: "Addis Footwear",
    price: "ETB 1,800",
    rating: 4.5,
    reviews: 92,
    imageUrl: "/casual_sneakers.png",
    category: "Shoes",
    location: "Mojo",
    stock: "In Stock",
  },
  {
    id: "prod-6",
    title: "Wooden Coffee Table Modern Design",
    subtitle: "Solid Handcrafted Wanza Wood Table",
    brand: "Lomi Furniture",
    price: "ETB 3,900",
    rating: 4.8,
    reviews: 71,
    imageUrl: "/wooden-coffee-table.png",
    category: "Furniture",
    location: "Addis Ababa",
    stock: "In Stock",
  },
  {
    id: "prod-7",
    title: "Ethiopian Spices Bundle (Berbere)",
    subtitle: "Authentic Hand-Ground Blend (500g)",
    brand: "Abyssinia Spices",
    price: "ETB 450",
    rating: 4.9,
    reviews: 110,
    imageUrl: "/spices_bundle_1784538698663.png",
    category: "Spices",
    location: "Gondar",
    stock: "In Stock",
  },
  {
    id: "prod-8",
    title: "Habesha Kemis Traditional Dress",
    subtitle: "Handwoven Pure Cotton Royal Attire",
    brand: "Habesha Textile",
    price: "ETB 4,500",
    rating: 4.8,
    reviews: 95,
    imageUrl: "/african_textile_1784538782355.png",
    category: "Apparel",
    location: "Addis Ababa",
    stock: "Custom Made",
  },
  {
    id: "prod-9",
    title: "Organic Teff Flour (White & Red Mix)",
    subtitle: "Gluten-Free Ethiopian Grain (5kg Bag)",
    brand: "Harar Organic Grains",
    price: "ETB 950",
    rating: 4.7,
    reviews: 140,
    imageUrl: "/cashew_nuts_1784538744013.png",
    category: "Grains",
    location: "Bishoftu",
    stock: "In Stock",
  },
  {
    id: "prod-10",
    title: "Solar Water Pump System 1.5HP",
    subtitle: "High Efficiency Agricultural Pump",
    brand: "Zemen Machinery",
    price: "ETB 28,500",
    rating: 4.9,
    reviews: 42,
    imageUrl: "/solar_water_pump_1784538812903.png",
    category: "Machinery",
    location: "Adama",
    stock: "In Stock",
  },
  {
    id: "prod-11",
    title: "Pure Shea Butter Organic Balm",
    subtitle: "Raw Unrefined Skin Moisturizer (250g)",
    brand: "Natural Beauty",
    price: "ETB 520",
    rating: 4.6,
    reviews: 67,
    imageUrl: "/shea_butter_1784536938819.png",
    category: "Beauty",
    location: "Gambela",
    stock: "In Stock",
  },
  {
    id: "prod-12",
    title: "Rice Milling & Grain Processing Machine",
    subtitle: "Industrial Heavy-Duty Grain Mill",
    brand: "Zemen Machinery",
    price: "ETB 48,000",
    rating: 4.9,
    reviews: 38,
    imageUrl: "/rice_milling_machine_1784536790424.png",
    category: "Machinery",
    location: "Modjo",
    stock: "In Stock",
  },
];

const brands: Brand[] = [
  { name: "BUNA TALE COFFEE", icon: "☕" },
  { name: "SHEBA LEATHER", icon: "👑" },
  { name: "YEGENA HONEY", icon: "🍯" },
  { name: "HABESHA CRAFTS", icon: "🏺" },
  { name: "LOMI FURNITURE", icon: "🪑" },
  { name: "ETHIOP TEXTILE", icon: "🧵" },
  { name: "NATURAL BEAUTY", icon: "🌸" },
  { name: "ZEMEN MACHINERY", icon: "⚙️" },
];

const services = [
  { icon: Package, label: "Local\nProducts", href: "/marketplace/local/products", color: "#16a34a" },
  { icon: Globe, label: "Africa\nMarketplace", href: "/marketplace/africa/products", color: "#2563eb" },
  { icon: Globe, label: "Global\nMarketplace", href: "/global/products", color: "#ea580c" },
  { icon: Handshake, label: "B2B\nTrade", href: "/marketplace/b2b/products", color: "#7c3aed" },
  { icon: GraduationCap, label: "TESBINN\nTraining", href: "/tesbinn", color: "#16a34a" },
  { icon: Tv, label: "TradeEx TV\nMedia", href: "https://www.tradextv.com", color: "#ef4444" },
  { icon: Users, label: "Enisra\nJobs", href: "/enisra", color: "#16a34a" },
  { icon: Coffee, label: "BunaTale\nCoffee", href: "https://www.bunatalecoffee.com", color: "#854d0e" },
  { icon: MoreHorizontal, label: "More\nServices", href: "/services", color: "#6b7280" },
];

function mapJijiCategoryId(raw: string): string {
  if (raw === "Vehicles") return "Vehicles";
  if (raw === "Mobile Phones" || raw === "Electronics") return "Electronics";
  if (raw === "Real Estate") return "Real Estate";
  if (raw === "Furniture") return "Furniture & Decor";
  if (raw === "Fashion") return "Fashion & Apparel";
  return "Electronics";
}

const formatPhoneNumber = (num?: string) => {
  if (!num) return "";
  if (num.startsWith("+251") && num.length === 13) {
    return `${num.slice(0, 4)} ${num.slice(4, 6)} ${num.slice(6, 9)} ${num.slice(9)}`;
  }
  return num;
};

export default function LocalMarketplacePage() {
  const router = useRouter();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [hoveredProduct, setHoveredProduct] = useState<string | null>(null);
  const [activeListingTab, setActiveListingTab] = useState<"all" | "jiji" | "artisans">("all");
  const [selectedJijiProduct, setSelectedJijiProduct] = useState<Product | null>(null);
  const [databaseListings, setDatabaseListings] = useState<any[]>([]);

  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [leadProductTitle, setLeadProductTitle] = useState("");

  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const b2bProductScrollRef = useRef<HTMLDivElement>(null);

  const scrollCategories = (direction: "left" | "right") => {
    if (categoryScrollRef.current) {
      const scrollAmount = direction === "left" ? -350 : 350;
      categoryScrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  const scrollB2BProducts = (direction: "left" | "right") => {
    if (b2bProductScrollRef.current) {
      const scrollAmount = direction === "left" ? -350 : 350;
      b2bProductScrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  const [liveLocalB2BProducts, setLiveLocalB2BProducts] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/marketplace/local/sync?track=B2C_RETAIL")
      .then((response) => response.json())
      .then((data) => {
        if (data.success && Array.isArray(data.listings)) {
          setDatabaseListings(data.listings);
        }
      })
      .catch((error) => console.error("Unable to load local database products:", error));

    fetch("/api/marketplace/local/sync?track=B2B_WHOLESALE&limit=40")
      .then((response) => response.json())
      .then((data) => {
        const items = data.listings || data.products;
        if (Array.isArray(items) && items.length > 0) {
          setLiveLocalB2BProducts(items);
        }
      })
      .catch((error) => console.error("Unable to load live local B2B wholesale products:", error));
  }, []);

  const jijiMappedProducts: Product[] = databaseListings
    .filter((item) => item.track !== "B2B_WHOLESALE")
    .map((item) => ({
    id: item.id,
    title: item.title,
    subtitle: `${item.condition} • ${item.location}`,
    brand: "Classified Ad",
    price: item.price,
    rating: 4.7,
    reviews: 12 + (item.title.charCodeAt(0) % 25),
    imageUrl: item.image,
    category: item.category,
    location: item.location.split(",")[0],
    stock: item.condition,
    isJiji: true,
    contact: item.contact,
    description: item.description,
    condition: item.condition
  }));

  const localCategoryCounts = useMemo(
    () => databaseListings.reduce((acc: Record<string, number>, item) => {
      const id = mapJijiCategoryId(item.category);
      acc[id] = (acc[id] || 0) + 1;
      return acc;
    }, {}),
    [databaseListings],
  );

  const displayProducts = (activeListingTab === "all"
    ? jijiMappedProducts
    : activeListingTab === "jiji"
      ? jijiMappedProducts
      : []).slice(0, 50);

  const displayLocalB2BProducts = useMemo(() => {
    return liveLocalB2BProducts.slice(0, 12).map((p) => ({
      id: String(p.id),
      title: p.title || "Local Wholesale Product",
      subtitle: p.subtitle || `${p.district || p.city || "Ethiopia"} • Wholesale`,
      price: p.price || "Inquire Price",
      location: [p.city, p.district].filter(Boolean).join(", ") || "Addis Ababa, Ethiopia",
      image: p.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
      verified: Boolean(p.isVerified || p.status === "APPROVED"),
      actionType: "inquiry",
    }));
  }, [liveLocalB2BProducts]);

  const totalSlides = 3;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev === totalSlides - 1 ? 0 : prev + 1));
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#fafbfc] text-slate-900 pb-0 font-sans">
      
      {/* ══════════════════════════════════════════════ */}
      {/*               MOBILE VIEW (lg:hidden)          */}
      {/* ══════════════════════════════════════════════ */}
      <div className="lg:hidden bg-[#f5f6f8] min-h-screen pb-0">
        
        {/* 1. Mobile Hero Section */}
        <div className="px-3 py-3 animate-fade-in">
          <div className="relative rounded-2xl bg-white overflow-hidden min-h-[190px] p-5 flex flex-col justify-start gap-4 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-emerald-500/10">
            <div className="absolute inset-0 z-0 select-none pointer-events-none">
              <Image
                src="/local_marketplace_mobile_hero_bg.png?v=4"
                alt="Local Marketplace Products Background"
                fill
                className="object-cover object-right opacity-100"
                unoptimized
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#f4faf6]/85 via-[#f4faf6]/35 to-transparent z-10" />
            </div>

            <div className="relative z-10 flex flex-col justify-start gap-4">
              <div className="max-w-[65%] space-y-1">
                <span className="inline-block text-[8px] font-extrabold uppercase tracking-widest text-[#0e622e] bg-emerald-50 border border-emerald-100 rounded-full px-2 py-0.5 mb-0.5">
                  Local Marketplace
                </span>
                <h1 className="text-[17px] sm:text-[19px] font-extrabold text-[#0c244b] leading-tight tracking-tight">
                  Discover. Buy Local.<br />
                  <span className="text-[#0e622e]">Grow Ethiopia.</span>
                </h1>
                <p className="text-[9.5px] sm:text-[10.5px] font-medium text-slate-500 max-w-[95%] leading-relaxed">
                  Find quality products and services from verified Ethiopian businesses.
                </p>
              </div>

              <div className="space-y-3 w-full">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/marketplace/local/post"
                    className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-neutral-950 text-[10px] font-black shadow-md active:scale-95 transition-all duration-200"
                  >
                    <Plus className="w-3.5 h-3.5" /> Post Free Ad
                  </Link>
                  <Link
                    href="#featured-products"
                    className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-gradient-to-r from-[#0e622e] to-[#0a4822] text-white text-[10px] font-extrabold shadow-md shadow-emerald-950/15 active:scale-95 transition-all duration-200"
                  >
                    Shop Products
                  </Link>
                  <Link
                    href="#explore-services"
                    className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-slate-200 bg-white/90 backdrop-blur-sm text-[#0e622e] text-[10px] font-extrabold shadow-sm active:scale-95 transition-all duration-200"
                  >
                    Explore Services
                  </Link>
                </div>

                <div className="flex justify-center gap-1.5 pb-0.5">
                  <span className="h-1.5 w-4 rounded-full bg-[#0e622e] transition-all" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0e622e]/30 transition-all" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0e622e]/30 transition-all" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Mobile Service Grid */}
        <div className="bg-white border-b border-gray-150 px-3 py-5">
          <div className="grid grid-cols-5 gap-y-5 gap-x-1">
            {services.map((service) => (
              <Link
                key={service.label}
                href={service.href}
                target={service.href.startsWith("http") ? "_blank" : undefined}
                rel={service.href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="flex flex-col items-center gap-1.5 transition active:scale-95 group"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-100 bg-white shadow-sm transition-transform duration-300 group-hover:scale-105">
                  <service.icon
                    className="h-5 w-5"
                    style={{ color: service.color }}
                  />
                </div>
                <p className="text-[9px] font-semibold text-gray-700 text-center leading-tight whitespace-pre-line">
                  {service.label}
                </p>
              </Link>
            ))}
          </div>
        </div>

        {/* 2b. Mobile Shop by Category (Scrollable) */}
        <div className="bg-white border-b border-gray-150 px-3 py-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#0c244b]">Shop by Category</h2>
            <Link
              href="/marketplace/local/products"
              className="text-[11px] font-bold text-[#0e622e] hover:underline flex items-center gap-0.5"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
            {LOCAL_MARKETPLACE_CATEGORIES.map((cat) => {
              const count = localCategoryCounts[cat.id] || 0;
              return (
                <Link
                  key={cat.id}
                  href={`/marketplace/local/products?category=${encodeURIComponent(cat.id)}`}
                  className="flex w-[86px] flex-shrink-0 flex-col items-center gap-2 rounded-2xl border border-slate-100 bg-[#fafbfc]/60 p-3 text-center active:scale-95 hover:border-[#0e622e]/30 hover:bg-white transition"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#0e622e]">
                    <cat.icon className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold leading-tight text-slate-800">{cat.label}</p>
                    <p className="text-[8.5px] font-bold mt-0.5 text-slate-400">{count} listing{count === 1 ? "" : "s"}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* 3. Become a Seller Mobile Banner */}
        <div className="bg-white py-3 animate-fade-in">
          <div className="px-3 sm:px-5">
            <div className="relative rounded-2xl bg-[#eef7f2] border border-[#d8ecd8]/40 p-5 flex items-center justify-between overflow-hidden">
              <div className="space-y-2 max-w-[62%] z-10">
                <h3 className="text-sm font-bold text-[#0e622e]">Become a Seller</h3>
                <p className="text-[10px] text-slate-600 font-medium leading-tight">
                  Grow your business and reach thousands of buyers.
                </p>
                <Link
                  href="/marketplace/local?sell=1&sell_market=local_market"
                  className="inline-block mt-1.5 rounded-lg bg-[#0e622e] px-4.5 py-1.5 text-[10px] font-bold text-white shadow-sm hover:bg-[#0a4822] active:scale-95 transition"
                >
                  Join Now
                </Link>
              </div>
              <div className="relative w-28 h-20 flex-shrink-0 z-0">
                <Image
                  src="/become_seller_illustration.png"
                  alt="Become a Seller Packaging Boxes"
                  fill
                  className="object-contain"
                  unoptimized
                />
              </div>
            </div>
          </div>
        </div>

        {/* 4. Featured Products Horizontal Scroll */}
        <div className="bg-white py-5">
          <div className="px-3 sm:px-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#0c244b]">Featured Products</h2>
              <Link href="/marketplace/local/products" className="text-[11px] font-bold text-[#16a34a] hover:underline flex items-center gap-0.5">
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Mobile Tab Pills */}
            <div className="flex gap-2 mb-4 overflow-x-auto no-scrollbar pb-1">
              {[
                { id: "all", label: "All Listings" },
                { id: "jiji", label: "Local Classified Ads 🇪🇹" },
                { id: "artisans", label: "Artisans & Farmers" }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveListingTab(tab.id as any)}
                  className={`px-3 py-1.5 rounded-full text-[10px] font-extrabold transition-all shrink-0 ${
                    activeListingTab === tab.id
                      ? "bg-[#0e622e] text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            
            <div className="flex overflow-x-auto gap-3.5 pb-3 scrollbar-none">
              {displayProducts.map((prod) => (
                <div
                  key={prod.id}
                  onClick={() => {
                    if (prod.isJiji) {
                      setSelectedJijiProduct(prod);
                    }
                  }}
                  className={`flex w-[160px] flex-shrink-0 flex-col rounded-2xl bg-white border border-slate-100 shadow-sm overflow-hidden ${
                    prod.isJiji ? "cursor-pointer hover:shadow-md hover:border-emerald-500/40 transition-all duration-300" : ""
                  }`}
                >
                  <div className="relative h-32 w-full bg-white flex items-center justify-center p-2">
                    <Image
                      src={prod.imageUrl}
                      alt={prod.title}
                      fill
                      className="object-contain p-2"
                      unoptimized
                    />
                    {prod.isJiji && (
                      <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[8px] font-black tracking-wider uppercase">
                        Classified Ad
                      </span>
                    )}
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{prod.brand}</p>
                        {prod.isJiji && (
                          <span className="text-[8px] px-1 py-0.2 rounded bg-amber-100 text-amber-800 font-extrabold">
                            {prod.condition}
                          </span>
                        )}
                      </div>
                      <h3 className="text-[11px] font-bold text-slate-800 line-clamp-1 leading-tight">{prod.title}</h3>
                      {prod.subtitle && (
                        <p className="text-[9px] text-slate-400 font-medium line-clamp-1">{prod.subtitle}</p>
                      )}
                    </div>
                    <div className="mt-2 space-y-1">
                      <p className="text-xs font-extrabold text-[#0e622e]">{prod.price}</p>
                      {prod.isJiji && prod.contact && (
                        <p className="text-[9.5px] font-bold text-slate-600 flex items-center gap-1">
                          <Phone className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                          <span>{formatPhoneNumber(prod.contact)}</span>
                        </p>
                      )}
                      <div className="flex items-center justify-between text-[9px] text-slate-500 font-medium">
                        <div className="flex items-center gap-1">
                          <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                          <span className="font-bold text-slate-700">{prod.rating}</span>
                          <span>({prod.reviews})</span>
                        </div>
                        {prod.location && (
                          <span className="flex items-center gap-0.5 text-slate-400">
                            <MapPin className="w-2.5 h-2.5" /> {prod.location}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Final CTA Card in Scroll */}
              <Link
                href="/marketplace/local/products"
                className="flex w-[160px] flex-shrink-0 flex-col items-center justify-center rounded-2xl bg-emerald-50/50 border border-dashed border-emerald-300 p-4 text-center cursor-pointer hover:bg-emerald-100/50 transition-all duration-300 group select-none min-h-[180px] h-full"
              >
                <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-xs text-emerald-600 mb-3 group-hover:scale-110 transition-transform">
                  <ArrowRight className="w-5 h-5 text-emerald-600" />
                </div>
                <span className="text-xs font-black text-emerald-800 uppercase tracking-wider">View All</span>
                <span className="text-[10px] text-emerald-600 font-bold mt-1">Classified Ads</span>
              </Link>
            </div>
          </div>
        </div>



      </div>

      {/* ══════════════════════════════════════════════ */}
      {/*               DESKTOP VIEW (hidden lg:block)   */}
      {/* ══════════════════════════════════════════════ */}
      <div className="hidden lg:block">

        {/* 1. HERO SECTION */}
        <section className="relative mx-3 mt-3 overflow-hidden rounded-2xl lg:mx-6 lg:mt-4 lg:rounded-2xl shadow-sm border border-slate-100 bg-[#fafbfc]">
          <div className="absolute inset-0 z-0 select-none pointer-events-none">
            <Image
              src="/local_marketplace_hero_bg.png?v=4"
              alt="Local Marketplace Banner Background"
              fill
              priority
              className="object-cover object-right sm:object-center opacity-100"
              unoptimized
            />
          </div>

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between px-6 py-8 sm:px-10 lg:py-10 lg:px-12 w-full max-w-[1600px] mx-auto gap-8">
            <div className="lg:max-w-[62%] space-y-4">
              <div className="space-y-2">
                <h1 className="text-2xl font-bold tracking-tight text-[#0c244b] sm:text-3xl lg:text-[2.25rem] lg:leading-tight">
                  Discover. Buy Local.<br />
                  <span className="text-[#0e622e] relative inline-block mt-1">
                    Grow Ethiopia.
                  </span>
                </h1>
                <p className="text-xs leading-relaxed text-slate-500 sm:text-sm lg:text-[13.5px] lg:leading-normal max-w-xl">
                  Find quality products and services from verified Ethiopian businesses.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/marketplace/local/post"
                  className="rounded-xl bg-amber-500 hover:bg-amber-400 px-5 py-2.5 text-xs font-black text-neutral-950 shadow-md hover:translate-y-[-1px] transition-all flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Post Ad for Free
                </Link>
                <Link
                  href="#featured-products"
                  className="rounded-lg bg-[#0e622e] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#0a4822] hover:translate-y-[-1px] transition-all"
                >
                  Shop Products
                </Link>
                <Link
                  href="#explore-services"
                  className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-[#0e622e] hover:bg-slate-50 hover:translate-y-[-1px] transition-all shadow-sm"
                >
                  Explore Services
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-4 border-t border-slate-100/50">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-[#0e622e] flex-shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 leading-tight">Verified Sellers</h4>
                    <p className="text-[10px] text-slate-500 font-medium mt-0.5">Trusted & Verified</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Lock className="h-5 w-5 text-[#0e622e] flex-shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 leading-tight">Secure Payments</h4>
                    <p className="text-[10px] text-slate-500 font-medium mt-0.5">100% Safe Transactions</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Truck className="h-5 w-5 text-[#0e622e] flex-shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 leading-tight">Fast Delivery</h4>
                    <p className="text-[10px] text-slate-500 font-medium mt-0.5">Across Ethiopia</p>
                  </div>
                </div>
              </div>

            </div>

            <div className="relative w-full lg:w-[32%] h-[150px] lg:h-[220px] flex items-center justify-center lg:justify-end">
              <button
                type="button"
                className="flex items-center gap-2.5 rounded-2xl bg-[#0e622e] px-5 py-3 text-white shadow-lg shadow-emerald-950/20 hover:bg-[#0a4822] hover:scale-[1.02] transition-all duration-300 group"
              >
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-white/10 overflow-hidden border border-white/20">
                  <span className="text-base select-none leading-none">🇪🇹</span>
                </span>
                <div className="text-left leading-tight">
                  <p className="text-[10px] font-medium text-emerald-100">Support Local</p>
                  <p className="text-xs font-bold text-white">Businesses</p>
                </div>
              </button>
            </div>

          </div>

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-30">
            {[...Array(totalSlides)].map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentSlide(idx)}
                className={`h-2.5 rounded-full transition-all ${
                  currentSlide === idx ? "w-6 bg-[#0e622e]" : "w-2.5 bg-slate-300"
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </section>

        {/* 2. SHOP BY CATEGORY SECTION (Single Card Full Width, No Scrollbar, Pixel-Perfect to Image) */}
        <section id="all-categories" className="mx-auto max-w-[1600px] px-3 sm:px-5 mt-6">
          <div className="rounded-[24px] border border-slate-100 bg-white p-5 sm:p-6 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.04)]">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100/60">
                  <LayoutGrid className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 leading-tight">
                    Shop by Category
                  </h2>
                  <p className="text-xs text-slate-400 font-normal mt-0.5">
                    Explore top categories and find exactly what you need.
                  </p>
                </div>
              </div>

              <Link
                href="/marketplace/local/products"
                className="flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline transition"
              >
                <span>View All Categories</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="relative flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollCategories("left")}
                className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-white border border-slate-200 text-slate-500 shadow-xs hover:bg-slate-50 hover:scale-105 active:scale-95 transition z-10"
                aria-label="Scroll left"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div
                ref={categoryScrollRef}
                className="flex items-center gap-3 overflow-x-auto scroll-smooth py-1 flex-1 no-scrollbar select-none"
                style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
              >
                {LOCAL_MARKETPLACE_CATEGORIES.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/marketplace/local/products?category=${encodeURIComponent(cat.id)}`}
                    className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-2.5 shadow-2xs hover:shadow-md hover:border-emerald-500/40 transition shrink-0 group"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition duration-300">
                      <cat.icon className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-bold text-slate-800 whitespace-nowrap group-hover:text-emerald-600 transition">
                      {cat.label}
                    </span>
                  </Link>
                ))}
              </div>

              <button
                type="button"
                onClick={() => scrollCategories("right")}
                className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-white border border-slate-200 text-slate-500 shadow-xs hover:bg-slate-50 hover:scale-105 active:scale-95 transition z-10"
                aria-label="Scroll right"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>



        {/* 4. FEATURE PROMO CARDS SECTION (Minimized, Compressed & Highly Responsive) */}
        <section id="promo-cards" className="mx-auto max-w-[1600px] px-3 sm:px-5 mt-4 mb-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
            <div className="flex items-center gap-2.5 p-3 rounded-2xl border border-slate-200/70 bg-white hover:border-emerald-500/40 hover:shadow-sm transition-all duration-200 shadow-2xs">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100/60">
                <Medal className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <h3 className="text-xs font-extrabold text-slate-900 truncate">Made in Ethiopia</h3>
                <p className="text-[10px] text-slate-400 font-medium line-clamp-1 leading-tight">
                  Local products made with pride.
                </p>
                <Link
                  href="/marketplace/local/wholesale/products"
                  className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-emerald-600 hover:underline pt-0.5"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-3 rounded-2xl border border-slate-200/70 bg-white hover:border-blue-500/40 hover:shadow-sm transition-all duration-200 shadow-2xs">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100/60">
                <ThumbsUp className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <h3 className="text-xs font-extrabold text-slate-900 truncate">Top Rated Sellers</h3>
                <p className="text-[10px] text-slate-400 font-medium line-clamp-1 leading-tight">
                  Trusted local Ethiopian sellers.
                </p>
                <Link
                  href="#local-brands"
                  className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-emerald-600 hover:underline pt-0.5"
                >
                  <span>View Sellers</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-3 rounded-2xl border border-slate-200/70 bg-white hover:border-amber-500/40 hover:shadow-sm transition-all duration-200 shadow-2xs">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-100/60">
                <Tag className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <h3 className="text-xs font-extrabold text-slate-900 truncate">Special Offers</h3>
                <p className="text-[10px] text-slate-400 font-medium line-clamp-1 leading-tight">
                  Exclusive local deals & discounts.
                </p>
                <Link
                  href="#promo-cards"
                  className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-emerald-600 hover:underline pt-0.5"
                >
                  <span>Shop Deals</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-3 rounded-2xl border border-slate-200/70 bg-white hover:border-purple-500/40 hover:shadow-sm transition-all duration-200 shadow-2xs">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600 border border-purple-100/60">
                <PhoneCall className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <h3 className="text-xs font-extrabold text-slate-900 truncate">Need Something?</h3>
                <p className="text-[10px] text-slate-400 font-medium line-clamp-1 leading-tight">
                  Request custom products/services.
                </p>
                <Link
                  href="#explore-services"
                  className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-emerald-600 hover:underline pt-0.5"
                >
                  <span>Request Now</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 4. EXPANDED FEATURED PRODUCTS (12 UNIQUE ITEMS WITH DETAILED INFO) */}
        <section id="featured-products" className="bg-[#fafbfc] py-10 border-b border-slate-200/80">
          <div className="mx-auto max-w-[1600px] px-3 sm:px-5">
            <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-[#0c244b]">Featured Ethiopian Products</h2>
                <p className="text-xs text-slate-500 font-medium">Authentic local items & verified local classified listings</p>
              </div>

              {/* Segmented Control Filter Tabs */}
              <div className="flex bg-slate-100 p-1 rounded-xl items-center gap-1 self-start md:self-auto border border-slate-200">
                {[
                  { id: "all", label: "All Listings" },
                  { id: "jiji", label: "Local Classified Ads 🇪🇹" },
                  { id: "artisans", label: "Artisans & Farmers" }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveListingTab(tab.id as any)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                      activeListingTab === tab.id
                        ? "bg-white text-[#0e622e] shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {displayProducts.map((prod) => {
                  return (
                    <div
                      key={prod.id}
                      className={`group relative flex flex-col justify-between rounded-2xl bg-white border border-slate-200/80 p-3 shadow-2xs hover:shadow-xl hover:border-[#008751]/40 transition-all duration-300 overflow-hidden h-full ${
                        prod.isJiji ? "cursor-pointer" : ""
                      }`}
                      onClick={() => {
                        router.push(`/marketplace/local/product/${encodeURIComponent(prod.id)}`);
                      }}
                      onMouseEnter={() => setHoveredProduct(prod.id)}
                      onMouseLeave={() => setHoveredProduct(null)}
                    >
                      <SaveProductButton
                        localProductId={prod.id}
                        className="absolute top-2.5 right-2.5 z-10 h-9 w-9"
                      />

                      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-50 mb-2.5 flex items-center justify-center p-2">
                        <Image
                          src={prod.imageUrl}
                          alt={prod.title}
                          fill
                          className="object-contain p-2 transition duration-500 group-hover:scale-105"
                          unoptimized
                        />
                        {prod.isJiji && (
                          <span className="absolute top-2.5 left-2.5 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[8px] font-black tracking-wider uppercase">
                            Classified Ad
                          </span>
                        )}
                        {hoveredProduct === prod.id && (
                          <div className="absolute inset-0 bg-black/10 flex items-end justify-center p-2.5 animate-fade-in">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                router.push(`/marketplace/local/product/${encodeURIComponent(prod.id)}`);
                              }}
                              className="w-full bg-[#008751] text-white py-2 rounded-xl text-xs font-extrabold shadow-md hover:bg-[#007043] transition cursor-pointer"
                            >
                              View Product Details
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 flex flex-col justify-between space-y-2">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-black text-[#008751] uppercase tracking-wider">{prod.brand}</span>
                            {prod.stock && (
                              <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-[#008751] font-extrabold border border-emerald-200/50">
                                {prod.stock}
                              </span>
                            )}
                          </div>
                          {prod.isJiji && prod.contact && (
                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600 pt-1 border-t border-slate-100 mt-1">
                              <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span>{formatPhoneNumber(prod.contact)}</span>
                            </div>
                          )}
                          <h3 className="text-xs font-bold text-slate-900 line-clamp-1 leading-tight group-hover:text-[#008751] transition-colors">{prod.title}</h3>
                          {prod.subtitle && (
                            <p className="text-[10px] text-slate-400 font-medium line-clamp-1">{prod.subtitle}</p>
                          )}
                        </div>

                        <div className="pt-2 border-t border-slate-100 space-y-1">
                          <p className="text-sm font-black text-[#008751]">{prod.price}</p>
                          <div className="flex items-center justify-between text-[10px] text-slate-500">
                            <div className="flex items-center gap-1">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              <span className="font-bold text-slate-800">{prod.rating.toFixed(1)}</span>
                              <span className="text-slate-400">({prod.reviews})</span>
                            </div>
                            {prod.location && (
                              <span className="flex items-center gap-0.5 text-slate-400 font-bold">
                                <MapPin className="w-2.5 h-2.5 text-emerald-600" /> {prod.location}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-center mt-10">
                <Link
                  href="/marketplace/local/products"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#008751] to-[#0e622e] px-8 py-3.5 text-xs font-bold text-white shadow-md hover:shadow-lg active:scale-95 transition-all"
                >
                  View All Products & Classified Ads ({jijiMappedProducts.length}+ Items)
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Floating Right Pagination Arrow Button */}
              <button
                type="button"
                className="absolute -right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white shadow-xl border border-slate-200 text-slate-700 flex items-center justify-center z-20 hover:scale-110 active:scale-95 transition-all"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </section>

        {/* LOCAL B2B PRODUCTS SECTION (Minimized & Placed Below Retailed Products Grid) */}
        {displayLocalB2BProducts.length > 0 && (
          <section id="local-b2b-section" className="bg-[#f1f5f9]/60 py-8 border-b border-slate-200/70">
            <div className="mx-auto max-w-[1600px] px-3 sm:px-5">
              <div className="rounded-[20px] border border-slate-200/80 bg-white p-3.5 sm:p-4.5 shadow-2xs">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100/80">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                        Local B2B & Wholesale Listings
                      </h3>
                      <p className="text-[10.5px] text-slate-400 font-normal mt-0.5">
                        Bulk & factory-direct products from verified Ethiopian suppliers
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="hidden sm:flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => scrollB2BProducts("left")}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-50 border border-slate-200 text-slate-600 shadow-2xs hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition active:scale-95 cursor-pointer"
                        aria-label="Scroll left"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollB2BProducts("right")}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-50 border border-slate-200 text-slate-600 shadow-2xs hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition active:scale-95 cursor-pointer"
                        aria-label="Scroll right"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <Link
                      href="/marketplace/local/wholesale/products"
                      className="flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline transition shrink-0"
                    >
                      <span>View All Wholesale</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Minimized Single Row Horizontally Scrollable Sliding Carousel */}
                <div
                  ref={b2bProductScrollRef}
                  className="flex items-stretch gap-2.5 overflow-x-auto scroll-smooth py-1 no-scrollbar select-none"
                  style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                >
                  {displayLocalB2BProducts.map((item) => (
                    <div
                      key={item.id}
                      className="w-[165px] sm:w-[185px] shrink-0 flex flex-col justify-between p-2 rounded-xl border border-slate-200/80 bg-white shadow-2xs hover:shadow-md hover:border-emerald-500/40 transition group overflow-hidden"
                    >
                      <div>
                        {/* Image Thumbnail */}
                        <Link
                          href={getMarketplaceProductUrl("local", item.id)}
                          aria-label={`View ${item.title}`}
                          className="relative block aspect-square w-full rounded-lg overflow-hidden bg-slate-50 mb-1.5 border border-slate-100"
                        >
                          <Image
                            src={item.image}
                            alt={item.title}
                            fill
                            className="object-cover transition duration-300 group-hover:scale-105"
                            unoptimized
                          />
                          <span className="absolute top-1 left-1 inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full bg-emerald-600 text-white text-[7.5px] font-extrabold uppercase shadow-2xs">
                            <ShieldCheck className="w-2 h-2" /> Verified
                          </span>
                        </Link>

                        {/* Info Body */}
                        <div className="space-y-0.5 min-w-0">
                          <h4 className="text-[11.5px] font-extrabold text-slate-900 line-clamp-1 group-hover:text-emerald-700 transition leading-snug">
                            {item.title}
                          </h4>
                          <p className="text-[9.5px] text-slate-400 font-medium line-clamp-1">
                            {item.subtitle}
                          </p>
                          <p className="text-[11.5px] font-black text-emerald-700 pt-0.5">
                            {item.price}
                          </p>
                          <p className="flex items-center gap-0.5 text-[9px] text-slate-400 font-medium truncate pt-0.5">
                            <MapPin className="h-2.5 w-2.5 text-slate-400 shrink-0" />
                            <span className="truncate">{item.location}</span>
                          </p>
                        </div>
                      </div>

                      {/* Action Button */}
                      <div className="pt-1.5">
                        {item.actionType === "details" ? (
                          <Link
                            href="/marketplace/local/wholesale/products"
                            className="w-full py-1 rounded-lg border border-emerald-600 text-center text-[10px] font-bold text-emerald-600 hover:bg-emerald-50 transition block"
                          >
                            Details
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setLeadProductTitle(item.title);
                              setIsLeadModalOpen(true);
                            }}
                            className="w-full py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-center text-[10px] font-bold text-white transition shadow-2xs active:scale-95 cursor-pointer"
                          >
                            Send Inquiry
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* EXPLORE SERVICES SECTION */}
        <section id="explore-services" className="bg-[#f8fafc] py-12 border-b border-slate-200/80">
          <div className="mx-auto max-w-[1600px] px-3 sm:px-5">
            <div className="mb-8">
              <h2 className="text-xl sm:text-2xl font-black text-[#0c244b]">Explore Trade Services</h2>
              <p className="text-xs text-slate-500 font-medium">Access specialized services across the TradeEthiopia ecosystem</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-5">
              {services.map((srv, idx) => {
                const Icon = srv.icon;
                return (
                  <Link
                    key={idx}
                    href={srv.href}
                    target={srv.href.startsWith("http") ? "_blank" : undefined}
                    rel={srv.href.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="flex flex-col items-center justify-between p-5 rounded-2xl bg-white border border-slate-200 hover:border-[#0e622e]/40 hover:shadow-lg transition-all duration-300 group text-center"
                  >
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 shadow-2xs"
                      style={{ backgroundColor: `${srv.color}15`, color: srv.color }}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="mt-4 flex-1 flex flex-col justify-between">
                      <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider whitespace-pre-line leading-snug">
                        {srv.label}
                      </h4>
                      <span className="text-[10px] font-bold text-[#0e622e] group-hover:underline mt-3 block">
                        Open Desk →
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. MADE IN ETHIOPIA BRANDS */}
        <section id="local-brands" className="bg-white py-10 border-b border-slate-100">
          <div className="mx-auto max-w-[1600px] px-3 sm:px-5">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-[#0c244b]">Made in Ethiopia Brands</h2>
                <p className="text-xs text-slate-500 font-medium">Top verified Ethiopian manufacturers & artisan collectives</p>
              </div>
              <Link
                href="/brands"
                className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[#008751] hover:underline"
              >
                View All <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
              {brands.map((brand, idx) => (
                <div
                  key={idx}
                  className="flex flex-col items-center justify-center p-4 rounded-2xl border border-slate-200/80 bg-slate-50/40 hover:bg-white hover:border-[#008751]/30 hover:shadow-md transition duration-200 text-center group"
                >
                  <span className="text-3xl filter drop-shadow group-hover:scale-110 transition-transform" role="img" aria-label={brand.name}>{brand.icon}</span>
                  <span className="text-[10px] font-black text-slate-800 mt-2 uppercase tracking-wide group-hover:text-[#008751] transition-colors">{brand.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. WHY BUY LOCAL BANNER */}
        <section id="why-buy-local" className="bg-white py-8 border-b border-slate-100">
          <div className="mx-auto max-w-[1600px] px-3 sm:px-5">
            <div className="rounded-3xl bg-emerald-50/70 border border-emerald-200/70 p-6 sm:p-8 shadow-2xs relative overflow-hidden">
              <div className="grid gap-8 lg:grid-cols-12 items-center">
                <div className="lg:col-span-10 space-y-6">
                  <h2 className="text-xl sm:text-2xl font-black text-[#0c244b]">Why Buy Local?</h2>
                  <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#008751] text-white flex items-center justify-center shrink-0">
                        <Store className="h-5 w-5" />
                      </div>
                      <div className="space-y-0.5">
                        <h4 className="text-xs sm:text-sm font-extrabold text-[#008751]">Support Local Economy</h4>
                        <p className="text-[11px] text-slate-600 font-medium leading-tight">Your purchase empowers Ethiopian businesses.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#008751] text-white flex items-center justify-center shrink-0">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>
                      <div className="space-y-0.5">
                        <h4 className="text-xs sm:text-sm font-extrabold text-[#008751]">Quality You Can Trust</h4>
                        <p className="text-[11px] text-slate-600 font-medium leading-tight">Verified sellers and quality products.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#008751] text-white flex items-center justify-center shrink-0">
                        <Users className="h-5 w-5" />
                      </div>
                      <div className="space-y-0.5">
                        <h4 className="text-xs sm:text-sm font-extrabold text-[#008751]">Create More Jobs</h4>
                        <p className="text-[11px] text-slate-600 font-medium leading-tight">Every purchase helps create local jobs.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#008751] text-white flex items-center justify-center shrink-0">
                        <TrendingUp className="h-5 w-5" />
                      </div>
                      <div className="space-y-0.5">
                        <h4 className="text-xs sm:text-sm font-extrabold text-[#008751]">Sustainable Growth</h4>
                        <p className="text-[11px] text-slate-600 font-medium leading-tight">Together we build a stronger Ethiopia.</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-2 flex justify-center lg:justify-end">
                  <div className="relative">
                    <svg viewBox="0 0 200 200" className="w-24 h-24 sm:w-28 sm:h-28">
                      <defs>
                        <linearGradient id="et-flag-map-desk" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#008751" />
                          <stop offset="33.3%" stopColor="#008751" />
                          <stop offset="33.3%" stopColor="#fcd116" />
                          <stop offset="66.6%" stopColor="#fcd116" />
                          <stop offset="66.6%" stopColor="#da291c" />
                          <stop offset="100%" stopColor="#da291c" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M 70,25 C 85,25 90,20 105,15 C 120,10 130,15 140,30 C 150,45 160,50 175,60 C 190,70 195,85 190,100 C 185,115 160,130 145,135 C 130,140 110,145 95,165 C 80,185 70,190 60,185 C 50,180 55,160 50,150 C 45,140 35,130 30,110 C 25,90 20,70 30,55 C 40,40 55,25 70,25 Z"
                        fill="url(#et-flag-map-desk)"
                        filter="drop-shadow(0px 4px 8px rgba(0,0,0,0.15))"
                      />
                      <circle cx="100" cy="100" r="16" fill="#0039a6" stroke="#fcd116" strokeWidth="1.2" />
                      <polygon points="100,87 103,96 112,96 105,101 108,110 100,105 92,110 95,101 88,96 97,96" fill="#fcd116" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. FOOTER TRUST BADGES */}
        <section className="bg-white py-8">
          <div className="mx-auto max-w-[1600px] px-3 sm:px-5">
            <div className="grid gap-6 grid-cols-2 lg:grid-cols-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#008751]">
                  <Lock className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">100% Secure Payments</h4>
                  <p className="text-[10px] sm:text-xs text-slate-500 font-medium">Multiple safe payment options</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#008751]">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">Buyer Protection</h4>
                  <p className="text-[10px] sm:text-xs text-slate-500 font-medium">Money-back guarantee</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#008751]">
                  <Truck className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">Nationwide Delivery</h4>
                  <p className="text-[10px] sm:text-xs text-slate-500 font-medium">Fast & reliable shipping</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#008751]">
                  <PhoneCall className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">24/7 Support</h4>
                  <p className="text-[10px] sm:text-xs text-slate-500 font-medium">We are here to help</p>
                </div>
              </div>
            </div>
          </div>
        </section>

      </div>

      {/* WORLD-CLASS MARKETPLACE FOOTER */}
      <MarketplaceFooter />

      {/* ═══════════════════════════════════════════════════════════
          JIJI ETHIOPIA CLASSIFIED AD DETAILS MODAL
          ═══════════════════════════════════════════════════════════ */}
      {selectedJijiProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 space-y-6">
            
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="flex h-7 px-2.5 items-center justify-center rounded-lg bg-emerald-600 text-white text-[10px] font-black tracking-wider uppercase">
                  Classified Ads 🇪🇹
                </span>
                <span className="text-xs font-extrabold text-slate-500">Local Listing Details</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJijiProduct(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Grid */}
            <div className="space-y-4">
              {/* Product Image */}
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-50 border border-slate-150">
                <Image
                  src={selectedJijiProduct.imageUrl}
                  alt={selectedJijiProduct.title}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>

              {/* Title & Price */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold border border-amber-200">
                    {selectedJijiProduct.condition}
                  </span>
                  <span className="text-xs text-slate-500 font-extrabold">
                    📍 {selectedJijiProduct.location}
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 leading-tight">
                  {selectedJijiProduct.title}
                </h3>
                <p className="text-xl font-black text-[#0e622e]">
                  {selectedJijiProduct.price}
                </p>
              </div>

              {/* Description */}
              <div className="space-y-1 bg-slate-50 p-4.5 rounded-2xl border border-slate-200/60">
                <h4 className="text-xs font-extrabold text-slate-700">Listing Description</h4>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">
                  {selectedJijiProduct.description}
                </p>
              </div>

              {/* Seller Contact & Location Metadata (Highly structured & Professional) */}
              <div className="grid grid-cols-2 gap-3.5 pt-1">
                <div className="rounded-2xl bg-slate-50/80 p-3.5 border border-slate-100 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                    <MapPin className="w-4.5 h-4.5" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Item Location</p>
                    <p className="text-xs font-extrabold text-slate-800">{selectedJijiProduct.location || "Addis Ababa"}</p>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50/80 p-3.5 border border-slate-100 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                    <Phone className="w-4.5 h-4.5" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Contact Number</p>
                    <p className="text-xs font-extrabold text-slate-800">{formatPhoneNumber(selectedJijiProduct.contact)}</p>
                  </div>
                </div>
              </div>

              {/* Primary Call & View Full Details Actions */}
              <div className="space-y-2.5 pt-1">
                <div className="flex flex-col sm:flex-row items-center gap-2">
                  <a
                    href={`tel:${selectedJijiProduct.contact}`}
                    className="w-full sm:flex-1 flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-xs font-extrabold text-white shadow-md transition hover:bg-emerald-700"
                  >
                    <PhoneCall className="w-4 h-4 fill-white" />
                    <span>Call ({formatPhoneNumber(selectedJijiProduct.contact)})</span>
                  </a>
                  <Link
                    href={`/marketplace/local/product/${encodeURIComponent(selectedJijiProduct.id)}`}
                    onClick={() => setSelectedJijiProduct(null)}
                    className="w-full sm:flex-1 flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-600 bg-emerald-50/50 py-3 text-xs font-extrabold text-emerald-700 hover:bg-emerald-100/60 transition"
                  >
                    <span>Full Product Details</span>
                    <ArrowRight className="w-4 h-4 text-emerald-600" />
                  </Link>
                </div>

                {/* Safety Alerts */}
                <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/50 flex items-start gap-3">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-[10px] font-black text-amber-800 uppercase tracking-wider">Classifieds Safety Guidelines</p>
                    <ul className="list-disc pl-3.5 text-[9px] text-amber-700 font-bold space-y-1 leading-normal">
                      <li>Never pay in advance or send deposits before inspection.</li>
                      <li>Meet the advertiser in a highly public place (e.g. Bole Medhanialem cafe).</li>
                      <li>Double check the condition of the items before handing over money.</li>
                    </ul>
                  </div>
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* Lead Inquiry Modal */}
      <SmartLeadModal
        isOpen={isLeadModalOpen}
        onClose={() => setIsLeadModalOpen(false)}
        defaultItemRequested={leadProductTitle || "Local B2B Product"}
      />

      {/* Floating Post Ad Button (Jiji style) */}
      <Link
        href="/marketplace/local/post"
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 px-5 py-3 text-xs sm:text-sm font-black text-neutral-950 shadow-xl shadow-amber-500/30 border-2 border-amber-300 hover:scale-105 active:scale-95 transition-all duration-200"
      >
        <Flame className="w-4 h-4 text-neutral-950 fill-neutral-950" />
        <span>Post Free Ad</span>
      </Link>

    </div>
  );
}
