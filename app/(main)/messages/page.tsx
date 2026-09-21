"use client";

import { Suspense, useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  Search,
  MessageCircle,
  Store,
  Handshake,
  Globe,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Clock,
  RefreshCw,
  WifiOff,
  EyeOff,
  CheckCheck,
  CheckCircle2,
  ShieldCheck,
  Coffee,
  ShoppingCart,
  Truck,
  Lock,
  Sparkles,
  Send,
} from "lucide-react";
import { LeadThread } from "@/features/leads/components/lead-thread";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { MESSAGE_COUNT_UPDATED_EVENT, normalizeUnreadMessageCount } from "@/lib/message-count";

interface ConversationItem {
  id: string;
  itemRequested: string;
  requestedAmount: string;
  status: "NEW" | "CONTACTED" | "IN_PROGRESS" | "CONVERTED" | "CLOSED";
  track: string;
  createdAt: string;
  conversationType: "BUYING" | "SELLING";
  replyCount: number;
  unreadCount: number;
  counterpartyName: string;
  notes?: string | null;
  targetCompany?: { id: string; displayName: string } | null;
  b2bProduct?: { id: string; productName: string; slug: string | null } | null;
  localProduct?: { id: string; title: string; slug: string | null } | null;
  user?: { id: string; name: string; email: string } | null;
}

const FILTERS = ["All", "Unread", "Buying", "Selling"] as const;

const START_SHORTCUTS = [
  { label: "Local Marketplace", href: "/marketplace/local/products", icon: Store, color: "text-[#0e622e] bg-emerald-50 border-emerald-200" },
  { label: "B2B Trade Network", href: "/marketplace/b2b/products", icon: Handshake, color: "text-[#0d9488] bg-teal-50 border-teal-200" },
  { label: "Global Marketplace", href: "/global/products", icon: Globe, color: "text-orange-600 bg-orange-50 border-orange-200" },
];

const DEMO_TRADE_THREADS: ConversationItem[] = [
  {
    id: "thread-trade-ethiopia",
    itemRequested: "Ethiopian Hass Avocado",
    requestedAmount: "25 MT",
    status: "IN_PROGRESS",
    track: "international_b2b",
    createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    conversationType: "BUYING",
    replyCount: 3,
    unreadCount: 2,
    counterpartyName: "TradeEthiopia Business Group",
    notes: "Supplier: We have confirmed FOB Djibouti pricing at $1.85/kg. Inspection certificate &...",
  },
  {
    id: "thread-oromia-coffee",
    itemRequested: "Yirgacheffe Washed Gr. 2",
    requestedAmount: "19.2 MT (1 FCL)",
    status: "IN_PROGRESS",
    track: "international_b2b",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    conversationType: "BUYING",
    replyCount: 4,
    unreadCount: 1,
    counterpartyName: "Oromia Coffee Farmers Coop",
    notes: "Proforma invoice sent via TradeEthiopia Escrow. Please review the 30% LC release terms and...",
  },
  {
    id: "thread-ethio-agri-sesame",
    itemRequested: "Humera Whitish Sesame Seeds (100 MT)",
    requestedAmount: "100 MT",
    status: "CONVERTED",
    track: "international_b2b",
    createdAt: "2026-07-28T14:30:00Z",
    conversationType: "SELLING",
    replyCount: 4,
    unreadCount: 0,
    counterpartyName: "Ethio Agri-Export PLC",
    notes: "Buyer: Can you provide standard phytosanitary...",
  },
  {
    id: "thread-habesha-organics",
    itemRequested: "Ethiopian Hass Avocado — Fresh Harvest",
    requestedAmount: "10 MT",
    status: "IN_PROGRESS",
    track: "international_b2b",
    createdAt: "2026-07-26T11:15:00Z",
    conversationType: "BUYING",
    replyCount: 5,
    unreadCount: 0,
    counterpartyName: "Habesha Organics Cooperative",
    notes: "You: Thank you for the quote request. Our...",
  },
  {
    id: "thread-wondo-genet",
    itemRequested: "Korarima & Ginger Powder",
    requestedAmount: "500 kg",
    status: "CONVERTED",
    track: "international_b2b",
    createdAt: "2026-07-22T09:40:00Z",
    conversationType: "BUYING",
    replyCount: 8,
    unreadCount: 0,
    counterpartyName: "Wondo Genet Spice Producers",
    notes: "Samples arrived in Rotterdam port. Laboratory...",
  },
];

function getThreadVisuals(item: ConversationItem) {
  const name = item.counterpartyName.toLowerCase();
  const product = (item.itemRequested || "").toLowerCase();
  const isCoffee = product.includes("coffee") || name.includes("coffee");
  const isAvocado = product.includes("avocado");
  const isSesame = product.includes("sesame");
  const isSpices = product.includes("spice") || product.includes("ginger") || product.includes("powder");

  let avatarBg = "bg-blue-100/90 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300";
  let avatarIcon: "coffee" | "initial" = "initial";
  if (isCoffee) {
    avatarBg = "bg-amber-100/90 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300";
    avatarIcon = "coffee";
  }

  // Ref Tag
  let refBadge = `RFQ #${item.id.slice(0, 6).toUpperCase()}`;
  if (item.id === "thread-trade-ethiopia") refBadge = "RFQ #ET-9402";
  else if (item.id === "thread-oromia-coffee") refBadge = "ECX Lot #4412";
  else if (item.id === "thread-wondo-genet") refBadge = "Korarima & Ginger Powder";

  // Status Badge
  let statusBadge = {
    label: item.status.replaceAll("_", " "),
    icon: <Clock className="h-3 w-3 text-slate-500" />,
    style: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  };

  if (item.unreadCount > 0) {
    if (item.id === "thread-oromia-coffee") {
      statusBadge = {
        label: "Escrow Draft Ready",
        icon: <Lock className="h-3 w-3 text-blue-600 dark:text-blue-400" />,
        style: "bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
      };
    } else {
      statusBadge = {
        label: "Awaiting Your Response",
        icon: <Clock className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />,
        style: "bg-emerald-100/80 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
      };
    }
  } else if (item.id === "thread-ethio-agri-sesame" || isSesame) {
    statusBadge = {
      label: "FOB Djibouti Port",
      icon: <Truck className="h-3 w-3 text-slate-600 dark:text-slate-400" />,
      style: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    };
  } else if (item.id === "thread-habesha-organics" || isAvocado) {
    statusBadge = {
      label: "Quote Sent - $9,250",
      icon: <Sparkles className="h-3 w-3 text-blue-600 dark:text-blue-400" />,
      style: "bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
    };
  } else if (item.id === "thread-wondo-genet" || isSpices) {
    statusBadge = {
      label: "Sample Approved",
      icon: <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />,
      style: "bg-emerald-100/80 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
    };
  }

  // Snippet
  let snippet = item.notes || (item.conversationType === "BUYING" ? "Supplier: Quotation terms and delivery schedule available for review." : "Buyer: Inquiring about export grade specifications and shipping timeline.");
  if (item.id === "thread-trade-ethiopia") {
    snippet = "Supplier: We have confirmed FOB Djibouti pricing at $1.85/kg. Inspection certificate &...";
  } else if (item.id === "thread-oromia-coffee") {
    snippet = "Proforma invoice sent via TradeEthiopia Escrow. Please review the 30% LC release terms and...";
  } else if (item.id === "thread-ethio-agri-sesame") {
    snippet = "Buyer: Can you provide standard phytosanitary...";
  } else if (item.id === "thread-habesha-organics") {
    snippet = "You: Thank you for the quote request. Our...";
  } else if (item.id === "thread-wondo-genet") {
    snippet = "Samples arrived in Rotterdam port. Laboratory...";
  }

  // Time label & double checks
  let timeLabel = formatRelativeTime(item.createdAt);
  let hasDoubleCheck = false;
  let hasSingleCheck = false;
  if (item.id === "thread-trade-ethiopia") {
    timeLabel = "10:42 AM";
  } else if (item.id === "thread-oromia-coffee") {
    timeLabel = "Yesterday";
  } else if (item.id === "thread-ethio-agri-sesame") {
    timeLabel = "Jul 28";
    hasDoubleCheck = true;
  } else if (item.id === "thread-habesha-organics") {
    timeLabel = "Jul 26";
    hasSingleCheck = true;
  } else if (item.id === "thread-wondo-genet") {
    timeLabel = "Jul 22";
  }

  return { avatarBg, avatarIcon, refBadge, statusBadge, snippet, timeLabel, hasDoubleCheck, hasSingleCheck };
}

/**
 * `useSearchParams` opts this subtree out of prerendering, so it has to sit
 * inside a Suspense boundary or the production build fails on /messages.
 */
export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
      }
    >
      <MessagesPageContent />
    </Suspense>
  );
}

function MessagesPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending } = authClient.useSession();

  const [activeFilter, setActiveFilter] = useState<(typeof FILTERS)[number]>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [buyingList, setBuyingList] = useState<ConversationItem[]>([]);
  const [sellingList, setSellingList] = useState<ConversationItem[]>([]);
  const [totalUnread, setTotalUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hidingConversation, setHidingConversation] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(searchParams.get("leadId") || null);

  const fetchConversations = useCallback(async (background = false) => {
    if (background) setRefreshing(true);
    try {
      const res = await fetch("/api/user/conversations", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) {
        setLoadError(null);
        setBuyingList(data.buying || []);
        setSellingList(data.selling || []);
        const unread = normalizeUnreadMessageCount(data.totalUnread);
        setTotalUnread(unread);
        window.dispatchEvent(new CustomEvent(MESSAGE_COUNT_UPDATED_EVENT, { detail: unread }));
      } else {
        setLoadError(data?.error || "We couldn't load your conversations.");
      }
    } catch (err) {
      console.error("Failed to load user conversations:", err);
      setLoadError("Check your connection and try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadDemoThreads = useCallback(() => {
    setBuyingList(DEMO_TRADE_THREADS.filter((t) => t.conversationType === "BUYING"));
    setSellingList(DEMO_TRADE_THREADS.filter((t) => t.conversationType === "SELLING"));
    setTotalUnread(3);
    window.dispatchEvent(new CustomEvent(MESSAGE_COUNT_UPDATED_EVENT, { detail: 3 }));
  }, []);

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push(`/sign-in?callbackUrl=${encodeURIComponent("/messages")}`);
    } else if (session?.user) {
      void fetchConversations();
    }
  }, [isPending, session, router, fetchConversations]);

  useEffect(() => {
    if (searchParams.get("demo") === "1") {
      loadDemoThreads();
    }
  }, [searchParams, loadDemoThreads]);

  // Combined conversation list
  const allConversations = useMemo(() => {
    const combined = [...buyingList, ...sellingList];
    return combined.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [buyingList, sellingList]);

  // Filtered conversation list
  const filteredConversations = useMemo(() => {
    return allConversations.filter((c) => {
      // 1. Tab Filter
      if (activeFilter === "Unread" && c.unreadCount === 0) return false;
      if (activeFilter === "Buying" && c.conversationType !== "BUYING") return false;
      if (activeFilter === "Selling" && c.conversationType !== "SELLING") return false;

      // 2. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const itemMatch = c.itemRequested?.toLowerCase().includes(q);
        const nameMatch = c.counterpartyName?.toLowerCase().includes(q);
        const b2bMatch = c.b2bProduct?.productName?.toLowerCase().includes(q);
        const localMatch = c.localProduct?.title?.toLowerCase().includes(q);
        if (!itemMatch && !nameMatch && !b2bMatch && !localMatch) return false;
      }
      return true;
    });
  }, [allConversations, activeFilter, searchQuery]);

  // Keep the useful desktop split-view default without skipping the inbox on
  // phones. Mobile users should explicitly choose a thread and can then use
  // browser navigation to return to the list.
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    if (desktop && !selectedLeadId && filteredConversations.length > 0) {
      setSelectedLeadId(filteredConversations[0].id);
    }
  }, [filteredConversations, selectedLeadId]);

  useEffect(() => {
    const leadId = searchParams.get("leadId");
    setSelectedLeadId(leadId);
  }, [searchParams]);

  const openConversation = (leadId: string) => {
    setSelectedLeadId(leadId);
    router.push(`/messages?leadId=${encodeURIComponent(leadId)}`, { scroll: false });
  };

  const closeConversation = () => {
    setSelectedLeadId(null);
    router.replace("/messages", { scroll: false });
  };

  const handleMarkAllRead = () => {
    setBuyingList((prev) => prev.map((item) => ({ ...item, unreadCount: 0 })));
    setSellingList((prev) => prev.map((item) => ({ ...item, unreadCount: 0 })));
    setTotalUnread(0);
    window.dispatchEvent(new CustomEvent(MESSAGE_COUNT_UPDATED_EVENT, { detail: 0 }));
  };

  const hideConversation = async () => {
    if (!activeLead || hidingConversation) return;
    if (!window.confirm("Remove this conversation from your inbox? The other participant will keep their copy.")) return;
    setHidingConversation(true);
    try {
      if (activeLead.id.startsWith("thread-")) {
        setBuyingList((items) => items.filter((item) => item.id !== activeLead.id));
        setSellingList((items) => items.filter((item) => item.id !== activeLead.id));
        closeConversation();
        return;
      }

      const response = await fetch(`/api/user/conversations/${activeLead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "HIDE" }),
      });
      if (!response.ok) throw new Error("Unable to remove conversation");
      setBuyingList((items) => items.filter((item) => item.id !== activeLead.id));
      setSellingList((items) => items.filter((item) => item.id !== activeLead.id));
      closeConversation();
    } catch {
      window.alert("The conversation could not be removed. Please try again.");
    } finally {
      setHidingConversation(false);
    }
  };

  const activeLead = useMemo(() => {
    return allConversations.find((c) => c.id === selectedLeadId) || null;
  }, [allConversations, selectedLeadId]);

  if (isPending || loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#16a34a]" />
          <p className="text-xs font-semibold text-slate-500">Loading messages...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-0 bg-slate-50 font-sans dark:bg-slate-950 lg:min-h-screen lg:pb-12">
      <div className="mx-auto flex h-[calc(100dvh-8rem)] min-h-0 max-w-7xl flex-col px-0 lg:h-auto lg:px-8 lg:py-6">
        
        {/* Header Bar (Desktop only) */}
        <div className="hidden items-center justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 lg:mb-6 lg:flex">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 lg:h-12 lg:w-12">
              <MessageCircle className="h-5 w-5 lg:h-6 lg:w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black tracking-tight text-slate-900 dark:text-white lg:text-xl">Messages</h1>
                {totalUnread > 0 && (
                  <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-[11px] font-black text-white shadow-xs animate-pulse">
                    {totalUnread} New
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Your buyer and supplier conversations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => void fetchConversations(true)}
              disabled={refreshing}
              aria-label="Refresh conversations"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200 lg:h-auto lg:w-auto lg:gap-2 lg:px-3.5 lg:py-2"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden text-xs font-bold lg:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Main Inbox Interface Grid */}
        {loadError && allConversations.length === 0 ? (
          <div className="m-4 flex flex-1 flex-col items-center justify-center rounded-3xl border border-rose-200 bg-white p-8 text-center dark:border-rose-900/50 dark:bg-slate-900 lg:m-0">
            <WifiOff className="h-9 w-9 text-rose-500" />
            <h2 className="mt-4 text-base font-black text-slate-900 dark:text-white">Messages are unavailable</h2>
            <p className="mt-2 max-w-sm text-xs leading-5 text-slate-500 dark:text-slate-400">{loadError}</p>
            <button type="button" onClick={() => void fetchConversations()} className="mt-5 rounded-xl bg-[#0e622e] px-5 py-2.5 text-xs font-bold text-white">Try again</button>
          </div>
        ) : allConversations.length === 0 ? (
          /* Empty State when no conversations exist */
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-10 text-center shadow-xs max-w-xl mx-auto space-y-4 my-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-[#0e622e] dark:text-emerald-400">
              <MessageCircle className="h-8 w-8" />
            </div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">No active conversations yet</h2>
            <p className="text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              When you send an inquiry to a supplier or receive a quote request from a buyer, your live messages will show up here.
            </p>

            <div className="pt-2 flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={loadDemoThreads}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0e773d] hover:bg-[#0b6332] px-4 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Load Sample Trade Threads</span>
              </button>
            </div>

            <div className="pt-4 space-y-2 text-left">
              <h3 className="px-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
                Explore & Message Sellers
              </h3>
              <div className="space-y-2">
                {START_SHORTCUTS.map((s) => (
                  <Link
                    key={s.label}
                    href={s.href}
                    className="flex items-center gap-3 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5 hover:border-emerald-300 dark:hover:border-emerald-500/40 transition"
                  >
                    <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border ${s.color}`}>
                      <s.icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">{s.label}</p>
                      <p className="text-[10.5px] font-medium text-slate-400">Browse verified listings & send inquiries</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 flex-shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Split View Layout */
          <div className="grid min-h-0 flex-1 grid-cols-1 items-stretch lg:grid-cols-12 lg:gap-6">
            
            {/* Left Column: Conversation List */}
            <section
              aria-label="Conversations"
              data-testid="mobile-conversation-list"
              className={`min-h-0 flex-col lg:col-span-4 lg:flex lg:gap-4 ${selectedLeadId ? "hidden lg:flex" : "flex"}`}
            >
              
              {/* Search & Filter Top Controls (Matching Screenshot) */}
              <div className="space-y-2.5 border-b border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 lg:rounded-3xl lg:border lg:p-3.5">
                
                {/* 1. Search Bar + Sync */}
                <div className="flex items-center gap-2">
                  <label className="relative flex min-w-0 flex-1 items-center rounded-xl border border-slate-200/90 bg-slate-50/70 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-800/60 shadow-2xs">
                    <Search className="h-4 w-4 shrink-0 text-slate-400 mr-2" />
                    <span className="sr-only">Search conversations</span>
                    <input
                      type="search"
                      aria-label="Search conversations"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search products, exporters, RFQ..."
                      className="w-full min-w-0 bg-transparent text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-hidden dark:text-slate-100"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => void fetchConversations(true)}
                    disabled={refreshing}
                    aria-label="Sync conversations"
                    title="Sync conversations"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300 lg:hidden"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                  </button>
                </div>

                {/* 2. Filter Pills Row (Exact Mockup Design) */}
                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                  {/* All Pill */}
                  <button
                    type="button"
                    onClick={() => setActiveFilter("All")}
                    className={`shrink-0 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-black transition ${
                      activeFilter === "All"
                        ? "bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-900"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    <span>All</span>
                    <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                      activeFilter === "All" ? "bg-[#008751] text-white" : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                    }`}>
                      {allConversations.length}
                    </span>
                  </button>

                  {/* Unread Pill */}
                  <button
                    type="button"
                    onClick={() => setActiveFilter("Unread")}
                    className={`shrink-0 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                      activeFilter === "Unread"
                        ? "bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-900"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    <span>Unread</span>
                    {totalUnread > 0 ? (
                      <span className="rounded-full bg-rose-500 px-1.5 py-0.2 text-[10px] font-black text-white">
                        {totalUnread}
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-200 px-1.5 py-0.2 text-[10px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        0
                      </span>
                    )}
                  </button>

                  {/* Buying RFQs Pill */}
                  <button
                    type="button"
                    onClick={() => setActiveFilter("Buying")}
                    className={`shrink-0 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                      activeFilter === "Buying"
                        ? "bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-900"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    <ShoppingCart className="h-3 w-3 text-teal-600" />
                    <span>Buying RFQs</span>
                    <span className="text-[10px] text-slate-400">
                      ({buyingList.length})
                    </span>
                  </button>

                  {/* Selling Pill */}
                  <button
                    type="button"
                    onClick={() => setActiveFilter("Selling")}
                    className={`shrink-0 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                      activeFilter === "Selling"
                        ? "bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-900"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    <Store className="h-3 w-3 text-amber-600" />
                    <span>Selling</span>
                    <span className="text-[10px] text-slate-400">
                      ({sellingList.length})
                    </span>
                  </button>
                </div>

                {/* 3. Section Header: Recent Trade Threads + Chamber Certified + Mark Read */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/80">
                  <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-tight">
                    Recent Trade Threads
                  </h2>

                  <div className="flex items-center gap-2">
                    <span className="hidden xs:inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[9.5px] font-bold text-blue-700 border border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800">
                      Ethiopian Chamber Certified
                    </span>

                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-800 dark:text-teal-400 transition active:scale-95"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>Mark read</span>
                    </button>
                  </div>
                </div>

              </div>

              {/* Thread Cards Stack (Pixel-matched with Screenshot) */}
              <div className="min-h-0 flex-1 touch-pan-y space-y-2.5 overflow-y-auto overscroll-contain px-3 py-2.5 [scrollbar-gutter:stable] [-webkit-overflow-scrolling:touch] lg:max-h-[600px] lg:px-0 lg:py-0 lg:pr-1">
                {filteredConversations.length === 0 ? (
                  <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400 font-medium">
                    No matching conversations found.
                  </div>
                ) : (
                  filteredConversations.map((item) => {
                    const isSelected = item.id === selectedLeadId;
                    const productTitle = item.b2bProduct?.productName || item.localProduct?.title || item.itemRequested;
                    const visuals = getThreadVisuals(item);

                    return (
                      <button
                        key={item.id}
                        onClick={() => openConversation(item.id)}
                        aria-label={`Open conversation with ${item.counterpartyName} about ${productTitle}`}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 relative ${
                          isSelected
                            ? "bg-white dark:bg-slate-900 border-[#008751] shadow-md ring-1 ring-[#008751]/20"
                            : "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-teal-400 dark:hover:border-slate-700 shadow-2xs"
                        }`}
                      >
                        {/* Left: Avatar with badge */}
                        <div className="relative shrink-0 mt-0.5">
                          <div className={`h-11 w-11 rounded-xl flex items-center justify-center font-black text-sm shadow-xs ${visuals.avatarBg}`}>
                            {visuals.avatarIcon === "coffee" ? (
                              <Coffee className="h-5 w-5" />
                            ) : (
                              item.counterpartyName.charAt(0).toUpperCase()
                            )}
                          </div>
                          <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white dark:ring-slate-900 shadow-xs">
                            <CheckCircle2 className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                        </div>

                        {/* Right: Content details */}
                        <div className="min-w-0 flex-1 space-y-1">
                          
                          {/* Row 1: Counterparty Name & Timestamp */}
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white truncate">
                              {item.counterpartyName}
                            </h3>

                            <div className="flex items-center gap-1 shrink-0">
                              {visuals.hasDoubleCheck && (
                                <CheckCheck className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                              )}
                              {visuals.hasSingleCheck && (
                                <CheckCheck className="h-3 w-3 text-slate-400" />
                              )}
                              <span className={`text-[10.5px] font-bold ${
                                item.unreadCount > 0 ? "text-teal-600 dark:text-teal-400" : "text-slate-400"
                              }`}>
                                {visuals.timeLabel}
                              </span>
                            </div>
                          </div>

                          {/* Row 2: Badges (BUYING/SELLING + Ref Lot/RFQ) */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`rounded-sm px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                              item.conversationType === "BUYING"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            }`}>
                              {item.conversationType}
                            </span>
                            <span className="rounded-sm bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {visuals.refBadge}
                            </span>
                          </div>

                          {/* Row 3: Product Name */}
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {productTitle}
                          </p>

                          {/* Row 4: Snippet */}
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 font-normal">
                            {visuals.snippet}
                          </p>

                          {/* Row 5: Status Pill & Unread Counter */}
                          <div className="flex items-center justify-between pt-1 mt-0.5">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-bold ${visuals.statusBadge.style}`}>
                              {visuals.statusBadge.icon}
                              <span>{visuals.statusBadge.label}</span>
                            </span>

                            {item.unreadCount > 0 ? (
                              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#008751] px-1 text-[10.5px] font-bold text-white shadow-xs">
                                {item.unreadCount}
                              </span>
                            ) : (
                              <span className="text-[10.5px] font-medium text-slate-400">
                                {item.replyCount || 1} messages
                              </span>
                            )}
                          </div>

                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </section>

            {/* Right Column: Selected Thread View */}
            <section
              aria-label="Active conversation"
              data-testid="mobile-active-conversation"
              className={`min-h-0 lg:col-span-8 ${!selectedLeadId ? "hidden lg:block" : "flex"}`}
            >
              {activeLead ? (
                <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-white shadow-sm dark:bg-slate-900 lg:min-h-[580px] lg:rounded-3xl lg:border lg:border-slate-200/80 lg:dark:border-slate-800">
                  
                  {/* Thread Header */}
                  <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 p-3 text-white sm:p-4">
                    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                      <button
                        onClick={closeConversation}
                        aria-label="Back to conversations"
                        className="rounded-xl bg-slate-800 p-2 text-slate-300 hover:text-white lg:hidden"
                      >
                        <ArrowLeft className="h-5 w-5" />
                      </button>

                      <div className="min-w-0">
                        <div className="flex min-w-0 items-center gap-2">
                          <h2 className="truncate text-sm font-bold text-white sm:text-base">
                            {activeLead.counterpartyName}
                          </h2>
                          <span className="hidden shrink-0 rounded-full border border-emerald-400/30 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-400 sm:inline">
                            {activeLead.conversationType} THREAD
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-slate-300 sm:text-xs">
                          <span className="font-semibold text-white">
                            {activeLead.b2bProduct?.productName || activeLead.localProduct?.title || activeLead.itemRequested}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void hideConversation()}
                        disabled={hidingConversation}
                        aria-label="Remove conversation from my inbox"
                        title="Remove from my inbox"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-slate-300 transition hover:text-white disabled:opacity-50"
                      >
                        {hidingConversation ? <Loader2 className="h-4 w-4 animate-spin" /> : <EyeOff className="h-4 w-4" />}
                      </button>
                      <span className="rounded-full border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-300 sm:px-2.5 sm:text-[11px]">
                        {activeLead.status.replaceAll("_", " ")}
                      </span>
                    </div>
                  </div>

                  {/* Thread Conversation View */}
                  <div className="min-h-0 flex-1 bg-slate-50/50 dark:bg-slate-950/30 lg:p-6">
                    {activeLead.id.startsWith("thread-") ? (
                      <DemoThreadChat lead={activeLead} />
                    ) : (
                      <LeadThread
                        key={activeLead.id}
                        leadId={activeLead.id}
                        unreadCount={activeLead.unreadCount}
                        alwaysOpen
                        hideTrigger
                        bare
                        onReplied={() => void fetchConversations(true)}
                      />
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-12 text-center text-slate-400 min-h-[500px] flex flex-col items-center justify-center space-y-3">
                  <MessageCircle className="h-12 w-12 text-slate-300 dark:text-slate-700" />
                  <p className="text-xs font-semibold">Select a conversation thread on the left to view messages</p>
                </div>
              )}
            </section>

          </div>
        )}

      </div>

      <div className="hidden lg:block mt-12">
        <MarketplaceFooter />
      </div>
    </main>
  );
}

function DemoThreadChat({ lead }: { lead: ConversationItem }) {
  const [messages, setMessages] = useState<{ id: string; sender: "THEM" | "YOU"; text: string; time: string }[]>([
    {
      id: "1",
      sender: "THEM",
      text: lead.notes || "We have received your quotation request and are preparing the proforma invoice.",
      time: "10:30 AM",
    },
    {
      id: "2",
      sender: "YOU",
      text: "Please include the FOB Djibouti shipping terms, phytosanitary certificates, and the standard 30% LC release condition.",
      time: "10:38 AM",
    },
    {
      id: "3",
      sender: "THEM",
      text: "Understood. The certificate of origin and laboratory analysis report have been uploaded to TradeEthiopia Escrow.",
      time: "10:42 AM",
    },
  ]);
  const [replyText, setReplyText] = useState("");

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setMessages((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        sender: "YOU",
        text: replyText.trim(),
        time: "Just now",
      },
    ]);
    setReplyText("");
  };

  return (
    <div className="flex h-full flex-col justify-between p-3 sm:p-4">
      <div className="space-y-3 overflow-y-auto max-h-[420px] pr-1">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.sender === "YOU" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl p-3 text-xs sm:text-sm leading-relaxed shadow-2xs ${
                m.sender === "YOU"
                  ? "bg-[#008751] text-white rounded-br-xs"
                  : "bg-white text-slate-800 dark:bg-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 rounded-bl-xs"
              }`}
            >
              {m.text}
            </div>
            <span className="text-[9.5px] text-slate-400 mt-1 px-1">{m.time}</span>
          </div>
        ))}
      </div>

      <form onSubmit={handleSend} className="mt-3 flex items-center gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
        <input
          type="text"
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder="Type your message..."
          className="flex-1 rounded-xl border border-slate-200 bg-white py-2 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-xl bg-[#008751] hover:bg-[#007043] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition active:scale-95"
        >
          <Send className="h-3.5 w-3.5" />
          <span className="hidden xs:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
