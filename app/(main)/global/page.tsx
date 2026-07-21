"use client";

import React, { useEffect, useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Globe,
  ShieldCheck,
  Lock,
  Handshake,
  Truck,
  PhoneCall,
  Building2,
  Users,
  Package,
  Star,
  Heart,
  ArrowRight,
  LayoutGrid,
  Briefcase,
  Tag,
  FileText,
  Ship,
  MoreHorizontal,
  Plane,
  Sparkles,
  Mail,
  Send,
  CheckCircle2,
  MessageSquare,
  CreditCard,
  ExternalLink,
  Zap,
  Menu,
  Bell,
  Search,
  ChevronDown,
  ShoppingBag,
  ChevronRight,
  Headphones,
  Target,
  Settings,
  User,
  Store,
} from "lucide-react";
import { MobileBottomTabBar } from "@/features/home/components/mobile-bottom-tab-bar";
import { PartnersRow } from "@/features/home/components/partners-row";
import { MarketplaceSwitcher } from "@/features/marketplaces/components/marketplace-switcher";
import { GLOBAL_TOP_CATEGORIES, globalCategoryHref } from "@/features/marketplaces/data/global-categories";
import {
  AfricaIcon,
  AsiaIcon,
  EuropeIcon,
  NorthAmericaIcon,
  SouthAmericaIcon,
  OceaniaIcon,
  MiddleEastIcon,
} from "@/features/marketplaces/components/region-icons";
import {
  type AEProduct,
  type AEResponse,
  sortByDiscountDesc,
  readCatalogCache,
  writeCatalogCache,
} from "@/features/marketplaces/lib/ae-catalog";
import { getAliExpressProductUrl } from "@/lib/ae-mock-catalog";

/* ─── Quick-access grid (mirrors the header's in-marketplace nav) ─── */
const quickLinks = [
  { label: "All Categories", href: "/global/products", icon: LayoutGrid },
  { label: "Products", href: "/global/products", icon: Package },
  { label: "Services", href: "/global/products", icon: Briefcase },
  { label: "Companies", href: "/global#verified-companies", icon: Building2 },
  { label: "Deals", href: "/global#global-deals", icon: Tag },
  { label: "Trade Leads", href: "/global/products", icon: FileText },
  { label: "B2B Trade", href: "/b2b", icon: Handshake },
  { label: "Import/Export", href: "/import-export", icon: Ship },
  { label: "Countries", href: "/global#shop-by-region", icon: Globe },
  { label: "More", href: "/global/products", icon: MoreHorizontal },
];

/* ─── Shop by Region — colors + AVIF images ─── */
const regions = [
  { label: "Africa", icon: AfricaIcon, image: "/images/regions/africa.avif", color: "text-[#008751]" },
  { label: "Asia", icon: AsiaIcon, image: "/images/regions/asia.avif", color: "text-[#0a369d]" },
  { label: "Europe", icon: EuropeIcon, image: "/images/regions/europe.avif", color: "text-[#7026b9]" },
  { label: "North America", icon: NorthAmericaIcon, image: "/images/regions/north america.avif", color: "text-[#00838f]" },
  { label: "South America", icon: SouthAmericaIcon, image: "/images/regions/south america.avif", color: "text-[#e67e22]" },
  { label: "Oceania", icon: OceaniaIcon, image: "/images/regions/ocenia.avif", color: "text-[#0d47a1]" },
  { label: "Middle East", icon: MiddleEastIcon, image: "/images/regions/middle east.avif", color: "text-[#b71c1c]" },
  { label: "All Countries", icon: Globe, image: "/images/regions/all-countries.svg", color: "text-[#1565c0]" },
] as const;

const verifiedCompanies = [
  { name: "Siemens", country: "Germany", logo: "https://logo.clearbit.com/siemens.com", backupLogo: "/Partners/p1.png" },
  { name: "Samsung", country: "South Korea", logo: "https://logo.clearbit.com/samsung.com", backupLogo: "/Partners/p2.png" },
  { name: "Cargill", country: "USA", logo: "https://logo.clearbit.com/cargill.com", backupLogo: "/Partners/p3.png" },
  { name: "BASF", country: "Germany", logo: "https://logo.clearbit.com/basf.com", backupLogo: "/Partners/p4.png" },
  { name: "Alibaba.com", country: "China", logo: "https://logo.clearbit.com/alibaba.com", backupLogo: "/Partners/p5.png" },
  { name: "ArcelorMittal", country: "Luxembourg", logo: "https://logo.clearbit.com/arcelormittal.com", backupLogo: "/Partners/p6.png" },
  { name: "Nestlé", country: "Switzerland", logo: "https://logo.clearbit.com/nestle.com", backupLogo: "/Partners/p7.png" },
  { name: "Unilever", country: "UK", logo: "https://logo.clearbit.com/unilever.com", backupLogo: "/Partners/p8.png" },
];

const trustPoints = [
  { icon: Users, title: "Verified Partners", desc: "Trusted & verified global businesses" },
  { icon: Lock, title: "Secure Payments", desc: "100% secure & encrypted payments" },
  { icon: Handshake, title: "Trade Assurance", desc: "Protection for buyers and sellers" },
  { icon: Truck, title: "Global Logistics", desc: "Reliable shipping worldwide" },
  { icon: PhoneCall, title: "24/7 Support", desc: "We're here to help you grow globally" },
];

const stats = [
  { icon: Globe, value: "200+", label: "Countries" },
  { icon: Building2, value: "1M+", label: "Verified Companies" },
  { icon: Package, value: "15M+", label: "Products & Services" },
  { icon: Users, value: "5M+", label: "Active Buyers" },
];

const CACHE_KEY = "landing-topsellers";

function ProductCardSkeleton() {
  return (
    <div className="flex w-[150px] lg:w-full flex-shrink-0 flex-col rounded-2xl border border-slate-100 bg-white overflow-hidden animate-pulse">
      <div className="h-32 lg:h-36 w-full bg-slate-100" />
      <div className="p-3 space-y-2">
        <div className="h-3 w-3/4 bg-slate-100 rounded" />
        <div className="h-3 w-1/2 bg-slate-100 rounded" />
      </div>
    </div>
  );
}

export default function GlobalMarketplaceLandingPage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [feed, setFeed] = useState<AEProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  const totalSlides = 4;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev === totalSlides - 1 ? 0 : prev + 1));
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const toggleWishlist = (id: string) => {
    setWishlist((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  useEffect(() => {
    const cached = readCatalogCache(CACHE_KEY);
    if (cached) {
      setFeed(cached.products);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function loadFeed() {
      try {
        const res = await fetch("/api/ae/products?feed_name=DS_Global_topsellers&page_no=1&pageSize=40");
        if (!res.ok) throw new Error("Feed fetch failed");
        const data: AEResponse = await res.json();
        const rawList = data?.aliexpress_ds_recommend_feed_get_response?.result?.products?.traffic_product_d_t_o || [];
        const total = data?.aliexpress_ds_recommend_feed_get_response?.result?.total_record_count || rawList.length;
        writeCatalogCache(CACHE_KEY, rawList, total);
        if (isMounted) {
          setFeed(rawList);
        }
      } catch (err) {
        console.warn("[GlobalLandingPage] AE feed fetch failed, using fallback:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadFeed();
    return () => {
      isMounted = false;
    };
  }, []);

  // 100% NON-DUPLICATED PRODUCT SLICES FOR THE LANDING PAGE
  const featuredProducts = useMemo(() => feed.slice(0, 4), [feed]);
  const dealProducts = useMemo(() => sortByDiscountDesc(feed.slice(4, 7)), [feed]);
  const trendingProducts = useMemo(() => feed.slice(7, 25), [feed]); // 18 100% unique items starting from index 7!

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterEmail) {
      setNewsletterSubscribed(true);
      setNewsletterEmail("");
      setTimeout(() => setNewsletterSubscribed(false), 5000);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafbfc] font-sans antialiased text-slate-900">
      
      {/* ============================================================== */}
      {/* MOBILE VIEWPORT (xs..md) - EXACT MATCH FOR USER'S REFERENCE MOCKUP */}
      {/* ============================================================== */}
      <div className="lg:hidden bg-[#f4f6f8] min-h-screen pb-20">
        
        {/* 1. MOBILE SEARCH & CATEGORY SELECTOR BAR (Clean, below layout Navigation) */}
        <div className="bg-white px-3 py-2.5 border-b border-slate-200/80 sticky top-[62px] z-30 shadow-2xs">
          <div className="flex items-center gap-2">
            <MarketplaceSwitcher />

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const inputEl = e.currentTarget.querySelector("input");
                if (inputEl && inputEl.value.trim()) {
                  window.location.href = `/global/products?q=${encodeURIComponent(inputEl.value.trim())}`;
                }
              }}
              className="relative flex-1 flex items-center"
            >
              <input
                type="text"
                placeholder="Search products, companies..."
                className="w-full h-9 pl-3 pr-9 rounded-xl border border-slate-200 bg-white text-xs placeholder-slate-400 focus:outline-none focus:border-[#15803d]"
              />
              <button
                type="submit"
                className="absolute right-0 top-0 h-9 w-9 bg-[#0c244b] text-white rounded-r-xl flex items-center justify-center hover:bg-[#081935] active:scale-95 transition-all"
                aria-label="Search"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        <main className="p-3 space-y-4">
          
          {/* 3. MOBILE HERO BANNER (Matches Reference Mockup Image 2) */}
          <div className="relative rounded-2xl overflow-hidden bg-[#051329] text-white p-5 shadow-lg border border-slate-800/80 min-h-[195px]">
            <div className="absolute inset-0 z-0">
              <Image
                src="/images/hero-images/global-market-bg.avif"
                alt="Global Trade"
                fill
                priority
                className="object-cover opacity-95 object-right sm:object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#051329] via-[#051329]/70 to-transparent z-10" />
            </div>

            <div className="relative z-20 space-y-2.5 max-w-[64%]">
              <div className="space-y-0.5">
                <h2 className="text-lg sm:text-xl font-extrabold leading-tight tracking-tight text-white">
                  One World.<br />
                  Unlimited Trade.
                </h2>
                <p className="text-xs sm:text-sm font-bold text-[#16a34a] leading-tight">
                  Global Opportunities.<br />
                  Real Connections.
                </p>
              </div>

              <p className="text-[9.5px] sm:text-[10.5px] text-slate-300 leading-relaxed font-medium">
                Connect with verified buyers, suppliers and businesses from 200+ countries.
              </p>

              <div className="flex items-center gap-2 pt-1">
                <Link
                  href="/global/products"
                  className="px-3.5 py-1.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-[11px] font-bold whitespace-nowrap shadow-md active:scale-95 transition-all"
                >
                  Explore Products
                </Link>
                <Link
                  href="/sign-up"
                  className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/35 text-white text-[11px] font-bold whitespace-nowrap backdrop-blur-xs active:scale-95 transition-all"
                >
                  Join as Seller
                </Link>
              </div>
            </div>

            {/* Carousel Pagination Indicator Dots (Centered at bottom) */}
            <div className="relative z-20 flex items-center justify-center gap-1.5 pt-3.5">
              <span className="w-5 h-1.5 rounded-full bg-[#2563eb]" />
              <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
              <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
            </div>
          </div>

          {/* 4. MOBILE 10 QUICK-ACCESS ACTION GRID (2 ROWS x 5 COLS) */}
          <div className="grid grid-cols-5 gap-2">
            {/* Row 1 */}
            <Link href="/global/products" className="flex flex-col items-center justify-center p-2 rounded-2xl bg-white border border-slate-100 shadow-2xs hover:border-[#1565c0] transition-all">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1565c0] flex items-center justify-center mb-1">
                <LayoutGrid className="w-4 h-4" />
              </div>
              <span className="text-[9.5px] font-extrabold text-slate-800 leading-none text-center">All Categories</span>
            </Link>

            <Link href="/global/products" className="flex flex-col items-center justify-center p-2 rounded-2xl bg-white border border-slate-100 shadow-2xs hover:border-[#1565c0] transition-all">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1565c0] flex items-center justify-center mb-1">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span className="text-[9.5px] font-extrabold text-slate-800 leading-none text-center">Products</span>
            </Link>

            <Link href="/global/products" className="flex flex-col items-center justify-center p-2 rounded-2xl bg-white border border-slate-100 shadow-2xs hover:border-[#1565c0] transition-all">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1565c0] flex items-center justify-center mb-1">
                <Settings className="w-4 h-4" />
              </div>
              <span className="text-[9.5px] font-extrabold text-slate-800 leading-none text-center">Services</span>
            </Link>

            <Link href="#verified-companies" className="flex flex-col items-center justify-center p-2 rounded-2xl bg-white border border-slate-100 shadow-2xs hover:border-[#1565c0] transition-all">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1565c0] flex items-center justify-center mb-1">
                <Building2 className="w-4 h-4" />
              </div>
              <span className="text-[9.5px] font-extrabold text-slate-800 leading-none text-center">Companies</span>
            </Link>

            <Link href="/global/products?deals=1" className="flex flex-col items-center justify-center p-2 rounded-2xl bg-white border border-slate-100 shadow-2xs hover:border-[#15803d] transition-all">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#15803d] flex items-center justify-center mb-1">
                <Tag className="w-4 h-4" />
              </div>
              <span className="text-[9.5px] font-extrabold text-slate-800 leading-none text-center">Deals</span>
            </Link>

            {/* Row 2 */}
            <Link href="/global/products" className="flex flex-col items-center justify-center p-2 rounded-2xl bg-white border border-slate-100 shadow-2xs hover:border-[#1565c0] transition-all">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1565c0] flex items-center justify-center mb-1">
                <Target className="w-4 h-4" />
              </div>
              <span className="text-[9.5px] font-extrabold text-slate-800 leading-none text-center">Trade Leads</span>
            </Link>

            <Link href="/b2b" className="flex flex-col items-center justify-center p-2 rounded-2xl bg-white border border-slate-100 shadow-2xs hover:border-[#1565c0] transition-all">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1565c0] flex items-center justify-center mb-1">
                <Handshake className="w-4 h-4" />
              </div>
              <span className="text-[9.5px] font-extrabold text-slate-800 leading-none text-center">B2B Trade</span>
            </Link>

            <Link href="/import-export" className="flex flex-col items-center justify-center p-2 rounded-2xl bg-white border border-slate-100 shadow-2xs hover:border-[#1565c0] transition-all">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1565c0] flex items-center justify-center mb-1">
                <Ship className="w-4 h-4" />
              </div>
              <span className="text-[9.5px] font-extrabold text-slate-800 leading-none text-center">Import/Export</span>
            </Link>

            <Link href="#shop-by-region" className="flex flex-col items-center justify-center p-2 rounded-2xl bg-white border border-slate-100 shadow-2xs hover:border-[#1565c0] transition-all">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1565c0] flex items-center justify-center mb-1">
                <Globe className="w-4 h-4" />
              </div>
              <span className="text-[9.5px] font-extrabold text-slate-800 leading-none text-center">Countries</span>
            </Link>

            <Link href="/global/products" className="flex flex-col items-center justify-center p-2 rounded-2xl bg-white border border-slate-100 shadow-2xs hover:border-[#1565c0] transition-all">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1565c0] flex items-center justify-center mb-1">
                <MoreHorizontal className="w-4 h-4" />
              </div>
              <span className="text-[9.5px] font-extrabold text-slate-800 leading-none text-center">More</span>
            </Link>
          </div>

          {/* 5. SHOP BY REGION SECTION */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-[#0c244b] tracking-tight">Shop by Region</h3>
              <Link href="/global/products" className="text-[11px] font-extrabold text-[#1565c0] flex items-center gap-0.5 hover:underline">
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="flex overflow-x-auto gap-2.5 scrollbar-none pb-1">
              {regions.map((r) => (
                <Link
                  key={r.label}
                  href={`/global/products?region=${encodeURIComponent(r.label)}`}
                  className="w-20 shrink-0 bg-white border border-slate-100 rounded-2xl p-2 flex flex-col items-center justify-center gap-1.5 shadow-2xs hover:border-[#15803d] transition-all group"
                >
                  {r.label === "All Countries" ? (
                    <div className="w-10 h-10 rounded-full bg-blue-50 text-[#1565c0] flex items-center justify-center">
                      <Globe className="w-5 h-5" />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-slate-50 p-1 flex items-center justify-center overflow-hidden border">
                      <Image
                        src={r.image}
                        alt={r.label}
                        width={32}
                        height={32}
                        className="object-contain rounded-full group-hover:scale-110 transition-transform"
                      />
                    </div>
                  )}
                  <span className="text-[9.5px] font-extrabold text-slate-800 text-center leading-none truncate w-full">
                    {r.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* 6. FEATURED PRODUCTS HORIZONTAL SCROLL CAROUSEL */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-[#0c244b] tracking-tight">Featured Products</h3>
              <Link href="/global/products" className="text-[11px] font-extrabold text-[#1565c0] flex items-center gap-0.5 hover:underline">
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="relative">
              <div className="flex overflow-x-auto gap-3 scrollbar-none pb-2">
                {featuredProducts.map((p) => {
                  const isWishlisted = wishlist.includes(String(p.product_id));
                  return (
                    <div
                      key={p.product_id}
                      className="w-36 shrink-0 bg-white border border-slate-200/80 rounded-2xl p-2.5 flex flex-col justify-between shadow-2xs hover:border-emerald-500/40 transition-all relative"
                    >
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          toggleWishlist(String(p.product_id));
                        }}
                        className="absolute top-3 right-3 z-10 p-1 rounded-full bg-white/90 shadow-2xs text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <Heart className={`w-3.5 h-3.5 ${isWishlisted ? "fill-red-500 text-red-500" : ""}`} />
                      </button>

                      <Link href={`/global/product/${p.product_id}`} className="space-y-2">
                        <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-50">
                          <Image src={p.product_main_image_url} alt={p.product_title} fill className="object-cover" unoptimized />
                        </div>
                        <div>
                          <h4 className="text-[11px] font-extrabold text-slate-800 line-clamp-1 leading-tight">{p.product_title}</h4>
                          <p className="text-[9.5px] text-slate-400 font-medium truncate">High Quality Wholesale</p>
                          <p className="text-xs font-black text-slate-900 mt-1">USD {p.target_sale_price}</p>
                          <div className="flex items-center gap-1 text-[9.5px] text-slate-500 mt-0.5">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            <span className="font-bold text-amber-600">{p.evaluate_rate || '4.7'}</span>
                            <span>({p.lastest_volume || '128'})</span>
                          </div>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>

              {/* Floating Right Pagination Arrow Button */}
              <button
                type="button"
                className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 w-8 h-8 rounded-full bg-white shadow-md border border-slate-200 text-slate-700 flex items-center justify-center z-10"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 7. GROW YOUR BUSINESS GLOBALLY BANNER */}
          <div className="rounded-2xl bg-emerald-50/90 border border-emerald-200/80 p-4 flex items-center justify-between gap-3 shadow-2xs">
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-1.5">
                <div className="w-6 h-6 rounded-full bg-[#15803d] text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-black text-slate-900 leading-tight">Grow Your Business Globally</h4>
              </div>
              <p className="text-[10px] text-slate-600 font-medium leading-relaxed">
                Reach millions of buyers and expand your business beyond borders.
              </p>
              <Link
                href="/sign-up"
                className="inline-block px-4 py-1.5 rounded-full bg-[#15803d] text-white text-[10px] font-extrabold shadow-xs active:scale-95 transition-all mt-1"
              >
                Join TradeEthiopia
              </Link>
            </div>

            <div className="w-16 h-16 shrink-0 relative flex items-center justify-center">
              <Globe className="w-14 h-14 text-emerald-200/80" />
              <Plane className="w-6 h-6 text-[#15803d] absolute" />
            </div>
          </div>

          {/* 8. TRUST BADGES BAR */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3 grid grid-cols-2 gap-2 shadow-2xs text-[10px]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#15803d] shrink-0" />
              <span className="font-bold text-slate-800">100% Secure Payments</span>
            </div>
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#15803d] shrink-0" />
              <span className="font-bold text-slate-800">Verified Companies</span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#15803d] shrink-0" />
              <span className="font-bold text-slate-800">Global Logistics Support</span>
            </div>
            <div className="flex items-center gap-2">
              <Headphones className="w-4 h-4 text-[#15803d] shrink-0" />
              <span className="font-bold text-slate-800">24/7 Customer Support</span>
            </div>
          </div>

        </main>
      </div>

      {/* ============================================================== */}
      {/* DESKTOP VIEWPORT (lg+) */}
      {/* ============================================================== */}
      <div className="hidden lg:block">
        
        {/* 1. HERO SECTION WITH TRANSLUCENT TOP CATEGORIES CARD */}
        <section className="relative overflow-hidden min-h-[460px] flex items-center bg-slate-950">
          <div className="absolute inset-0 z-0 select-none pointer-events-none">
            <Image
              src="/images/hero-images/global-market-bg.avif"
              alt="Global Marketplace World Trade Background"
              fill
              priority
              className="object-cover object-right lg:object-center opacity-95"
            />
            {/* Smooth gradient fade-out to the right exposing glowing Earth graphics */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#03140e] via-[#03140e]/60 to-transparent" />
          </div>

          <div className="mx-auto w-full max-w-[1600px] px-6 lg:px-10 py-16 relative z-10">
            <div className="grid grid-cols-12 gap-8 items-center">
              
              {/* Left Content */}
              <div className="col-span-12 lg:col-span-9 space-y-6 text-white">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-extrabold border border-emerald-500/30">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
                  Global B2B Trade & Direct Wholesale Sourcing
                </div>

                <h1 className="text-4xl xl:text-5xl font-black leading-tight tracking-tight">
                  One World. Unlimited Trade<br />
                  <span className="text-emerald-400">Global Opportunities. Real Connections.</span>
                </h1>
                <p className="text-sm text-slate-200 max-w-xl leading-relaxed font-normal">
                  Connect with verified buyers, direct manufacturers and international businesses from 200+ countries in one trusted digital trade portal.
                </p>
                <div className="flex items-center gap-4 pt-1">
                  <Link
                    href="/global/products"
                    className="rounded-full bg-[#15803d] px-8 py-3.5 text-xs font-extrabold text-white shadow-xl shadow-emerald-950/40 hover:bg-[#0e622e] transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
                  >
                    <Package className="w-4 h-4" />
                    Explore Catalog
                  </Link>
                  <Link
                    href="/sign-up"
                    className="rounded-full border border-white/30 bg-white/10 backdrop-blur-md px-8 py-3.5 text-xs font-extrabold text-white hover:bg-white/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
                  >
                    <Building2 className="w-4 h-4 text-emerald-400" />
                    Join as Seller
                  </Link>
                </div>
                
                {/* Stats */}
                <div className="flex flex-wrap items-center gap-8 pt-4 border-t border-white/10 max-w-2xl">
                  {stats.map((s) => (
                    <div key={s.label} className="flex items-center gap-2.5">
                      <s.icon className="h-5 w-5 text-emerald-400" />
                      <div>
                        <p className="text-lg font-black leading-none">{s.value}</p>
                        <p className="text-[11px] text-slate-300 font-medium mt-0.5">{s.label}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Side - Sleek Semi-Transparent Glassmorphic Top Global Categories Card */}
              <div className="col-span-12 lg:col-span-3 flex justify-end">
                <div className="w-full max-w-[270px] rounded-xl bg-white/10 dark:bg-slate-900/40 backdrop-blur-md shadow-2xl p-4 space-y-2.5 border border-white/20 dark:border-slate-700/50 text-white">
                  <div className="flex items-center justify-between pb-2 border-b border-white/15">
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">
                      Top Global Categories
                    </h3>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  </div>

                  <ul className="space-y-0.5">
                    {GLOBAL_TOP_CATEGORIES.map((cat) => (
                      <li key={cat.label}>
                        <Link
                          href={globalCategoryHref(cat.searchTerm)}
                          className="flex items-center justify-between py-1.5 px-2 rounded-lg text-xs font-bold text-slate-100 hover:text-emerald-300 hover:bg-white/15 transition-all duration-200 group"
                        >
                          <div className="flex items-center gap-2.5">
                            <cat.icon className="h-4 w-4 text-emerald-400 flex-shrink-0 group-hover:scale-110 transition-transform" />
                            <span className="group-hover:translate-x-0.5 transition-transform">{cat.label}</span>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-emerald-400 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                        </Link>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-1 border-t border-white/15">
                    <Link
                      href="/global/products"
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-400 hover:text-emerald-300 hover:underline pt-0.5 group"
                    >
                      <span>More Categories</span>
                      <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. TRUST RIBBON */}
        <section className="bg-white border-b border-slate-200/80 py-4">
          <div className="mx-auto max-w-[1600px] px-6 lg:px-10">
            <div className="flex items-center justify-between gap-6 overflow-x-auto scrollbar-none py-0.5">
              <div className="flex items-center gap-3 shrink-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#15803d] flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900 leading-tight">Trade with Confidence</h4>
                  <p className="text-[10px] text-slate-500 font-medium">Secure transactions & verified partners</p>
                </div>
              </div>
              {trustPoints.map((t) => (
                <div key={t.title} className="flex items-center gap-2.5 shrink-0">
                  <div className="w-8 h-8 rounded-full bg-emerald-50 text-[#15803d] flex items-center justify-center">
                    <t.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-800 leading-tight">{t.title}</h4>
                    <p className="text-[10px] text-slate-500 font-medium">{t.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. SHOP BY REGION */}
        <section id="shop-by-region" className="bg-[#fafbfc] py-6 border-b border-slate-200/80">
          <div className="mx-auto max-w-[1600px] px-6 lg:px-10">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="flex items-center gap-3 shrink-0">
                <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider">Shop by Region:</h2>
                <div className="h-5 w-[1px] bg-slate-300 hidden xl:block" />
              </div>

              <div className="flex items-center gap-2.5 overflow-x-auto scrollbar-none py-1 flex-1">
                {regions.map((region) => (
                  <Link
                    key={region.label}
                    href={`/global/products?region=${encodeURIComponent(region.label)}`}
                    className="flex shrink-0 items-center gap-2 rounded-full border border-slate-200/80 bg-white px-3 py-1.5 shadow-2xs hover:border-[#15803d] hover:bg-emerald-50/50 transition-all group"
                  >
                    {region.label === "All Countries" ? (
                      <div className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Globe className="h-4 w-4" />
                      </div>
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-slate-100 p-0.5 shrink-0 overflow-hidden border">
                        <Image
                          src={region.image}
                          alt={`${region.label} map`}
                          width={28}
                          height={28}
                          className="object-contain h-full w-full rounded-full group-hover:scale-110 transition-transform"
                        />
                      </div>
                    )}
                    <span className="text-xs font-extrabold text-slate-800 group-hover:text-[#15803d]">
                      {region.label}
                    </span>
                  </Link>
                ))}
              </div>

              <Link
                href="/global/products"
                className="shrink-0 flex items-center gap-1.5 text-xs font-extrabold text-[#15803d] hover:underline"
              >
                <span>View All Regions</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* 4. THREE-COLUMN: FEATURED PRODUCTS / VERIFIED COMPANIES / GLOBAL DEALS */}
        <section className="bg-white py-12 border-b border-slate-100">
          <div className="mx-auto max-w-[1600px] px-6 lg:px-10 grid grid-cols-12 gap-8">

            {/* Featured Products (Items 0..3) */}
            <div id="featured-products" className="col-span-4 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" /> Featured Direct Items
                </h3>
                <Link href="/global/products" className="text-xs font-bold text-[#15803d] hover:underline flex items-center gap-0.5">
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                {loading && featuredProducts.length === 0
                  ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
                  : featuredProducts.map((p) => {
                      const isWishlisted = wishlist.includes(String(p.product_id));
                      return (
                        <Link
                          key={p.product_id}
                          href={`/global/product/${p.product_id}`}
                          className="group relative flex flex-col rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-2xs hover:shadow-md hover:border-[#15803d]/40 transition-all"
                        >
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              toggleWishlist(String(p.product_id));
                            }}
                            className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-white/90 backdrop-blur-sm text-slate-400 hover:text-red-500 transition-colors shadow-xs"
                          >
                            <Heart className={`h-3.5 w-3.5 ${isWishlisted ? "fill-red-500 text-red-500" : ""}`} />
                          </button>
                          <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-50 mb-2">
                            <Image src={p.product_main_image_url} alt={p.product_title} fill className="object-cover group-hover:scale-105 transition-transform duration-300" unoptimized />
                          </div>
                          <div className="space-y-1">
                            <h4 className="text-[11px] font-bold text-slate-800 line-clamp-2 leading-tight group-hover:text-[#15803d] transition-colors">{p.product_title}</h4>
                            <p className="text-xs font-black text-[#15803d]">
                              ${p.target_sale_price}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
              </div>
            </div>

            {/* Verified Global Companies */}
            <div id="verified-companies" className="col-span-4 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-600" /> Verified Manufacturers
                </h3>
                <Link href="/global/products" className="text-xs font-bold text-[#15803d] hover:underline flex items-center gap-0.5">
                  View Directory <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3.5">
                {verifiedCompanies.map((c) => (
                  <div
                    key={c.name}
                    className="group flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 text-center hover:bg-white hover:shadow-md hover:border-[#15803d]/30 transition-all"
                  >
                    <div className="relative w-12 h-12 mb-2 flex items-center justify-center rounded-xl bg-white p-2 border border-slate-200/80 shadow-2xs group-hover:scale-110 transition-all overflow-hidden">
                      <Image
                        src={c.logo}
                        alt={`${c.name} logo`}
                        fill
                        className="object-contain p-1"
                        unoptimized
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = c.backupLogo;
                        }}
                      />
                    </div>
                    <p className="text-xs font-extrabold text-slate-900 leading-tight">{c.name}</p>
                    <p className="text-[10px] text-slate-500 font-bold mt-0.5">{c.country}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Global Deals & Bestsellers (Items 4..6) */}
            <div id="global-deals" className="col-span-4 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Tag className="w-4 h-4 text-red-500" /> SuperDeals (-30%+)
                </h3>
                <Link href="/global/products?deals=1" className="text-xs font-bold text-red-600 hover:underline flex items-center gap-0.5">
                  View All Deals <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="space-y-3">
                {loading && dealProducts.length === 0
                  ? Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-3 rounded-2xl border border-slate-100 p-2 animate-pulse">
                        <div className="h-14 w-14 rounded-xl bg-slate-100 flex-shrink-0" />
                        <div className="flex-1 space-y-2">
                          <div className="h-3 w-3/4 bg-slate-100 rounded" />
                          <div className="h-3 w-1/2 bg-slate-100 rounded" />
                        </div>
                      </div>
                    ))
                  : dealProducts.map((p) => (
                      <Link
                        key={p.product_id}
                        href={`/global/product/${p.product_id}`}
                        className="group flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3 hover:shadow-md hover:border-red-500/30 transition-all"
                      >
                        <div className="relative h-16 w-16 shrink-0 rounded-xl overflow-hidden bg-slate-50">
                          <Image src={p.product_main_image_url} alt={p.product_title} fill className="object-cover group-hover:scale-105 transition-transform duration-300" unoptimized />
                          {p.discount && (
                            <span className="absolute top-0 left-0 bg-red-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-br-lg">
                              -{p.discount}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-800 line-clamp-1 group-hover:text-red-600 transition-colors">{p.product_title}</p>
                          <p className="text-[10px] text-slate-400 line-through">
                            ${p.target_original_price}
                          </p>
                          <p className="text-sm font-extrabold text-red-600">
                            ${p.target_sale_price}
                          </p>
                        </div>
                      </Link>
                    ))}
              </div>
            </div>
          </div>
        </section>

        {/* 5. 100% NON-DUPLICATED EXPANDED POPULAR WHOLESALE CATALOG GRID (Items 7..24) */}
        <section className="bg-[#fafbfc] py-12 border-b border-slate-200/80">
          <div className="mx-auto max-w-[1600px] px-6 lg:px-10 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-200">
              <div>
                <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <Package className="w-5 h-5 text-[#15803d]" />
                  Trending Global Factory Wholesale Catalog
                </h2>
                <p className="text-xs text-slate-500 font-medium">Unique, verified factory items sourced directly from international manufacturers</p>
              </div>
              <Link
                href="/global/products"
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#15803d] text-white text-xs font-extrabold hover:bg-[#0e622e] transition-all shadow-md active:scale-95 shrink-0"
              >
                <span>View Full Catalog (1,000+ Items)</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* 18 100% Non-Duplicated High-Density Product Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {loading && trendingProducts.length === 0
                ? Array.from({ length: 12 }).map((_, i) => <ProductCardSkeleton key={i} />)
                : trendingProducts.map((p) => {
                    const priceUSD = parseFloat(p.target_sale_price || '0');
                    const priceETB = (priceUSD * 125.0).toLocaleString('en-US', { maximumFractionDigits: 0 });
                    const aliUrl = getAliExpressProductUrl(p.product_id, p.product_title, p.product_detail_url);

                    return (
                      <div
                        key={p.product_id}
                        className="group bg-white rounded-2xl border border-slate-200/90 p-3 flex flex-col justify-between hover:shadow-xl hover:border-emerald-500/40 transition-all duration-300"
                      >
                        <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-50 mb-2.5">
                          <Link href={`/global/product/${p.product_id}`}>
                            <Image
                              src={p.product_main_image_url}
                              alt={p.product_title}
                              fill
                              className="object-cover group-hover:scale-105 transition-transform duration-500"
                              unoptimized
                            />
                          </Link>
                          {p.discount && (
                            <span className="absolute top-2 left-2 bg-[#ff4747] text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-xs">
                              -{p.discount}
                            </span>
                          )}
                          <a
                            href={aliUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="absolute bottom-2 right-2 bg-[#ff4747] hover:bg-[#e03a3a] text-white text-[9px] font-extrabold px-2.5 py-0.5 rounded-full shadow-md transition-all flex items-center gap-1 opacity-95 group-hover:opacity-100 hover:scale-105"
                          >
                            <span>Buy Now</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-[9px] font-black uppercase text-[#15803d] tracking-wider block truncate">
                            {p.second_level_category_name || p.first_level_category_name || 'Wholesale Direct'}
                          </span>
                          <Link href={`/global/product/${p.product_id}`}>
                            <h4 className="text-[11px] font-bold text-slate-800 line-clamp-2 leading-tight group-hover:text-[#15803d] transition-colors">
                              {p.product_title}
                            </h4>
                          </Link>
                          <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                            <span className="flex items-center gap-0.5 text-amber-500 font-bold">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {p.evaluate_rate}
                            </span>
                            <span>{p.lastest_volume?.toLocaleString()} sold</span>
                          </div>
                          <div className="pt-1.5 border-t border-slate-100 flex items-baseline justify-between">
                            <div>
                              <p className="text-xs font-black text-slate-900">
                                ${p.target_sale_price}
                              </p>
                              <p className="text-[9px] font-extrabold text-emerald-700">
                                ~{priceETB} ETB
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
            </div>
          </div>
        </section>

        {/* 6. B2B WHOLESALE SOURCING CTA & GLOBAL STRATEGIC LOGISTICS PARTNERS BAR */}
        <section className="bg-white py-16 border-b border-slate-200">
          <div className="mx-auto max-w-[1600px] px-6 lg:px-10 space-y-12">
            
            {/* CTA Banner Card */}
            <div className="rounded-3xl bg-gradient-to-r from-[#0b1f17] via-[#0e3023] to-[#051c14] text-white p-8 lg:p-12 shadow-2xl relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-8 border border-emerald-900/50">
              <div className="space-y-4 max-w-2xl relative z-10">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-extrabold border border-emerald-500/30">
                  <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400 animate-bounce" /> Fast Factory Quotations
                </span>
                <h2 className="text-3xl xl:text-4xl font-black leading-tight tracking-tight">
                  Source Directly From 5,000+ Verified International Factories
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Looking for custom bulk manufacturing, OEM products, or port clearance to Addis Ababa? Submit your RFQ request to receive competitive supplier quotes with 100% Trade Assurance Escrow protection.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    href="/global/products"
                    className="px-8 py-3.5 rounded-full bg-[#15803d] text-white text-xs font-extrabold hover:bg-[#0e622e] transition-all shadow-xl hover:scale-105 active:scale-95 flex items-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    Submit Bulk RFQ Request
                  </Link>
                  <Link
                    href="/sign-up"
                    className="px-8 py-3.5 rounded-full bg-white/10 text-white text-xs font-extrabold border border-white/20 hover:bg-white/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
                  >
                    <Handshake className="w-4 h-4 text-emerald-400" />
                    Become Verified Supplier
                  </Link>
                </div>
              </div>

              {/* Security & Partner Guarantee Badge Side */}
              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 space-y-4 w-full lg:w-80 shrink-0 relative z-10">
                <h4 className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" /> Trade Protection Guarantee
                </h4>
                <div className="space-y-2.5 text-xs text-slate-200">
                  <p className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    100% Payment Escrow Security
                  </p>
                  <p className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    Addis Ababa Customs Inspection
                  </p>
                  <p className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    24/7 Logistics Container Tracking
                  </p>
                </div>
              </div>
            </div>

            {/* Official Strategic Partners & Collaborators Marquee */}
            <div className="pt-4">
              <PartnersRow />
            </div>

          </div>
        </section>

        {/* 7. WORLD-CLASS ADVANCED & HIGHLY ATTRACTIVE GLOBAL FOOTER SECTION */}
        <footer className="bg-[#071710] text-slate-300 font-sans border-t border-emerald-950">
          
          {/* Newsletter / Trade Intelligence Bar */}
          <div className="border-b border-emerald-900/50 py-10 bg-[#040e0a]">
            <div className="mx-auto max-w-[1600px] px-6 lg:px-10 flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="space-y-1 text-center lg:text-left">
                <h3 className="text-lg font-black text-white flex items-center justify-center lg:justify-start gap-2">
                  <Mail className="w-5 h-5 text-emerald-400" />
                  Subscribe to Global Trade Intelligence & Factory Deals
                </h3>
                <p className="text-xs text-slate-400">
                  Get weekly wholesale discounts, tariff updates, and verified supplier drops straight to your inbox.
                </p>
              </div>

              <form onSubmit={handleSubscribe} className="flex items-center gap-2 w-full max-w-md">
                <div className="relative w-full">
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Enter your business email address..."
                    className="w-full h-11 pl-4 pr-10 rounded-full border border-emerald-800/60 bg-emerald-950/40 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition-all"
                  />
                  <Mail className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                </div>
                <button
                  type="submit"
                  className="h-11 px-6 rounded-full bg-[#15803d] hover:bg-[#0e622e] text-white text-xs font-extrabold transition-all flex items-center gap-1.5 shrink-0 shadow-md active:scale-95"
                >
                  <span>Subscribe</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
            {newsletterSubscribed && (
              <p className="text-center text-xs font-extrabold text-emerald-400 pt-2">
                ✓ Thank you for subscribing! You will receive our next factory discount digest.
              </p>
            )}
          </div>

          {/* Main 4 Footer Columns */}
          <div className="mx-auto max-w-[1600px] px-6 lg:px-10 py-16">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
              
              {/* Column 1: Brand & Overview (Col-Span 2) */}
              <div className="lg:col-span-2 space-y-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-[#15803d] flex items-center justify-center text-white font-black text-xl shadow-lg">
                    T
                  </div>
                  <div>
                    <span className="text-lg font-black text-white tracking-tight block leading-none">
                      TradeEthiopia
                    </span>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400">
                      Global B2B Digital Gateway
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                  TradeEthiopia connects Ethiopian and African enterprises with over 5,000+ verified international manufacturers across 200+ countries, securing cross-border trade with 100% Escrow Protection.
                </p>

                <div className="flex items-center gap-3 pt-2">
                  <span className="text-xs font-extrabold text-white">Verified Security:</span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-950 text-emerald-400 text-[10px] font-extrabold border border-emerald-800/50 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> SSL Encrypted
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-950 text-emerald-400 text-[10px] font-extrabold border border-emerald-800/50 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Escrow Locked
                  </span>
                </div>
              </div>

              {/* Column 2: Global Marketplace */}
              <div className="space-y-4">
                <h4 className="text-xs font-black text-white uppercase tracking-widest border-b border-emerald-900/50 pb-2">
                  Global Marketplace
                </h4>
                <ul className="space-y-2.5 text-xs text-slate-400 font-medium">
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">All Wholesale Products</Link></li>
                  <li><Link href="/global/products?deals=1" className="hover:text-emerald-400 transition-colors">Global Hot Deals (-30%+)</Link></li>
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">Verified Factory Directory</Link></li>
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">B2B Wholesale RFQ Hub</Link></li>
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">Escrow Trade Assurance</Link></li>
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">Customs Duty Calculator</Link></li>
                </ul>
              </div>

              {/* Column 3: Logistics & Clearing */}
              <div className="space-y-4">
                <h4 className="text-xs font-black text-white uppercase tracking-widest border-b border-emerald-900/50 pb-2">
                  Logistics & Clearing
                </h4>
                <ul className="space-y-2.5 text-xs text-slate-400 font-medium">
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">Addis Ababa Customs Clearing</Link></li>
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">Air Freight & Sea Express</Link></li>
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">Port of Djibouti Corridor</Link></li>
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">Supplier Audit & Inspection</Link></li>
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">Container Load Logistics</Link></li>
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">Trade Lead Announcements</Link></li>
                </ul>
              </div>

              {/* Column 4: Buyer Support & Legal */}
              <div className="space-y-4">
                <h4 className="text-xs font-black text-white uppercase tracking-widest border-b border-emerald-900/50 pb-2">
                  Support & Compliance
                </h4>
                <ul className="space-y-2.5 text-xs text-slate-400 font-medium">
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">24/7 Buyer Support Desk</Link></li>
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">Buyer Protection Policy</Link></li>
                  <li><Link href="/sign-up" className="hover:text-emerald-400 transition-colors">Seller Onboarding Guide</Link></li>
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">Terms of International Trade</Link></li>
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">Privacy & Data Governance</Link></li>
                  <li><Link href="/global/products" className="hover:text-emerald-400 transition-colors">Import/Export Regulations</Link></li>
                </ul>
              </div>

            </div>
          </div>

          {/* Bottom Copyright & Payment Badges Bar */}
          <div className="border-t border-emerald-950 py-6 bg-[#040e0a]">
            <div className="mx-auto max-w-[1600px] px-6 lg:px-10 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
              <p>© {new Date().getFullYear()} TradeEthiopia Global Gateway. All Rights Reserved.</p>
              
              {/* Payment Methods Badges */}
              <div className="flex items-center gap-4 text-slate-400 text-[11px] font-bold">
                <span>Accepted Payments:</span>
                <span className="text-white">Telebirr</span>
                <span>•</span>
                <span className="text-white">CBE Birr</span>
                <span>•</span>
                <span className="text-white">Chapa</span>
                <span>•</span>
                <span className="text-white">Visa / Mastercard</span>
                <span>•</span>
                <span className="text-emerald-400">AliExpress Direct</span>
              </div>
            </div>
          </div>

        </footer>

      </div>

      {/* Mobile Bottom Tab Bar */}
      <MobileBottomTabBar />
      <div className="h-16 lg:hidden" />
    </div>
  );
}

function TrustMini({
  icon: Icon,
  title,
  desc,
  compact,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  compact?: boolean;
}) {
  return (
    <div className={`flex items-center gap-2.5 ${compact ? "" : "rounded-xl border border-gray-100 bg-white p-3"}`}>
      <div className={`flex ${compact ? "h-8 w-8" : "h-9 w-9"} flex-shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#1a6b3c]`}>
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="text-[11px] font-bold text-slate-800 leading-tight">{title}</p>
        <p className="text-[9.5px] text-slate-500 font-medium leading-tight">{desc}</p>
      </div>
    </div>
  );
}
