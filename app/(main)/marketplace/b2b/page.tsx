"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  CheckCircle2,
  Globe,
  Building2,
  Package,
  Users,
  Sprout,
  Settings,
  FlaskConical,
  Shirt,
  Layers,
  Cpu,
  Building,
  Grid,
  FileText,
  ShieldCheck,
  Truck,
  Headphones,
  Heart,
  ChevronRight,
  Plus,
  MapPin,
  X,
  ArrowRight,
  Handshake,
  Send,
  Filter,
  Check,
  Star,
  Bell,
  ShoppingCart,
  User,
  ExternalLink,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { MobileBottomTabBar } from "@/features/home/components/mobile-bottom-tab-bar";
import { MarketplaceSwitcher } from "@/features/marketplaces/components/marketplace-switcher";

/* ═══════════════════════════════════════════════════════════════
   TYPES & MOCK DATA
   ═══════════════════════════════════════════════════════════════ */

interface B2BProduct {
  id: string;
  title: string;
  subtitle: string;
  country: string;
  price: string;
  moq: string;
  badge: "Hot Deal" | "Top Seller" | "Premium" | "Bulk Supply";
  badgeColor: string;
  image: string;
  category: string;
  supplier: string;
  rating: number;
}

interface TradeLead {
  id: string;
  title: string;
  quantity: string;
  country: string;
  image: string;
  type: "BUYING" | "SELLING";
  postedAt: string;
}

interface Company {
  id: string;
  name: string;
  fullName: string;
  country: string;
  logoText: string;
  verified: boolean;
  color: string;
}

const CATEGORIES = [
  { label: "Agriculture & Food", icon: Sprout, key: "Agriculture", color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400" },
  { label: "Machinery & Equipment", icon: Settings, key: "Machinery", color: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400" },
  { label: "Chemicals & Raw Materials", icon: FlaskConical, key: "Chemicals", color: "bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400" },
  { label: "Textile & Apparel", icon: Shirt, key: "Textile", color: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400" },
  { label: "Metals & Minerals", icon: Layers, key: "Metals", color: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
  { label: "Electronics & Electricals", icon: Cpu, key: "Electronics", color: "bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400" },
  { label: "Construction & Building", icon: Building, key: "Construction", color: "bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400" },
  { label: "More", icon: Grid, key: "All", color: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400" },
];

const FEATURED_PRODUCTS: B2BProduct[] = [
  {
    id: "b2b-1",
    title: "Agricultural Tractor 100HP",
    subtitle: "China",
    country: "China",
    price: "USD 18,500",
    moq: "MOQ: 1 Unit",
    badge: "Hot Deal",
    badgeColor: "bg-emerald-700 text-white",
    image: "/images/tractor-100hp.png",
    category: "Machinery",
    supplier: "Weifang Heavy Industry Co.",
    rating: 4.9,
  },
  {
    id: "b2b-2",
    title: "Solar Panel 550W",
    subtitle: "Monocrystalline | Germany",
    country: "Germany",
    price: "USD 210 / Piece",
    moq: "MOQ: 100 Pieces",
    badge: "Top Seller",
    badgeColor: "bg-emerald-600 text-white",
    image: "/images/solar-water-pump.png",
    category: "Electronics",
    supplier: "SonnenPower GmbH",
    rating: 4.8,
  },
  {
    id: "b2b-3",
    title: "Ethiopian Coffee Beans",
    subtitle: "Grade 1 - Sidamo | Ethiopia",
    country: "Ethiopia",
    price: "USD 2.80 / kg",
    moq: "MOQ: 1,000 kg",
    badge: "Premium",
    badgeColor: "bg-emerald-600 text-white",
    image: "/images/spices-bundle.png",
    category: "Agriculture",
    supplier: "Sidamo Union Export Ltd.",
    rating: 5.0,
  },
  {
    id: "b2b-4",
    title: "Steel Pipes",
    subtitle: "Galvanized | Turkey",
    country: "Turkey",
    price: "USD 950 / Ton",
    moq: "MOQ: 5 Tons",
    badge: "Bulk Supply",
    badgeColor: "bg-emerald-700 text-white",
    image: "/images/rice-milling-machine.png",
    category: "Metals",
    supplier: "Borusan Mannesmann AS",
    rating: 4.7,
  },
  {
    id: "b2b-5",
    title: "Organic Shea Butter Raw",
    subtitle: "Unrefined | Ghana",
    country: "Ghana",
    price: "USD 4.20 / kg",
    moq: "MOQ: 500 kg",
    badge: "Premium",
    badgeColor: "bg-emerald-600 text-white",
    image: "/images/shea-butter.png",
    category: "Chemicals",
    supplier: "Tamale Women Co-op",
    rating: 4.9,
  },
  {
    id: "b2b-6",
    title: "Raw Cashew Nuts in Shell",
    subtitle: "Outturn 48+ | Ivory Coast",
    country: "Ivory Coast",
    price: "USD 1,150 / Ton",
    moq: "MOQ: 20 Tons",
    badge: "Bulk Supply",
    badgeColor: "bg-emerald-700 text-white",
    image: "/images/cashew-nuts.png",
    category: "Agriculture",
    supplier: "Abidjan Agro Commodities",
    rating: 4.8,
  },
];

const TRADE_LEADS: TradeLead[] = [
  {
    id: "lead-1",
    title: "Looking for Maize (Yellow Corn)",
    quantity: "Quantity: 1,000 MT",
    country: "Kenya",
    image: "/images/cashew-nuts.png",
    type: "BUYING",
    postedAt: "2 hours ago",
  },
  {
    id: "lead-2",
    title: "Seeking Construction Machinery",
    quantity: "Quantity: 5 Units",
    country: "Nigeria",
    image: "/images/tractor-100hp.png",
    type: "BUYING",
    postedAt: "5 hours ago",
  },
  {
    id: "lead-3",
    title: "Looking for Organic Honey",
    quantity: "Quantity: 5,000 kg",
    country: "Germany",
    image: "/images/shea-butter.png",
    type: "BUYING",
    postedAt: "1 day ago",
  },
];

const VERIFIED_COMPANIES: Company[] = [
  {
    id: "comp-1",
    name: "Cargill",
    fullName: "Cargill Inc.",
    country: "USA",
    logoText: "Cargill",
    verified: true,
    color: "text-emerald-700 font-extrabold",
  },
  {
    id: "comp-2",
    name: "Olam",
    fullName: "Olam Group",
    country: "Singapore",
    logoText: "Olam",
    verified: true,
    color: "text-green-600 font-bold",
  },
  {
    id: "comp-3",
    name: "Alibaba.com",
    fullName: "Alibaba Group",
    country: "China",
    logoText: "Alibaba.com",
    verified: true,
    color: "text-orange-500 font-bold italic",
  },
  {
    id: "comp-4",
    name: "BASF",
    fullName: "BASF SE",
    country: "Germany",
    logoText: "-BASF",
    verified: true,
    color: "text-blue-900 font-black tracking-widest",
  },
];

/* ═══════════════════════════════════════════════════════════════
   MAIN B2B MARKETPLACE COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function B2BMarketplacePage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});
  const [rfqModalOpen, setRfqModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<B2BProduct | null>(null);
  const [postLeadModalOpen, setPostLeadModalOpen] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  // Form states
  const [rfqSuccess, setRfqSuccess] = useState(false);
  const [leadSuccess, setLeadSuccess] = useState(false);
  const [rfqQuantity, setRfqQuantity] = useState("100");
  const [rfqNotes, setRfqNotes] = useState("");

  const toggleWishlist = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openRfq = (product: B2BProduct) => {
    setSelectedProduct(product);
    setRfqSuccess(false);
    setRfqModalOpen(true);
  };

  const handleRfqSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRfqSuccess(true);
    setTimeout(() => {
      setRfqModalOpen(false);
      setRfqSuccess(false);
    }, 2000);
  };

  const handlePostLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLeadSuccess(true);
    setTimeout(() => {
      setPostLeadModalOpen(false);
      setLeadSuccess(false);
    }, 2000);
  };

  const filteredProducts = FEATURED_PRODUCTS.filter((product) => {
    const matchesCat = selectedCategory === "All" || product.category === selectedCategory;
    const matchesSearch =
      searchQuery === "" ||
      product.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.country.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.supplier.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0b0f17] dark:text-slate-100 pb-20 md:pb-12">
      
      {/* ═══════════════════════════════════════════════════════════
          HEADER BAR
          ═══════════════════════════════════════════════════════════ */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs dark:bg-[#111622]/95 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            
            {/* Logo & Marketplace Switcher Dropdown */}
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f766e] text-white font-black text-lg shadow-sm">
                  <Globe className="h-5 w-5" />
                </div>
                <div className="hidden sm:block">
                  <div className="flex items-center gap-1 leading-none">
                    <span className="text-base font-black tracking-tight text-[#0f294a] dark:text-white">Trade</span>
                    <span className="text-base font-black tracking-tight text-[#0f766e]">Ethiopia</span>
                  </div>
                  <span className="text-[10px] font-medium text-slate-500 block leading-tight">
                    Gateway to Global Digital Trade
                  </span>
                </div>
              </Link>

              {/* B2B Dropdown Switcher */}
              <MarketplaceSwitcher />
            </div>

            {/* Header Right Action Icons */}
            <div className="flex items-center gap-2 sm:gap-4">
              <button
                type="button"
                className="relative flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                aria-label="Notifications"
              >
                <Bell className="h-4.5 w-4.5" />
                <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                  3
                </span>
              </button>

              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                aria-label="Favorites"
              >
                <Heart className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                className="relative flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                aria-label="Cart"
              >
                <ShoppingCart className="h-4.5 w-4.5" />
                <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                  2
                </span>
              </button>

              <Link
                href="/mydashboard/international-b2b"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0d2a4a] text-white hover:bg-[#163a63]"
                aria-label="Profile"
              >
                <User className="h-4.5 w-4.5" />
              </Link>
            </div>
          </div>

          {/* Search Input Bar */}
          <div className="mt-3">
            <div className="relative flex items-center">
              <Search className="absolute left-3.5 h-4.5 w-4.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, companies, HS codes..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-10 pr-12 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-[#0f766e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100 dark:placeholder-slate-500"
              />
              <button
                type="button"
                onClick={() => setFilterModalOpen(true)}
                className="absolute right-2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-800"
                aria-label="Filter"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ═══════════════════════════════════════════════════════════
          MAIN CONTENT AREA
          ═══════════════════════════════════════════════════════════ */}
      <main className="mx-auto max-w-7xl px-4 py-4 sm:px-6 space-y-6">

        {/* ── HERO BANNER: Global B2B Trade ── */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0c244b] via-[#0d2a4a] to-[#081a36] text-white shadow-xl p-6 sm:p-8">
          
          {/* Background Decorative Overlay Graphic */}
          <div className="absolute inset-0 opacity-20 pointer-events-none bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px]" />
          <div className="absolute -right-10 -bottom-10 w-96 h-96 rounded-full bg-[#0f766e]/30 blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              
              <div>
                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                  Global B2B Trade
                </h1>
                <p className="text-base sm:text-xl font-bold text-emerald-400 mt-1">
                  Stronger Business. Bigger Opportunities.
                </p>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
                Connect with verified buyers and suppliers worldwide on Africa&apos;s leading trade platform.
              </p>

              {/* Checkmarks */}
              <div className="space-y-2 text-xs sm:text-sm font-semibold">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                  <span>Verified Trade Partners</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                  <span>Secure Transactions</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                  <span>Global Market Access</span>
                </div>
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById("trade-leads");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-lg shadow-emerald-600/30 hover:bg-emerald-500 transition-all active:scale-95"
                >
                  <Search className="h-4 w-4" />
                  Find Buyers
                </button>

                <button
                  type="button"
                  onClick={() => setPostLeadModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900/60 backdrop-blur-sm px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 transition-all active:scale-95"
                >
                  <Handshake className="h-4 w-4" />
                  Find Suppliers
                </button>
              </div>

              {/* Stats Row */}
              <div className="pt-4 border-t border-slate-700/60 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-white/10 text-emerald-400">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-white">200+</div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wide">Countries</div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-white/10 text-emerald-400">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-white">1M+</div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wide">Verified Companies</div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-white/10 text-emerald-400">
                    <Package className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-white">15M+</div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wide">Products & Services</div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-white/10 text-emerald-400">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-white">5M+</div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wide">Business Connections</div>
                  </div>
                </div>
              </div>

            </div>

            {/* Hero Right Decorative Graphic (Desktop) */}
            <div className="hidden lg:block lg:col-span-5 relative">
              <div className="relative mx-auto w-full max-w-sm aspect-4/3 rounded-2xl overflow-hidden shadow-2xl border border-white/20">
                <Image
                  src="/images/hero-images/global-market-bg.avif"
                  alt="Global B2B Trade Cargo"
                  fill
                  className="object-cover"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 p-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-white">
                  <span className="text-xs font-bold block">Intra-African & Global Cargo Hub</span>
                  <span className="text-[10px] text-emerald-300">Verified Freight & Logistics Network</span>
                </div>
              </div>
            </div>
          </div>

          {/* Carousel Dots */}
          <div className="flex justify-center items-center gap-1.5 mt-4">
            <span className="h-2 w-5 rounded-full bg-emerald-400" />
            <span className="h-2 w-2 rounded-full bg-slate-600" />
            <span className="h-2 w-2 rounded-full bg-slate-600" />
            <span className="h-2 w-2 rounded-full bg-slate-600" />
          </div>
        </section>

        {/* ── TOP B2B CATEGORIES ── */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Top B2B Categories
            </h2>
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 flex items-center gap-1"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Grid / Horizontal Scroll for Category Pills */}
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5 sm:gap-4">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setSelectedCategory(cat.key)}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl transition-all ${
                    isSelected
                      ? "ring-2 ring-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/60 shadow-xs"
                      : "bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500/50"
                  }`}
                >
                  <div className={`h-11 w-11 rounded-full flex items-center justify-center ${cat.color} mb-2 shadow-2xs`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-[11px] font-semibold text-center text-slate-700 dark:text-slate-200 leading-tight line-clamp-2">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ── B2B QUICK SERVICES BAR ── */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">RFQ & Quotes</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Get competitive offers</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Trade Assurance</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Buy with confidence</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
            <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 flex items-center justify-center flex-shrink-0">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Global Logistics</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Reliable shipping</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
            <div className="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400 flex items-center justify-center flex-shrink-0">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">24/7 Support</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">We are here to help</div>
            </div>
          </div>
        </section>

        {/* ── FEATURED B2B PRODUCTS ── */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Featured B2B Products
            </h2>
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 flex items-center gap-1"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Product Cards Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
            {filteredProducts.map((product) => {
              const isFav = !!wishlist[product.id];
              return (
                <div
                  key={product.id}
                  onClick={() => openRfq(product)}
                  className="group relative flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden cursor-pointer hover:shadow-md transition-all"
                >
                  {/* Image Container */}
                  <div className="relative w-full aspect-4/3 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <Image
                      src={product.image}
                      alt={product.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />

                    {/* Badge */}
                    <span className={`absolute bottom-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold ${product.badgeColor}`}>
                      {product.badge}
                    </span>

                    {/* Heart Button */}
                    <button
                      type="button"
                      onClick={(e) => toggleWishlist(product.id, e)}
                      className={`absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs shadow-2xs transition ${
                        isFav ? "text-rose-500 fill-rose-500" : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      <Heart className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Body Content */}
                  <div className="p-3 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-emerald-600 transition-colors">
                        {product.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                        {product.subtitle}
                      </p>
                    </div>

                    <div>
                      <div className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                        {product.price}
                      </div>
                      <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        {product.moq}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── TWO-COLUMN SECTION: Recent Trade Leads & Verified Global Companies ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* LEFT: Recent Trade Leads */}
          <section id="trade-leads" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Recent Trade Leads
              </h2>
              <button
                type="button"
                onClick={() => setPostLeadModalOpen(true)}
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 flex items-center gap-1"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {TRADE_LEADS.map((lead) => (
                <div
                  key={lead.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs hover:border-emerald-500/50 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-12 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden flex-shrink-0">
                      <Image src={lead.image} alt={lead.title} fill className="object-cover" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                        {lead.title}
                      </h4>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{lead.quantity}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {lead.country}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                    {lead.type}
                  </span>
                </div>
              ))}
            </div>

            {/* Post a Trade Lead Button */}
            <button
              type="button"
              onClick={() => setPostLeadModalOpen(true)}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0f52ba] hover:bg-[#0d47a1] text-white font-bold text-xs sm:text-sm shadow-md transition-all active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              Post a Trade Lead
            </button>
          </section>

          {/* RIGHT: Verified Global Companies */}
          <section id="companies" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Verified Global Companies
              </h2>
              <Link
                href="/mydashboard/international-b2b"
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 flex items-center gap-1"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {VERIFIED_COMPANIES.map((company) => (
                <div
                  key={company.id}
                  className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs hover:border-emerald-500/50 transition-all text-center space-y-1.5"
                >
                  <div className={`text-base sm:text-lg ${company.color}`}>
                    {company.logoText}
                  </div>
                  <div className="flex items-center justify-center gap-1">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {company.fullName}
                    </span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-blue-500 flex-shrink-0" />
                  </div>
                  <span className="text-[10px] font-medium text-slate-400">
                    {company.country}
                  </span>
                </div>
              ))}
            </div>

            {/* Join as a Supplier Button */}
            <Link
              href="/onboarding/international-b2b"
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border-2 border-[#0f52ba] text-[#0f52ba] dark:border-blue-400 dark:text-blue-400 font-bold text-xs sm:text-sm hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-all active:scale-[0.99]"
            >
              <Handshake className="h-4 w-4" />
              Join as a Supplier
            </Link>
          </section>

        </div>

        {/* ── BOTTOM BANNER: Grow Your Business Globally ── */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#064e3b] via-[#047857] to-[#065f46] text-white p-6 sm:p-8 shadow-xl">
          <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-white/10 flex items-center justify-center text-emerald-300 flex-shrink-0">
                <Globe className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-lg sm:text-2xl font-extrabold text-white">
                  Grow Your Business Globally
                </h3>
                <p className="text-xs sm:text-sm text-emerald-100 mt-0.5">
                  Join thousands of companies already trading worldwide.
                </p>
              </div>
            </div>

            <Link
              href="/onboarding/international-b2b"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-xs sm:text-sm font-black text-slate-950 shadow-lg hover:bg-amber-300 transition-all active:scale-95 flex-shrink-0"
            >
              Start Trading <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

      </main>

      {/* ═══════════════════════════════════════════════════════════
          MOBILE BOTTOM TAB BAR
          ═══════════════════════════════════════════════════════════ */}
      <MobileBottomTabBar />

      {/* ═══════════════════════════════════════════════════════════
          MODAL: RFQ & QUOTE INQUIRY
          ═══════════════════════════════════════════════════════════ */}
      {rfqModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <button
              type="button"
              onClick={() => setRfqModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>

            {rfqSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  RFQ Submitted Successfully!
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  The verified supplier <span className="font-bold">{selectedProduct.supplier}</span> will respond with a quotation shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRfqSubmit} className="space-y-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                    Request for Quotation
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-1">
                    {selectedProduct.title}
                  </h3>
                  <p className="text-xs text-slate-500">Supplier: {selectedProduct.supplier}</p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Required Quantity
                    </label>
                    <input
                      type="text"
                      value={rfqQuantity}
                      onChange={(e) => setRfqQuantity(e.target.value)}
                      placeholder="e.g. 500 units"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Trade Notes / Specification Requirements
                    </label>
                    <textarea
                      rows={3}
                      value={rfqNotes}
                      onChange={(e) => setRfqNotes(e.target.value)}
                      placeholder="Provide specifications, target price, delivery port..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-all"
                >
                  <Send className="h-4 w-4" />
                  Submit Request for Quote
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════
          MODAL: POST A TRADE LEAD
          ═══════════════════════════════════════════════════════════ */}
      {postLeadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <button
              type="button"
              onClick={() => setPostLeadModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>

            {leadSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Trade Lead Posted!
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Your buying request is now visible to global verified suppliers.
                </p>
              </div>
            ) : (
              <form onSubmit={handlePostLeadSubmit} className="space-y-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                    B2B Buyer Sourcing
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Post a Buying Trade Lead
                  </h3>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Product Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Organic Ethiopian Coffee Beans"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Quantity
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 5,000 MT"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Destination Country
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Germany"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Detailed Sourcing Requirements
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Describe target specs, certification needs, packaging..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0f52ba] hover:bg-[#0d47a1] text-white font-bold text-xs shadow-md transition-all"
                >
                  <Send className="h-4 w-4" />
                  Publish Trade Lead
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════
          MODAL: FILTER DRAWER
          ═══════════════════════════════════════════════════════════ */}
      {filterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Filter B2B Marketplace
              </h3>
              <button
                type="button"
                onClick={() => setFilterModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Category
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="All">All Categories</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat.key} value={cat.key}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Supplier Verification
                </label>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="verified-only" defaultChecked className="rounded border-slate-300" />
                  <label htmlFor="verified-only" className="text-slate-600 dark:text-slate-300">
                    Verified Suppliers Only
                  </label>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFilterModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
