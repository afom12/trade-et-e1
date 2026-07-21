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
  Plus,
  X,
  SlidersHorizontal,
  MapPin,
  Sprout,
  FlaskConical,
  Shirt,
  Layers,
  Cpu,
  Building,
  Grid,
} from "lucide-react";
import { MobileBottomTabBar } from "@/features/home/components/mobile-bottom-tab-bar";
import { PartnersRow } from "@/features/home/components/partners-row";
import { MarketplaceSwitcher } from "@/features/marketplaces/components/marketplace-switcher";
import {
  AfricaIcon,
  AsiaIcon,
  EuropeIcon,
  NorthAmericaIcon,
  SouthAmericaIcon,
  OceaniaIcon,
  MiddleEastIcon,
} from "@/features/marketplaces/components/region-icons";

/* ─── TYPES & B2B MOCK DATA ─── */
interface B2BProductItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  country: string;
  priceUSD: number;
  priceETB: string;
  originalPriceUSD?: number;
  discount?: string;
  moq: string;
  rating: number;
  ordersCount: number;
  image: string;
  badge: string;
  badgeColor: string;
  supplier: {
    name: string;
    verified: boolean;
    years: number;
    location: string;
  };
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

const b2bQuickLinks = [
  { label: "All Categories", href: "/marketplace/b2b#categories", icon: LayoutGrid },
  { label: "Products", href: "/marketplace/b2b#b2b-products", icon: Package },
  { label: "Services", href: "/marketplace/b2b#b2b-services", icon: Briefcase },
  { label: "Companies", href: "/marketplace/b2b#verified-companies", icon: Building2 },
  { label: "Bulk Deals", href: "/marketplace/b2b#b2b-deals", icon: Tag },
  { label: "Trade Leads", href: "/marketplace/b2b#trade-leads", icon: FileText },
  { label: "B2B Trade", href: "/marketplace/b2b", icon: Handshake },
  { label: "Import/Export", href: "/import-export", icon: Ship },
  { label: "Countries", href: "/marketplace/b2b#shop-by-region", icon: Globe },
  { label: "More", href: "/marketplace/b2b#categories", icon: MoreHorizontal },
];

const b2bCategories = [
  { label: "Agriculture & Food", icon: Sprout, key: "Agriculture", color: "text-emerald-500 bg-emerald-500/10" },
  { label: "Machinery & Equipment", icon: Settings, key: "Machinery", color: "text-blue-500 bg-blue-500/10" },
  { label: "Chemicals & Raw Materials", icon: FlaskConical, key: "Chemicals", color: "text-purple-500 bg-purple-500/10" },
  { label: "Textile & Apparel", icon: Shirt, key: "Textile", color: "text-amber-500 bg-amber-500/10" },
  { label: "Metals & Minerals", icon: Layers, key: "Metals", color: "text-slate-600 bg-slate-500/10" },
  { label: "Electronics & Electricals", icon: Cpu, key: "Electronics", color: "text-sky-500 bg-sky-500/10" },
  { label: "Construction & Building", icon: Building, key: "Construction", color: "text-orange-500 bg-orange-500/10" },
  { label: "More Categories", icon: Grid, key: "All", color: "text-indigo-500 bg-indigo-500/10" },
];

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

const verifiedB2BCompanies = [
  { name: "Cargill", country: "USA", logo: "https://logo.clearbit.com/cargill.com", backupLogo: "/Partners/p3.png" },
  { name: "Olam Group", country: "Singapore", logo: "https://logo.clearbit.com/olamgroup.com", backupLogo: "/Partners/p2.png" },
  { name: "Alibaba.com", country: "China", logo: "https://logo.clearbit.com/alibaba.com", backupLogo: "/Partners/p5.png" },
  { name: "BASF SE", country: "Germany", logo: "https://logo.clearbit.com/basf.com", backupLogo: "/Partners/p4.png" },
  { name: "Siemens", country: "Germany", logo: "https://logo.clearbit.com/siemens.com", backupLogo: "/Partners/p1.png" },
  { name: "Samsung", country: "South Korea", logo: "https://logo.clearbit.com/samsung.com", backupLogo: "/Partners/p2.png" },
  { name: "ArcelorMittal", country: "Luxembourg", logo: "https://logo.clearbit.com/arcelormittal.com", backupLogo: "/Partners/p6.png" },
  { name: "Nestlé", country: "Switzerland", logo: "https://logo.clearbit.com/nestle.com", backupLogo: "/Partners/p7.png" },
];

const b2bProductsFeed: B2BProductItem[] = [
  {
    id: "b2b-1",
    title: "Agricultural Tractor 100HP 4WD",
    subtitle: "Heavy Duty Diesel Engine with Full Attachments",
    category: "Machinery",
    country: "China",
    priceUSD: 18500,
    priceETB: "2,312,500 ETB",
    originalPriceUSD: 21000,
    discount: "12%",
    moq: "1 Unit",
    rating: 4.9,
    ordersCount: 84,
    image: "/images/tractor-100hp.png",
    badge: "Hot Deal",
    badgeColor: "bg-emerald-700 text-white",
    supplier: { name: "Weifang Heavy Industry Co.", verified: true, years: 8, location: "China" },
  },
  {
    id: "b2b-2",
    title: "Solar Panel 550W Monocrystalline",
    subtitle: "High Efficiency Half-Cut PERC Cell Module",
    category: "Electronics",
    country: "Germany",
    priceUSD: 210,
    priceETB: "26,250 ETB",
    originalPriceUSD: 250,
    discount: "16%",
    moq: "100 Pieces",
    rating: 4.8,
    ordersCount: 420,
    image: "/images/solar-water-pump.png",
    badge: "Top Seller",
    badgeColor: "bg-emerald-600 text-white",
    supplier: { name: "SonnenPower GmbH", verified: true, years: 12, location: "Germany" },
  },
  {
    id: "b2b-3",
    title: "Ethiopian Organic Coffee Beans Grade 1",
    subtitle: "Washed Sidamo Arabica Green Coffee Beans",
    category: "Agriculture",
    country: "Ethiopia",
    priceUSD: 2.8,
    priceETB: "350 ETB / kg",
    originalPriceUSD: 3.4,
    discount: "17%",
    moq: "1,000 kg",
    rating: 5.0,
    ordersCount: 1250,
    image: "/images/spices-bundle.png",
    badge: "Premium",
    badgeColor: "bg-emerald-600 text-white",
    supplier: { name: "Sidamo Union Export Ltd.", verified: true, years: 15, location: "Ethiopia" },
  },
  {
    id: "b2b-4",
    title: "Galvanized Steel Pipes Commercial Grade",
    subtitle: "Anti-Corrosion Seamless Steel Tubes for Water & Gas",
    category: "Metals",
    country: "Turkey",
    priceUSD: 950,
    priceETB: "118,750 ETB / Ton",
    originalPriceUSD: 1100,
    discount: "14%",
    moq: "5 Tons",
    rating: 4.7,
    ordersCount: 190,
    image: "/images/rice-milling-machine.png",
    badge: "Bulk Supply",
    badgeColor: "bg-emerald-700 text-white",
    supplier: { name: "Borusan Mannesmann AS", verified: true, years: 10, location: "Turkey" },
  },
  {
    id: "b2b-5",
    title: "Raw Organic Shea Butter Unrefined",
    subtitle: "100% Pure Natural Cosmetic Grade Grade A",
    category: "Chemicals",
    country: "Ghana",
    priceUSD: 4.2,
    priceETB: "525 ETB / kg",
    originalPriceUSD: 5.0,
    discount: "16%",
    moq: "500 kg",
    rating: 4.9,
    ordersCount: 380,
    image: "/images/shea-butter.png",
    badge: "Premium",
    badgeColor: "bg-emerald-600 text-white",
    supplier: { name: "Tamale Women Co-op", verified: true, years: 6, location: "Ghana" },
  },
  {
    id: "b2b-6",
    title: "Raw Cashew Nuts in Shell Outturn 48+",
    subtitle: "High Nut Count Export Grade Raw Cashews",
    category: "Agriculture",
    country: "Ivory Coast",
    priceUSD: 1150,
    priceETB: "143,750 ETB / Ton",
    originalPriceUSD: 1300,
    discount: "11%",
    moq: "20 Tons",
    rating: 4.8,
    ordersCount: 95,
    image: "/images/cashew-nuts.png",
    badge: "Bulk Supply",
    badgeColor: "bg-emerald-700 text-white",
    supplier: { name: "Abidjan Agro Commodities", verified: true, years: 9, location: "Ivory Coast" },
  },
  {
    id: "b2b-7",
    title: "Automatic Rice Milling Machine 15TPD",
    subtitle: "Complete Combined Paddy Husker & Polisher Unit",
    category: "Machinery",
    country: "China",
    priceUSD: 12400,
    priceETB: "1,550,000 ETB",
    originalPriceUSD: 14000,
    discount: "11%",
    moq: "1 Set",
    rating: 4.9,
    ordersCount: 62,
    image: "/images/rice-milling-machine.png",
    badge: "Hot Deal",
    badgeColor: "bg-emerald-700 text-white",
    supplier: { name: "Hunan Grain Machinery Corp", verified: true, years: 14, location: "China" },
  },
  {
    id: "b2b-8",
    title: "African Handwoven Cotton Textiles",
    subtitle: "Traditional Wholesale African Print Fabric Rolls",
    category: "Textile",
    country: "Nigeria",
    priceUSD: 6.5,
    priceETB: "812 ETB / Yard",
    originalPriceUSD: 8.0,
    discount: "18%",
    moq: "200 Yards",
    rating: 4.8,
    ordersCount: 540,
    image: "/images/african-textile.png",
    badge: "Top Seller",
    badgeColor: "bg-emerald-600 text-white",
    supplier: { name: "Lagos Textile Mills", verified: true, years: 11, location: "Nigeria" },
  },
];

const tradeLeadsList: TradeLead[] = [
  {
    id: "lead-1",
    title: "Looking for Yellow Maize (Corn)",
    quantity: "1,000 MT",
    country: "Kenya",
    image: "/images/cashew-nuts.png",
    type: "BUYING",
    postedAt: "2 hours ago",
  },
  {
    id: "lead-2",
    title: "Seeking Heavy Construction Machinery",
    quantity: "5 Units",
    country: "Nigeria",
    image: "/images/tractor-100hp.png",
    type: "BUYING",
    postedAt: "5 hours ago",
  },
  {
    id: "lead-3",
    title: "Looking for Bulk Organic Honey",
    quantity: "5,000 kg",
    country: "Germany",
    image: "/images/shea-butter.png",
    type: "BUYING",
    postedAt: "1 day ago",
  },
  {
    id: "lead-4",
    title: "Wholesale Order for Green Coffee Beans",
    quantity: "10,000 kg",
    country: "USA",
    image: "/images/spices-bundle.png",
    type: "BUYING",
    postedAt: "1 day ago",
  },
];

const trustPoints = [
  { icon: Users, title: "Verified B2B Partners", desc: "Trusted & audited global manufacturers" },
  { icon: Lock, title: "Escrow Trade Assurance", desc: "100% secure payment release on delivery" },
  { icon: Handshake, title: "Direct RFQ Negotiation", desc: "Direct manufacturer pricing & quotes" },
  { icon: Truck, title: "Global Logistics & Freight", desc: "Container tracking & port clearance" },
  { icon: PhoneCall, title: "24/7 Trade Support", desc: "Commercial trade support team" },
];

const stats = [
  { icon: Globe, value: "200+", label: "Countries" },
  { icon: Building2, value: "1M+", label: "Verified Companies" },
  { icon: Package, value: "15M+", label: "Products & Services" },
  { icon: Users, value: "5M+", label: "Business Connections" },
];

export default function B2BMarketplaceLandingPage() {
  const router = useRouter();
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [rfqModalOpen, setRfqModalOpen] = useState(false);
  const [postLeadModalOpen, setPostLeadModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<B2BProductItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [rfqQuantity, setRfqQuantity] = useState("100");
  const [rfqNotes, setRfqNotes] = useState("");
  const [rfqSuccess, setRfqSuccess] = useState(false);
  const [leadSuccess, setLeadSuccess] = useState(false);

  const toggleWishlist = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setWishlist((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const openRfqModal = (product: B2BProductItem) => {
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

  const handleLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLeadSuccess(true);
    setTimeout(() => {
      setPostLeadModalOpen(false);
      setLeadSuccess(false);
    }, 2000);
  };

  const filteredProducts = useMemo(() => {
    return b2bProductsFeed.filter((p) => {
      const matchCat = selectedCategory === "All" || p.category === selectedCategory;
      const matchSearch =
        searchQuery === "" ||
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.country.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.supplier.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#fafbfc] font-sans antialiased text-slate-900">

      {/* ============================================================== */}
      {/* MOBILE VIEWPORT (xs..md) - EXACT MATCH FOR CLONE DESIGNS */}
      {/* ============================================================== */}
      <div className="lg:hidden bg-[#f4f6f8] min-h-screen pb-20">
        
        {/* MOBILE SEARCH & MARKETPLACE SWITCHER BAR */}
        <div className="bg-white px-3 py-2.5 border-b border-slate-200/80 sticky top-[62px] z-30 shadow-2xs">
          <div className="flex items-center gap-2">
            <MarketplaceSwitcher />

            <form
              onSubmit={(e) => {
                e.preventDefault();
              }}
              className="relative flex-1 flex items-center"
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, companies, HS codes..."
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

          {/* MOBILE HERO BANNER */}
          <div className="relative rounded-2xl overflow-hidden bg-[#051329] text-white p-5 shadow-lg border border-slate-800/80 min-h-[195px]">
            <div className="absolute inset-0 z-0">
              <Image
                src="/images/hero-images/global-market-bg.avif"
                alt="Global B2B Trade"
                fill
                priority
                className="object-cover opacity-95 object-right sm:object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#051329] via-[#051329]/75 to-transparent z-10" />
            </div>

            <div className="relative z-20 space-y-2.5 max-w-[70%]">
              <div className="space-y-0.5">
                <h2 className="text-lg sm:text-xl font-extrabold leading-tight tracking-tight text-white">
                  Global B2B Trade
                </h2>
                <p className="text-xs sm:text-sm font-bold text-[#16a34a] leading-tight">
                  Stronger Business.<br />
                  Bigger Opportunities.
                </p>
              </div>

              <p className="text-[9.5px] sm:text-[10.5px] text-slate-300 leading-relaxed font-medium">
                Connect with verified buyers and suppliers worldwide on Africa&apos;s leading trade platform.
              </p>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPostLeadModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-[11px] font-bold whitespace-nowrap shadow-md active:scale-95 transition-all"
                >
                  Find Buyers
                </button>
                <Link
                  href="/onboarding/international-b2b"
                  className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/35 text-white text-[11px] font-bold whitespace-nowrap backdrop-blur-xs active:scale-95 transition-all"
                >
                  Join as Supplier
                </Link>
              </div>
            </div>

            <div className="relative z-20 flex items-center justify-center gap-1.5 pt-3.5">
              <span className="w-5 h-1.5 rounded-full bg-[#16a34a]" />
              <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
              <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
            </div>
          </div>

          {/* MOBILE 10 QUICK ACCESS ACTION GRID */}
          <div className="grid grid-cols-5 gap-2">
            {b2bQuickLinks.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="flex flex-col items-center justify-center p-2 rounded-2xl bg-white border border-slate-100 shadow-2xs hover:border-[#15803d] transition-all"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#15803d] flex items-center justify-center mb-1">
                  <item.icon className="w-4 h-4" />
                </div>
                <span className="text-[9.5px] font-extrabold text-slate-800 leading-none text-center truncate w-full">
                  {item.label}
                </span>
              </Link>
            ))}
          </div>

          {/* SHOP BY REGION SECTION */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-[#0c244b] tracking-tight">Shop by Region</h3>
              <Link href="/marketplace/b2b#products" className="text-[11px] font-extrabold text-[#15803d] flex items-center gap-0.5 hover:underline">
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="flex overflow-x-auto gap-2.5 scrollbar-none pb-1">
              {regions.map((r) => (
                <Link
                  key={r.label}
                  href={`/marketplace/b2b?region=${encodeURIComponent(r.label)}`}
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

          {/* FEATURED B2B PRODUCTS CAROUSEL */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-[#0c244b] tracking-tight">Featured B2B Products</h3>
              <Link href="/marketplace/b2b#products" className="text-[11px] font-extrabold text-[#15803d] flex items-center gap-0.5 hover:underline">
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="relative">
              <div className="flex overflow-x-auto gap-3 scrollbar-none pb-2">
                {filteredProducts.map((p) => {
                  const isWishlisted = wishlist.includes(p.id);
                  return (
                    <div
                      key={p.id}
                      onClick={() => openRfqModal(p)}
                      className="w-36 shrink-0 bg-white border border-slate-200/80 rounded-2xl p-2.5 flex flex-col justify-between shadow-2xs hover:border-emerald-500/40 transition-all relative cursor-pointer"
                    >
                      <button
                        type="button"
                        onClick={(e) => toggleWishlist(p.id, e)}
                        className="absolute top-3 right-3 z-10 p-1 rounded-full bg-white/90 shadow-2xs text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <Heart className={`w-3.5 h-3.5 ${isWishlisted ? "fill-red-500 text-red-500" : ""}`} />
                      </button>

                      <div className="space-y-2">
                        <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-50">
                          <Image src={p.image} alt={p.title} fill className="object-cover" />
                          <span className={`absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[8.5px] font-extrabold ${p.badgeColor}`}>
                            {p.badge}
                          </span>
                        </div>
                        <div>
                          <h4 className="text-[11px] font-extrabold text-slate-800 line-clamp-1 leading-tight">{p.title}</h4>
                          <p className="text-[9.5px] text-slate-400 font-medium truncate">{p.country}</p>
                          <p className="text-xs font-black text-emerald-700 mt-1">${p.priceUSD.toLocaleString()}</p>
                          <p className="text-[9.5px] font-medium text-slate-500">{p.moq}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 w-8 h-8 rounded-full bg-white shadow-md border border-slate-200 text-slate-700 flex items-center justify-center z-10"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* TWO COLUMN MOBILE SECTION: Recent Trade Leads & Verified Companies */}
          <div className="space-y-4 pt-2">
            
            {/* Recent Trade Leads */}
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-900">Recent Trade Leads</h3>
                <button
                  type="button"
                  onClick={() => setPostLeadModalOpen(true)}
                  className="text-[11px] font-bold text-[#15803d]"
                >
                  View All →
                </button>
              </div>

              <div className="space-y-2">
                {tradeLeadsList.slice(0, 3).map((lead) => (
                  <div key={lead.id} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="relative h-9 w-9 rounded-lg overflow-hidden bg-slate-200 shrink-0">
                        <Image src={lead.image} alt={lead.title} fill className="object-cover" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-800 line-clamp-1">{lead.title}</div>
                        <div className="text-[10px] text-slate-400">{lead.quantity} • {lead.country}</div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-extrabold text-[9px]">
                      {lead.type}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setPostLeadModalOpen(true)}
                className="w-full py-2.5 rounded-xl bg-[#0f52ba] text-white font-bold text-xs shadow-xs"
              >
                + Post a Trade Lead
              </button>
            </div>

            {/* Verified Companies */}
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-900">Verified Global Companies</h3>
                <Link href="/onboarding/international-b2b" className="text-[11px] font-bold text-[#15803d]">
                  View All →
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {verifiedB2BCompanies.slice(0, 4).map((c) => (
                  <div key={c.name} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-center space-y-1">
                    <div className="text-xs font-black text-slate-900 truncate">{c.name}</div>
                    <div className="flex items-center justify-center gap-1 text-[10px] text-slate-500">
                      <span>{c.country}</span>
                      <CheckCircle2 className="w-3 h-3 text-blue-500" />
                    </div>
                  </div>
                ))}
              </div>

              <Link
                href="/onboarding/international-b2b"
                className="block text-center w-full py-2.5 rounded-xl border border-[#0f52ba] text-[#0f52ba] font-bold text-xs"
              >
                🤝 Join as a Supplier
              </Link>
            </div>

          </div>

          {/* GROW YOUR BUSINESS GLOBALLY BANNER */}
          <div className="rounded-2xl bg-emerald-50/90 border border-emerald-200/80 p-4 flex items-center justify-between gap-3 shadow-2xs">
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-1.5">
                <div className="w-6 h-6 rounded-full bg-[#15803d] text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-black text-slate-900 leading-tight">Grow Your Business Globally</h4>
              </div>
              <p className="text-[10px] text-slate-600 font-medium leading-relaxed">
                Join thousands of companies trading worldwide with verified escrow protection.
              </p>
              <Link
                href="/onboarding/international-b2b"
                className="inline-block px-4 py-1.5 rounded-full bg-[#15803d] text-white text-[10px] font-extrabold shadow-xs active:scale-95 transition-all mt-1"
              >
                Start Trading →
              </Link>
            </div>

            <div className="w-16 h-16 shrink-0 relative flex items-center justify-center">
              <Globe className="w-14 h-14 text-emerald-200/80" />
              <Plane className="w-6 h-6 text-[#15803d] absolute" />
            </div>
          </div>

        </main>
      </div>

      {/* ============================================================== */}
      {/* DESKTOP VIEWPORT (lg+) — EXACT RICH GLOBAL MARKETPLACE CLONE */}
      {/* ============================================================== */}
      <div className="hidden lg:block">
        
        {/* 1. HERO SECTION WITH TRANSLUCENT TOP CATEGORIES CARD */}
        <section className="relative overflow-hidden min-h-[480px] flex items-center bg-slate-950">
          <div className="absolute inset-0 z-0 select-none pointer-events-none">
            <Image
              src="/images/hero-images/global-market-bg.avif"
              alt="Global B2B Trade World Background"
              fill
              priority
              className="object-cover object-right lg:object-center opacity-95"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#03140e] via-[#03140e]/65 to-transparent" />
          </div>

          <div className="mx-auto w-full max-w-[1600px] px-6 lg:px-10 py-16 relative z-10">
            <div className="grid grid-cols-12 gap-8 items-center">
              
              {/* Left Content */}
              <div className="col-span-12 lg:col-span-9 space-y-6 text-white">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-extrabold border border-emerald-500/30">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
                  Global B2B Trade & Direct Wholesale Sourcing
                </div>

                <h1 className="text-4xl xl:text-5xl font-black leading-tight tracking-tight">
                  Global B2B Trade<br />
                  <span className="text-emerald-400">Stronger Business. Bigger Opportunities.</span>
                </h1>

                <p className="text-sm text-slate-200 max-w-xl leading-relaxed font-normal">
                  Connect with verified buyers and suppliers worldwide on Africa&apos;s leading trade platform.
                </p>

                {/* Checkmarks */}
                <div className="flex flex-wrap items-center gap-6 text-xs font-bold text-emerald-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span>Verified Trade Partners</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span>Secure Transactions</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span>Global Market Access</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById("b2b-leads-desktop");
                      el?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="rounded-full bg-[#15803d] px-8 py-3.5 text-xs font-extrabold text-white shadow-xl shadow-emerald-950/40 hover:bg-[#0e622e] transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
                  >
                    <Search className="w-4 h-4" />
                    Find Buyers
                  </button>
                  <button
                    type="button"
                    onClick={() => setPostLeadModalOpen(true)}
                    className="rounded-full border border-white/30 bg-white/10 backdrop-blur-md px-8 py-3.5 text-xs font-extrabold text-white hover:bg-white/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
                  >
                    <Handshake className="w-4 h-4 text-emerald-400" />
                    Find Suppliers
                  </button>
                </div>
                
                {/* Stats Counter Bar */}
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

              {/* Right Side - Translucent Top B2B Categories Card */}
              <div className="col-span-12 lg:col-span-3 flex justify-end">
                <div className="w-full max-w-[270px] rounded-xl bg-white/10 dark:bg-slate-900/40 backdrop-blur-md shadow-2xl p-4 space-y-2.5 border border-white/20 dark:border-slate-700/50 text-white">
                  <div className="flex items-center justify-between pb-2 border-b border-white/15">
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">
                      Top B2B Categories
                    </h3>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  </div>

                  <ul className="space-y-0.5">
                    {b2bCategories.map((cat) => {
                      const Icon = cat.icon;
                      return (
                        <li key={cat.key}>
                          <button
                            type="button"
                            onClick={() => setSelectedCategory(cat.key)}
                            className="w-full flex items-center justify-between py-1.5 px-2 rounded-lg text-xs font-bold text-slate-100 hover:text-emerald-300 hover:bg-white/15 transition-all duration-200 group text-left"
                          >
                            <div className="flex items-center gap-2.5">
                              <Icon className="h-4 w-4 text-emerald-400 flex-shrink-0 group-hover:scale-110 transition-transform" />
                              <span className="group-hover:translate-x-0.5 transition-transform">{cat.label}</span>
                            </div>
                            <ArrowRight className="h-3.5 w-3.5 text-emerald-400 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="pt-1 border-t border-white/15">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory("All")}
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-400 hover:text-emerald-300 hover:underline pt-0.5 group"
                    >
                      <span>More Categories</span>
                      <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                    </button>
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
                  <h4 className="text-xs font-black text-slate-900 leading-tight">Trade Assurance</h4>
                  <p className="text-[10px] text-slate-500 font-medium">100% Escrow protected commercial trades</p>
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
                    href={`/marketplace/b2b?region=${encodeURIComponent(region.label)}`}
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
                href="/marketplace/b2b#products"
                className="shrink-0 flex items-center gap-1.5 text-xs font-extrabold text-[#15803d] hover:underline"
              >
                <span>View All Regions</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* 4. THREE-COLUMN: FEATURED B2B PRODUCTS / VERIFIED COMPANIES / RECENT TRADE LEADS */}
        <section className="bg-white py-12 border-b border-slate-100">
          <div className="mx-auto max-w-[1600px] px-6 lg:px-10 grid grid-cols-12 gap-8">

            {/* Featured B2B Products */}
            <div id="featured-b2b-products" className="col-span-4 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" /> Featured B2B Products
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedCategory("All")}
                  className="text-xs font-bold text-[#15803d] hover:underline flex items-center gap-0.5"
                >
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                {filteredProducts.slice(0, 4).map((p) => {
                  const isWishlisted = wishlist.includes(p.id);
                  return (
                    <div
                      key={p.id}
                      onClick={() => openRfqModal(p)}
                      className="group relative flex flex-col rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-2xs hover:shadow-md hover:border-[#15803d]/40 transition-all cursor-pointer"
                    >
                      <button
                        type="button"
                        onClick={(e) => toggleWishlist(p.id, e)}
                        className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-white/90 backdrop-blur-sm text-slate-400 hover:text-red-500 transition-colors shadow-xs"
                      >
                        <Heart className={`h-3.5 w-3.5 ${isWishlisted ? "fill-red-500 text-red-500" : ""}`} />
                      </button>
                      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-50 mb-2">
                        <Image src={p.image} alt={p.title} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
                        <span className={`absolute bottom-2 left-2 px-2 py-0.5 rounded text-[9px] font-extrabold ${p.badgeColor}`}>
                          {p.badge}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-[11px] font-bold text-slate-800 line-clamp-2 leading-tight group-hover:text-[#15803d] transition-colors">{p.title}</h4>
                        <p className="text-xs font-black text-[#15803d]">
                          ${p.priceUSD.toLocaleString()}
                        </p>
                        <p className="text-[10px] text-slate-500">{p.moq}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Verified Global Companies */}
            <div id="verified-companies" className="col-span-4 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-600" /> Verified Global Companies
                </h3>
                <Link href="/onboarding/international-b2b" className="text-xs font-bold text-[#15803d] hover:underline flex items-center gap-0.5">
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                {verifiedB2BCompanies.map((c) => (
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
                    <div className="flex items-center gap-1">
                      <p className="text-xs font-extrabold text-slate-900 leading-tight">{c.name}</p>
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    </div>
                    <p className="text-[10px] text-slate-500 font-bold mt-0.5">{c.country}</p>
                  </div>
                ))}
              </div>

              <Link
                href="/onboarding/international-b2b"
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-[#0f52ba] text-[#0f52ba] font-bold text-xs hover:bg-blue-50 transition-all"
              >
                🤝 Join as a Supplier
              </Link>
            </div>

            {/* Recent Trade Leads */}
            <div id="b2b-leads-desktop" className="col-span-4 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#0f52ba]" /> Recent Trade Leads
                </h3>
                <button
                  type="button"
                  onClick={() => setPostLeadModalOpen(true)}
                  className="text-xs font-bold text-[#0f52ba] hover:underline flex items-center gap-0.5"
                >
                  View All Leads <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                {tradeLeadsList.map((lead) => (
                  <div
                    key={lead.id}
                    className="group flex items-center justify-between gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3 hover:shadow-md hover:border-blue-500/30 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative h-14 w-14 shrink-0 rounded-xl overflow-hidden bg-slate-50">
                        <Image src={lead.image} alt={lead.title} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-800 line-clamp-1 group-hover:text-blue-600 transition-colors">
                          {lead.title}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {lead.quantity} • {lead.country}
                        </p>
                        <p className="text-[9.5px] text-emerald-600 font-extrabold mt-0.5">
                          Posted {lead.postedAt}
                        </p>
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-extrabold text-[10px] border border-emerald-200 shrink-0">
                      {lead.type}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setPostLeadModalOpen(true)}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0f52ba] text-white font-bold text-xs shadow-md hover:bg-[#0d47a1] transition-all"
              >
                <Plus className="h-4 w-4" /> Post a Trade Lead
              </button>
            </div>

          </div>
        </section>

        {/* 5. B2B CATALOG GRID */}
        <section id="b2b-products" className="bg-[#fafbfc] py-12 border-b border-slate-200/80">
          <div className="mx-auto max-w-[1600px] px-6 lg:px-10 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-200">
              <div>
                <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <Package className="w-5 h-5 text-[#15803d]" />
                  Trending Global Factory Wholesale Catalog
                </h2>
                <p className="text-xs text-slate-500 font-medium">Verified factory items sourced directly from international manufacturers</p>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-2xs focus:outline-none"
                >
                  <option value="All">All B2B Categories</option>
                  {b2bCategories.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setSelectedCategory("All")}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#15803d] text-white text-xs font-extrabold hover:bg-[#0e622e] transition-all shadow-md active:scale-95 shrink-0"
                >
                  <span>View All Wholesale Items</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4">
              {filteredProducts.map((p) => {
                const isWishlisted = wishlist.includes(p.id);
                return (
                  <div
                    key={p.id}
                    onClick={() => openRfqModal(p)}
                    className="group bg-white rounded-2xl border border-slate-200/90 p-3 flex flex-col justify-between hover:shadow-xl hover:border-emerald-500/40 transition-all duration-300 cursor-pointer"
                  >
                    <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-50 mb-2.5">
                      <Image
                        src={p.image}
                        alt={p.title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className={`absolute top-2 left-2 ${p.badgeColor} text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-xs`}>
                        {p.badge}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => toggleWishlist(p.id, e)}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 text-slate-400 hover:text-red-500 transition-colors shadow-2xs"
                      >
                        <Heart className={`w-3.5 h-3.5 ${isWishlisted ? "fill-red-500 text-red-500" : ""}`} />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[9px] font-black uppercase text-[#15803d] tracking-wider block truncate">
                        {p.category} • {p.country}
                      </span>
                      <h4 className="text-xs font-bold text-slate-800 line-clamp-2 leading-tight group-hover:text-[#15803d] transition-colors">
                        {p.title}
                      </h4>
                      
                      <div className="pt-1.5 border-t border-slate-100 flex items-baseline justify-between">
                        <div>
                          <p className="text-sm font-black text-slate-900">
                            ${p.priceUSD.toLocaleString()}
                          </p>
                          <p className="text-[10px] font-extrabold text-emerald-700">
                            ~{p.priceETB}
                          </p>
                        </div>
                        <span className="text-[10px] font-semibold text-slate-500">
                          {p.moq}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openRfqModal(p);
                        }}
                        className="w-full mt-2 py-2 rounded-xl bg-emerald-50 text-[#15803d] font-bold text-xs hover:bg-emerald-600 hover:text-white transition-all text-center flex items-center justify-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" /> Request Quote
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. B2B WHOLESALE SOURCING CTA & LOGISTICS PARTNERS */}
        <section className="bg-white py-16 border-b border-slate-200">
          <div className="mx-auto max-w-[1600px] px-6 lg:px-10 space-y-12">
            
            {/* CTA Banner Card */}
            <div className="rounded-3xl bg-gradient-to-r from-[#0b1f17] via-[#0e3023] to-[#051c14] text-white p-8 lg:p-12 shadow-2xl relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-8 border border-emerald-900/50">
              <div className="space-y-4 max-w-2xl relative z-10">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-extrabold border border-emerald-500/30">
                  <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400 animate-bounce" /> Fast Direct Factory Quotations
                </span>
                <h2 className="text-3xl xl:text-4xl font-black leading-tight tracking-tight">
                  Grow Your Business Globally
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Join thousands of companies already trading worldwide. Submit custom bulk manufacturing requests or OEM products with 100% Escrow trade protection.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => setPostLeadModalOpen(true)}
                    className="px-8 py-3.5 rounded-full bg-[#15803d] text-white text-xs font-extrabold hover:bg-[#0e622e] transition-all shadow-xl hover:scale-105 active:scale-95 flex items-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    Submit Bulk RFQ Request
                  </button>
                  <Link
                    href="/onboarding/international-b2b"
                    className="px-8 py-3.5 rounded-full bg-white/10 text-white text-xs font-extrabold border border-white/20 hover:bg-white/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
                  >
                    <Handshake className="w-4 h-4 text-emerald-400" />
                    Become Verified Supplier
                  </Link>
                </div>
              </div>

              {/* Security & Partner Guarantee Badge */}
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

            {/* Strategic Partners Row */}
            <div className="pt-4">
              <PartnersRow />
            </div>

          </div>
        </section>

      </div>

      {/* MOBILE BOTTOM TAB BAR */}
      <MobileBottomTabBar />

      {/* MODAL: RFQ SUBMISSION */}
      {rfqModalOpen && selectedProduct && (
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
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Quotation Request Submitted!
                </h3>
                <p className="text-xs text-slate-500">
                  Supplier <span className="font-bold">{selectedProduct.supplier.name}</span> will review and respond with commercial pricing shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRfqSubmit} className="space-y-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-emerald-600">
                    B2B Commercial RFQ
                  </span>
                  <h3 className="text-base font-bold text-slate-900 line-clamp-1">
                    {selectedProduct.title}
                  </h3>
                  <p className="text-xs text-slate-500">Supplier: {selectedProduct.supplier.name}</p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Required Quantity ({selectedProduct.moq})
                    </label>
                    <input
                      type="text"
                      value={rfqQuantity}
                      onChange={(e) => setRfqQuantity(e.target.value)}
                      placeholder="e.g. 500 units"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Target Destination & Specifications
                    </label>
                    <textarea
                      rows={3}
                      value={rfqNotes}
                      onChange={(e) => setRfqNotes(e.target.value)}
                      placeholder="Specify port of destination, custom specs, delivery timeline..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-all"
                >
                  <Send className="h-4 w-4" /> Send Request for Quote
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL: POST A TRADE LEAD */}
      {postLeadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <button
              type="button"
              onClick={() => setPostLeadModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            {leadSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Trade Lead Published!
                </h3>
                <p className="text-xs text-slate-500">
                  Your buying requirement is now published to verified global suppliers.
                </p>
              </div>
            ) : (
              <form onSubmit={handleLeadSubmit} className="space-y-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-blue-600">
                    Commercial Sourcing
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    Post a Buying Trade Lead
                  </h3>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Product Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ethiopian Arabica Coffee Beans"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Quantity
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 5,000 MT"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Destination
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Germany"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Detailed Specs & Requirements
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Specify packaging, quality grade, shipping terms..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0f52ba] hover:bg-[#0d47a1] text-white font-bold text-xs shadow-md transition-all"
                >
                  <Send className="h-4 w-4" /> Publish Buying Trade Lead
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
