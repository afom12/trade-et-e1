"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Globe2,
  Store,
  Loader2,
  Package,
  ArrowRight,
  Clock,
  MessagesSquare,
  CheckCircle2,
  Search,
  FileText,
  Users,
  Eye,
  Heart,
  ShoppingBag,
  Box,
  MessageSquare,
  Trash2,
  Sparkles,
  ShieldCheck,
  Earth,
  LockKeyhole,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { toast } from "@/hooks/use-toast";
import { SmartLeadModal } from "@/components/smart-lead-modal";
import { BecomeSellerModal } from "@/features/buyer-dashboard/components/become-seller-modal";
import { LeadThread } from "@/features/leads/components/lead-thread";
import { SuppliersSection } from "@/features/buyer-dashboard/components/suppliers-section";
import { BuyerBillingSection } from "@/features/buyer-dashboard/components/buyer-billing-section";
import { MyDemandsSection } from "@/features/demands/components/my-demands-section";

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
  b2bProduct: { id: string; productName: string; slug: string | null; price: string | null; image: string | null; companyId: string | null; status: string } | null;
  localProduct: { id: string; title: string; slug: string | null; price: string | null; image: string | null; companyId: string | null; status: string } | null;
  // /api/saved-products also returns Africa marketplace saves. Without this the
  // card rendered as null while still counting toward the "N saved" total.
  africaProduct: { id: string; title: string; price: string | null; image: string | null; category: string | null; country: string | null; status: string } | null;
}

interface QuoteTarget {
  itemRequested: string;
  targetCompanyId?: string;
  b2bProductId?: string;
  localProductId?: string;
  track: "international_b2b" | "local_ecommerce";
}

const TRACKS = [
  { value: "ALL", label: "All" },
  { value: "international_b2b", label: "International B2B" },
  { value: "local_ecommerce", label: "Local B2B" },
];

const SAVED_ORIGIN_BADGE = {
  GLOBAL: { label: "Global", className: "bg-emerald-600", icon: Globe2 },
  LOCAL: { label: "Local", className: "bg-blue-600", icon: Store },
  AFRICA: { label: "Africa", className: "bg-amber-600", icon: Earth },
} as const;

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "GOOD MORNING";
  if (hour < 18) return "GOOD AFTERNOON";
  return "GOOD EVENING";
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

  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [sellModalOpen, setSellModalOpen] = useState(false);

  const [savedProducts, setSavedProducts] = useState<SavedProductItem[]>([]);
  const [savedLoading, setSavedLoading] = useState(true);
  const [removingSavedId, setRemovingSavedId] = useState<string | null>(null);
  const [quoteTarget, setQuoteTarget] = useState<QuoteTarget | null>(null);
  const [hasActivePackage, setHasActivePackage] = useState(false);
  const [canPostInternationalRequests, setCanPostInternationalRequests] = useState(false);
  const [canSaveProducts, setCanSaveProducts] = useState(false);
  const [canMessageSuppliers, setCanMessageSuppliers] = useState(false);
  const [canViewInternationalSuppliers, setCanViewInternationalSuppliers] = useState(false);
  const [canUnlockInternationalContacts, setCanUnlockInternationalContacts] = useState(false);
  const [accessLoaded, setAccessLoaded] = useState(false);
  const [conversationLead, setConversationLead] = useState<LeadItem | null>(null);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const url = activeTrack === "ALL" ? "/api/leads/mine" : `/api/leads/mine?track=${activeTrack}`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) setLeads(data.leads || []);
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
      const data = await res.json();
      if (res.ok) setSavedProducts(data.saved || []);
    } catch (err) {
      console.error("Failed to load saved products:", err);
    } finally {
      setSavedLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  useEffect(() => {
    if (!accessLoaded) return;
    if (canSaveProducts) void fetchSaved();
    else {
      setSavedProducts([]);
      setSavedLoading(false);
    }
  }, [accessLoaded, canSaveProducts, fetchSaved]);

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

  useEffect(() => {
    fetch("/api/buyer/access", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        const activeTracks: Array<{
          track: string;
          status: string;
          canPostRequests: boolean;
          canViewSupplierProfiles: boolean;
          canUnlockSupplierContacts: boolean;
        }> = data.access?.tracks ?? [];
        const internationalAccess = activeTracks.find(
          (item) => item.track === "INTERNATIONAL_B2B" && item.status === "ACTIVE"
        );
        setHasActivePackage(Boolean(data.access?.hasActivePackage));
        setCanPostInternationalRequests(
          activeTracks.some(
            (item) =>
              item.track === "INTERNATIONAL_B2B" &&
              item.status === "ACTIVE" &&
              item.canPostRequests
          )
        );
        setCanSaveProducts(Boolean(data.access?.canSaveProducts));
        setCanMessageSuppliers(Boolean(data.access?.canMessageSuppliers));
        setCanViewInternationalSuppliers(
          Boolean(internationalAccess?.canViewSupplierProfiles)
        );
        setCanUnlockInternationalContacts(
          Boolean(internationalAccess?.canUnlockSupplierContacts)
        );
      })
      .catch((err) => console.error("Failed to load package status:", err))
      .finally(() => setAccessLoaded(true));
  }, []);

  const openInternationalRfq = () => {
    if (!canPostInternationalRequests) {
      toast({
        title: "Buying request access required",
        description:
          "Choose an International B2B buyer package that includes Post buying requests.",
        variant: "destructive",
      });
      router.push("/packages?audience=BUYER&track=INTERNATIONAL_B2B");
      return;
    }
    setRequestModalOpen(true);
  };

  const openSupplierConversation = (lead: LeadItem) => {
    if (!canMessageSuppliers) {
      toast({
        title: "Supplier messaging is not active",
        description: "Choose a buyer package that includes Message suppliers.",
      });
      router.push("/packages?audience=BUYER");
      return;
    }
    setConversationLead(lead);
  };

  useEffect(() => {
    if (searchParams.get("upgrade") !== "1") return;
    toast({
      title: "This is a buyer account",
      description: "Please contact our agents to list products or add listings as a verified seller.",
    });
    setSellModalOpen(true);
    router.replace("/mydashboard/buyer");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    const fulfilled = leads.filter((l) => l.status === "CONVERTED").length;
    return { total, pending, inDiscussion, fulfilled };
  }, [leads]);

  const hydratedUser = hydrated ? session?.user : null;
  const userDisplayName = hydratedUser?.name || "Trader Buyer";
  const initials =
    hydratedUser?.name
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase())
      .join("") || "TB";

  return (
    <div className="space-y-5 sm:space-y-6">
      
      {/* ── 1. Hero Dark Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-[#0b1a36] p-6 text-white shadow-xl sm:p-8">
        {/* World Map Background Grid Overlay */}
        <div 
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: `radial-gradient(#3b82f6 1px, transparent 1px)`,
            backgroundSize: "20px 20px",
          }}
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            {/* Avatar Circle */}
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#162a4a] text-lg font-bold text-white ring-2 ring-blue-500/40 shadow-inner sm:h-16 sm:w-16 sm:text-xl">
              {initials}
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#60a5fa]">
                {hydrated ? getGreeting() : "WELCOME"}
              </p>
              <h1 className="mt-0.5 text-2xl font-black tracking-tight sm:text-3xl text-white">
                Welcome back, {userDisplayName} 👋
              </h1>
              <p className="mt-1.5 max-w-xl text-xs text-slate-300 sm:text-sm">
                Manage your sourcing, connect with verified suppliers, and grow your business with trusted partners worldwide.
              </p>

              {/* Action Buttons */}
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link
                  data-tour="buyer-browse"
                  href="/marketplace/b2b"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-900 shadow-sm transition hover:bg-slate-100 active:scale-95"
                >
                  <Search className="h-3.5 w-3.5 text-slate-700" />
                  Browse Products
                </Link>

                <button
                  data-tour="buyer-post-rfq"
                  onClick={openInternationalRfq}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-900 shadow-sm transition hover:bg-slate-100 active:scale-95"
                >
                  <FileText className="h-3.5 w-3.5 text-slate-700" />
                  Post Buying Request
                </button>

                <button
                  data-tour="buyer-sell"
                  onClick={() => setSellModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-95"
                >
                  <Store className="h-3.5 w-3.5 text-white" />
                  Sell on TradeEthiopia
                </button>
              </div>
            </div>
          </div>

          {/* Right Vector Illustration (Globe + Pins + Shipping Boxes) */}
          <div className="relative hidden shrink-0 lg:block">
            <div className="relative h-36 w-44">
              <svg viewBox="0 0 200 160" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
                {/* Globe */}
                <circle cx="135" cy="75" r="48" fill="#1e3a8a" fillOpacity="0.4" stroke="#3b82f6" strokeWidth="1.5" />
                <ellipse cx="135" cy="75" rx="48" ry="18" stroke="#60a5fa" strokeWidth="1" opacity="0.6" />
                <ellipse cx="135" cy="75" rx="18" ry="48" stroke="#60a5fa" strokeWidth="1" opacity="0.6" />
                {/* Location Pins */}
                <circle cx="115" cy="60" r="4" fill="#38bdf8" />
                <circle cx="145" cy="85" r="4" fill="#38bdf8" />
                {/* Stacked Cargo Boxes */}
                <rect x="35" y="70" width="30" height="30" rx="3" fill="#2563eb" stroke="#3b82f6" strokeWidth="1" />
                <rect x="55" y="85" width="28" height="28" rx="3" fill="#1d4ed8" stroke="#3b82f6" strokeWidth="1" />
                <rect x="25" y="95" width="32" height="30" rx="3" fill="#1e40af" stroke="#3b82f6" strokeWidth="1" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Stat KPI Cards ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-3.5">
        <StatTile
          icon={<Box className="h-4 w-4" />}
          iconBg="bg-[#eff6ff] text-[#2563eb]"
          value={stats.total}
          label="Total Requests"
          sub="All your sourcing activity"
        />
        <StatTile
          icon={<Clock className="h-4 w-4" />}
          iconBg="bg-[#fff7ed] text-[#ea580c]"
          value={stats.pending}
          label="Pending"
          sub="Awaiting supplier response"
        />
        <StatTile
          icon={<MessagesSquare className="h-4 w-4" />}
          iconBg="bg-[#faf5ff] text-[#9333ea]"
          value={stats.inDiscussion}
          label="In Discussion"
          sub="Conversations in progress"
        />
        <StatTile
          icon={<CheckCircle2 className="h-4 w-4" />}
          iconBg="bg-[#f0fdf4] text-[#16a34a]"
          value={stats.fulfilled}
          label="Fulfilled"
          sub="Successfully completed"
        />
      </div>

      {/* ── 3. Featured Shortcut Cards (3 Marketplace Cards) ── */}
      <div className="grid gap-3.5 sm:grid-cols-3">
        {/* Card 1: International B2B */}
        <div className="group relative flex items-center justify-between overflow-hidden rounded-2xl border border-[#d1fae5] bg-[#f0fdf4] p-4.5 transition-all hover:shadow-md dark:border-emerald-950 dark:bg-[#081b14]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e6f4ea] text-[#059669] dark:bg-emerald-950 dark:text-emerald-400">
              <Globe2 className="h-5.5 w-5.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#0f172a] dark:text-white">International B2B</h3>
              <p className="mt-0.5 text-[11px] font-medium leading-tight text-slate-500 dark:text-slate-400">
                Import from global suppliers.<br />Access verified suppliers worldwide.
              </p>
              <Link
                href="/marketplace/b2b"
                className="mt-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#059669] text-white shadow-xs transition-transform group-hover:scale-110"
              >
                <ArrowRight className="h-3 w-3 stroke-[2.5]" />
              </Link>
            </div>
          </div>
          {/* Watermark SVG Illustration */}
          <div className="pointer-events-none absolute -right-2 bottom-0 h-24 w-24 opacity-30">
            <svg viewBox="0 0 100 100" fill="none" className="h-full w-full">
              <circle cx="60" cy="50" r="35" fill="#34d399" opacity="0.4" />
              <circle cx="60" cy="50" r="35" stroke="#059669" strokeWidth="1" strokeDasharray="3 3" />
            </svg>
          </div>
        </div>

        {/* Card 2: Local B2B */}
        <div className="group relative flex items-center justify-between overflow-hidden rounded-2xl border border-[#e0f2fe] bg-[#f0f9ff] p-4.5 transition-all hover:shadow-md dark:border-sky-950 dark:bg-[#071926]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#0284c7] dark:bg-sky-950 dark:text-sky-400">
              <Store className="h-5.5 w-5.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#0f172a] dark:text-white">Local B2B</h3>
              <p className="mt-0.5 text-[11px] font-medium leading-tight text-slate-500 dark:text-slate-400">
                Buy from local businesses.<br />Discover trusted Ethiopian suppliers.
              </p>
              <Link
                href="/marketplace/local/wholesale"
                className="mt-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0284c7] text-white shadow-xs transition-transform group-hover:scale-110"
              >
                <ArrowRight className="h-3 w-3 stroke-[2.5]" />
              </Link>
            </div>
          </div>
          {/* Watermark SVG Illustration */}
          <div className="pointer-events-none absolute -right-2 bottom-0 h-24 w-24 opacity-30">
            <svg viewBox="0 0 100 100" fill="none" className="h-full w-full">
              <rect x="30" y="30" width="50" height="40" rx="4" fill="#38bdf8" opacity="0.4" />
              <path d="M25 30 L55 10 L85 30 Z" fill="#0284c7" opacity="0.6" />
            </svg>
          </div>
        </div>

        {/* Card 3: Sell on TradeEthiopia */}
        <div className="group relative flex items-center justify-between overflow-hidden rounded-2xl border border-[#ede9fe] bg-[#f5f3ff] p-4.5 transition-all hover:shadow-md dark:border-purple-950 dark:bg-[#160d26]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ede9fe] text-[#7c3aed] dark:bg-purple-950 dark:text-purple-400">
              <ShoppingBag className="h-5.5 w-5.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#0f172a] dark:text-white">Sell on TradeEthiopia</h3>
              <p className="mt-0.5 text-[11px] font-medium leading-tight text-slate-500 dark:text-slate-400">
                Reach thousands of buyers.<br />Grow your business globally.
              </p>
              <button
                onClick={() => setSellModalOpen(true)}
                className="mt-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#7c3aed] text-white shadow-xs transition-transform group-hover:scale-110"
              >
                <ArrowRight className="h-3 w-3 stroke-[2.5]" />
              </button>
            </div>
          </div>
          {/* Watermark SVG Illustration */}
          <div className="pointer-events-none absolute -right-2 bottom-0 h-24 w-24 opacity-30">
            <svg viewBox="0 0 100 100" fill="none" className="h-full w-full">
              <rect x="35" y="35" width="45" height="45" rx="6" fill="#c084fc" opacity="0.4" />
              <path d="M45 35 Q 57 20, 70 35" stroke="#7c3aed" strokeWidth="3" />
            </svg>
          </div>
        </div>
      </div>

      {/* ── 4. Main Section: Left Table + Right Quick Tools ── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">

        {/* ── Left Column: My Requests Table (lg:col-span-2) ── */}
        <div data-tour="buyer-requests" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0c1726] lg:col-span-2">
          
          {/* Header Bar with Tabs */}
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800/80 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base font-extrabold text-[#0f172a] dark:text-white">
              My Requests
            </h2>

            {/* Filter Tabs */}
            <div className="flex items-center gap-4 text-xs font-bold">
              {TRACKS.map((t) => {
                const active = activeTrack === t.value;
                return (
                  <button
                    key={t.value}
                    onClick={() =>
                      router.push(t.value === "ALL" ? "/mydashboard/buyer" : `/mydashboard/buyer?track=${t.value}`)
                    }
                    className={`relative pb-1.5 transition-colors ${
                      active
                        ? "text-[#2563eb] dark:text-blue-400"
                        : "text-slate-400 hover:text-slate-600 dark:text-slate-500"
                    }`}
                  >
                    {t.label}
                    {active && (
                      <span className="absolute bottom-0 left-0 h-0.5 w-full rounded-full bg-[#2563eb] dark:bg-blue-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Table Content */}
          <div className="mt-3 overflow-x-auto">
            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
              </div>
            ) : leads.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                <FileText className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="text-sm font-semibold text-[#0f172a] dark:text-white">No requests yet</p>
                <p className="max-w-xs text-xs text-slate-400">
                  Post your first sourcing request to start hearing back from suppliers.
                </p>
                <button
                  onClick={openInternationalRfq}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700"
                >
                  <FileText className="h-3.5 w-3.5" /> Post Buying Request
                </button>
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800">
                    <th className="py-2.5 px-3">Request</th>
                    <th className="py-2.5 px-3">Marketplace</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Updated</th>
                    <th className="py-2.5 px-3">Conversation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {leads.map((lead) => {
                    const isIntl = lead.track === "international_b2b";
                    return (
                      <tr key={lead.id} className="transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="py-3 px-3">
                          <p className="font-bold text-[#2563eb] dark:text-blue-400">{lead.itemRequested}</p>
                          <p className="text-[10px] text-slate-400">REQ-{lead.id.substring(0, 8).toUpperCase()}</p>
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-700 dark:text-slate-300">
                          <span className="flex items-center gap-1.5">
                            {isIntl ? (
                              <Globe2 className="h-3.5 w-3.5 text-[#059669]" />
                            ) : (
                              <Store className="h-3.5 w-3.5 text-[#0284c7]" />
                            )}
                            {isIntl ? "International B2B" : "Local B2B"}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-flex rounded-full bg-purple-100 px-2.5 py-0.5 text-[10px] font-bold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                            {lead.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-500 dark:text-slate-400">
                          {formatRelativeTime(lead.createdAt)}
                        </td>
                        <td className="py-3 px-3 align-top">
                          <button
                            type="button"
                            onClick={() => openSupplierConversation(lead)}
                            className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 text-[10px] font-bold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300 dark:hover:bg-blue-500/20"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            {!canMessageSuppliers
                              ? "Messaging requires package"
                              : lead.replyCount
                                ? "View messages"
                                : "Message supplier"}
                            {(lead.unreadCount ?? 0) > 0 && (
                              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white">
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

        {/* ── Right Column: Quick Tools ── */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0c1726]">
          <h2 className="mb-4 text-base font-extrabold text-[#0f172a] dark:text-white">
            Quick Tools
          </h2>

          <div className="grid grid-cols-2 gap-3">
            {/* Tool 1: Suppliers (real, linked to Suppliers section) */}
            <Link
              href="#suppliers"
              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3 transition-all hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-900/50"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-100 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-400">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#0f172a] dark:text-white">Suppliers</p>
                <p className="truncate text-[10px] text-slate-400">
                  {hasActivePackage ? "View unlocked suppliers" : "Get a sourcing package"}
                </p>
              </div>
            </Link>

            {/* Tool 2: Messages (live — /messages is shipped and ungated) */}
            <Link
              href={canMessageSuppliers ? "/messages" : "/packages?audience=BUYER"}
              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3 transition-all hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-900/50"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                <MessageSquare className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#0f172a] dark:text-white">Messages</p>
                <p className="truncate text-[10px] text-slate-400">
                  {canMessageSuppliers ? "Your supplier conversations" : "Package feature required"}
                </p>
              </div>
            </Link>

            {/* Tool 3: Browse verified suppliers — the place unlocks are spent */}
            <Link
              href={
                canViewInternationalSuppliers
                  ? "/marketplace/b2b/suppliers"
                  : "/packages?audience=BUYER&track=INTERNATIONAL_B2B"
              }
              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3 transition-all hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-900/50"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                <Eye className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#0f172a] dark:text-white">Browse Suppliers</p>
                <p className="truncate text-[10px] text-slate-400">
                  {canUnlockInternationalContacts
                    ? "Unlock supplier contacts"
                    : canViewInternationalSuppliers
                      ? "View verified supplier profiles"
                      : "Package feature required"}
                </p>
              </div>
            </Link>

            {/* Tool 4: My Wishlist (real, linked to Saved Products section) */}
            <Link
              href={canSaveProducts ? "#saved-products" : "/packages?audience=BUYER"}
              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3 transition-all hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-900/50"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#fff1f2] text-[#e11d48] dark:bg-rose-950 dark:text-rose-400">
                <Heart className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#0f172a] dark:text-white">Saved Products</p>
                <p className="truncate text-[10px] text-slate-400">
                  {!canSaveProducts
                    ? "Package feature required"
                    : savedLoading
                      ? "Loading…"
                      : `${savedProducts.length} item${savedProducts.length === 1 ? "" : "s"}`}
                </p>
              </div>
            </Link>

            {/* Tool 5: Sell a Product (Spans 2 columns or single) */}
            <button
              onClick={() => setSellModalOpen(true)}
              className="col-span-2 flex items-center justify-between rounded-xl border border-emerald-100 bg-[#f0fdf4] p-3 transition-all hover:bg-emerald-100/60 dark:border-emerald-950 dark:bg-emerald-950/30"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#059669] text-white">
                  <Store className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#0f172a] dark:text-white">Sell a Product</p>
                  <p className="truncate text-[10px] text-slate-500">List your products</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#059669]" />
            </button>
          </div>
        </div>

      </div>

      {/* ── 4b. Saved Products ── */}
      <div id="saved-products" data-tour="buyer-saved" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-[#0c1726] sm:p-4">
        <div className="mb-3 flex items-start justify-between gap-3 sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0f172a] dark:text-white">
              <Heart className="h-4 w-4 text-rose-500" /> Saved Products
            </h2>
            <p className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">
              Products you&apos;ve favorited. Request a quote for one whenever you&apos;re ready.
            </p>
          </div>
          {savedProducts.length > 0 && (
            <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
              {savedProducts.length} saved
            </span>
          )}
        </div>

        {!canSaveProducts ? (
          <div className="relative overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-blue-50 p-6 text-center dark:border-amber-500/20 dark:from-amber-950/20 dark:to-blue-950/20">
            <LockKeyhole className="mx-auto h-7 w-7 text-amber-600" />
            <p className="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">
              Saved Products is not included in your package
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500 dark:text-slate-300">
              Your existing saved products remain securely stored. Choose a buyer package with Save products to view and manage them again.
            </p>
            <Link
              href="/packages?audience=BUYER"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700"
            >
              View Buyer Packages <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : savedLoading ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex h-24 animate-pulse gap-2.5 rounded-xl border border-slate-100 p-2 dark:border-slate-800">
                <div className="h-20 w-20 shrink-0 rounded-lg bg-slate-200 dark:bg-white/10" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-3 w-3/4 rounded bg-slate-200 dark:bg-white/10" />
                  <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-white/10" />
                  <div className="h-6 w-full rounded bg-slate-200 dark:bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        ) : savedProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 py-6 text-center dark:border-slate-800">
            <Heart className="h-6 w-6 text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-semibold text-[#0f172a] dark:text-white">No saved products yet</p>
            <p className="max-w-xs text-xs text-slate-400">
              Tap the heart icon on any product to save it here for later.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {savedProducts.map((item) => {
              const product = item.b2bProduct
                ? { title: item.b2bProduct.productName, price: item.b2bProduct.price, image: item.b2bProduct.image, origin: "GLOBAL" as const }
                : item.localProduct
                  ? { title: item.localProduct.title, price: item.localProduct.price, image: item.localProduct.image, origin: "LOCAL" as const }
                  : item.africaProduct
                    ? { title: item.africaProduct.title, price: item.africaProduct.price, image: item.africaProduct.image, origin: "AFRICA" as const }
                    : null;
              if (!product) return null;

              // Africa listings are catalog items with no supplier company to
              // route an RFQ to, so they link to the listing instead.
              const badge = SAVED_ORIGIN_BADGE[product.origin];
              const BadgeIcon = badge.icon;

              return (
                <div
                  key={item.id}
                  className="group relative flex min-h-24 overflow-hidden rounded-xl border border-slate-100 bg-white p-2 transition hover:border-slate-200 hover:shadow-sm dark:border-slate-800 dark:bg-[#101827] dark:hover:border-slate-700"
                >
                  <button
                    onClick={() => handleRemoveSaved(item)}
                    disabled={removingSavedId === item.id}
                    aria-label="Remove from saved"
                    className="absolute right-1.5 top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-slate-500 shadow-sm ring-1 ring-slate-100 transition hover:text-rose-600 dark:bg-black/70 dark:text-slate-300 dark:ring-white/10"
                  >
                    {removingSavedId === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                  </button>
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:h-24 sm:w-24 dark:bg-slate-800">
                    {product.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={product.image} alt={product.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-300">
                        <Package className="h-6 w-6" />
                      </div>
                    )}
                    <span
                      className={`absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold text-white ${badge.className}`}
                    >
                      <BadgeIcon className="h-2.5 w-2.5" />
                      {badge.label}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5 pl-2.5 pr-5">
                    <p className="line-clamp-2 text-[11px] font-bold leading-snug text-[#0f172a] dark:text-white sm:text-xs">
                      {product.title}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      {product.price || "Inquire for price"}
                    </p>
                    {item.africaProduct ? (
                      <Link
                        href={`/marketplace/africa/product/${item.africaProduct.id}`}
                        className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-lg bg-slate-900 py-1.5 text-[10px] font-bold text-white transition hover:bg-slate-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                      >
                        <ArrowRight className="h-3 w-3" /> View Listing
                      </Link>
                    ) : (
                      <button
                        onClick={() => handleRequestQuoteForSaved(item)}
                        className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-lg bg-slate-900 py-1.5 text-[10px] font-bold text-white transition hover:bg-slate-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                      >
                        <Sparkles className="h-3 w-3" /> Request Quote
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <BuyerBillingSection />

      {/* ── 4c. Suppliers ── */}
      {/* ── Buyer demand board: post what you need, suppliers come to you ── */}
      <MyDemandsSection canPostRequests={canPostInternationalRequests} />

      <SuppliersSection />

      {/* ── 5. Bottom Dark Banner: Grow your business on TradeEthiopia ── */}
      <div className="relative overflow-hidden rounded-2xl bg-[#0b1a36] p-6 text-white shadow-xl sm:flex sm:items-center sm:justify-between sm:p-7">
        <div className="relative flex items-center gap-4">
          {/* Cardboard boxes / Lamp vector art */}
          <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600/30 text-blue-300 sm:flex">
            <Package className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-white sm:text-lg">
              Grow your business on TradeEthiopia
            </h3>
            <p className="mt-0.5 text-xs text-slate-300">
              Join thousands of suppliers and reach verified buyers locally and globally.
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3 sm:mt-0 shrink-0">
          <button
            onClick={openInternationalRfq}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-900 shadow-sm transition hover:bg-slate-100 active:scale-95"
          >
            <FileText className="h-3.5 w-3.5" />
            Post Buying Request Now
          </button>

          <button
            onClick={() => setSellModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-95"
          >
            <Users className="h-3.5 w-3.5" />
            Become a Supplier
          </button>
        </div>
      </div>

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
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
          />
          <aside className="absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl dark:bg-[#0f172a] sm:w-[min(92vw,460px)] lg:w-[520px]">
            <header className="border-b border-slate-200 px-4 py-4 dark:border-white/10 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                      <MessageSquare className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-extrabold text-slate-900 dark:text-white">
                        {conversationLead.targetCompany?.displayName || "Supplier conversation"}
                      </h3>
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Live messages · refreshes automatically
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 dark:bg-white/5">
                    <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-200">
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
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"
                  aria-label="Close conversation"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </header>

            <div className="min-h-0 flex-1 overflow-hidden px-4 py-3 sm:px-5">
              <LeadThread
                key={conversationLead.id}
                leadId={conversationLead.id}
                replyCount={conversationLead.replyCount}
                unreadCount={conversationLead.unreadCount}
                onReplied={fetchLeads}
                alwaysOpen
                hideTrigger
                bare
              />
            </div>

            <footer className="border-t border-slate-200 px-4 py-2 text-center text-[10px] text-slate-400 dark:border-white/10">
              Messages refresh every 5 seconds while this conversation is open.
            </footer>
          </aside>
        </div>
      )}

      <SmartLeadModal
        isOpen={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        source="SERVICE_REQUEST"
        track="international_b2b"
      />

      <SmartLeadModal
        isOpen={!!quoteTarget}
        onClose={() => setQuoteTarget(null)}
        source="PRODUCT_INQUIRY"
        track={quoteTarget?.track ?? "international_b2b"}
        defaultItemRequested={quoteTarget?.itemRequested}
        targetCompanyId={quoteTarget?.targetCompanyId}
        b2bProductId={quoteTarget?.b2bProductId}
        localProductId={quoteTarget?.localProductId}
      />

      <BecomeSellerModal isOpen={sellModalOpen} onClose={() => setSellModalOpen(false)} />
    </div>
  );
}

/* ── Sub-Components ── */

function StatTile({
  icon,
  iconBg,
  value,
  label,
  sub,
}: {
  icon: ReactNode;
  iconBg: string;
  value: number;
  label: string;
  sub: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-[#0c1726]">
      <div className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${iconBg}`}>
        {icon}
      </div>
      <p className="mt-2 text-2xl font-black text-[#0f172a] dark:text-white">{value}</p>
      <p className="text-xs font-bold text-[#0f172a] dark:text-slate-200">{label}</p>
      <p className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">{sub}</p>
    </div>
  );
}

export default function BuyerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      }
    >
      <BuyerDashboardContent />
    </Suspense>
  );
}
