"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { B2B_MARKETPLACE_CATEGORIES } from "@/features/marketplaces/data/marketplace-categories";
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
  MapPin,
  Mail,
  PhoneCall,
  Briefcase,
  Grid,
  MessageCircle,
} from "lucide-react";
import { PartnersRow } from "@/features/home/components/partners-row";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { SmartLeadModal } from "@/components/smart-lead-modal";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/* ═══════════════════════════════════════════════════════════════
   TYPES & DATA
   ═══════════════════════════════════════════════════════════════ */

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

const RECOMMENDED_PACKAGES = [
  {
    id: "pkg-1",
    name: "Package 1: Starter B2B",
    price: "15,900",
    description: "Essential package for verified supplier listing & basic leads.",
    popular: false,
    highlights: ["12 Verified Buyer Leads/yr", "Directory Listing", "Basic Contact Support"],
  },
  {
    id: "pkg-2",
    name: "Package 2: Standard Exporter",
    price: "35,000",
    description: "Most popular for growing exporters and wholesalers.",
    popular: true,
    highlights: ["20 Direct Buyer Connections/yr", "Physical Expo Invitation", "Verified Audit Badge"],
  },
  {
    id: "pkg-3",
    name: "Package 3: Premium Partner",
    price: "75,000",
    description: "Maximum visibility & physical booth access.",
    popular: false,
    highlights: ["Unlimited Profile Unlocks", "Physical Booth Space", "Video Promo & Sourcing Desk"],
  },
  {
    id: "pkg-4",
    name: "Package 4: Enterprise",
    price: "120,000",
    description: "Enterprise tier for large international trade houses.",
    popular: false,
    highlights: ["Priority Matchmaking", "Trade History Audits", "Custom Escrow Support"],
  },
];

const VERIFIED_SUPPLIERS_DATABASE: VerifiedSupplier[] = [
  {
    id: "sup-1",
    name: "Cargill Ethiopia Ltd.",
    category: "Agriculture & Commodities",
    country: "Ethiopia",
    rating: 4.9,
    badge: "Verified Exporter",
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
    badge: "Gold Exporter",
    logoText: "Olam",
    logoBg: "bg-emerald-600 text-white",
    moq: "5 Tons",
    responseTime: "< 1 Hour",
  },
  {
    id: "sup-3",
    name: "Eferata Import & Export PLC",
    category: "Pulses, Oilseeds & Resins",
    country: "Ethiopia",
    rating: 4.9,
    badge: "Verified Exporter",
    logoText: "Eferata",
    logoBg: "bg-teal-800 text-white",
    moq: "1 Container",
    responseTime: "< 1 Hour",
  },
  {
    id: "sup-4",
    name: "Abinet Yemariam Spices & Flour",
    category: "Spices & Food Processing",
    country: "Ethiopia",
    rating: 4.8,
    badge: "Verified Processor",
    logoText: "Abinet",
    logoBg: "bg-amber-800 text-white",
    moq: "100 kg",
    responseTime: "< 2 Hours",
  },
  {
    id: "sup-5",
    name: "Ziway Rose Farms",
    category: "Fresh Cut Horticulture",
    country: "Ethiopia",
    rating: 4.9,
    badge: "Fresh Producer",
    logoText: "Ziway",
    logoBg: "bg-rose-700 text-white",
    moq: "5,000 Stems",
    responseTime: "< 1 Hour",
  },
  {
    id: "sup-6",
    name: "Derba Midroc Cement PLC",
    category: "Construction & Building Materials",
    country: "Ethiopia",
    rating: 4.8,
    badge: "Bulk Manufacturer",
    logoText: "Derba",
    logoBg: "bg-slate-800 text-white",
    moq: "50 Tons",
    responseTime: "< 4 Hours",
  },
  {
    id: "sup-7",
    name: "BASF SE Chemical Corp.",
    category: "Chemicals & Raw Materials",
    country: "Germany",
    rating: 4.8,
    badge: "Global Supplier",
    logoText: "BASF",
    logoBg: "bg-blue-900 text-white",
    moq: "500 Kg",
    responseTime: "< 3 Hours",
  },
  {
    id: "sup-8",
    name: "Weifang Heavy Industry Co.",
    category: "Machinery & Agricultural Equipment",
    country: "China",
    rating: 4.8,
    badge: "Top Machinery OEM",
    logoText: "Weifang",
    logoBg: "bg-red-800 text-white",
    moq: "1 Unit",
    responseTime: "< 2 Hours",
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

const GLOBAL_PARTNER_LOGOS = [
  { name: "Siemens", logo: "/Partners/p1.png" },
  { name: "Samsung", logo: "/Partners/p2.png" },
  { name: "Cargill", logo: "/Partners/p3.png" },
  { name: "BASF", logo: "/Partners/p4.png" },
  { name: "Alibaba", logo: "/Partners/p5.png" },
  { name: "ArcelorMittal", logo: "/Partners/p6.png" },
  { name: "Nestlé", logo: "/Partners/p7.png" },
  { name: "Unilever", logo: "/Partners/p8.png" },
  { name: "DHL Logistics", logo: "/Partners/p9.png" },
  { name: "Toyota Tsusho", logo: "/Partners/p10.png" },
  { name: "Maersk Line", logo: "/Partners/p11.png" },
  { name: "Schneider Electric", logo: "/Partners/p12.png" },
];

export default function EnhancedB2BMarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const resolvedParams = React.use(searchParams);
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = authClient.useSession();

  const requireAuth = () => {
    if (!session?.user) {
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(pathname || "/marketplace/b2b")}`);
      return false;
    }
    return true;
  };

  // State variables
  const [searchQuery, setSearchQuery] = useState("");
  const [searchType, setSearchType] = useState<"Products" | "Suppliers" | "Companies" | "RFQs">("Products");
  const [selectedCategory, setSelectedCategory] = useState<string>(resolvedParams.category || "All");
  const [selectedRegion, setSelectedRegion] = useState<string>("All Regions");
  const [trackedCategoryParam, setTrackedCategoryParam] = useState(resolvedParams.category);

  if (resolvedParams.category !== trackedCategoryParam) {
    setTrackedCategoryParam(resolvedParams.category);
    setSelectedCategory(resolvedParams.category || "All");
  }
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [rfqSidebarCollapsed, setRfqSidebarCollapsed] = useState(false);
  const oldListingsScrollRef = useRef<HTMLDivElement>(null);

  const scrollOldListings = (direction: "left" | "right") => {
    if (oldListingsScrollRef.current) {
      const amount = direction === "left" ? -340 : 340;
      oldListingsScrollRef.current.scrollBy({ left: amount, behavior: "smooth" });
    }
  };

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
  const [mobileCatSheetOpen, setMobileCatSheetOpen] = useState(false);
  const [rfqList, setRfqList] = useState<RFQItem[]>(INITIAL_RFQS);
  const [rfqSuccess, setRfqSuccess] = useState(false);
  const [supplierMsgSuccess, setSupplierMsgSuccess] = useState(false);
  const [profileGatingModalOpen, setProfileGatingModalOpen] = useState(false);
  const [selectedSupplierForGating, setSelectedSupplierForGating] = useState<VerifiedSupplier | null>(null);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [selectedSupplierForLead, setSelectedSupplierForLead] = useState<VerifiedSupplier | null>(null);
  const [selectedPkgForLead, setSelectedPkgForLead] = useState<any>(null);
  const [liveStats, setLiveStats] = useState({
    rfqs: 12450,
    products: 8950,
    buyers: 53000,
    online: 1892,
  });
  const [dbB2bProducts, setDbB2bProducts] = useState<any[]>([]);

  React.useEffect(() => {
    async function fetchLiveB2bProducts() {
      try {
        const res = await fetch("/api/admin/products?status=Approved");
        const data = await res.json();
        if (res.ok && data.products && data.products.length > 0) {
          const approvedOnly = data.products.filter(
            (p: any) => !p.status || p.status.toLowerCase() === "approved"
          );
          setDbB2bProducts(approvedOnly);
        }
      } catch (err) {
        console.error("Failed to fetch live B2B products:", err);
      }
    }
    fetchLiveB2bProducts();
  }, []);

  const activeListings = dbB2bProducts.filter(
    (p: any) => !p.status || p.status.toLowerCase() === "approved"
  );

  // Unified B2B Products List (Combining real TradeEthiopia listings & Verified Wholesale Offers)
  const UNIFIED_B2B_PRODUCTS = [
    ...activeListings.map((item: any) => ({
      id: String(item.id),
      title: item.productName || item.title,
      subtitle: item.quality || item.subtitle,
      category: item.category || "Agriculture & Food",
      price: item.price || "Inquire Bulk Price",
      moq: item.quantity || item.moq || "1 container",
      image: item.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
      supplier: (item.email ? item.email.split("@")[0] : "Ethiopian Supplier"),
      location: item.location || "Ethiopia",
      country: "Ethiopia",
      badge: item.status || "Approved",
      badgeColor: "bg-emerald-700 text-white",
      detailUrl: `/marketplace/b2b/product/${item.id}`,
    })),
  ];

  // Filter real verified Ethiopian export listings dynamically based on search & category
  const filteredProducts = UNIFIED_B2B_PRODUCTS.filter((item) => {
    const matchesCategory =
      selectedCategory === "All" || item.category === selectedCategory;

    let matchesRegion = true;
    if (selectedRegion === "Ethiopia") {
      matchesRegion = item.location.includes("Ethiopia") || item.country === "Ethiopia";
    } else if (selectedRegion === "Europe") {
      matchesRegion = item.location.includes("Germany") || item.country === "Germany";
    } else if (selectedRegion === "Asia Sourcing") {
      matchesRegion = item.location.includes("China") || item.country === "China";
    }

    const matchesSearch =
      !searchQuery.trim() ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.supplier.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesRegion && matchesSearch;
  });

  const toggleWishlist = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openRfqModal = () => {
    if (!requireAuth()) return;
    setRfqModalOpen(true);
  };

  const openRfqModalWithProduct = (productTitle: string, moqText: string) => {
    if (!requireAuth()) return;
    setRfqPrepopulate({ title: productTitle, quantity: moqText });
    setRfqModalOpen(true);
  };

  const handleRfqSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const phone = formData.get("phone") as string;
    const email = formData.get("email") as string;
    const title = formData.get("title") as string;
    const quantity = formData.get("quantity") as string;
    const country = formData.get("country") as string;
    const specs = formData.get("specs") as string;

    try {
      await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name || "Anonymous Buyer",
          phone,
          email: email || undefined,
          itemRequested: title || "Bulk Purchase Order",
          requestedAmount: quantity || "100 Units",
          budget: country,
          notes: specs,
          source: "SERVICE_REQUEST",
        }),
      });
    } catch (err) {
      console.error("Failed to persist RFQ lead:", err);
    }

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
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans pt-[64px] md:pt-[104px] pb-0">

      {/* ═══════════════════════════════════════════════════════════
          MOBILE APPLICATION B2B VIEW (ONLY DISPLAYED ON MOBILE SCREENS)
          ═══════════════════════════════════════════════════════════ */}
      <div className="block md:hidden bg-[#f4f6f8] text-slate-900 pb-0 space-y-6">

        {/* 1. MOBILE HERO BANNER */}
        <section className="relative w-full bg-[#0c244b] text-white pt-6 pb-8 px-4 rounded-b-[2.5rem] shadow-xl overflow-hidden">
          <div className="absolute inset-0 opacity-40 pointer-events-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/b2b-hero-banner.png" alt="Hero" className="h-full w-full object-cover" />
          </div>

          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-[#2dd4bf] text-[10px] font-black border border-teal-400/30 uppercase tracking-wider">
              <span>🏷️ GLOBAL B2B TRADE PLATFORM</span>
            </div>

            <h1 className="text-2xl font-black text-white leading-tight">
              Trade Globally.<br />
              <span className="text-[#2dd4bf]">Grow Boundlessly.</span>
            </h1>

            <p className="text-xs text-slate-300 font-medium leading-relaxed">
              Connect with verified suppliers, quality products & reliable buyers from 200+ countries.
            </p>

            {/* Floating Search Pill */}
            <div className="p-1.5 rounded-2xl bg-white shadow-2xl border border-slate-200 flex items-center gap-2 text-slate-900 mt-2">
              <div className="flex-1 flex items-center gap-2 px-2.5">
                <Search className="h-4 w-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, suppliers, companies..."
                  className="w-full py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none font-medium"
                />
              </div>
              <button
                type="button"
                onClick={() => router.push(`/marketplace/b2b/products?q=${encodeURIComponent(searchQuery)}`)}
                className="h-9 w-9 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white flex items-center justify-center shadow-md shrink-0 active:scale-95"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* 2. QUICK ACTION PILLS (5 Icon Buttons) */}
        <section className="px-4">
          <div className="grid grid-cols-5 gap-2">
            {[
              { label: "Products", href: "/marketplace/b2b/products", icon: Package, color: "text-[#0d9488]", bg: "bg-teal-50 border-teal-200" },
              { label: "Suppliers", href: "/marketplace/b2b/suppliers", icon: UserCheck, color: "text-blue-600", bg: "bg-blue-50 border-blue-200" },
              { label: "RFQ", action: openRfqModal, icon: FileText, color: "text-amber-600", bg: "bg-amber-50 border-amber-200" },
              { label: "Services", href: "#b2b-services", icon: Briefcase, color: "text-purple-600", bg: "bg-purple-50 border-purple-200" },
              { label: "Categories", action: () => setMobileCatSheetOpen(true), icon: Grid, color: "text-indigo-600", bg: "bg-indigo-50 border-indigo-200" },
            ].map((item, idx) => (
              item.href ? (
                <Link
                  key={idx}
                  href={item.href}
                  className="flex flex-col items-center justify-center p-2 rounded-2xl bg-white border border-slate-200/80 shadow-2xs text-center space-y-1.5 active:scale-95 transition"
                >
                  <div className={`h-10 w-10 rounded-xl ${item.bg} border flex items-center justify-center ${item.color}`}>
                    <item.icon className="w-5 h-5" />
                  </div>
                  <span className="text-[9.5px] font-extrabold text-slate-700">{item.label}</span>
                </Link>
              ) : (
                <button
                  key={idx}
                  type="button"
                  onClick={item.action}
                  className="flex flex-col items-center justify-center p-2 rounded-2xl bg-white border border-slate-200/80 shadow-2xs text-center space-y-1.5 active:scale-95 transition"
                >
                  <div className={`h-10 w-10 rounded-xl ${item.bg} border flex items-center justify-center ${item.color}`}>
                    <item.icon className="w-5 h-5" />
                  </div>
                  <span className="text-[9.5px] font-extrabold text-slate-700">{item.label}</span>
                </button>
              )
            ))}
          </div>
        </section>

        {/* 3. KEY STAT METRICS STRIP */}
        <section className="px-4">
          <div className="flex items-center justify-around py-3 px-2 rounded-2xl bg-white border border-slate-200/80 shadow-2xs text-center">
            <div>
              <Globe className="w-4 h-4 text-blue-600 mx-auto mb-0.5" />
              <div className="text-xs font-black text-slate-900">200+</div>
              <div className="text-[8px] text-slate-400 font-bold">Countries</div>
            </div>
            <div className="h-5 w-[1px] bg-slate-200" />
            <div>
              <Building2 className="w-4 h-4 text-slate-700 mx-auto mb-0.5" />
              <div className="text-xs font-black text-slate-900">2M+</div>
              <div className="text-[8px] text-slate-400 font-bold">Companies</div>
            </div>
            <div className="h-5 w-[1px] bg-slate-200" />
            <div>
              <Package className="w-4 h-4 text-[#0d9488] mx-auto mb-0.5" />
              <div className="text-xs font-black text-slate-900">20M+</div>
              <div className="text-[8px] text-slate-400 font-bold">Products</div>
            </div>
            <div className="h-5 w-[1px] bg-slate-200" />
            <div>
              <ShieldCheck className="w-4 h-4 text-emerald-600 mx-auto mb-0.5" />
              <div className="text-xs font-black text-slate-900">$10B+</div>
              <div className="text-[8px] text-slate-400 font-bold">Trade Value</div>
            </div>
            <div className="h-5 w-[1px] bg-slate-200" />
            <div>
              <CheckCircle2 className="w-4 h-4 text-[#0d9488] mx-auto mb-0.5" />
              <div className="text-xs font-black text-slate-900">98%</div>
              <div className="text-[8px] text-slate-400 font-bold">Satisfaction</div>
            </div>
          </div>
        </section>

        {/* 4. TOP CATEGORIES SECTION */}
        <section id="top-categories" className="space-y-3">
          <div className="flex items-center justify-between px-4">
            <h2 className="text-sm font-black text-slate-900">Shop by Category</h2>
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              className="text-xs font-bold text-[#0d9488] hover:underline flex items-center gap-0.5"
            >
              <span>Reset</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="flex gap-2.5 overflow-x-auto px-4 pb-1 no-scrollbar" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
            {B2B_MARKETPLACE_CATEGORIES.map((cat) => {
              const count = UNIFIED_B2B_PRODUCTS.filter((p) => p.category === cat.id).length;
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(isSelected ? "All" : cat.id);
                    document.getElementById("featured-products")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className={`flex w-[92px] flex-shrink-0 flex-col items-center gap-2 rounded-2xl border p-3 text-center transition active:scale-95 ${isSelected
                    ? "bg-[#0d9488] border-[#0d9488] shadow-md"
                    : "bg-white border-slate-200/80 shadow-2xs hover:border-teal-300"
                    }`}
                >
                  <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${isSelected ? "bg-white/20 text-white" : "bg-teal-50 text-[#0d9488]"}`}>
                    <cat.icon className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className={`text-[10px] font-extrabold leading-tight ${isSelected ? "text-white" : "text-slate-800"}`}>{cat.label}</p>
                    <p className={`text-[8.5px] font-bold mt-0.5 ${isSelected ? "text-white/70" : "text-slate-400"}`}>{count} listing{count === 1 ? "" : "s"}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 5. FEATURED PRODUCTS SECTION */}
        <section id="featured-products" className="px-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-900">Featured Products</h2>
            <Link href="/marketplace/b2b/products" className="text-xs font-bold text-[#0d9488] hover:underline flex items-center gap-0.5">
              <span>View all</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {UNIFIED_B2B_PRODUCTS.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                href={item.detailUrl}
                className="group relative flex flex-col justify-between rounded-2xl bg-white p-2.5 border border-slate-200/80 shadow-2xs active:scale-95 transition space-y-2"
              >
                <div className="relative w-full h-32 rounded-xl overflow-hidden bg-slate-100 border border-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.image} alt={item.title} className="h-full w-full object-cover group-hover:scale-105 transition" />
                  <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-emerald-700 text-white text-[8.5px] font-black">
                    Hot
                  </span>
                  <button
                    type="button"
                    onClick={(e) => toggleWishlist(item.id, e)}
                    className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-slate-400"
                  >
                    <Heart className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-0.5">
                  <h3 className="text-xs font-extrabold text-slate-900 truncate">{item.title}</h3>
                  <p className="text-[10px] text-slate-500 font-medium truncate">{item.location}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-black text-[#0d9488]">{item.price}</span>
                    <span className="text-[9px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">{item.moq}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

      </div>

      {/* ═══════════════════════════════════════════════════════════
          DESKTOP VIEW (ONLY DISPLAYED ON DESKTOP SCREENS)
          ═══════════════════════════════════════════════════════════ */}
      <div className="hidden md:block">

        {/* ═══════════════════════════════════════════════════════════
          HERO SECTION: FULL-WIDTH EDGE-TO-EDGE (Interactive Scope & Search)
          ═══════════════════════════════════════════════════════════ */}
        <section className="relative w-full overflow-hidden bg-slate-950 text-white min-h-[460px] flex items-center py-10 px-4 sm:px-6 lg:px-12 border-b border-slate-800 shadow-xl">

          {/* Background Graphic & Soft Fade Gradient Overlays */}
          <div className="absolute inset-0 z-0">
            <Image
              src="/images/b2b-hero-banner.png"
              alt="Global B2B Digital Trade Network"
              fill
              className="object-cover opacity-100 object-right lg:object-center"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/75 via-45% to-transparent z-10" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent z-10" />
          </div>

          <div className="mx-auto w-full max-w-[1600px] relative z-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">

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

                {/* Custom Dropdown Menu for Scope Selection */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="hidden sm:flex items-center gap-1.5 border-l border-slate-200 pl-3 pr-2.5 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition cursor-pointer"
                    >
                      {searchType === "Products" && <Package className="h-3.5 w-3.5 text-[#0d9488]" />}
                      {searchType === "Suppliers" && <UserCheck className="h-3.5 w-3.5 text-blue-600" />}
                      {searchType === "Companies" && <Building2 className="h-3.5 w-3.5 text-amber-600" />}
                      {searchType === "RFQs" && <FileText className="h-3.5 w-3.5 text-purple-600" />}
                      <span>{searchType}</span>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44 rounded-2xl p-1.5 bg-white border border-slate-200 shadow-xl space-y-0.5 z-50">
                    <DropdownMenuItem
                      onClick={() => setSearchType("Products")}
                      className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-bold transition flex items-center justify-between ${searchType === "Products" ? "bg-teal-50 text-[#0d9488]" : "text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      <div className="flex items-center gap-2">
                        <Package className="h-3.5 w-3.5 text-[#0d9488]" />
                        <span>Products</span>
                      </div>
                      {searchType === "Products" && <Check className="h-3.5 w-3.5 text-[#0d9488]" />}
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => setSearchType("Suppliers")}
                      className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-bold transition flex items-center justify-between ${searchType === "Suppliers" ? "bg-blue-50 text-blue-700" : "text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-3.5 w-3.5 text-blue-600" />
                        <span>Suppliers</span>
                      </div>
                      {searchType === "Suppliers" && <Check className="h-3.5 w-3.5 text-blue-600" />}
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => setSearchType("Companies")}
                      className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-bold transition flex items-center justify-between ${searchType === "Companies" ? "bg-amber-50 text-amber-700" : "text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      <div className="flex items-center gap-2">
                        <Building2 className="h-3.5 w-3.5 text-amber-600" />
                        <span>Companies</span>
                      </div>
                      {searchType === "Companies" && <Check className="h-3.5 w-3.5 text-amber-600" />}
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => setSearchType("RFQs")}
                      className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-bold transition flex items-center justify-between ${searchType === "RFQs" ? "bg-purple-50 text-purple-700" : "text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="h-3.5 w-3.5 text-purple-600" />
                        <span>RFQs</span>
                      </div>
                      {searchType === "RFQs" && <Check className="h-3.5 w-3.5 text-purple-600" />}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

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
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition border ${searchQuery === tag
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
                    onClick={openRfqModal}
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
        {/* ═══════════════════════════════════════════════════════════
          B2B TRUST & SERVICES RIBBON (FULL-WIDTH EDGE-TO-EDGE BAR MATCHING AFRICA MARKETPLACE STYLE)
          ═══════════════════════════════════════════════════════════ */}
        <section id="b2b-services" className="w-full bg-[#f2f6f4] border-b border-slate-200/90 py-3.5 px-4 sm:px-6 lg:px-12">
          <div className="mx-auto w-full max-w-[1600px] flex flex-wrap lg:flex-nowrap items-center justify-between gap-6">

            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0">
                <UserCheck className="h-4.5 w-4.5" />
              </div>
              <div>
                <h5 className="text-xs font-extrabold text-slate-900 leading-tight">Verified Businesses</h5>
                <p className="text-[10px] text-slate-500 font-medium">Trusted & verified sellers across Africa & Global</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0">
                <Lock className="h-4.5 w-4.5" />
              </div>
              <div>
                <h5 className="text-xs font-extrabold text-slate-900 leading-tight">Secure Payments</h5>
                <p className="text-[10px] text-slate-500 font-medium">Safe & encrypted transactions</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0">
                <Truck className="h-4.5 w-4.5" />
              </div>
              <div>
                <h5 className="text-xs font-extrabold text-slate-900 leading-tight">Fast Shipping</h5>
                <p className="text-[10px] text-slate-500 font-medium">Reliable delivery across 200+ countries</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-900 leading-tight">Trade Assurance</div>
                <div className="text-[10px] text-slate-500 font-medium">Protection for buyers and sellers</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0">
                <Headphones className="h-4.5 w-4.5" />
              </div>
              <div>
                <h5 className="text-xs font-extrabold text-slate-900 leading-tight">24/7 Support</h5>
                <p className="text-[10px] text-slate-500 font-medium">We&apos;re here to help you grow</p>
              </div>
            </div>

          </div>
        </section>

        <main className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8 xl:px-12 space-y-8 mt-8">

          {/* ═══════════════════════════════════════════════════════════
            MAIN 4-COLUMN B2B SOURCING GRID SECTION
            ═══════════════════════════════════════════════════════════ */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">

            {/* COLUMN 1: TOP CATEGORIES FILTER (3 Cols - Sticky / Fixed on Scroll) */}
            <div id="top-categories" className="lg:col-span-3 sticky top-[112px] self-start space-y-4 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs z-30">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900">Top Categories</h3>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("All")}
                    className={`text-xs font-bold ${selectedCategory === "All" ? "text-slate-400" : "text-[#0d9488] hover:underline"
                      }`}
                  >
                    Reset filter
                  </button>
                </div>

                <div className="space-y-2 pt-3 max-h-[420px] overflow-y-auto pr-1 no-scrollbar" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
                  {B2B_MARKETPLACE_CATEGORIES.map((cat) => {
                    const count = UNIFIED_B2B_PRODUCTS.filter((p) => p.category === cat.id).length;
                    const isSelected = selectedCategory === cat.id;
                    return (
                      <div
                        key={cat.id}
                        onClick={() => setSelectedCategory(isSelected ? "All" : cat.id)}
                        className={`flex items-center gap-3 p-2.5 rounded-2xl transition cursor-pointer border ${isSelected
                          ? "bg-teal-50/80 border-teal-300 shadow-2xs"
                          : "bg-white border-transparent hover:bg-slate-50"
                          }`}
                      >
                        <div className="h-9 w-9 rounded-xl bg-teal-50 text-[#0d9488] flex items-center justify-center flex-shrink-0">
                          <cat.icon className="h-4.5 w-4.5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">{cat.label}</div>
                          <div className="text-[10px] text-slate-400 font-medium">{count} listing{count === 1 ? "" : "s"}</div>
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
                className={`w-full py-2.5 rounded-xl font-bold text-xs shadow-md transition-all active:scale-95 ${selectedCategory === "All"
                  ? "bg-[#0d9488] hover:bg-[#0f766e] text-white"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                  }`}
              >
                {selectedCategory === "All" ? "Explore All Categories" : `Showing: ${selectedCategory}`}
              </button>
            </div>

            {/* COLUMN 2: FEATURED PRODUCTS GRID (6 Cols standard, expands to 9 Cols when RFQ sidebar is collapsed) */}
            <div id="featured-products" className={`${rfqSidebarCollapsed ? "lg:col-span-9" : "lg:col-span-6"} space-y-4 transition-all duration-300`}>
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">Featured Products</h3>
                    <span className="px-2 py-0.5 rounded-md bg-teal-50 text-[#0d9488] border border-teal-200 text-[10px] font-extrabold">
                      {filteredProducts.length} Verified
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium mt-0.5">Direct offers from verified Ethiopian exporters — request a quote instantly</p>
                </div>

                {/* Single-Row Flag/Region Logo Only Filters (No Text Labels) */}
                <div className="flex items-center gap-1.5 flex-nowrap">
                  {rfqSidebarCollapsed && (
                    <button
                      type="button"
                      onClick={() => setRfqSidebarCollapsed(false)}
                      className="h-7 px-2 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-[#0d9488] text-[10.5px] font-bold transition flex items-center gap-1 shadow-2xs active:scale-95 mr-1"
                      title="Show RFQs Sidebar"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">RFQs</span>
                    </button>
                  )}
                  {[
                    { name: "All Regions", flag: "🌐" },
                    { name: "Ethiopia", flag: "🇪🇹" },
                    { name: "East Africa", flag: "🌍" },
                    { name: "Asia Sourcing", flag: "🇨🇳" },
                    { name: "Europe", flag: "🇪🇺" },
                    { name: "Americas", flag: "🇺🇸" },
                    { name: "Middle East", flag: "🇦🇪" },
                  ].map((reg) => (
                    <button
                      key={reg.name}
                      type="button"
                      onClick={() => setSelectedRegion(reg.name)}
                      title={reg.name}
                      className={`h-7.5 w-7.5 rounded-xl text-xs font-bold transition flex items-center justify-center border active:scale-95 ${selectedRegion === reg.name
                        ? "bg-[#0d9488] text-white border-[#0d9488] shadow-2xs scale-105"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                    >
                      <span>{reg.flag}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Verified Listings Grid (3 cols standard, 4 cols when RFQ sidebar is collapsed) */}
              <div className={`grid grid-cols-1 sm:grid-cols-2 ${rfqSidebarCollapsed ? "xl:grid-cols-4" : "xl:grid-cols-3"} gap-4`}>
                {(showAllProducts ? filteredProducts : filteredProducts.slice(carouselIndex, carouselIndex + 6)).map((item) => {
                  const isFav = !!wishlist[item.id];
                  return (
                    <div
                      key={item.id}
                      className="group relative flex flex-col justify-between rounded-2xl bg-white p-3.5 border border-slate-200/80 shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300"
                    >
                      <Link href={item.detailUrl} className="block space-y-2">
                        <div className="relative w-full h-38 sm:h-42 rounded-xl overflow-hidden bg-slate-50 border border-slate-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.image}
                            alt={item.title}
                            className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/images/spices-bundle.png";
                            }}
                          />
                          <span className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[9px] font-black flex items-center gap-1 shadow-sm ${item.badgeColor}`}>
                            <ShieldCheck className="h-2.5 w-2.5" /> {item.badge}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => toggleWishlist(item.id, e)}
                            className={`absolute top-2 right-2 flex h-6.5 w-6.5 items-center justify-center rounded-full bg-white/85 backdrop-blur-xs transition shadow-2xs ${isFav ? "text-rose-500 fill-rose-500" : "text-slate-400 hover:text-slate-700"
                              }`}
                          >
                            <Heart className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                            <span className="text-emerald-700 font-extrabold bg-emerald-50 px-1.5 py-0.5 rounded-md">{item.category}</span>
                            <span className="truncate">📍 {item.location}</span>
                          </div>

                          <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 line-clamp-1 leading-tight group-hover:text-emerald-700 transition">
                            {item.title}
                          </h4>
                          <p className="text-[10px] text-slate-500 font-medium line-clamp-1">{item.subtitle}</p>

                          <div className="flex items-center justify-between pt-1 text-xs">
                            <span className="font-extrabold text-emerald-700">{item.price}</span>
                            <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/70">{item.moq}</span>
                          </div>
                        </div>
                      </Link>

                      {/* Dual Action Buttons */}
                      <div className="mt-3 pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2">
                        <Link
                          href={item.detailUrl}
                          className="w-full py-2 rounded-xl bg-[#0c244b] hover:bg-emerald-600 text-white text-[11px] font-extrabold transition flex items-center justify-center gap-1 shadow-2xs"
                        >
                          <span>View Detail</span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>

                        <button
                          type="button"
                          onClick={() => openRfqModalWithProduct(item.title, item.moq)}
                          className="w-full py-2 rounded-xl bg-teal-50 hover:bg-[#0d9488] text-[#0d9488] hover:text-white text-[11px] font-extrabold transition flex items-center justify-center gap-1 border border-teal-200/80 active:scale-95"
                        >
                          <Send className="h-3 w-3" />
                          <span>Quote</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {filteredProducts.length === 0 && (
                <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-white py-14 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-[#0d9488]">
                    <Package className="h-7 w-7" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">No listings in this category yet</p>
                    <p className="mt-1 text-xs font-medium text-slate-500 max-w-xs">
                      New verified suppliers are added regularly — try another category or check back soon.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("All")}
                    className="mt-1 px-4 py-2 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-bold shadow-sm transition"
                  >
                    Browse All Categories
                  </button>
                </div>
              )}

              {/* Bottom Pagination & Grid Expansion Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAllProducts((prev) => !prev)}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-bold text-xs shadow-2xs transition active:scale-95 inline-flex items-center gap-1.5"
                >
                  <span>{showAllProducts ? "Show Page Views" : `View All ${filteredProducts.length} Products`}</span>
                  <ChevronRight className={`h-4 w-4 transition-transform ${showAllProducts ? "-rotate-90" : "rotate-90"}`} />
                </button>

                {!showAllProducts && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCarouselIndex((prev) => (prev > 0 ? prev - 3 : 0))}
                      disabled={carouselIndex === 0}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1 shadow-2xs transition"
                      title="Previous Page"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>Prev</span>
                    </button>

                    <span className="text-xs font-extrabold text-slate-700 px-3 py-1 bg-white border border-slate-200 rounded-xl shadow-2xs">
                      Page {Math.floor(carouselIndex / 3) + 1} of {Math.ceil(filteredProducts.length / 3)}
                    </span>

                    <button
                      type="button"
                      onClick={() => setCarouselIndex((prev) => (prev + 3 < filteredProducts.length ? prev + 3 : prev))}
                      disabled={carouselIndex + 6 >= filteredProducts.length}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1 shadow-2xs transition"
                      title="Next Page"
                    >
                      <span>Next</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* ═══════════════════════════════════════════════════════════
                VERIFIED SUPPLIERS & MANUFACTURERS DIRECTORY SECTION
                ═══════════════════════════════════════════════════════════ */}
              <div id="verified-suppliers" className="space-y-4 pt-6 border-t border-slate-200">
                <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold text-slate-900">Verified Suppliers & Manufacturers</h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black border border-emerald-300">
                        ✓ Audit Verified
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Connect directly with audited Ethiopian exporters, factories, and global trade partners
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setAiModalOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs shadow-md transition flex items-center gap-1.5 active:scale-95"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Request Supplier Match</span>
                  </button>
                </div>

                {/* Verified Suppliers Directory Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {VERIFIED_SUPPLIERS_DATABASE.map((sup) => (
                    <div
                      key={sup.id}
                      className="group relative flex flex-col justify-between rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/90 dark:border-slate-800 shadow-2xs hover:shadow-xl hover:border-emerald-500/50 transition-all duration-300 space-y-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div
                            onClick={() => {
                              setSelectedSupplierForGating(sup);
                              setProfileGatingModalOpen(true);
                            }}
                            className={`h-11 w-11 rounded-full ${sup.logoBg} flex items-center justify-center font-extrabold text-xs shadow-sm ring-2 ring-emerald-500/20 shrink-0 cursor-pointer hover:scale-105 transition-transform tracking-wider`}
                          >
                            {sup.logoText.slice(0, 3).toUpperCase()}
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[9.5px] font-black flex items-center gap-1 shrink-0 whitespace-nowrap">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" /> Verified
                          </span>
                        </div>

                        <div
                          className="cursor-pointer space-y-0.5"
                          onClick={() => {
                            setSelectedSupplierForGating(sup);
                            setProfileGatingModalOpen(true);
                          }}
                        >
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-emerald-700 transition blur-[3.5px] select-none">
                              {sup.name}
                            </h4>
                            <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          </div>
                          <p className="text-[9.5px] font-extrabold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                            <span>🔒 Contact Sales / Package Required</span>
                          </p>
                          <p className="text-[10.5px] text-slate-500 font-medium line-clamp-1">{sup.badge} • {sup.category}</p>
                        </div>

                        <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300 pt-1.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-2 rounded-xl">
                          <div className="flex justify-between">
                            <span className="text-slate-400 font-medium">Origin</span>
                            <span className="font-bold text-slate-900 dark:text-white">📍 {sup.country}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 font-medium">Response</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">{sup.responseTime}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 font-medium">MOQ</span>
                            <span className="font-bold text-slate-900 dark:text-white">{sup.moq}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSupplierForLead(sup);
                          setSelectedPkgForLead(null);
                          setLeadModalOpen(true);
                        }}
                        className="w-full py-2.5 rounded-xl bg-[#0c244b] hover:bg-emerald-600 text-white text-xs font-extrabold transition flex items-center justify-center gap-1.5 shadow-md active:scale-95"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-teal-400" />
                        <span>Contact Supplier</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* COLUMN 3: LATEST RFQS & TRADEX TV LIVE EXPO (Collapsible Sidebar) */}
            {!rfqSidebarCollapsed && (
              <div id="latest-rfq" className="lg:col-span-3 sticky top-[112px] self-start space-y-3 bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs z-30 transition-all duration-300">
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-extrabold text-slate-900">Demanded Products</h3>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9.5px] font-black border border-amber-300">
                        Buyer Requests
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRfqSidebarCollapsed(true)}
                      className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition"
                      title="Collapse sidebar"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Sample Demanded Products Feed Cards */}
                  <div className="space-y-3">
                    {[
                      {
                        id: "dem-1",
                        title: "Fresh Avocado (Hass) Needed",
                        quantity: "2 Containers (FCL)",
                        country: "Rotterdam, Netherlands",
                        image: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
                        buyer: "European Agri Import GmbH",
                        time: "10 mins ago",
                      },
                      {
                        id: "dem-2",
                        title: "Sidama Grade 4 Coffee Needed",
                        quantity: "5 Containers",
                        country: "Jebel Ali, UAE",
                        image: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/hgo2kdwl1i9/view?project=66fa8216001614a2f7cd",
                        buyer: "Gulf Coffee Roasters FZ",
                        time: "25 mins ago",
                      },
                      {
                        id: "dem-3",
                        title: "Lupini Beans 99% Cleaned",
                        quantity: "1 Container (20ft)",
                        country: "Marseille, France",
                        image: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/y6q1w5050n/view?project=66fa8216001614a2f7cd",
                        buyer: "Medit Pulses Trade SAS",
                        time: "1 hour ago",
                      },
                      {
                        id: "dem-4",
                        title: "Mareko Red Chile Pepper",
                        quantity: "500 kg Air Freight",
                        country: "London, UK",
                        image: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/iutvlxausfj/view?project=66fa8216001614a2f7cd",
                        buyer: "Global Spices Direct Ltd",
                        time: "2 hours ago",
                      },
                    ].map((item) => (
                      <div
                        key={item.id}
                        className="group relative p-3 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-teal-400 hover:bg-white transition duration-200 space-y-2 shadow-2xs"
                      >
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-12 rounded-xl overflow-hidden bg-slate-200 shrink-0 border border-slate-200">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.image}
                              alt={item.title}
                              className="h-full w-full object-cover group-hover:scale-105 transition"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = "/images/spices-bundle.png";
                              }}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-extrabold text-slate-900 truncate group-hover:text-[#0d9488] transition">
                              {item.title}
                            </h4>
                            <div className="text-[10px] text-slate-500 font-medium">
                              <span>Req: <strong className="text-slate-700">{item.quantity}</strong></span>
                            </div>
                            <div className="text-[9.5px] text-slate-400 font-medium flex items-center justify-between">
                              <span>📍 {item.country}</span>
                              <span>{item.time}</span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openRfqModalWithProduct(item.title, item.quantity)}
                          className="w-full py-1.5 rounded-xl bg-[#0c244b] hover:bg-[#0d9488] text-white text-[11px] font-bold transition flex items-center justify-center gap-1.5 shadow-2xs active:scale-95"
                        >
                          <Send className="w-3 h-3 text-teal-300" />
                          <span>Message Buyer / Offer Quote</span>
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={openRfqModal}
                    className="w-full py-2.5 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white font-extrabold text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <span>Post Your Buying Demand 🚀</span>
                  </button>

                  {/* ETHIOPIAN EXPORT COMMODITY MARKET LIVE INDEX (Inspired by TradeEthiopia.com) */}
                  <div className="rounded-2xl bg-slate-900 p-3.5 text-white space-y-2.5 border border-slate-800 shadow-md">
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-800 text-xs">
                      <span className="font-bold text-slate-200">Export Commodity Prices</span>
                      <span className="text-[9px] font-extrabold text-[#2dd4bf] uppercase">LIVE</span>
                    </div>

                    <div className="space-y-1.5 text-[10px]">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">☕ Arabica Coffee</span>
                        <span className="font-bold text-white">$2.45 / lb <span className="text-emerald-400 ml-1">▲ 2.4%</span></span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">🌱 Humera Sesame</span>
                        <span className="font-bold text-white">$1,650 / Ton <span className="text-emerald-400 ml-1">▲ 1.8%</span></span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">🌸 Fresh Cut Flowers</span>
                        <span className="font-bold text-white">$0.42 / stem <span className="text-[#2dd4bf] ml-1">★ Hot</span></span>
                      </div>
                    </div>
                  </div>

                  {/* TRADEX TV - LIVE BUSINESS CHANNEL & ETHIO INTERNATIONAL TRADE EXPO CARD */}
                  <div className="rounded-2xl bg-white border border-slate-200/90 shadow-sm p-3.5 space-y-3 text-slate-900">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-900 tracking-tight">
                        TradEx TV – Live Business Channel
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[9px] font-extrabold flex items-center gap-1 animate-pulse shadow-2xs">
                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                        LIVE
                      </span>
                    </div>

                    {/* Stream Video Player Thumbnail with Centered Play Button (Links to TradEx YouTube Channel) */}
                    <a
                      href="https://www.youtube.com/@TradeEthiopia"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative block w-full aspect-video rounded-xl overflow-hidden bg-slate-900 group cursor-pointer border border-slate-200/80 shadow-2xs"
                    >
                      <Image
                        src="/images/ethio-trade-expo-live-stream.png"
                        alt="Ethio International Trade Expo Live Stream"
                        fill
                        className="object-cover group-hover:scale-105 transition duration-300 opacity-90"
                      />
                      <div className="absolute inset-0 bg-slate-950/20 group-hover:bg-slate-950/10 transition" />

                      {/* Centered Play Icon Overlay */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#0c244b] shadow-xl group-hover:scale-110 group-hover:bg-white transition duration-300 pl-0.5">
                          <div className="w-0 h-0 border-t-[7px] border-t-transparent border-l-[12px] border-l-[#0c244b] border-b-[7px] border-b-transparent" />
                        </div>
                      </div>

                      <div className="absolute bottom-2 left-2 right-2 px-2 py-1 rounded-lg bg-slate-950/70 backdrop-blur-xs text-[9px] font-bold text-white flex justify-between items-center">
                        <span>Millennium Hall Live</span>
                        <span className="text-emerald-400">1,420 Watching</span>
                      </div>
                    </a>

                    {/* Content Description */}
                    <div className="space-y-1 pt-0.5">
                      <h4 className="text-xs font-bold text-slate-900 leading-snug">
                        Live: Ethio-International Trade Expo 2026
                      </h4>
                      <p className="text-[10px] text-slate-500 font-medium">
                        Ethiopian Coffee & Commodity Export Opportunities
                      </p>
                    </div>

                    {/* Action Button (Opens TradEx YouTube Channel in New Tab) */}
                    <a
                      href="https://www.youtube.com/@TradeEthiopia"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 rounded-xl bg-[#0c244b] hover:bg-[#0d9488] text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 active:scale-95"
                    >
                      <span>Watch Live Now</span>
                      <div className="w-0 h-0 border-t-[4px] border-t-transparent border-l-[7px] border-l-white border-b-[4px] border-b-transparent" />
                    </a>
                  </div>
                </div>
              </div>
            )}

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
            VERIFIED ETHIOPIAN EXPORT COMMODITIES CAROUSEL
            (Authentic TradeEthiopia.com Direct Supplier Catalog)
            ═══════════════════════════════════════════════════════════ */}
          <section id="global-sourcing-highlights" className="space-y-4 pt-2">

            {/* Header Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-950 p-5 rounded-3xl text-white shadow-lg border border-emerald-900/60">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    Curated Global Picks
                  </span>
                  <span className="text-[10px] font-extrabold text-slate-400">Featured Across 12+ Industries</span>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  Global B2B Sourcing Highlights
                </h3>
                <p className="text-xs text-slate-300 max-w-2xl">
                  Hand-picked bulk commodities, machinery, and industrial supplies from top-rated global manufacturers. Compare tier pricing or request an instant quote.
                </p>
              </div>

              {/* Scroll Navigation Buttons */}
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => scrollOldListings("left")}
                  className="h-10 w-10 rounded-full bg-slate-800/90 hover:bg-emerald-600 text-white flex items-center justify-center transition shadow-md active:scale-95 border border-slate-700"
                  aria-label="Scroll left"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollOldListings("right")}
                  className="h-10 w-10 rounded-full bg-slate-800/90 hover:bg-emerald-600 text-white flex items-center justify-center transition shadow-md active:scale-95 border border-slate-700"
                  aria-label="Scroll right"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Horizontal Scrolling Cards Container */}
            <div
              ref={oldListingsScrollRef}
              className="flex gap-4 overflow-x-auto pb-4 pt-1 snap-x snap-mandatory scroll-smooth no-scrollbar"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {activeListings.map((item: any) => (
                <div
                  key={item.id}
                  className="group relative flex-shrink-0 w-[290px] sm:w-[320px] snap-start rounded-3xl bg-white p-4 border border-slate-200/90 shadow-xs hover:shadow-xl hover:border-emerald-500/50 transition-all duration-300 flex flex-col justify-between space-y-3"
                >
                  <Link href={`/marketplace/b2b/product/${item.id}`} className="block">
                    {/* Top Image & Badge */}
                    <div className="relative h-44 w-full rounded-2xl bg-slate-50 overflow-hidden border border-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image}
                        alt={item.productName}
                        className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = item.productName.toLowerCase().includes("coffee")
                            ? "/images/spices-bundle.png"
                            : "/images/b2b-trade-assurance.png";
                        }}
                      />

                      {/* Status & Approval Tag */}
                      <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-emerald-950/80 backdrop-blur-md text-emerald-300 text-[10px] font-black border border-emerald-700/50 flex items-center gap-1 shadow-sm">
                        <ShieldCheck className="w-3 h-3 text-emerald-400" /> Approved Supplier Offer
                      </div>

                      {/* ID Tag */}
                      <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-slate-950/70 backdrop-blur-md text-slate-300 text-[9px] font-extrabold border border-slate-800">
                        ID #{item.id}
                      </div>
                    </div>

                    {/* Details Section */}
                    <div className="space-y-1.5 flex-1 pt-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                          {item.quality || "Export Grade"}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {item.location || "Ethiopia"}
                        </span>
                      </div>

                      <h4 className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-1">
                        {item.productName}
                      </h4>

                      <div className="flex items-center gap-2 pt-1 text-xs text-slate-700 font-semibold">
                        <span className="px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-200/80 flex items-center gap-1 text-[11px] font-bold">
                          <Package className="w-3.5 h-3.5 text-slate-500" />
                          Available: <span className="text-slate-900 font-extrabold">{item.quantity}</span>
                        </span>
                      </div>
                    </div>
                  </Link>

                  {/* Supplier Contact Info & Action Buttons */}
                  <div className="border-t border-slate-100 pt-3 space-y-2">
                    <div className="text-[10.5px] text-slate-600 space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-700 font-medium truncate">
                        <Mail className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">{item.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-700 font-bold">
                        <PhoneCall className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{item.contact}</span>
                      </div>
                    </div>

                    <Link
                      href={`/marketplace/b2b/listing/${item.id}`}
                      className="w-full py-2.5 rounded-xl bg-[#0c244b] hover:bg-emerald-600 text-white font-extrabold text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5"
                    >
                      <span>View Detail</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>

          </section>

          {/* ═══════════════════════════════════════════════════════════
            FEATURED B2B TRADE EXPO & GROUP ECOSYSTEM SHOWCASE SECTION
            ═══════════════════════════════════════════════════════════ */}
          <section id="trade-events" className="space-y-6 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold tracking-widest text-[#0d9488] uppercase bg-teal-50 px-2.5 py-1 rounded-md border border-teal-200">
                  OFFICIAL EVENTS & GROUP ECOSYSTEM
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 mt-1">
                  TradeEthiopia International Expo & Ecosystem
                </h3>
              </div>
              <Link href="#trade-events" className="text-xs font-bold text-[#0d9488] hover:underline flex items-center gap-1">
                View Event Calendar <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

              {/* Banner 1: Grand Trade Summit & Expo 2026 (8 Cols) */}
              <div className="lg:col-span-8 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0c244b] via-slate-900 to-[#0d9488]/80 text-white border border-slate-800/80 shadow-xl p-6 md:p-8 flex flex-col justify-between min-h-[320px]">
                {/* Background Graphic */}
                <div className="absolute inset-0 z-0 opacity-30">
                  <Image src="/images/b2b-trade-summit-expo.png" alt="Trade Summit Expo" fill className="object-cover" />
                </div>
                <div className="absolute inset-0 bg-gradient-to-r from-[#0c244b] via-[#0c244b]/90 to-transparent z-10" />

                {/* Content */}
                <div className="relative z-20 max-w-xl space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/40 text-teal-300 text-xs font-bold backdrop-blur-xs">
                    <Sparkles className="h-3.5 w-3.5 text-teal-400" />
                    <span>Flagship Event • Oct 24–27, 2026</span>
                  </div>

                  <h4 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                    Addis International <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-emerald-400">B2B Trade Summit</span> & Expo
                  </h4>

                  <p className="text-xs sm:text-sm text-slate-300 font-normal leading-relaxed">
                    Join over 500+ verified African and global exporters, manufacturers, and buyers at Millennium Hall, Addis Ababa & Live Virtual Hybrid Platform.
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                    <div className="flex items-center gap-1.5 text-slate-300">
                      <Building2 className="h-4 w-4 text-[#2dd4bf]" />
                      <span>500+ Exhibitors</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-300">
                      <Globe className="h-4 w-4 text-[#2dd4bf]" />
                      <span>45+ Export Countries</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="relative z-20 pt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={openRfqModal}
                    className="px-5 py-2.5 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white font-bold text-xs shadow-lg transition-all active:scale-95 flex items-center gap-2"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Register as Exhibitor / Buyer
                  </button>

                  <button
                    type="button"
                    onClick={openRfqModal}
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 backdrop-blur-xs transition flex items-center gap-1.5"
                  >
                    Watch Past Highlights 🎥
                  </button>
                </div>
              </div>

              {/* Banner 2: Group Ecosystem Cards (Tesbinn & Tradex) (4 Cols) */}
              <div className="lg:col-span-4 space-y-4 flex flex-col justify-between">

                {/* Card A: Tesbinn Logistics */}
                <div className="relative overflow-hidden rounded-3xl bg-white p-5 border border-slate-200/80 shadow-2xs space-y-3 flex-1 flex flex-col justify-between group">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                      TESBINN LOGISTICS
                    </span>
                    <Truck className="h-4 w-4 text-blue-600" />
                  </div>

                  <div>
                    <h5 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition">
                      Tesbinn Freight & Express Shipping
                    </h5>
                    <p className="text-xs text-slate-500 mt-1">
                      End-to-end air freight, sea container shipping, and automated Ethiopian customs clearance engine.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={openRfqModal}
                    className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                  >
                    Book Freight Quote <ArrowRight className="h-3 w-3" />
                  </button>
                </div>

                {/* Card B: Tradex Commodity Exchange */}
                <div className="relative overflow-hidden rounded-3xl bg-white p-5 border border-slate-200/80 shadow-2xs space-y-3 flex-1 flex flex-col justify-between group">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                      TRADEX EXCHANGE
                    </span>
                    <TrendingUp className="h-4 w-4 text-purple-600" />
                  </div>

                  <div>
                    <h5 className="text-sm font-bold text-slate-900 group-hover:text-purple-600 transition">
                      Tradex B2B Commodity Exchange
                    </h5>
                    <p className="text-xs text-slate-500 mt-1">
                      Instant physical commodity contracts, escrow settlement, and Ethiopian coffee/sesame trading engine.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={openRfqModal}
                    className="text-xs font-bold text-purple-600 hover:underline flex items-center gap-1"
                  >
                    Trade Commodities <ArrowRight className="h-3 w-3" />
                  </button>
                </div>

              </div>

            </div>
          </section>

          {/* OFFICIAL STRATEGIC PARTNERS & COLLABORATORS MARQUEE */}
          <div className="pt-4">
            <PartnersRow />
          </div>

        </main>
      </div>

      {/* Supplier Profile Package Required Gating Popup Modal */}
      {profileGatingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in">
          <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6">
            <button
              type="button"
              onClick={() => setProfileGatingModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Header Banner */}
            <div className="text-center max-w-xl mx-auto space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-extrabold uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5" /> Premium Gated Feature
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                Supplier Profile & Name Access Requires a Package
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Full supplier company names, direct mobile numbers, factory registration certificates, and trade history for{" "}
                <strong>{selectedSupplierForGating?.name || "Verified B2B Suppliers"}</strong> are available to TradeEthiopia B2B Membership subscribers.
              </p>
            </div>

            {/* Recommended Packages Grid */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" /> Recommended B2B Packages
                </h4>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Unlock Profiles Instantly</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {RECOMMENDED_PACKAGES.map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`relative flex flex-col justify-between rounded-2xl p-4 border transition-all ${pkg.popular
                      ? "bg-gradient-to-b from-emerald-50/90 to-emerald-100/40 dark:from-emerald-950/40 dark:to-slate-900 border-emerald-500/50 shadow-md"
                      : "bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800"
                      }`}
                  >
                    {pkg.popular && (
                      <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-md bg-emerald-600 text-white font-extrabold text-[9px] uppercase tracking-wider">
                        Most Popular
                      </span>
                    )}

                    <div className="space-y-2">
                      <h5 className="font-extrabold text-slate-900 dark:text-white text-sm">{pkg.name}</h5>
                      <div className="text-lg font-black text-emerald-700 dark:text-emerald-400">
                        {pkg.price} <span className="text-[10px] text-slate-500 font-normal">ETB/Yr</span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">{pkg.description}</p>

                      <ul className="space-y-1 pt-1 text-[10.5px] text-slate-600 dark:text-slate-400">
                        {pkg.highlights.map((h, i) => (
                          <li key={i} className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Button
                      type="button"
                      onClick={() => {
                        setProfileGatingModalOpen(false);
                        setSelectedPkgForLead(pkg);
                        setLeadModalOpen(true);
                      }}
                      className="mt-4 w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl py-2 shadow-xs"
                    >
                      Contact Sales
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer / Direct WhatsApp Option */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl">
              <div className="text-center sm:text-left">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Need immediate help unlocking a supplier profile?</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Speak directly with our Trade Desk sourcing representative.</p>
              </div>

              <a
                href="https://wa.me/251904944444?text=Hello%20TradeEthiopia%2C%20I%20want%20to%20unlock%20supplier%20profiles%20and%20subscribe%20to%20a%20B2B%20package."
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow hover:bg-emerald-500 transition shrink-0"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Contact Supplier Smart Lead Modal */}
      <SmartLeadModal
        isOpen={leadModalOpen}
        onClose={() => {
          setLeadModalOpen(false);
          setSelectedSupplierForLead(null);
          setSelectedPkgForLead(null);
        }}
        defaultItemRequested={
          selectedPkgForLead
            ? `Subscription Request for ${selectedPkgForLead.name}`
            : selectedSupplierForLead
              ? `Direct Supplier Contact Request for ${selectedSupplierForLead.name}`
              : "Direct Supplier Inquiry"
        }
        defaultAmount={selectedPkgForLead ? `${selectedPkgForLead.price} ETB / Year` : ""}
        source={selectedPkgForLead ? "PACKAGE_UPGRADE" : "DIRECT_CONTACT"}
      />

      {/* WORLD-CLASS MARKETPLACE FOOTER */}
      <MarketplaceFooter />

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
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Your Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        name="name"
                        type="text"
                        placeholder="e.g. Abebe Bikila"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Contact Phone <span className="text-red-500">*</span>
                      </label>
                      <input
                        name="phone"
                        type="text"
                        placeholder="+251 911 223 344"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Address (Optional)
                    </label>
                    <input
                      name="email"
                      type="email"
                      placeholder="name@company.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Product / Sourcing Title <span className="text-red-500">*</span>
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
                        Quantity <span className="text-red-500">*</span>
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
                            if (!requireAuth()) return;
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

      {/* ═══════════════════════════════════════════════════════════
          MOBILE CATEGORIES MODAL SHEET (B2B MOBILE APP VIEW)
          ═══════════════════════════════════════════════════════════ */}
      {mobileCatSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="relative w-full max-w-lg rounded-t-[2.5rem] sm:rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5 animate-in slide-in-from-bottom duration-200">

            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Grid className="w-5 h-5 text-[#0d9488]" />
                <h3 className="text-base font-extrabold text-slate-900">B2B Trade Categories</h3>
              </div>
              <button
                type="button"
                onClick={() => setMobileCatSheetOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 max-h-[60vh] overflow-y-auto pr-1">
              {[
                { title: "Coffee & Beverages", icon: "☕", count: "3,400+ Offers" },
                { title: "Fresh Produce & Avocado", icon: "🥑", count: "1,200+ Offers" },
                { title: "Pulses, Beans & Flour", icon: "🫘", count: "4,100+ Offers" },
                { title: "Spices & Seasonings", icon: "🌶️", count: "2,800+ Offers" },
                { title: "Frankincense & Resins", icon: "🌿", count: "950+ Offers" },
                { title: "Machinery & Heavy Equipment", icon: "🚜", count: "987K+ Offers" },
                { title: "Chemicals & Raw Materials", icon: "🧪", count: "456K+ Offers" },
                { title: "Textile & Apparel", icon: "🧶", count: "320K+ Offers" },
              ].map((cat, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setMobileCatSheetOpen(false);
                    router.push(`/marketplace/b2b/products?q=${encodeURIComponent(cat.title)}`);
                  }}
                  className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 hover:bg-teal-50 hover:border-teal-300 text-xs font-extrabold transition active:scale-95 text-slate-900"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{cat.icon}</span>
                    <span className="text-xs font-extrabold text-slate-900">{cat.title}</span>
                  </div>
                  <span className="text-xs text-[#0d9488] font-black">{cat.count}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
