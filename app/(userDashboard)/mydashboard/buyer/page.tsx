"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Globe2,
  Store,
  Loader2,
  Package,
  Clock,
  MessagesSquare,
  CheckCircle2,
  Search,
  FileText,
  Heart,
  Box,
  MessageSquare,
  Trash2,
  Sparkles,
  ShieldCheck,
  Earth,
  TrendingUp,
  Calculator,
  FileCheck2,
  Ship,
  ArrowUpDown,
  ArrowUpRight,
  Plus,
  Rocket,
  SlidersHorizontal,
  Layers,
  ArrowRight,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { SmartLeadModal } from "@/components/smart-lead-modal";
import { BecomeSellerModal } from "@/features/buyer-dashboard/components/become-seller-modal";
import { LeadThread } from "@/features/leads/components/lead-thread";
import { SuppliersSection } from "@/features/buyer-dashboard/components/suppliers-section";
import { isEstablishedSellerAccount } from "@/lib/seller-account-status";

interface LeadItem {
  id: string;
  itemRequested: string;
  requestedAmount: string;
  status: "NEW" | "CONTACTED" | "IN_PROGRESS" | "CONVERTED" | "CLOSED";
  track: string;
  createdAt: string;
  targetCompany: { id: string; displayName: string } | null;
  b2bProduct: { id: string; productName: string; slug: string | null } | null;
  localProduct: { id: string; title: string; slug: string | null } | null;
  replyCount?: number;
  unreadCount?: number;
}

interface SavedProductItem {
  id: string;
  createdAt: string;
  b2bProduct: {
    id: string;
    productName: string;
    slug: string | null;
    price: string | null;
    image: string | null;
    companyId: string | null;
    status: string;
  } | null;
  localProduct: {
    id: string;
    title: string;
    slug: string | null;
    price: string | null;
    image: string | null;
    companyId: string | null;
    status: string;
  } | null;
  africaProduct: {
    id: string;
    title: string;
    price: string | null;
    image: string | null;
    category: string | null;
    country: string | null;
    status: string;
  } | null;
}

interface QuoteTarget {
  itemRequested: string;
  targetCompanyId?: string;
  b2bProductId?: string;
  localProductId?: string;
  track: "international_b2b" | "local_ecommerce";
}

const TRACKS = [
  { value: "ALL", label: "All Marketplaces" },
  { value: "international_b2b", label: "Intl B2B Export" },
  { value: "local_ecommerce", label: "Local B2B Wholesale" },
];

const SAVED_ORIGIN_BADGE = {
  GLOBAL: { label: "Global B2B", className: "bg-teal-600", icon: Globe2 },
  LOCAL: { label: "Local Wholesale", className: "bg-blue-600", icon: Store },
  AFRICA: { label: "Africa Trade", className: "bg-amber-600", icon: Earth },
} as const;

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function useHydrated() {
  return useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false
  );
}

function BuyerDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTrack = searchParams.get("track") || "ALL";
  const { data: session } = authClient.useSession();
  const hydrated = useHydrated();

  // Active view tab
  const [activeTab, setActiveTab] = useState<"requests" | "saved" | "suppliers" | "tools">("requests");

  // Filter & Search states
  const [topSearch, setTopSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [inquirySearch, setInquirySearch] = useState("");
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState<string>("ALL");
  const [savedSearch, setSavedSearch] = useState("");

  // Leads & Sourcing Requests
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [sellModalOpen, setSellModalOpen] = useState(false);
  const [quoteTarget, setQuoteTarget] = useState<QuoteTarget | null>(null);

  // Saved Products (Wishlist)
  const [savedProducts, setSavedProducts] = useState<SavedProductItem[]>([]);
  const [savedLoading, setSavedLoading] = useState(true);
  const [removingSavedId, setRemovingSavedId] = useState<string | null>(null);

  // Conversation Slide-over
  const [conversationLead, setConversationLead] = useState<LeadItem | null>(null);

  // Live Unit & Currency Converter states
  const [calcUsdAmount, setCalcUsdAmount] = useState<string>("2500");
  const [calcExchangeRate] = useState<number>(128.5); // Indicative ETB per USD
  const [calcMetricTons, setCalcMetricTons] = useState<string>("15");

  // Check if current user possesses an active seller account
  const [hasSellerAccount, setHasSellerAccount] = useState<boolean>(() => {
    return isEstablishedSellerAccount(null, (session?.user as { role?: string })?.role);
  });

  useEffect(() => {
    const userRole = (session?.user as { role?: string })?.role;
    if (isEstablishedSellerAccount(null, userRole)) {
      setHasSellerAccount(true);
    }
    if (!session?.user?.id) return;

    let ignore = false;
    fetch("/api/user/seller-status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && data) {
          setHasSellerAccount(isEstablishedSellerAccount(data, userRole));
        }
      })
      .catch((err) => {
        console.error("Failed to check seller status:", err);
      });

    return () => {
      ignore = true;
    };
  }, [session?.user]);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const url = activeTrack === "ALL" ? "/api/leads/mine" : `/api/leads/mine?track=${activeTrack}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        setLeads(data.leads || []);
      }
    } catch (err) {
      console.error("Failed to load requests:", err);
    } finally {
      setLoading(false);
    }
  }, [activeTrack]);

  const fetchSaved = useCallback(async () => {
    setSavedLoading(true);
    try {
      const res = await fetch("/api/saved-products");
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        setSavedProducts(data.saved || []);
      }
    } catch (err) {
      console.error("Failed to load saved products:", err);
    } finally {
      setSavedLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeads();
    fetchSaved();
  }, [fetchLeads, fetchSaved]);

  useEffect(() => {
    if (
      searchParams.get("action") === "become-seller" ||
      searchParams.get("becomeSeller") === "true" ||
      searchParams.get("sell") === "1"
    ) {
      setSellModalOpen(true);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!conversationLead) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setConversationLead(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [conversationLead]);

  const handleRemoveSaved = async (item: SavedProductItem) => {
    setRemovingSavedId(item.id);
    try {
      await fetch(`/api/saved-products?id=${item.id}`, { method: "DELETE" });
      setSavedProducts((prev) => prev.filter((s) => s.id !== item.id));
    } catch (err) {
      console.error("Failed to remove saved product:", err);
    } finally {
      setRemovingSavedId(null);
    }
  };

  const handleRequestQuoteForSaved = (item: SavedProductItem) => {
    if (item.b2bProduct) {
      setQuoteTarget({
        itemRequested: item.b2bProduct.productName,
        targetCompanyId: item.b2bProduct.companyId ?? undefined,
        b2bProductId: item.b2bProduct.id,
        track: "international_b2b",
      });
    } else if (item.localProduct) {
      setQuoteTarget({
        itemRequested: item.localProduct.title,
        targetCompanyId: item.localProduct.companyId ?? undefined,
        localProductId: item.localProduct.id,
        track: "local_ecommerce",
      });
    }
  };

  const stats = useMemo(() => {
    const total = leads.length;
    const pending = leads.filter((l) => l.status === "NEW").length;
    const inDiscussion = leads.filter((l) => l.status === "CONTACTED" || l.status === "IN_PROGRESS").length;
    const completed = leads.filter((l) => l.status === "CONVERTED").length;
    const savedCount = savedProducts.length;
    return { total, pending, inDiscussion, completed, savedCount };
  }, [leads, savedProducts]);

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      if (inquiryStatusFilter !== "ALL" && lead.status !== inquiryStatusFilter) {
        return false;
      }
      if (!inquirySearch.trim()) return true;
      const q = inquirySearch.toLowerCase();
      return (
        lead.itemRequested.toLowerCase().includes(q) ||
        lead.id.toLowerCase().includes(q) ||
        (lead.targetCompany?.displayName && lead.targetCompany.displayName.toLowerCase().includes(q))
      );
    });
  }, [leads, inquiryStatusFilter, inquirySearch]);

  const filteredSaved = useMemo(() => {
    if (!savedSearch.trim()) return savedProducts;
    const q = savedSearch.toLowerCase();
    return savedProducts.filter((item) => {
      const title =
        item.b2bProduct?.productName || item.localProduct?.title || item.africaProduct?.title || "";
      return title.toLowerCase().includes(q);
    });
  }, [savedProducts, savedSearch]);

  const hydratedUser = hydrated ? session?.user : null;
  const userDisplayName = hydratedUser?.name || "Daniel Worku";
  const initials =
    hydratedUser?.name
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase())
      .join("") || "DW";

  return (
    <div className="space-y-5">
      {/* ── 0. Mobile Search & Filter Bar ── */}
      <div className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white p-2 shadow-2xs dark:border-slate-800 dark:bg-[#0b1728]">
        <div className="relative flex flex-1 items-center">
          <Search className="absolute left-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={topSearch}
            onChange={(e) => {
              const val = e.target.value;
              setTopSearch(val);
              setInquirySearch(val);
              setSavedSearch(val);
            }}
            placeholder="Search products, exporters, RFQs..."
            className="w-full bg-transparent py-1 pl-8 pr-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-hidden dark:text-white dark:placeholder:text-slate-500"
          />
        </div>
        <button
          type="button"
          onClick={() => setFilterOpen(!filterOpen)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
          <span>Filter</span>
        </button>
      </div>

      {/* ── 1. Navy Command Deck ── */}
      <div className="relative overflow-hidden rounded-2xl bg-[#0b1728] p-4 text-white shadow-md border border-slate-800/90 sm:p-5">
        {/* User Info */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-sm font-black text-teal-300 ring-2 ring-teal-400/30">
            {initials}
            <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
              <CheckCircle2 className="h-2.5 w-2.5" />
            </span>
          </div>

          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-white tracking-tight truncate">
              {hydrated ? getGreeting() : "Good morning"},{" "}
              <span className="text-[#2dd4bf] font-bold">{userDisplayName}</span>
            </h1>
            <p className="flex items-center gap-1.5 text-[11px] text-slate-300 font-normal">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 inline-block" />
              {hasSellerAccount ? "Verified Seller Account" : "Verified Buyer & Importer Account"}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 space-y-2">
          {/* Main Sourcing Request Button: removed if the user already possesses an active seller account */}
          {!hasSellerAccount && (
            <button
              type="button"
              data-tour="buyer-post-rfq"
              onClick={() => {
                setQuoteTarget(null);
                setRequestModalOpen(true);
              }}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0e773d] hover:bg-[#0b6332] py-2.5 px-4 text-xs sm:text-sm font-semibold text-white shadow-md shadow-emerald-950/40 transition active:scale-[0.99]"
            >
              <Plus className="h-4 w-4 stroke-[3]" />
              <span>Post Sourcing Request</span>
            </button>
          )}

          {/* Secondary Action Row */}
          <div className="grid grid-cols-2 gap-2">
            <Link
              data-tour="buyer-browse"
              href="/marketplace/b2b/products"
              className={`flex items-center justify-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 ${
                hasSellerAccount ? "py-2.5" : "py-2"
              } px-3 text-xs font-medium text-white transition active:scale-[0.98]`}
            >
              <Search className="h-3.5 w-3.5 text-teal-300" />
              <span>Browse Products</span>
            </Link>

            {hasSellerAccount ? (
              <Link
                data-tour="buyer-sell"
                href="/mydashboard/seller"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0e773d] hover:bg-[#0b6332] border border-emerald-500/30 py-2.5 px-3 text-xs font-semibold text-white shadow-md shadow-emerald-950/40 transition active:scale-[0.98]"
              >
                <Store className="h-3.5 w-3.5 text-emerald-300" />
                <span>Seller Mode</span>
              </Link>
            ) : (
              <button
                type="button"
                data-tour="buyer-sell"
                onClick={() => setSellModalOpen(true)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 py-2 px-3 text-xs font-medium text-white transition active:scale-[0.98]"
              >
                <Store className="h-3.5 w-3.5 text-emerald-400" />
                <span>Seller Mode</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Available Marketplaces & Seller Packages Quick Card ── */}
      <div className="rounded-2xl border border-emerald-200/90 bg-gradient-to-r from-emerald-50/90 via-teal-50/40 to-white p-3.5 shadow-xs dark:border-emerald-900/60 dark:from-[#071912] dark:via-[#0c1e18] dark:to-[#0a1820] sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#005a36] text-white shadow-xs">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  Available Marketplaces to Sell & Purchase Packages
                </h3>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-[#005a36] dark:bg-emerald-950 dark:text-emerald-300">
                  5 Markets
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                Local Market (ETB) • International B2B (USD) • Local B2B • Africa Regional • Global Market
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSellModalOpen(true)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#005a36] to-[#047857] px-4 py-2 text-xs font-bold text-white shadow-xs hover:brightness-105 active:scale-[0.98]"
          >
            <span>View Marketplaces & Plans</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* ── 2. Sourcing Pipeline ── */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
            Sourcing Pipeline
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Sync
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5">
          <ExecutiveStatTile
            icon={<Box className="h-4 w-4" />}
            iconBg="bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400"
            value={stats.total}
            label="Sourcing Inquiries"
            sub="All active RFQs"
            badge="Active"
            badgeColor="bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
            onClick={() => {
              setActiveTab("requests");
              setInquiryStatusFilter("ALL");
            }}
            active={activeTab === "requests" && inquiryStatusFilter === "ALL"}
          />

          <ExecutiveStatTile
            icon={<Clock className="h-4 w-4" />}
            iconBg="bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400"
            value={stats.pending}
            label="Pending Quotes"
            sub="Awaiting quotes"
            badge="In Queue"
            badgeColor="bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
            onClick={() => {
              setActiveTab("requests");
              setInquiryStatusFilter("NEW");
            }}
            active={activeTab === "requests" && inquiryStatusFilter === "NEW"}
          />

          <ExecutiveStatTile
            icon={<MessagesSquare className="h-4 w-4" />}
            iconBg="bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400"
            value={stats.inDiscussion}
            label="Active Supplier Chats"
            sub="Direct chats"
            badge="In Progress"
            badgeColor="bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300"
            onClick={() => {
              setActiveTab("requests");
              setInquiryStatusFilter("IN_PROGRESS");
            }}
            active={activeTab === "requests" && inquiryStatusFilter === "IN_PROGRESS"}
          />

          <ExecutiveStatTile
            icon={<Heart className="h-4 w-4" />}
            iconBg="bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400"
            value={stats.savedCount}
            label="Saved Products"
            sub="Saved products"
            badge="Watchlist"
            badgeColor="bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
            onClick={() => setActiveTab("saved")}
            active={activeTab === "saved"}
          />
        </div>
      </div>

      {/* ── 3. Workspace Navigation ── */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">Workspace Navigation</h2>
          <button
            type="button"
            onClick={() => setActiveTab("tools")}
            className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 dark:text-teal-400"
          >
            <span>View All Tools</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Scrollable Navigation Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab("requests")}
            className={`flex shrink-0 items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
              activeTab === "requests"
                ? "bg-[#0c244b] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Sourcing Inquiries</span>
            <span className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${activeTab === "requests" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"}`}>
              {leads.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("saved")}
            className={`flex shrink-0 items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
              activeTab === "saved"
                ? "bg-[#0c244b] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            <Heart className="h-3.5 w-3.5 text-rose-500" />
            <span>Saved Wishlist</span>
            <span className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${activeTab === "saved" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"}`}>
              {savedProducts.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("suppliers")}
            className={`flex shrink-0 items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
              activeTab === "suppliers"
                ? "bg-[#0c244b] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
            <span>Verified Exporters</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("tools")}
            className={`flex shrink-0 items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
              activeTab === "tools"
                ? "bg-[#0c244b] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            <Calculator className="h-3.5 w-3.5 text-amber-500" />
            <span>Trade Toolkit</span>
          </button>
        </div>
      </div>

      {/* ── 4. Tab 1: Sourcing Inquiries & RFQs ── */}
      {activeTab === "requests" && (
        <div data-tour="buyer-requests" className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#0b1424]">
          
          {/* Header & Filter Controls */}
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-slate-800 dark:text-white flex items-center gap-2">
                <FileText className="h-4 w-4 text-teal-600" /> My Sourcing Inquiries
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Track quotations and communicate directly with Ethiopian exporters.
              </p>
            </div>

            {/* Filter Group */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[180px]">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={inquirySearch}
                  onChange={(e) => setInquirySearch(e.target.value)}
                  placeholder="Filter inquiries..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-1.5 pl-8 pr-3 text-xs font-medium text-slate-800 outline-hidden transition focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {/* Status pills */}
              <div className="flex items-center gap-1 text-xs font-medium bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
                {[
                  { key: "ALL", label: "All" },
                  { key: "NEW", label: "Pending" },
                  { key: "IN_PROGRESS", label: "Negotiating" },
                  { key: "CONVERTED", label: "Quoted" },
                ].map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setInquiryStatusFilter(s.key)}
                    className={`px-2.5 py-1 rounded-lg transition-all text-[10.5px] font-medium ${
                      inquiryStatusFilter === s.key
                        ? "bg-[#0c244b] text-white shadow-2xs dark:bg-teal-600 dark:text-white"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* Marketplace switcher */}
              <div className="flex items-center gap-1 text-xs font-medium bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
                {TRACKS.map((t) => {
                  const active = activeTrack === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() =>
                        router.push(t.value === "ALL" ? "/mydashboard/buyer" : `/mydashboard/buyer?track=${t.value}`)
                      }
                      className={`px-2.5 py-1 rounded-lg transition-all text-[10.5px] font-medium ${
                        active
                          ? "bg-white text-[#0c244b] shadow-2xs dark:bg-slate-900 dark:text-white"
                          : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Inquiries Table List */}
          <div className="mt-3 overflow-x-auto">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
              </div>
            ) : filteredLeads.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/40">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-white">
                    {inquirySearch || inquiryStatusFilter !== "ALL"
                      ? "No inquiries matching your criteria"
                      : "No active sourcing inquiries"}
                  </p>
                  <p className="mt-0.5 max-w-sm text-xs text-slate-400">
                    Submit your commodity specifications or wholesale product needs.
                  </p>
                </div>
                {!hasSellerAccount ? (
                  <button
                    type="button"
                    onClick={() => setRequestModalOpen(true)}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-500 shadow-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-teal-200" /> Post Sourcing Request
                  </button>
                ) : (
                  <Link
                    href="/marketplace/b2b/products"
                    className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-500 shadow-xs"
                  >
                    <Search className="h-3.5 w-3.5 text-teal-200" /> Browse Products
                  </Link>
                )}
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:border-slate-800">
                    <th className="py-2.5 px-3">Item Requested</th>
                    <th className="py-2.5 px-3">Track</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3 text-right">Supplier Negotiation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {filteredLeads.map((lead) => {
                    const isIntl = lead.track === "international_b2b";
                    return (
                      <tr key={lead.id} className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/30">
                        <td className="py-3 px-3">
                          <p className="font-semibold text-xs text-[#0c244b] dark:text-teal-400">
                            {lead.itemRequested}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {lead.requestedAmount ? `Qty: ${lead.requestedAmount}` : "Custom Quantity"}
                            </span>
                            <span>•</span>
                            <span className="font-mono text-[9.5px] bg-slate-100 dark:bg-slate-800 px-1 py-0.2 rounded">
                              REQ-{lead.id.substring(0, 8).toUpperCase()}
                            </span>
                            {lead.targetCompany?.displayName && (
                              <>
                                <span>•</span>
                                <span className="font-medium text-teal-700 dark:text-teal-400">
                                  {lead.targetCompany.displayName}
                                </span>
                              </>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-3 font-semibold text-slate-700 dark:text-slate-300">
                          <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                            isIntl
                              ? "bg-teal-50 text-teal-800 border border-teal-200/70 dark:bg-teal-950/40 dark:text-teal-300"
                              : "bg-blue-50 text-blue-800 border border-blue-200/70 dark:bg-blue-950/40 dark:text-blue-300"
                          }`}>
                            {isIntl ? <Globe2 className="h-3 w-3" /> : <Store className="h-3 w-3" />}
                            {isIntl ? "Intl B2B" : "Local"}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[9.5px] font-bold ${
                            lead.status === "NEW"
                              ? "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300"
                              : lead.status === "CONTACTED" || lead.status === "IN_PROGRESS"
                                ? "bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-950/50 dark:text-teal-300"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300"
                          }`}>
                            {lead.status === "NEW"
                              ? "Pending Quote"
                              : lead.status === "IN_PROGRESS"
                              ? "Negotiating"
                              : lead.status}
                          </span>
                        </td>

                        <td className="py-3 px-3 text-slate-500 dark:text-slate-400 text-[11px]">
                          {formatRelativeTime(lead.createdAt)}
                        </td>

                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setConversationLead(lead)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-800 transition-all hover:border-teal-400 hover:bg-teal-50 hover:text-teal-800 shadow-2xs dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200"
                          >
                            <MessageSquare className="h-3 w-3 text-teal-600" />
                            <span>{lead.replyCount ? `Chat (${lead.replyCount})` : "Chat"}</span>
                            {(lead.unreadCount ?? 0) > 0 && (
                              <span className="flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[8.5px] font-extrabold text-white animate-pulse">
                                {lead.unreadCount}
                              </span>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ── 5. Tab 2: Saved Products (Wishlist) ── */}
      {activeTab === "saved" && (
        <div data-tour="buyer-saved" className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#0b1424]">
          
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                <Heart className="h-4 w-4 text-rose-500" /> Saved Products &amp; Wishlist
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Bookmarked wholesale listings ready for quotation requests.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative min-w-[180px]">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={savedSearch}
                  onChange={(e) => setSavedSearch(e.target.value)}
                  placeholder="Search wishlist..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-1.5 pl-8 pr-3 text-xs font-medium text-slate-800 outline-hidden transition focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {savedProducts.length > 0 && (
                <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-600 border border-rose-200 shrink-0">
                  {savedProducts.length} saved
                </span>
              )}
            </div>
          </div>

          {savedLoading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex h-24 animate-pulse gap-3 rounded-2xl border border-slate-100 p-3">
                  <div className="h-18 w-18 shrink-0 rounded-xl bg-slate-200" />
                  <div className="flex-1 space-y-2 pt-1">
                    <div className="h-3 w-3/4 rounded bg-slate-200" />
                    <div className="h-3 w-1/2 rounded bg-slate-200" />
                    <div className="h-6 w-full rounded bg-slate-200" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredSaved.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 py-12 text-center dark:border-slate-800">
              <Heart className="h-7 w-7 text-slate-300" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {savedSearch ? "No items matching your search" : "Your wishlist is empty"}
                </p>
                <p className="mt-0.5 max-w-sm text-xs text-slate-400">
                  Tap the heart icon on any product to save it here.
                </p>
              </div>
              <Link
                href="/marketplace/b2b/products"
                className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-[#0c244b] px-4 py-2 text-xs font-bold text-white transition hover:bg-teal-700 shadow-xs"
              >
                Browse Catalog
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredSaved.map((item) => {
                const product = item.b2bProduct
                  ? { title: item.b2bProduct.productName, price: item.b2bProduct.price, image: item.b2bProduct.image, origin: "GLOBAL" as const }
                  : item.localProduct
                    ? { title: item.localProduct.title, price: item.localProduct.price, image: item.localProduct.image, origin: "LOCAL" as const }
                    : item.africaProduct
                      ? { title: item.africaProduct.title, price: item.africaProduct.price, image: item.africaProduct.image, origin: "AFRICA" as const }
                      : null;
                if (!product) return null;

                const badge = SAVED_ORIGIN_BADGE[product.origin];
                const BadgeIcon = badge.icon;

                return (
                  <div
                    key={item.id}
                    className="group relative flex overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3 transition-all hover:border-teal-500 hover:bg-white hover:shadow-xs dark:bg-slate-900/60 dark:border-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() => handleRemoveSaved(item)}
                      disabled={removingSavedId === item.id}
                      aria-label="Remove from saved"
                      className="absolute right-2.5 top-2.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white text-slate-400 shadow-2xs border border-slate-200 transition hover:text-rose-600 hover:bg-rose-50 dark:bg-slate-800 dark:border-slate-700"
                    >
                      {removingSavedId === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                    </button>
                    
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-200 border border-slate-200/80 dark:border-slate-700">
                      {product.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={product.image} alt={product.title} className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-300">
                          <Package className="h-6 w-6" />
                        </div>
                      )}
                      <span
                        className={`absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded px-1 py-0.2 text-[8px] font-bold text-white ${badge.className}`}
                      >
                        <BadgeIcon className="h-2 w-2" />
                        {badge.label}
                      </span>
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5 pl-3 pr-5">
                      <div>
                        <p className="line-clamp-1 text-xs font-bold text-slate-900 group-hover:text-teal-700 dark:text-white transition">
                          {product.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] font-extrabold text-teal-700 dark:text-teal-400">
                          {product.price || "Inquire for price"}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRequestQuoteForSaved(item)}
                        className="mt-2 flex w-full items-center justify-center gap-1 rounded-xl bg-[#0c244b] py-1.5 text-[11px] font-bold text-white transition hover:bg-[#0d9488] shadow-2xs active:scale-95"
                      >
                        <Sparkles className="h-3 w-3 text-teal-300" /> Request Quote
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── 6. Tab 3: Verified Suppliers Section ── */}
      {activeTab === "suppliers" && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#0b1424]">
          <SuppliersSection />
        </div>
      )}

      {/* ── 7. Tab 4: Procurement Toolkit & Trade Guides ── */}
      {activeTab === "tools" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            
            {/* Currency & Volume Estimator */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#0b1424]">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <Calculator className="h-4 w-4 text-teal-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Trade Currency &amp; Volume Calculator
                  </h3>
                  <p className="text-[11px] text-slate-500">Live estimates for Ethiopian export budgeting.</p>
                </div>
              </div>

              <div className="mt-3.5 space-y-3.5">
                {/* USD to ETB */}
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400">Indicative Foreign Exchange</span>
                  <div className="mt-2 flex items-center gap-2.5">
                    <div className="flex-1">
                      <label className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">USD Amount ($)</label>
                      <input
                        type="number"
                        value={calcUsdAmount}
                        onChange={(e) => setCalcUsdAmount(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                      />
                    </div>
                    <ArrowUpDown className="h-3.5 w-3.5 text-teal-600 rotate-90 shrink-0 mt-4" />
                    <div className="flex-1">
                      <label className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">ETB (Birr ~ {calcExchangeRate})</label>
                      <div className="mt-1 flex h-8 items-center rounded-lg bg-teal-50 px-2.5 text-xs font-bold text-teal-800 dark:bg-teal-950/50 dark:text-teal-300">
                        {((Number(calcUsdAmount) || 0) * calcExchangeRate).toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                      </div>
                    </div>
                  </div>
                </div>

                {/* Metric Tons to Bags / Quintals */}
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400">Commodity Volume Equivalents</span>
                  <div className="mt-2 flex items-center gap-2.5">
                    <div className="flex-1">
                      <label className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">Metric Tons (MT)</label>
                      <input
                        type="number"
                        value={calcMetricTons}
                        onChange={(e) => setCalcMetricTons(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                      />
                    </div>
                    <div className="flex-1 space-y-1 text-xs">
                      <div className="flex justify-between text-slate-600 dark:text-slate-400 font-medium text-[11px]">
                        <span>Quintals (100kg):</span>
                        <span className="font-bold text-slate-900 dark:text-white">{(Number(calcMetricTons) || 0) * 10} Qtl</span>
                      </div>
                      <div className="flex justify-between text-slate-600 dark:text-slate-400 font-medium text-[11px]">
                        <span>Coffee Bags (60kg):</span>
                        <span className="font-bold text-slate-900 dark:text-white">{Math.round(((Number(calcMetricTons) || 0) * 1000) / 60)} Bags</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Export Documentation & Compliance Checklist */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#0b1424]">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <FileCheck2 className="h-4 w-4 text-teal-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Ethiopian Export Compliance Guide
                  </h3>
                  <p className="text-[11px] text-slate-500">Standard documents issued by certified suppliers.</p>
                </div>
              </div>

              <div className="mt-3.5 space-y-2 text-xs">
                <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-900/40">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white text-[11.5px]">Phytosanitary Certificate</p>
                    <p className="text-[10.5px] text-slate-500">Ministry of Agriculture certificate verifying pest-free commodities.</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-900/40">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white text-[11.5px]">EUR.1 &amp; AfCFTA Origin</p>
                    <p className="text-[10.5px] text-slate-500">Preferential customs duty exemptions for EU and African Union buyers.</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-900/40">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white text-[11.5px]">ECX Quality &amp; Grading</p>
                    <p className="text-[10.5px] text-slate-500">Certified cup quality and purity for coffee, sesame, and pulses.</p>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Incoterms Guide */}
          <div className="rounded-2xl border border-teal-200/80 bg-teal-50/70 p-4 dark:border-teal-900 dark:bg-[#071d2b]">
            <div className="flex items-center gap-2">
              <Ship className="h-4 w-4 text-teal-700 dark:text-teal-300" />
              <h4 className="text-xs font-bold text-[#0c244b] dark:text-teal-200">
                Standard Shipping Incoterms for Ethiopian Trade
              </h4>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
              <div className="rounded-xl bg-white p-2.5 shadow-2xs border border-teal-100 dark:bg-[#0c1726] dark:border-slate-800">
                <span className="font-bold text-xs text-teal-900 dark:text-teal-300">FOB Djibouti Port</span>
                <p className="mt-0.5 text-[10.5px] text-slate-500">Exporter manages customs export clearance and rail to vessel at Djibouti.</p>
              </div>
              <div className="rounded-xl bg-white p-2.5 shadow-2xs border border-teal-100 dark:bg-[#0c1726] dark:border-slate-800">
                <span className="font-bold text-xs text-teal-900 dark:text-teal-300">CIF / CFR Destination</span>
                <p className="mt-0.5 text-[10.5px] text-slate-500">Exporter covers ocean shipping and marine insurance to discharge port.</p>
              </div>
              <div className="rounded-xl bg-white p-2.5 shadow-2xs border border-teal-100 dark:bg-[#0c1726] dark:border-slate-800">
                <span className="font-bold text-xs text-teal-900 dark:text-teal-300">EXW (Factory)</span>
                <p className="mt-0.5 text-[10.5px] text-slate-500">Buyer collects directly from exporter warehouse in Ethiopia.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals & Slide-overs */}
      <SmartLeadModal
        isOpen={requestModalOpen || quoteTarget !== null}
        onClose={() => {
          setRequestModalOpen(false);
          setQuoteTarget(null);
        }}
        defaultItemRequested={quoteTarget?.itemRequested || ""}
        targetCompanyId={quoteTarget?.targetCompanyId}
        b2bProductId={quoteTarget?.b2bProductId}
        localProductId={quoteTarget?.localProductId}
        track={quoteTarget?.track}
        onSuccess={() => {
          fetchLeads();
          setRequestModalOpen(false);
          setQuoteTarget(null);
        }}
      />

      <BecomeSellerModal
        isOpen={sellModalOpen}
        onClose={() => setSellModalOpen(false)}
      />

      {/* Conversation Drawer */}
      {conversationLead && (
        <div
          className="fixed inset-0 z-[80]"
          role="dialog"
          aria-modal="true"
          aria-label={`Conversation about ${conversationLead.itemRequested}`}
        >
          <button
            type="button"
            aria-label="Close conversation"
            onClick={() => setConversationLead(null)}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <aside className="absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl dark:bg-[#0f172a] sm:w-[min(92vw,480px)] lg:w-[520px]">
            <header className="border-b border-slate-200 px-4 py-3.5 dark:border-white/10 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                      <MessageSquare className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {conversationLead.targetCompany?.displayName || "Supplier Discussion"}
                      </h3>
                      <p className="flex items-center gap-1 text-[10.5px] font-semibold text-teal-600 dark:text-teal-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Live Negotiation Thread
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 dark:bg-white/5 border border-slate-100 dark:border-white/5">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                      {conversationLead.itemRequested}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                      {conversationLead.requestedAmount || "Quantity not specified"} · Request{" "}
                      {conversationLead.id.substring(0, 8).toUpperCase()}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConversationLead(null)}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                  aria-label="Close conversation"
                >
                  ✕
                </button>
              </div>
            </header>
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              <LeadThread leadId={conversationLead.id} />
            </div>
          </aside>
        </div>
      )}

    </div>
  );
}

function ExecutiveStatTile({
  icon,
  iconBg,
  value,
  label,
  sub,
  badge,
  badgeColor = "bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
  onClick,
  active,
}: {
  icon: React.ReactNode;
  iconBg: string;
  value: number;
  label: string;
  sub: string;
  badge?: string;
  badgeColor?: string;
  onClick?: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex flex-col justify-between text-left rounded-xl border p-2.5 sm:p-3 shadow-2xs transition-all duration-150 active:scale-[0.98] ${
        active
          ? "border-teal-500 ring-2 ring-teal-500/20 bg-white dark:bg-slate-900 shadow-xs"
          : "border-slate-200/90 bg-white hover:border-slate-300 hover:shadow-xs dark:bg-[#0c1726] dark:border-slate-800"
      }`}
    >
      {/* Top row: Badge on left, Icon on right */}
      <div className="flex items-center justify-between w-full">
        {badge ? (
          <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider ${badgeColor}`}>
            {badge}
          </span>
        ) : (
          <div />
        )}
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconBg} [&>svg]:h-3.5 [&>svg]:w-3.5`}>
          {icon}
        </span>
      </div>

      {/* Middle: Value */}
      <div className="mt-1.5">
        <span className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          {value}
        </span>
      </div>

      {/* Bottom: Label & Subtitle */}
      <div className="mt-0.5">
        <p className="text-[11.5px] sm:text-xs font-medium text-slate-800 dark:text-slate-200 truncate">{label}</p>
        <p className="text-[10px] font-normal text-slate-400 dark:text-slate-500 truncate">{sub}</p>
      </div>
    </button>
  );
}

export default function BuyerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
        </div>
      }
    >
      <BuyerDashboardContent />
    </Suspense>
  );
}
