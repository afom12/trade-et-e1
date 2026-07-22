"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  Globe,
  Building2,
  Package,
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
  Send,
  DollarSign,
  TrendingUp,
  UserCheck,
  CheckCircle2,
  ChevronDown,
  X,
  Sparkles,
  MessageSquare,
  FileText,
  Filter,
  Check,
  Bot,
  Zap,
} from "lucide-react";
import { MobileBottomTabBar } from "@/features/home/components/mobile-bottom-tab-bar";

/* ═══════════════════════════════════════════════════════════════
   TYPES & DATA
   ═══════════════════════════════════════════════════════════════ */

interface FeaturedProduct {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  price: string;
  moq: string;
  badge?: string;
  image: string;
  supplier: string;
}

interface VerifiedSupplier {
  id: string;
  name: string;
  category: string;
  country: string;
  rating: number;
  badge: string;
  logoText: string;
  logoBg: string;
  moq: string;
  responseTime: string;
}

interface RFQItem {
  id: string;
  title: string;
  quantity: string;
  country: string;
  timeAgo: string;
  status: "Active" | "Quoted" | "Pending";
}

const FEATURED_PRODUCTS_DATABASE: FeaturedProduct[] = [
  {
    id: "b2b-1",
    title: "Premium Green Coffee Beans (Arabica)",
    subtitle: "Sidama / Yirgacheffe Grade 1",
    category: "Agriculture & Food",
    price: "$2,450 / Ton",
    moq: "MOQ: 1 Ton",
    badge: "Hot Deal",
    image: "/images/spices-bundle.png",
    supplier: "Cargill Ethiopia",
  },
  {
    id: "b2b-2",
    title: "Mono Solar Panel 550W",
    subtitle: "Tier-1 High Efficiency PERC",
    category: "Machinery & Equipment",
    price: "$0.28 / Watt",
    moq: "MOQ: 100 Pieces",
    image: "/images/solar-water-pump.png",
    supplier: "Global Solar Tech",
  },
  {
    id: "b2b-3",
    title: "Agricultural Tractor 4WD 100HP",
    subtitle: "Heavy Duty Diesel with Implements",
    category: "Machinery & Equipment",
    price: "$18,500 / Unit",
    moq: "MOQ: 1 Unit",
    badge: "Top Verified",
    image: "/images/tractor-100hp.png",
    supplier: "Weifang Heavy Industry",
  },
  {
    id: "b2b-4",
    title: "Industrial Commercial Flour Mill",
    subtitle: "High Capacity Grain Grinder 50T/D",
    category: "Machinery & Equipment",
    price: "$5,800 / Unit",
    moq: "MOQ: 1 Unit",
    image: "/images/rice-milling-machine.png",
    supplier: "Henan Food Machinery",
  },
  {
    id: "b2b-5",
    title: "Organic Sesame Seeds (Humera)",
    subtitle: "99.9% Purity White Sesame",
    category: "Agriculture & Food",
    price: "$1,650 / Ton",
    moq: "MOQ: 5 Tons",
    badge: "Organic",
    image: "/images/spices-bundle.png",
    supplier: "Olam Group",
  },
  {
    id: "b2b-6",
    title: "Industrial Grade Polymer Resin",
    subtitle: "HDPE / Polypropylene Granules",
    category: "Chemicals & Materials",
    price: "$1,120 / Ton",
    moq: "MOQ: 2 Tons",
    image: "/images/spices-bundle.png",
    supplier: "BASF SE",
  },
];

const VERIFIED_SUPPLIERS_DATABASE: VerifiedSupplier[] = [
  {
    id: "sup-1",
    name: "Cargill Ethiopia Ltd.",
    category: "Agriculture & Commodities",
    country: "Ethiopia",
    rating: 4.9,
    badge: "Verified Manufacturer",
    logoText: "Cargill",
    logoBg: "bg-emerald-800 text-white",
    moq: "1 Ton",
    responseTime: "< 2 Hours",
  },
  {
    id: "sup-2",
    name: "Olam International Group",
    category: "Agri-Products & Food Ingredients",
    country: "Singapore",
    rating: 4.9,
    badge: "Gold Supplier",
    logoText: "Olam",
    logoBg: "bg-emerald-600 text-white",
    moq: "5 Tons",
    responseTime: "< 1 Hour",
  },
  {
    id: "sup-3",
    name: "BASF SE Chemical Corp.",
    category: "Chemicals & Raw Materials",
    country: "Germany",
    rating: 4.8,
    badge: "Verified Global Supplier",
    logoText: "BASF",
    logoBg: "bg-blue-900 text-white",
    moq: "500 Kg",
    responseTime: "< 3 Hours",
  },
  {
    id: "sup-4",
    name: "Alibaba Global Sourcing",
    category: "Multi-Industry Wholesale",
    country: "China",
    rating: 4.8,
    badge: "Verified Platform",
    logoText: "Alibaba",
    logoBg: "bg-orange-500 text-white",
    moq: "1 Piece",
    responseTime: "< 30 Mins",
  },
];

const INITIAL_RFQS: RFQItem[] = [
  {
    id: "rfq-1",
    title: "Looking for Green Coffee Beans Grade 1",
    quantity: "500 Tons",
    country: "Germany",
    timeAgo: "10 mins ago",
    status: "Active",
  },
  {
    id: "rfq-2",
    title: "Need Heavy Duty Construction Tractors",
    quantity: "10 Units",
    country: "USA",
    timeAgo: "1 hour ago",
    status: "Active",
  },
  {
    id: "rfq-3",
    title: "Bulk Purchase - Humera Sesame Seeds",
    quantity: "200 Tons",
    country: "China",
    timeAgo: "2 hours ago",
    status: "Quoted",
  },
  {
    id: "rfq-4",
    title: "High Efficiency 550W Solar Panels",
    quantity: "1,000 Pcs",
    country: "UK",
    timeAgo: "3 hours ago",
    status: "Active",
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

export default function EnhancedB2BMarketplacePage() {
  // State variables
  const [searchQuery, setSearchQuery] = useState("");
  const [searchType, setSearchType] = useState<"Products" | "Suppliers" | "Companies" | "RFQs">("Products");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [carouselIndex, setCarouselIndex] = useState(0);
  
  // Modals & Interactive States
  const [rfqModalOpen, setRfqModalOpen] = useState(false);
  const [rfqPrepopulate, setRfqPrepopulate] = useState<{ title?: string; quantity?: string }>({});
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<VerifiedSupplier | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiSearching, setAiSearching] = useState(false);
  const [aiStep, setAiStep] = useState(0);
  const [aiResults, setAiResults] = useState<VerifiedSupplier[] | null>(null);
  
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});
  const [rfqList, setRfqList] = useState<RFQItem[]>(INITIAL_RFQS);
  const [rfqSuccess, setRfqSuccess] = useState(false);
  const [supplierMsgSuccess, setSupplierMsgSuccess] = useState(false);
  const [liveStats, setLiveStats] = useState({
    rfqs: 12450,
    products: 8950,
    buyers: 53000,
    online: 1892,
  });

  // Filter products dynamically based on search & category
  const filteredProducts = FEATURED_PRODUCTS_DATABASE.filter((product) => {
    const matchesCategory =
      selectedCategory === "All" || product.category === selectedCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      product.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.supplier.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const toggleWishlist = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openRfqModalWithProduct = (productTitle: string, moqText: string) => {
    setRfqPrepopulate({ title: productTitle, quantity: moqText });
    setRfqModalOpen(true);
  };

  const handleRfqSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const title = formData.get("title") as string;
    const quantity = formData.get("quantity") as string;
    const country = formData.get("country") as string;

    const newRfq: RFQItem = {
      id: `rfq-${Date.now()}`,
      title: title || "Bulk Purchase Order",
      quantity: quantity || "100 Units",
      country: country || "Ethiopia",
      timeAgo: "Just now",
      status: "Active",
    };

    setRfqList((prev) => [newRfq, ...prev]);
    setLiveStats((prev) => ({ ...prev, rfqs: prev.rfqs + 1 }));
    setRfqSuccess(true);

    setTimeout(() => {
      setRfqModalOpen(false);
      setRfqSuccess(false);
      setRfqPrepopulate({});
    }, 2000);
  };

  const handleSupplierContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSupplierMsgSuccess(true);
    setTimeout(() => {
      setSupplierModalOpen(false);
      setSupplierMsgSuccess(false);
      setSelectedSupplier(null);
    }, 2000);
  };

  const runAiMatching = () => {
    if (!aiPrompt.trim()) return;
    setAiSearching(true);
    setAiStep(1);

    setTimeout(() => setAiStep(2), 1200);
    setTimeout(() => setAiStep(3), 2400);
    setTimeout(() => {
      setAiSearching(false);
      setAiResults(VERIFIED_SUPPLIERS_DATABASE.slice(0, 3));
    }, 3200);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans pt-[64px] pb-20 md:pb-12">

      {/* ═══════════════════════════════════════════════════════════
          HERO SECTION: FULL-WIDTH EDGE-TO-EDGE (Interactive Scope & Search)
          ═══════════════════════════════════════════════════════════ */}
      <section className="relative w-full overflow-hidden bg-slate-950 text-white min-h-[460px] flex items-center py-10 px-4 sm:px-6 lg:px-12 border-b border-slate-800 shadow-xl">
        
        {/* Background Graphic & Gradient Overlays */}
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/b2b-hero-banner.png"
            alt="Global B2B Digital Trade Network"
            fill
            className="object-cover opacity-90 object-right lg:object-center"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-transparent z-10" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/30 z-10" />
        </div>

        <div className="mx-auto w-full max-w-7xl relative z-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Column: Tag, Main Headline, Live Search Input & Popular Tags */}
          <div className="lg:col-span-8 space-y-6 max-w-2xl">
            
            {/* Pill Tag */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-teal-500/20 border border-teal-400/40 text-[#2dd4bf] text-[11px] font-extrabold uppercase tracking-wider backdrop-blur-xs">
              <span className="h-2 w-2 rounded-full bg-[#2dd4bf] animate-pulse" />
              GLOBAL B2B TRADE PLATFORM
            </div>

            {/* Headline */}
            <div>
              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
                Trade Globally.<br />
                <span className="text-[#2dd4bf]">Grow Boundlessly.</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 font-medium mt-3 max-w-xl leading-relaxed">
                Connect with verified suppliers, quality products and reliable buyers from 200+ countries.
              </p>
            </div>

            {/* Live Search Bar with Scope Selector */}
            <div className="p-2 rounded-2xl bg-white shadow-2xl border border-slate-200/90 flex items-center gap-2 text-slate-900">
              <div className="flex-1 flex items-center gap-2 px-3">
                <Search className="h-4.5 w-4.5 text-slate-400 flex-shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${searchType.toLowerCase()} by name, spec, or supplier...`}
                  className="w-full py-2 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="text-slate-400 hover:text-slate-600 p-1"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Scope Dropdown */}
              <div className="hidden sm:flex items-center border-l border-slate-200 px-3 text-xs font-bold text-slate-600 gap-1.5 cursor-pointer relative">
                <select
                  value={searchType}
                  onChange={(e) => setSearchType(e.target.value as any)}
                  className="bg-transparent text-xs font-bold text-slate-700 outline-none cursor-pointer pr-4 appearance-none"
                >
                  <option value="Products">Products</option>
                  <option value="Suppliers">Suppliers</option>
                  <option value="Companies">Companies</option>
                  <option value="RFQs">RFQs</option>
                </select>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 pointer-events-none absolute right-2" />
              </div>

              <button
                type="button"
                className="flex h-10 px-5 items-center justify-center rounded-xl bg-[#0d9488] text-white hover:bg-[#0f766e] transition-all shadow-md active:scale-95 flex-shrink-0 text-xs font-bold gap-2"
                aria-label="Search"
              >
                <Search className="h-4 w-4" />
                <span className="hidden sm:inline">Search</span>
              </button>
            </div>

            {/* Popular Searches */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-400">Popular Searches:</span>
              {["Agriculture", "Machinery", "Textile", "Coffee", "Construction"].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSearchQuery(tag)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition border ${
                    searchQuery === tag
                      ? "bg-[#2dd4bf] text-slate-950 font-bold border-[#2dd4bf]"
                      : "bg-white/10 hover:bg-white/20 text-slate-200 backdrop-blur-xs border-white/10"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            {/* Stats Bar */}
            <div className="pt-4 border-t border-white/15 grid grid-cols-3 sm:grid-cols-5 gap-3 text-center sm:text-left">
              <div>
                <div className="flex items-center justify-center sm:justify-start gap-1 text-slate-200">
                  <Globe className="h-3.5 w-3.5 text-[#2dd4bf]" />
                  <span className="text-sm font-extrabold text-white">200+</span>
                </div>
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Countries</div>
              </div>

              <div>
                <div className="flex items-center justify-center sm:justify-start gap-1 text-slate-200">
                  <Building2 className="h-3.5 w-3.5 text-[#2dd4bf]" />
                  <span className="text-sm font-extrabold text-white">2M+</span>
                </div>
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Verified Companies</div>
              </div>

              <div>
                <div className="flex items-center justify-center sm:justify-start gap-1 text-slate-200">
                  <Package className="h-3.5 w-3.5 text-[#2dd4bf]" />
                  <span className="text-sm font-extrabold text-white">20M+</span>
                </div>
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Products</div>
              </div>

              <div>
                <div className="flex items-center justify-center sm:justify-start gap-1 text-slate-200">
                  <DollarSign className="h-3.5 w-3.5 text-[#2dd4bf]" />
                  <span className="text-sm font-extrabold text-white">$10B+</span>
                </div>
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Trade Value</div>
              </div>

              <div>
                <div className="flex items-center justify-center sm:justify-start gap-1 text-slate-200">
                  <TrendingUp className="h-3.5 w-3.5 text-[#2dd4bf]" />
                  <span className="text-sm font-extrabold text-white">98%</span>
                </div>
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Satisfaction</div>
              </div>
            </div>

          </div>

          {/* Right Column: Floating Live Trade Activity Card */}
          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            
            <div className="w-full max-w-xs rounded-2xl bg-white/95 backdrop-blur-md p-5 shadow-2xl border border-white/20 text-slate-900 space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-900">Live Trade Activity</span>
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">New RFQs Today</span>
                  <span className="font-extrabold text-slate-900">{liveStats.rfqs.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Products Catalogued</span>
                  <span className="font-extrabold text-slate-900">{liveStats.products.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Active Global Buyers</span>
                  <span className="font-extrabold text-slate-900">{liveStats.buyers.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Online Traders Now</span>
                  <span className="font-extrabold text-emerald-600">{liveStats.online.toLocaleString()}</span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRfqModalOpen(true)}
                  className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition flex items-center justify-center gap-1.5"
                >
                  <Send className="h-3.5 w-3.5 text-[#2dd4bf]" /> Post Instant RFQ
                </button>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          MAIN CONTENT CONSTRAINED TO MAX-W-7XL
          ═══════════════════════════════════════════════════════════ */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8 mt-8">

        {/* ═══════════════════════════════════════════════════════════
            B2B TRUST & SERVICES RIBBON (6-COLUMN GLASS CARDS)
            ═══════════════════════════════════════════════════════════ */}
        <section id="b2b-services" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3 hover:border-emerald-300 transition">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Trade Assurance</div>
              <div className="text-[10px] text-slate-500">100% payment protection</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3 hover:border-teal-300 transition">
            <div className="h-10 w-10 rounded-xl bg-teal-50 text-[#0d9488] flex items-center justify-center flex-shrink-0">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Verified Suppliers</div>
              <div className="text-[10px] text-slate-500">Strict verification process</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3 hover:border-amber-300 transition">
            <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Secure Payments</div>
              <div className="text-[10px] text-slate-500">Escrow & safe transactions</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3 hover:border-blue-300 transition">
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Global Logistics</div>
              <div className="text-[10px] text-slate-500">Worldwide shipping</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3 hover:border-purple-300 transition">
            <div className="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">24/7 Support</div>
              <div className="text-[10px] text-slate-500">Always here to help</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3 hover:border-cyan-300 transition">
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
            MAIN 4-COLUMN B2B SOURCING GRID SECTION
            ═══════════════════════════════════════════════════════════ */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">

          {/* COLUMN 1: TOP CATEGORIES FILTER (3 Cols on Desktop) */}
          <div id="top-categories" className="lg:col-span-3 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">Top Categories</h3>
                <button
                  type="button"
                  onClick={() => setSelectedCategory("All")}
                  className={`text-xs font-bold ${
                    selectedCategory === "All" ? "text-slate-400" : "text-[#0d9488] hover:underline"
                  }`}
                >
                  Reset filter
                </button>
              </div>

              <div className="space-y-2.5 pt-3">
                {[
                  { name: "Agriculture & Food", count: "1.2M+ Products", icon: Sprout, color: "bg-emerald-50 text-emerald-600" },
                  { name: "Machinery & Equipment", count: "875K+ Products", icon: Settings, color: "bg-blue-50 text-blue-600" },
                  { name: "Chemicals & Materials", count: "650K+ Products", icon: FlaskConical, color: "bg-purple-50 text-purple-600" },
                  { name: "Textile & Apparel", count: "420K+ Products", icon: Shirt, color: "bg-amber-50 text-amber-600" },
                  { name: "Construction & Building", count: "310K+ Products", icon: Building, color: "bg-orange-50 text-orange-600" },
                ].map((cat) => {
                  const IconComponent = cat.icon;
                  const isSelected = selectedCategory === cat.name;
                  return (
                    <div
                      key={cat.name}
                      onClick={() => setSelectedCategory(isSelected ? "All" : cat.name)}
                      className={`flex items-center gap-3 p-2.5 rounded-2xl transition cursor-pointer border ${
                        isSelected
                          ? "bg-teal-50/80 border-teal-300 shadow-2xs"
                          : "bg-white border-transparent hover:bg-slate-50"
                      }`}
                    >
                      <div className={`h-9 w-9 rounded-xl ${cat.color} flex items-center justify-center flex-shrink-0`}>
                        <IconComponent className="h-4.5 w-4.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{cat.name}</div>
                        <div className="text-[10px] text-slate-400 font-medium">{cat.count}</div>
                      </div>
                      {isSelected && <Check className="h-4 w-4 text-[#0d9488] flex-shrink-0" />}
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              className={`w-full py-2.5 rounded-xl font-bold text-xs shadow-md transition-all active:scale-95 ${
                selectedCategory === "All"
                  ? "bg-[#0d9488] hover:bg-[#0f766e] text-white"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700"
              }`}
            >
              {selectedCategory === "All" ? "Explore All Categories" : `Showing: ${selectedCategory}`}
            </button>
          </div>

          {/* COLUMN 2: FEATURED PRODUCTS CAROUSEL & DIRECT LINKS (4 Cols on Desktop) */}
          <div id="featured-products" className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Featured Products</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCarouselIndex((prev) => (prev > 0 ? prev - 1 : 0))}
                  disabled={carouselIndex === 0}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setCarouselIndex((prev) => (prev + 2 < filteredProducts.length ? prev + 1 : prev))}
                  disabled={carouselIndex + 2 >= filteredProducts.length}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <Link href="#featured-products" className="text-xs font-bold text-[#0d9488] hover:underline flex items-center gap-0.5 ml-1">
                  View all <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>

            {/* Grid displaying sliced filtered products */}
            <div className="grid grid-cols-2 gap-3">
              {filteredProducts.slice(carouselIndex, carouselIndex + 4).map((prod) => {
                const isFav = !!wishlist[prod.id];
                return (
                  <div
                    key={prod.id}
                    className="group relative flex flex-col justify-between rounded-2xl bg-white p-3 border border-slate-200/80 shadow-2xs hover:shadow-md transition"
                  >
                    <Link href={`/marketplace/b2b/product/${prod.id}`} className="block">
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
                        <h4 className="text-xs font-bold text-slate-900 line-clamp-1 leading-tight group-hover:text-[#0d9488] transition">
                          {prod.title}
                        </h4>
                        <p className="text-[10px] text-slate-400 font-medium">{prod.subtitle}</p>
                        <div className="text-xs font-extrabold text-slate-900 pt-0.5">{prod.price}</div>
                        <div className="text-[9.5px] font-medium text-slate-500">{prod.moq}</div>
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={() => openRfqModalWithProduct(prod.title, prod.moq)}
                      className="mt-2.5 w-full py-1.5 rounded-lg bg-teal-50 hover:bg-[#0d9488] text-[#0d9488] hover:text-white text-[10.5px] font-bold transition flex items-center justify-center gap-1"
                    >
                      <Send className="h-3 w-3" /> Get Quote
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* COLUMN 3: VERIFIED SUPPLIERS DIRECT INQUIRY (3 Cols on Desktop) */}
          <div id="verified-suppliers" className="lg:col-span-3 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Verified Suppliers</h3>
              <Link href="#verified-suppliers" className="text-xs font-bold text-[#0d9488] hover:underline flex items-center gap-0.5">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="space-y-3.5">
              {VERIFIED_SUPPLIERS_DATABASE.map((sup) => (
                <div
                  key={sup.id}
                  onClick={() => {
                    setSelectedSupplier(sup);
                    setSupplierModalOpen(true);
                  }}
                  className="flex items-center gap-3 p-2 rounded-2xl border border-slate-100 hover:border-teal-300 hover:bg-slate-50 transition cursor-pointer group"
                >
                  <div className={`h-10 w-10 rounded-xl ${sup.logoBg} flex items-center justify-center text-xs font-bold flex-shrink-0 shadow-2xs`}>
                    {sup.logoText}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-bold text-slate-900 truncate group-hover:text-[#0d9488] transition">
                        {sup.name}
                      </span>
                      <CheckCircle2 className="h-3.5 w-3.5 text-blue-500 flex-shrink-0" />
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                      <span>{sup.country}</span>
                      <span>•</span>
                      <span className="text-amber-500 font-bold">⭐ {sup.rating}</span>
                      <span>•</span>
                      <span className="text-emerald-600 font-semibold">{sup.responseTime}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedSupplier(VERIFIED_SUPPLIERS_DATABASE[0]);
                setSupplierModalOpen(true);
              }}
              className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-1.5"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#2dd4bf]" /> Direct Supplier Chat
            </button>
          </div>

          {/* COLUMN 4: LATEST RFQS LIVE FEED (2 Cols on Desktop) */}
          <div id="latest-rfq" className="lg:col-span-2 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">Latest RFQs</h3>
                <button type="button" onClick={() => setRfqModalOpen(true)} className="text-xs font-bold text-[#0d9488] hover:underline flex items-center gap-0.5">
                  View all <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              <div className="space-y-2.5 pt-3">
                {rfqList.slice(0, 4).map((rfq) => (
                  <div
                    key={rfq.id}
                    onClick={() => openRfqModalWithProduct(rfq.title, rfq.quantity)}
                    className="space-y-1 p-2.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-teal-300 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-slate-900 line-clamp-1">{rfq.title}</span>
                      <span className="h-2 w-2 rounded-full bg-emerald-500 flex-shrink-0" />
                    </div>
                    <div className="text-[10px] text-slate-500 flex justify-between">
                      <span className="font-semibold text-slate-700">{rfq.quantity}</span>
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
            BOTTOM 4 FEATURE VALUE PROPOSITION CARDS (3D ILLUSTRATIONS)
            ═══════════════════════════════════════════════════════════ */}
        <section id="resources" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: AI Smart Match */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-50/80 to-indigo-50/80 p-5 border border-blue-200/80 shadow-2xs space-y-3 min-h-[140px] flex flex-col justify-between">
            <div className="space-y-1 max-w-[60%]">
              <h4 className="text-sm font-extrabold text-slate-900">AI Smart Match</h4>
              <p className="text-xs text-slate-600">Find the best suppliers for your business</p>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setAiModalOpen(true)}
                className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5" /> Try AI Match
              </button>
            </div>

            <div className="absolute -bottom-2 -right-2 w-28 h-28 pointer-events-none">
              <Image src="/images/b2b-ai-match.png" alt="AI Smart Match" fill className="object-contain" />
            </div>
          </div>

          {/* Card 2: Trade Assurance */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-50/80 to-teal-50/80 p-5 border border-emerald-200/80 shadow-2xs space-y-3 min-h-[140px] flex flex-col justify-between">
            <div className="space-y-1 max-w-[60%]">
              <h4 className="text-sm font-extrabold text-slate-900">Trade Assurance</h4>
              <p className="text-xs text-slate-600">We protect your payments from order to delivery</p>
            </div>

            <div>
              <Link href="#b2b-services" className="inline-block text-xs font-bold text-[#0d9488] hover:underline">
                Learn More →
              </Link>
            </div>

            <div className="absolute -bottom-2 -right-2 w-28 h-28 pointer-events-none">
              <Image src="/images/b2b-trade-assurance.png" alt="Trade Assurance" fill className="object-contain" />
            </div>
          </div>

          {/* Card 3: Logistics Solutions */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-50/80 to-blue-50/80 p-5 border border-sky-200/80 shadow-2xs space-y-3 min-h-[140px] flex flex-col justify-between">
            <div className="space-y-1 max-w-[60%]">
              <h4 className="text-sm font-extrabold text-slate-900">Logistics Solutions</h4>
              <p className="text-xs text-slate-600">Get competitive shipping rates worldwide</p>
            </div>

            <div>
              <Link href="#b2b-services" className="inline-block text-xs font-bold text-sky-700 hover:underline">
                Explore Now →
              </Link>
            </div>

            <div className="absolute -bottom-2 -right-2 w-28 h-28 pointer-events-none">
              <Image src="/images/b2b-logistics.png" alt="Logistics Solutions" fill className="object-contain" />
            </div>
          </div>

          {/* Card 4: Trade Finance */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-50/80 to-emerald-50/80 p-5 border border-teal-200/80 shadow-2xs space-y-3 min-h-[140px] flex flex-col justify-between">
            <div className="space-y-1 max-w-[60%]">
              <h4 className="text-sm font-extrabold text-slate-900">Trade Finance</h4>
              <p className="text-xs text-slate-600">Get financing for your international trade</p>
            </div>

            <div>
              <Link href="#b2b-services" className="inline-block text-xs font-bold text-[#0d9488] hover:underline">
                Apply Now →
              </Link>
            </div>

            <div className="absolute -bottom-2 -right-2 w-28 h-28 pointer-events-none">
              <Image src="/images/b2b-trade-finance.png" alt="Trade Finance" fill className="object-contain" />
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

      {/* MODAL: POST RFQ (REQUEST FOR QUOTATION) */}
      {rfqModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <button
              type="button"
              onClick={() => {
                setRfqModalOpen(false);
                setRfqPrepopulate({});
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="h-5 w-5" />
            </button>

            {rfqSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-[#0d9488]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  RFQ Published Successfully!
                </h3>
                <p className="text-xs text-slate-500">
                  Verified global manufacturers have been notified and will send quotes directly to your account.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRfqSubmit} className="space-y-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#0d9488]">
                    Global Buying Request
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    Submit RFQ & Get Direct Quotes
                  </h3>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Product / Sourcing Title
                    </label>
                    <input
                      name="title"
                      type="text"
                      defaultValue={rfqPrepopulate.title || ""}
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
                        name="quantity"
                        type="text"
                        defaultValue={rfqPrepopulate.quantity || ""}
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
                        name="country"
                        type="text"
                        placeholder="e.g. Germany"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Specifications & Requirements
                    </label>
                    <textarea
                      name="specs"
                      rows={3}
                      placeholder="Specify quality grade, packaging type, shipment terms (FOB/CIF)..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white font-bold text-xs shadow-md transition-all"
                >
                  <Send className="h-4 w-4" /> Publish Buying RFQ
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL: DIRECT SUPPLIER INQUIRY */}
      {supplierModalOpen && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <button
              type="button"
              onClick={() => {
                setSupplierModalOpen(false);
                setSelectedSupplier(null);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="h-5 w-5" />
            </button>

            {supplierMsgSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-[#0d9488]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Inquiry Sent to {selectedSupplier.name}!
                </h3>
                <p className="text-xs text-slate-500">
                  Their sales team will contact you within {selectedSupplier.responseTime}.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSupplierContactSubmit} className="space-y-4">
                <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                  <div className={`h-10 w-10 rounded-xl ${selectedSupplier.logoBg} flex items-center justify-center text-xs font-bold flex-shrink-0`}>
                    {selectedSupplier.logoText}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{selectedSupplier.name}</h3>
                    <p className="text-[11px] text-slate-500">{selectedSupplier.badge} • 📍 {selectedSupplier.country}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Inquiry Topic / Product Interest
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Price quote for bulk purchase order"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Message to Supplier
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Specify your target quantity, required shipping terms, and company details..."
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition"
                >
                  <MessageSquare className="h-4 w-4 text-[#2dd4bf]" /> Send Direct Message
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL: AI SMART MATCHMAKER */}
      {aiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <button
              type="button"
              onClick={() => {
                setAiModalOpen(false);
                setAiResults(null);
                setAiSearching(false);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center space-y-3">
              <div className="relative h-16 w-16 mx-auto">
                <Image src="/images/b2b-ai-match.png" alt="AI Match" fill className="object-contain" />
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wide text-blue-600">
                  AI Trade Assistant
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  AI Smart Supplier Matchmaker
                </h3>
              </div>

              {!aiResults && !aiSearching && (
                <div className="space-y-3 pt-2">
                  <textarea
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    rows={3}
                    placeholder="Describe what product or raw material you need (e.g. 20,000 meters of industrial grade cotton canvas fabric)..."
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={runAiMatching}
                    disabled={!aiPrompt.trim()}
                    className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2"
                  >
                    <Sparkles className="h-4 w-4" /> Find Matched Suppliers 🤖
                  </button>
                </div>
              )}

              {aiSearching && (
                <div className="py-6 space-y-4">
                  <div className="flex items-center justify-center gap-2 text-xs font-bold text-blue-600">
                    <Zap className="h-4 w-4 animate-bounce" />
                    {aiStep === 1 && "Scanning 2,400+ Verified Global Factories..."}
                    {aiStep === 2 && "Analyzing Export Ratings & Compliance..."}
                    {aiStep === 3 && "Calculating Lowest Duty & Freight Rates..."}
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-blue-600 h-full transition-all duration-700"
                      style={{ width: `${aiStep * 33}%` }}
                    />
                  </div>
                </div>
              )}

              {aiResults && (
                <div className="space-y-3 pt-2 text-left">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>Matched Verified Suppliers</span>
                    <span className="text-emerald-600">3 Verified Matches Found</span>
                  </div>

                  <div className="space-y-2">
                    {aiResults.map((sup, idx) => (
                      <div
                        key={sup.id}
                        className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900">{sup.name}</span>
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-bold">
                              {98 - idx * 2}% Match
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500">📍 {sup.country} • MOQ: {sup.moq}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setAiModalOpen(false);
                            setSelectedSupplier(sup);
                            setSupplierModalOpen(true);
                          }}
                          className="px-3 py-1 rounded-lg bg-[#0d9488] text-white font-bold text-[10px] hover:bg-[#0f766e] transition"
                        >
                          Quote
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setAiResults(null)}
                    className="w-full py-2 text-xs font-bold text-blue-600 hover:underline text-center"
                  >
                    Search Another Product
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
