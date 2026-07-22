"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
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
  Star,
  Heart,
  Medal,
  ThumbsUp,
  Tag,
  PhoneCall,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
  Store,
  Users,
  TrendingUp,
  Globe,
  Handshake,
  GraduationCap,
  Ship,
  Coffee,
  MoreHorizontal,
  MapPin,
  PackageCheck,
} from "lucide-react";
import { MobileBottomTabBar } from "@/features/home/components/mobile-bottom-tab-bar";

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
}

interface Brand {
  name: string;
  icon: string;
}

// Data matching CEO's design
const categories = [
  { label: "Agriculture", icon: Sprout, href: "#agriculture" },
  { label: "Food & Beverages", icon: ShoppingCart, href: "#food" },
  { label: "Fashion & Apparel", icon: Shirt, href: "#fashion" },
  { label: "Beauty & Personal Care", icon: Sparkles, href: "#beauty" },
  { label: "Home & Living", icon: Home, href: "#home-living" },
  { label: "Electronics", icon: Tv, href: "#electronics" },
  { label: "Machinery & Equipment", icon: Settings, href: "#machinery" },
  { label: "Cars & Vehicles", icon: Car, href: "#vehicles" },
  { label: "More Categories", icon: Grid, href: "#all-categories" },
];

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
  { icon: Store, label: "Local\nMarketplace", href: "/marketplace/local", color: "#16a34a" },
  { icon: Globe, label: "Africa\nMarketplace", href: "/marketplace/africa", color: "#2563eb" },
  { icon: Globe, label: "Global\nMarketplace", href: "/global", color: "#ea580c" },
  { icon: Handshake, label: "B2B\nTrade", href: "/b2b", color: "#7c3aed" },
  { icon: GraduationCap, label: "TESBINN\nTraining", href: "/tesbinn", color: "#16a34a" },
  { icon: Tv, label: "TradeEx TV\nMedia", href: "/tradex-tv", color: "#ef4444" },
  { icon: Users, label: "Enisra\nJobs", href: "/enisra", color: "#16a34a" },
  { icon: Ship, label: "Import/Export\nDeals", href: "/import-export", color: "#2563eb" },
  { icon: Coffee, label: "BunaTale\nCoffee", href: "/bunatale", color: "#854d0e" },
  { icon: MoreHorizontal, label: "More\nServices", href: "/services", color: "#6b7280" },
];

export default function LocalMarketplacePage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [hoveredProduct, setHoveredProduct] = useState<string | null>(null);

  const totalSlides = 3;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev === totalSlides - 1 ? 0 : prev + 1));
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const toggleWishlist = (id: string) => {
    setWishlist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-[#fafbfc] text-slate-900 pb-6 font-sans">
      
      {/* ══════════════════════════════════════════════ */}
      {/*               MOBILE VIEW (lg:hidden)          */}
      {/* ══════════════════════════════════════════════ */}
      <div className="lg:hidden bg-[#f5f6f8] min-h-screen pb-16">
        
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
                  href="/onboarding/local-ecommerce"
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
              <Link href="/products" className="text-[11px] font-bold text-[#16a34a] hover:underline flex items-center gap-0.5">
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            
            <div className="flex overflow-x-auto gap-3.5 pb-3 scrollbar-none">
              {featuredProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="flex w-[160px] flex-shrink-0 flex-col rounded-2xl bg-white border border-slate-100 shadow-sm overflow-hidden"
                >
                  <div className="relative h-32 w-full bg-white flex items-center justify-center p-2">
                    <Image
                      src={prod.imageUrl}
                      alt={prod.title}
                      fill
                      className="object-contain p-2"
                      unoptimized
                    />
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-0.5">
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{prod.brand}</p>
                      <h3 className="text-[11px] font-bold text-slate-800 line-clamp-1 leading-tight">{prod.title}</h3>
                      {prod.subtitle && (
                        <p className="text-[9px] text-slate-400 font-medium line-clamp-1">{prod.subtitle}</p>
                      )}
                    </div>
                    <div className="mt-2 space-y-1">
                      <p className="text-xs font-extrabold text-[#0e622e]">{prod.price}</p>
                      <div className="flex items-center justify-between text-[9px] text-slate-500">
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
            </div>
          </div>
        </div>



      </div>

      {/* ══════════════════════════════════════════════ */}
      {/*               DESKTOP VIEW (hidden lg:block)   */}
      {/* ══════════════════════════════════════════════ */}
      <div className="hidden lg:block">
        
        {/* DESKTOP IN-MARKETPLACE SUB-NAVIGATION BAR (Match Reference Mockup) */}
        <div className="border-b border-slate-200/80 bg-white sticky top-[64px] z-30 shadow-2xs">
          <div className="mx-auto max-w-[1600px] px-6 lg:px-10 py-2.5 flex items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <Link
                href="#all-categories"
                className="px-4 py-2 rounded-lg bg-[#008751] hover:bg-[#007043] text-white text-xs font-extrabold flex items-center gap-2 shadow-xs transition-all active:scale-95"
              >
                <Grid className="w-4 h-4" />
                <span>All Categories</span>
              </Link>

              <nav className="flex items-center gap-6 text-xs font-extrabold text-slate-700">
                <Link href="#featured-products" className="hover:text-[#008751] transition-colors">Products</Link>
                <Link href="#explore-services" className="hover:text-[#008751] transition-colors">Services</Link>
                <Link href="#local-brands" className="hover:text-[#008751] transition-colors">Companies</Link>
                <Link href="#promo-cards" className="hover:text-[#008751] transition-colors">Deals</Link>
                <Link href="#featured-products" className="hover:text-[#008751] transition-colors">New Arrivals</Link>
                <Link href="#why-buy-local" className="hover:text-[#008751] transition-colors flex items-center gap-1.5 text-[#008751]">
                  <span>Made in Ethiopia</span>
                </Link>
              </nav>
            </div>

            <Link
              href="/onboarding/local-ecommerce"
              className="text-xs font-extrabold text-[#008751] hover:underline"
            >
              Sell on TradeEthiopia
            </Link>
          </div>
        </div>

        {/* 1. HERO SECTION */}
        <section className="relative overflow-hidden border-b border-gray-100 py-16 lg:py-24 min-h-[420px] lg:min-h-[520px] flex items-center bg-[#fafbfc]">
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

          <div className="mx-auto w-full max-w-[1500px] px-4 sm:px-6 lg:px-10 z-10 relative">
            <div className="grid gap-12 lg:grid-cols-2 items-center">
              
              <div className="space-y-8 max-w-xl">
                <div className="space-y-4">
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#0c244b] tracking-tight leading-tight sm:leading-none">
                    Discover. Buy Local.<br />
                    <span className="text-[#0e622e] relative inline-block mt-2">
                      Grow Ethiopia.
                    </span>
                  </h1>
                  <p className="text-sm sm:text-base text-slate-600 max-w-xl">
                    Find quality products and services from verified Ethiopian businesses.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-8 gap-y-4 pt-2">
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

                <div className="flex flex-wrap items-center gap-4">
                  <Link
                    href="#featured-products"
                    className="rounded-xl bg-[#0e622e] px-8 py-3 text-sm font-bold text-white shadow-md hover:bg-[#0a4822] hover:translate-y-[-1px] transition-all"
                  >
                    Shop Products
                  </Link>
                  <Link
                    href="#explore-services"
                    className="rounded-xl border border-slate-200 bg-white px-8 py-3 text-sm font-bold text-[#0e622e] hover:bg-slate-50 hover:translate-y-[-1px] transition-all shadow-sm"
                  >
                    Explore Services
                  </Link>
                </div>

              </div>

              <div className="relative h-[250px] sm:h-[350px] lg:h-[450px] flex items-center justify-start lg:justify-center">
                <button
                  type="button"
                  className="absolute bottom-[10%] left-[8%] lg:left-[5%] z-20 flex items-center gap-2.5 rounded-2xl bg-[#0e622e] px-5 py-3 text-white shadow-lg shadow-emerald-950/20 hover:bg-[#0a4822] hover:scale-[1.02] transition-all duration-300 group"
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

        {/* 2. CATEGORIES SECTION */}
        <section id="all-categories" className="bg-white py-8 sm:py-9 border-b border-slate-100">
          <div className="mx-auto max-w-[1600px] px-3 sm:px-5">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-bold text-[#0c244b]">Shop by Category</h2>
              <Link
                href="/categories"
                className="flex items-center gap-1 text-xs sm:text-sm font-bold text-[#008751] hover:underline"
              >
                View All Categories <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-9 lg:gap-3">
              {categories.map((cat, idx) => (
                <Link
                  key={idx}
                  href={cat.href}
                  className="flex flex-col items-center text-center p-3.5 rounded-2xl border border-slate-100 bg-[#fafbfc]/50 hover:bg-white hover:border-[#008751]/30 hover:shadow-md transition group"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50/70 border border-emerald-100/60 shadow-2xs text-[#008751] group-hover:bg-[#008751] group-hover:text-white transition-all">
                    <cat.icon className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] sm:text-xs font-extrabold text-slate-800 mt-3 group-hover:text-[#008751] transition-colors leading-tight">
                    {cat.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 3. PROMO CARDS SECTION */}
        <section id="promo-cards" className="bg-white py-6 border-b border-slate-100">
          <div className="mx-auto max-w-[1600px] px-3 sm:px-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {promoCards.map((promo, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-4 p-5 rounded-2xl border border-slate-200/80 bg-slate-50/40 hover:bg-white hover:shadow-md hover:border-[#008751]/20 transition duration-300"
                >
                  <div className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl ${promo.iconColor}`}>
                    <promo.icon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-black text-[#0c244b]">{promo.title}</h3>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed">{promo.description}</p>
                    <Link
                      href={promo.href}
                      className="inline-flex items-center text-xs font-extrabold text-[#008751] hover:underline pt-2"
                    >
                      {promo.linkText}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. EXPANDED FEATURED PRODUCTS (12 UNIQUE ITEMS WITH DETAILED INFO) */}
        <section id="featured-products" className="bg-[#fafbfc] py-10 border-b border-slate-200/80">
          <div className="mx-auto max-w-[1600px] px-3 sm:px-5">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-[#0c244b]">Featured Ethiopian Products</h2>
                <p className="text-xs text-slate-500 font-medium">Authentic, verified products sourced directly from local Ethiopian producers</p>
              </div>
              <Link
                href="/products"
                className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[#008751] hover:underline"
              >
                View All <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="relative">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {featuredProducts.map((prod) => {
                  const isWishlisted = wishlist.includes(prod.id);
                  return (
                    <div
                      key={prod.id}
                      className="group relative flex flex-col justify-between rounded-2xl bg-white border border-slate-200/80 p-3 shadow-2xs hover:shadow-xl hover:border-[#008751]/40 transition-all duration-300 overflow-hidden"
                      onMouseEnter={() => setHoveredProduct(prod.id)}
                      onMouseLeave={() => setHoveredProduct(null)}
                    >
                      <button
                        onClick={() => toggleWishlist(prod.id)}
                        className="absolute top-2.5 right-2.5 z-10 p-2 rounded-full bg-white/90 backdrop-blur-sm border border-slate-100 text-slate-400 hover:text-red-500 hover:scale-105 active:scale-95 transition-all shadow-2xs"
                        aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                      >
                        <Heart className={`h-4 w-4 ${isWishlisted ? "fill-red-500 text-red-500" : ""}`} />
                      </button>

                      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-50 mb-2.5 flex items-center justify-center p-2">
                        <Image
                          src={prod.imageUrl}
                          alt={prod.title}
                          fill
                          className="object-contain p-2 transition duration-500 group-hover:scale-105"
                          unoptimized
                        />
                        {hoveredProduct === prod.id && (
                          <div className="absolute inset-0 bg-black/10 flex items-end justify-center p-2.5 animate-fade-in">
                            <button
                              type="button"
                              className="w-full bg-[#008751] text-white py-2 rounded-xl text-xs font-extrabold shadow-md hover:bg-[#007043] transition"
                            >
                              Add to Cart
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

      {/* ── Mobile Bottom Tab Bar ── */}
      <MobileBottomTabBar />

      {/* Bottom padding for mobile tab bar */}
      <div className="h-16 lg:hidden" />

    </div>
  );
}
