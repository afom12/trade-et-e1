"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  Globe,
  Building2,
  Package,
  Users,
  ShieldCheck,
  Lock,
  Truck,
  Headphones,
  RotateCcw,
  Sprout,
  Settings,
  FlaskConical,
  Shirt,
  Building,
  Heart,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  Plus,
  X,
  Send,
  MessageSquare,
  Bot,
  DollarSign,
  TrendingUp,
  UserCheck,
  CheckCircle2,
  ChevronDown,
  User,
  ShoppingBag,
  Bell,
  SlidersHorizontal,
} from "lucide-react";
import { MobileBottomTabBar } from "@/features/home/components/mobile-bottom-tab-bar";

/* ═══════════════════════════════════════════════════════════════
   TYPES & DATA
   ═══════════════════════════════════════════════════════════════ */

interface FeaturedProduct {
  id: string;
  title: string;
  subtitle: string;
  price: string;
  moq: string;
  badge?: string;
  image: string;
}

interface VerifiedSupplier {
  id: string;
  name: string;
  country: string;
  rating: number;
  badge: string;
  logoText: string;
  logoBg: string;
}

interface RFQItem {
  id: string;
  title: string;
  quantity: string;
  country: string;
  timeAgo: string;
}

const FEATURED_PRODUCTS: FeaturedProduct[] = [
  {
    id: "fp-1",
    title: "Premium Coffee Beans",
    subtitle: "Ethiopia",
    price: "$2,450 / Ton",
    moq: "MOQ: 1 Ton",
    badge: "Hot",
    image: "/images/spices-bundle.png",
  },
  {
    id: "fp-2",
    title: "Solar Panel 550W",
    subtitle: "High Efficiency",
    price: "$0.28 / Watt",
    moq: "MOQ: 100 Pieces",
    image: "/images/solar-water-pump.png",
  },
  {
    id: "fp-3",
    title: "Tractor 4WD 100HP",
    subtitle: "Agriculture Use",
    price: "$18,500 / Unit",
    moq: "MOQ: 1 Unit",
    badge: "Premium",
    image: "/images/tractor-100hp.png",
  },
  {
    id: "fp-4",
    title: "Industrial Flour Mill",
    subtitle: "High Capacity",
    price: "$5,800 / Unit",
    moq: "MOQ: 1 Unit",
    image: "/images/rice-milling-machine.png",
  },
];

const VERIFIED_SUPPLIERS: VerifiedSupplier[] = [
  {
    id: "sup-1",
    name: "Cargill Ethiopia",
    country: "Ethiopia",
    rating: 4.9,
    badge: "Verified Supplier",
    logoText: "Cargill",
    logoBg: "bg-emerald-800 text-white",
  },
  {
    id: "sup-2",
    name: "Olam Group",
    country: "Singapore",
    rating: 4.9,
    badge: "Gold Supplier",
    logoText: "Olam",
    logoBg: "bg-emerald-600 text-white",
  },
  {
    id: "sup-3",
    name: "BASF SE",
    country: "Germany",
    rating: 4.7,
    badge: "Verified Supplier",
    logoText: "BASF",
    logoBg: "bg-blue-900 text-white",
  },
  {
    id: "sup-4",
    name: "Alibaba.com",
    country: "China",
    rating: 4.8,
    badge: "Verified Supplier",
    logoText: "Alibaba",
    logoBg: "bg-orange-500 text-white",
  },
];

const LATEST_RFQS: RFQItem[] = [
  {
    id: "rfq-1",
    title: "Looking for Coffee Beans",
    quantity: "Quantity: 500 Tons",
    country: "Germany",
    timeAgo: "1h ago",
  },
  {
    id: "rfq-2",
    title: "Need Construction Machinery",
    quantity: "Quantity: 10 Units",
    country: "USA",
    timeAgo: "2h ago",
  },
  {
    id: "rfq-3",
    title: "Bulk Order - Sesame Seeds",
    quantity: "Quantity: 200 Tons",
    country: "China",
    timeAgo: "3h ago",
  },
  {
    id: "rfq-4",
    title: "Looking for Solar Panels",
    quantity: "Quantity: 1000 Pieces",
    country: "UK",
    timeAgo: "4h ago",
  },
];

const BRAND_PARTNERS = [
  "Cargill",
  "Olam",
  "BASF",
  "Nestlé",
  "Unilever",
  "ADM",
  "LouisDreyfus",
  "Syngenta",
  "Wilmar",
  "COFCO",
];

/* ═══════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function NewB2BMarketplacePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchType, setSearchType] = useState("Products");
  const [rfqModalOpen, setRfqModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});
  const [rfqSuccess, setRfqSuccess] = useState(false);

  const toggleWishlist = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleRfqSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRfqSuccess(true);
    setTimeout(() => {
      setRfqModalOpen(false);
      setRfqSuccess(false);
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans pb-20 md:pb-12">
      
      {/* ═══════════════════════════════════════════════════════════
          SECONDARY B2B SUB-HEADER BAR
          ═══════════════════════════════════════════════════════════ */}
      <div className="bg-white border-b border-slate-200/80 sticky top-0 z-40 shadow-2xs">
        <div className="mx-auto max-w-7xl px-4 py-2.5 sm:px-6 flex items-center justify-between gap-4">
          
          {/* Left: All Categories Button & Nav Links */}
          <div className="flex items-center gap-6">
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0d2446] px-4 py-2 text-xs font-bold text-white hover:bg-[#13325c] transition-all shadow-2xs"
            >
              <span className="text-base leading-none">☰</span> All Categories
            </button>

            <nav className="hidden lg:flex items-center gap-5 text-xs font-semibold text-slate-600">
              <Link href="/marketplace/b2b" className="text-[#0d9488] font-bold">Marketplace</Link>
              <Link href="#verified-suppliers" className="hover:text-slate-900 transition">Suppliers</Link>
              <Link href="#featured-products" className="hover:text-slate-900 transition">Products</Link>
              <Link href="#latest-rfq" className="hover:text-slate-900 transition">RFQ</Link>
              <Link href="#b2b-services" className="hover:text-slate-900 transition">Services</Link>
              <Link href="#resources" className="hover:text-slate-900 transition">Resources</Link>
            </nav>
          </div>

          {/* Right: Country / Language & User Auth Utilities */}
          <div className="flex items-center gap-3 text-xs">
            <div className="hidden sm:flex items-center gap-1.5 text-slate-600 font-medium bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
              <span>Ship to</span>
              <span className="text-sm">🇺🇸</span>
              <span className="font-bold text-slate-800">EN</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </div>

            <button type="button" className="p-2 text-slate-600 hover:text-slate-900" aria-label="Messages">
              <MessageSquare className="h-4.5 w-4.5" />
            </button>

            <button type="button" className="p-2 text-slate-600 hover:text-slate-900" aria-label="Favorites">
              <Heart className="h-4.5 w-4.5" />
            </button>

            <Link href="/sign-in" className="font-bold text-slate-700 hover:text-slate-900 px-2">
              Login
            </Link>

            <Link
              href="/sign-up"
              className="inline-flex items-center rounded-xl bg-[#0d9488] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#0f766e] transition-all"
            >
              Register
            </Link>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-8">

        {/* ═══════════════════════════════════════════════════════════
            HERO SECTION: "Trade Globally. Grow Boundlessly."
            ═══════════════════════════════════════════════════════════ */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-slate-50 to-[#e0f2fe] p-6 sm:p-10 border border-slate-200/80 shadow-sm">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Left Column: Heading, Search & Stats */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Badge Tag */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-[#0d9488] text-[11px] font-extrabold uppercase tracking-wider">
                <span className="h-2 w-2 rounded-full bg-[#0d9488] animate-pulse" />
                GLOBAL B2B TRADE PLATFORM
              </div>

              {/* Main Headline */}
              <div>
                <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
                  Trade Globally.<br />
                  <span className="text-[#0d9488]">Grow Boundlessly.</span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 font-medium mt-3 max-w-xl leading-relaxed">
                  Connect with verified suppliers, quality products and reliable buyers from 200+ countries.
                </p>
              </div>

              {/* Floating White Search Bar */}
              <div className="p-2 rounded-2xl bg-white shadow-xl border border-slate-200/90 flex items-center gap-2">
                <div className="flex-1 flex items-center gap-2 px-3">
                  <Search className="h-4.5 w-4.5 text-slate-400 flex-shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products, suppliers, companies..."
                    className="w-full py-2 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none"
                  />
                </div>

                <div className="hidden sm:flex items-center border-l border-slate-200 px-3 text-xs font-bold text-slate-600 gap-1 cursor-pointer">
                  <span>{searchType}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </div>

                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0d9488] text-white hover:bg-[#0f766e] transition-all shadow-md active:scale-95 flex-shrink-0"
                  aria-label="Search"
                >
                  <Search className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Popular Searches */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-slate-500">Popular Searches:</span>
                {["Agriculture", "Machinery", "Textile", "Coffee", "Construction"].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSearchQuery(tag)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-[11px] transition"
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {/* Stats Bar (5 Stats) */}
              <div className="pt-4 border-t border-slate-200/80 grid grid-cols-3 sm:grid-cols-5 gap-3 text-center sm:text-left">
                <div>
                  <div className="flex items-center justify-center sm:justify-start gap-1 text-slate-700">
                    <Globe className="h-3.5 w-3.5 text-[#0d9488]" />
                    <span className="text-sm font-extrabold text-slate-900">200+</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-semibold uppercase">Countries</div>
                </div>

                <div>
                  <div className="flex items-center justify-center sm:justify-start gap-1 text-slate-700">
                    <Building2 className="h-3.5 w-3.5 text-[#0d9488]" />
                    <span className="text-sm font-extrabold text-slate-900">2M+</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-semibold uppercase">Verified Companies</div>
                </div>

                <div>
                  <div className="flex items-center justify-center sm:justify-start gap-1 text-slate-700">
                    <Package className="h-3.5 w-3.5 text-[#0d9488]" />
                    <span className="text-sm font-extrabold text-slate-900">20M+</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-semibold uppercase">Products</div>
                </div>

                <div>
                  <div className="flex items-center justify-center sm:justify-start gap-1 text-slate-700">
                    <DollarSign className="h-3.5 w-3.5 text-[#0d9488]" />
                    <span className="text-sm font-extrabold text-slate-900">$10B+</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-semibold uppercase">Trade Value</div>
                </div>

                <div>
                  <div className="flex items-center justify-center sm:justify-start gap-1 text-slate-700">
                    <TrendingUp className="h-3.5 w-3.5 text-[#0d9488]" />
                    <span className="text-sm font-extrabold text-slate-900">98%</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-semibold uppercase">Satisfaction</div>
                </div>
              </div>

            </div>

            {/* Right Column: B2B Graphic & Live Trade Activity Floating Card */}
            <div className="lg:col-span-5 relative">
              
              {/* Main Illustration Graphic */}
              <div className="relative w-full aspect-4/3 rounded-2xl overflow-hidden shadow-2xl border border-slate-200/80 bg-slate-900">
                <Image
                  src="/images/b2b-hero-banner.png"
                  alt="Global B2B Digital Trade Network"
                  fill
                  className="object-cover"
                  priority
                />
              </div>

              {/* Floating "Live Trade Activity" Card */}
              <div className="absolute -bottom-6 -right-2 sm:-right-4 w-64 rounded-2xl bg-white/95 backdrop-blur-md p-4 shadow-2xl border border-slate-100 text-slate-900 space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-xs font-bold text-slate-900">Live Trade Activity</span>
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">New RFQs</span>
                    <span className="font-extrabold text-slate-900">12,450</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">Products Added</span>
                    <span className="font-extrabold text-slate-900">8,950</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">Active Buyers</span>
                    <span className="font-extrabold text-slate-900">53,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">Online Now</span>
                    <span className="font-extrabold text-emerald-600">1,892</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <Link href="#latest-rfq" className="text-[11px] font-bold text-[#0d9488] hover:underline flex items-center gap-1">
                    View live activity <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>

            </div>

          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════
            B2B TRUST & SERVICES BANNER (6-COLUMN RIBBON)
            ═══════════════════════════════════════════════════════════ */}
        <section id="b2b-services" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Trade Assurance</div>
              <div className="text-[10px] text-slate-500">100% payment protection</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-teal-50 text-[#0d9488] flex items-center justify-center flex-shrink-0">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Verified Suppliers</div>
              <div className="text-[10px] text-slate-500">Strict verification process</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Secure Payments</div>
              <div className="text-[10px] text-slate-500">Escrow & safe transactions</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Global Logistics</div>
              <div className="text-[10px] text-slate-500">Worldwide shipping</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">24/7 Support</div>
              <div className="text-[10px] text-slate-500">Always here to help</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center flex-shrink-0">
              <RotateCcw className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Easy Returns</div>
              <div className="text-[10px] text-slate-500">Hassle-free returns</div>
            </div>
          </div>

        </section>

        {/* ═══════════════════════════════════════════════════════════
            MAIN 4-COLUMN B2B GRID SECTION
            ═══════════════════════════════════════════════════════════ */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">

          {/* COLUMN 1: TOP CATEGORIES (3 Cols on Desktop) */}
          <div className="lg:col-span-3 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">Top Categories</h3>
                <button type="button" className="text-xs font-bold text-[#0d9488] hover:underline">
                  View all
                </button>
              </div>

              <div className="space-y-3 pt-3">
                <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition cursor-pointer">
                  <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Sprout className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Agriculture & Food</div>
                    <div className="text-[10px] text-slate-400 font-medium">1.2M+ Products</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition cursor-pointer">
                  <div className="h-9 w-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Settings className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Machinery & Equipment</div>
                    <div className="text-[10px] text-slate-400 font-medium">875K+ Products</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition cursor-pointer">
                  <div className="h-9 w-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                    <FlaskConical className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Chemicals & Materials</div>
                    <div className="text-[10px] text-slate-400 font-medium">650K+ Products</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition cursor-pointer">
                  <div className="h-9 w-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Shirt className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Textile & Apparel</div>
                    <div className="text-[10px] text-slate-400 font-medium">420K+ Products</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition cursor-pointer">
                  <div className="h-9 w-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
                    <Building className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Construction & Building</div>
                    <div className="text-[10px] text-slate-400 font-medium">310K+ Products</div>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="w-full py-2.5 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white font-bold text-xs shadow-md transition-all active:scale-95"
            >
              Explore All Categories
            </button>
          </div>

          {/* COLUMN 2: FEATURED PRODUCTS (4 Cols on Desktop) */}
          <div id="featured-products" className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Featured Products</h3>
              <div className="flex items-center gap-2">
                <button type="button" className="p-1 text-slate-400 hover:text-slate-700">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button type="button" className="p-1 text-slate-400 hover:text-slate-700">
                  <ChevronRight className="h-4 w-4" />
                </button>
                <Link href="#featured-products" className="text-xs font-bold text-[#0d9488] hover:underline flex items-center gap-0.5 ml-1">
                  View all products <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>

            {/* 4 Product Cards Grid */}
            <div className="grid grid-cols-2 gap-3">
              {FEATURED_PRODUCTS.map((prod) => {
                const isFav = !!wishlist[prod.id];
                return (
                  <div
                    key={prod.id}
                    className="group relative flex flex-col justify-between rounded-2xl bg-white p-2.5 border border-slate-200/80 shadow-2xs hover:shadow-md transition cursor-pointer"
                  >
                    <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-slate-50 mb-2">
                      <Image src={prod.image} alt={prod.title} fill className="object-cover group-hover:scale-105 transition duration-300" />
                      {prod.badge && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#0d9488] text-white text-[9px] font-bold">
                          {prod.badge}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => toggleWishlist(prod.id, e)}
                        className={`absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-white/80 backdrop-blur-xs transition ${
                          isFav ? "text-rose-500 fill-rose-500" : "text-slate-400 hover:text-slate-700"
                        }`}
                      >
                        <Heart className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-slate-900 line-clamp-1 leading-tight">{prod.title}</h4>
                      <p className="text-[10px] text-slate-400 font-medium">{prod.subtitle}</p>
                      <div className="text-xs font-extrabold text-slate-900 pt-1">{prod.price}</div>
                      <div className="text-[9.5px] font-medium text-slate-500">{prod.moq}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* COLUMN 3: VERIFIED SUPPLIERS (2.5 Cols on Desktop) */}
          <div id="verified-suppliers" className="lg:col-span-3 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Verified Suppliers</h3>
              <Link href="#verified-suppliers" className="text-xs font-bold text-[#0d9488] hover:underline flex items-center gap-0.5">
                View all suppliers <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="space-y-3.5">
              {VERIFIED_SUPPLIERS.map((sup) => (
                <div key={sup.id} className="flex items-center gap-3 p-1.5 rounded-xl hover:bg-slate-50 transition cursor-pointer">
                  <div className={`h-9 w-9 rounded-xl ${sup.logoBg} flex items-center justify-center text-xs font-bold flex-shrink-0 shadow-2xs`}>
                    {sup.logoText}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-bold text-slate-900 truncate">{sup.name}</span>
                      <CheckCircle2 className="h-3.5 w-3.5 text-blue-500 flex-shrink-0" />
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                      <span>{sup.country}</span>
                      <span>•</span>
                      <span className="text-amber-500 font-bold">⭐ {sup.rating}</span>
                      <span>•</span>
                      <span className="text-emerald-600 font-semibold">{sup.badge}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* COLUMN 4: LATEST RFQ (2.5 Cols on Desktop) */}
          <div id="latest-rfq" className="lg:col-span-2 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">Latest RFQ</h3>
                <button type="button" onClick={() => setRfqModalOpen(true)} className="text-xs font-bold text-[#0d9488] hover:underline flex items-center gap-0.5">
                  View all RFQs <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              <div className="space-y-3 pt-3">
                {LATEST_RFQS.map((rfq) => (
                  <div key={rfq.id} className="space-y-0.5 p-2 rounded-xl bg-slate-50 border border-slate-100 hover:border-teal-300 transition">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 line-clamp-1">{rfq.title}</span>
                      <span className="h-2 w-2 rounded-full bg-blue-500" />
                    </div>
                    <div className="text-[10px] text-slate-500 flex justify-between">
                      <span>{rfq.quantity}</span>
                      <span>📍 {rfq.country}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setRfqModalOpen(true)}
              className="w-full py-2.5 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white font-bold text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5"
            >
              Post Your RFQ Now 🚀
            </button>
          </div>

        </section>

        {/* ═══════════════════════════════════════════════════════════
            BOTTOM 4 FEATURE VALUE PROPOSITION CARDS (AI, Assurance, Logistics, Finance)
            ═══════════════════════════════════════════════════════════ */}
        <section id="resources" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: AI Smart Match */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-50/80 to-indigo-50/80 p-5 border border-blue-200/80 shadow-2xs space-y-3">
            <div className="space-y-1">
              <h4 className="text-sm font-extrabold text-slate-900">AI Smart Match</h4>
              <p className="text-xs text-slate-600">Find the best suppliers for your business</p>
            </div>

            <button
              type="button"
              onClick={() => setAiModalOpen(true)}
              className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-sm transition"
            >
              Try AI Match
            </button>

            {/* 3D Robot Image */}
            <div className="absolute -bottom-2 -right-2 w-28 h-28 pointer-events-none">
              <Image src="/images/b2b-ai-match.png" alt="AI Smart Match" fill className="object-contain" />
            </div>
          </div>

          {/* Card 2: Trade Assurance */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-50/80 to-teal-50/80 p-5 border border-emerald-200/80 shadow-2xs space-y-3">
            <div className="space-y-1">
              <h4 className="text-sm font-extrabold text-slate-900">Trade Assurance</h4>
              <p className="text-xs text-slate-600">We protect your payments from order to delivery</p>
            </div>

            <Link href="#b2b-services" className="inline-block text-xs font-bold text-[#0d9488] hover:underline">
              Learn More →
            </Link>

            <div className="absolute -bottom-1 -right-1 p-4 text-emerald-400/40 pointer-events-none">
              <ShieldCheck className="h-16 w-16" />
            </div>
          </div>

          {/* Card 3: Logistics Solutions */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-50/80 to-blue-50/80 p-5 border border-sky-200/80 shadow-2xs space-y-3">
            <div className="space-y-1">
              <h4 className="text-sm font-extrabold text-slate-900">Logistics Solutions</h4>
              <p className="text-xs text-slate-600">Get competitive shipping rates worldwide</p>
            </div>

            <Link href="#b2b-services" className="inline-block text-xs font-bold text-sky-700 hover:underline">
              Explore Now →
            </Link>

            <div className="absolute -bottom-1 -right-1 p-4 text-sky-400/40 pointer-events-none">
              <Truck className="h-16 w-16" />
            </div>
          </div>

          {/* Card 4: Trade Finance */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-50/80 to-emerald-50/80 p-5 border border-teal-200/80 shadow-2xs space-y-3">
            <div className="space-y-1">
              <h4 className="text-sm font-extrabold text-slate-900">Trade Finance</h4>
              <p className="text-xs text-slate-600">Get financing for your international trade</p>
            </div>

            <Link href="#b2b-services" className="inline-block text-xs font-bold text-[#0d9488] hover:underline">
              Apply Now →
            </Link>

            <div className="absolute -bottom-1 -right-1 p-4 text-emerald-400/40 pointer-events-none">
              <DollarSign className="h-16 w-16" />
            </div>
          </div>

        </section>

        {/* ═══════════════════════════════════════════════════════════
            FOOTER BRAND LOGOS BAR ("Trusted by businesses worldwide")
            ═══════════════════════════════════════════════════════════ */}
        <section className="pt-4 border-t border-slate-200/80 text-center space-y-3">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
            Trusted by businesses worldwide
          </p>

          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 opacity-70">
            {BRAND_PARTNERS.map((brand) => (
              <span key={brand} className="text-sm sm:text-base font-black text-slate-600 tracking-wider">
                {brand}
              </span>
            ))}
          </div>
        </section>

      </main>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <MobileBottomTabBar />

      {/* ═══════════════════════════════════════════════════════════
          MODAL: POST RFQ
          ═══════════════════════════════════════════════════════════ */}
      {rfqModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <button
              type="button"
              onClick={() => setRfqModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            {rfqSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-[#0d9488]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  RFQ Posted Successfully!
                </h3>
                <p className="text-xs text-slate-500">
                  Verified global suppliers will be notified and submit competitive quotes shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRfqSubmit} className="space-y-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#0d9488]">
                    Post a Buying Request
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    Submit RFQ & Get Direct Quotes
                  </h3>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Product Name / Sourcing Requirement
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ethiopian Arabica Green Coffee Beans"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Quantity
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 500 Tons"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Destination Country
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Germany"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Detailed Specifications & Notes
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Specify packaging, quality certification, delivery timeframe..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white font-bold text-xs shadow-md transition-all"
                >
                  <Send className="h-4 w-4" /> Publish Request for Quotation
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════
          MODAL: AI SMART MATCH
          ═══════════════════════════════════════════════════════════ */}
      {aiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <button
              type="button"
              onClick={() => setAiModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center space-y-3 py-2">
              <div className="relative h-20 w-20 mx-auto">
                <Image src="/images/b2b-ai-match.png" alt="AI Match" fill className="object-contain" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                AI Smart Supplier Matchmaker
              </h3>
              <p className="text-xs text-slate-500">
                Describe your commercial sourcing need below, and our AI will automatically match you with top verified global manufacturers.
              </p>

              <textarea
                rows={3}
                placeholder="e.g. I need 20,000 meters of industrial grade cotton canvas fabric delivered to Djibouti Port..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />

              <button
                type="button"
                onClick={() => {
                  alert("AI Match activated! Matching verified suppliers...");
                  setAiModalOpen(false);
                }}
                className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-xs shadow-md hover:bg-blue-500 transition"
              >
                Find AI Matches Now 🤖
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
