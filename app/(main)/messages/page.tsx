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
  Building2,
  UserCheck,
  Tag,
  Clock,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  ShoppingBag,
  LockKeyhole,
} from "lucide-react";
import { LeadThread } from "@/features/leads/components/lead-thread";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";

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
  targetCompany?: { id: string; displayName: string } | null;
  b2bProduct?: { id: string; productName: string; slug: string | null } | null;
  localProduct?: { id: string; title: string; slug: string | null } | null;
  user?: { id: string; name: string; email: string } | null;
}

const FILTERS = ["All", "Unread", "Buying", "Selling"] as const;

const START_SHORTCUTS = [
  { label: "Local Marketplace", href: "/marketplace/local", icon: Store, color: "text-[#0e622e] bg-emerald-50 border-emerald-200" },
  { label: "B2B Trade Network", href: "/marketplace/b2b", icon: Handshake, color: "text-[#0d9488] bg-teal-50 border-teal-200" },
  { label: "Global Marketplace", href: "/global", icon: Globe, color: "text-orange-600 bg-orange-50 border-orange-200" },
];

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
  const [buyerMessagingActive, setBuyerMessagingActive] = useState(false);

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(searchParams.get("leadId") || null);

  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch("/api/user/conversations");
      const data = await res.json();
      if (res.ok && data.success) {
        setBuyingList(data.buying || []);
        setSellingList(data.selling || []);
        setTotalUnread(data.totalUnread || 0);
        setBuyerMessagingActive(Boolean(data.buyerMessagingActive));
      }
    } catch (err) {
      console.error("Failed to load user conversations:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push(`/sign-in?callbackUrl=${encodeURIComponent("/messages")}`);
    } else if (session?.user) {
      fetchConversations();
    }
  }, [isPending, session, router, fetchConversations]);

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

  // Auto-select first conversation if none selected
  useEffect(() => {
    if (!selectedLeadId && filteredConversations.length > 0) {
      setSelectedLeadId(filteredConversations[0].id);
    }
  }, [filteredConversations, selectedLeadId]);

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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-[64px] md:pt-[104px] pb-12 font-sans">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
              <MessageCircle className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Messages Hub</h1>
                {totalUnread > 0 && (
                  <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-[11px] font-black text-white shadow-xs animate-pulse">
                    {totalUnread} New
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Direct buyer-supplier negotiations & inquiry threads
              </p>
            </div>
          </div>

          <button
            onClick={() => fetchConversations()}
            className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>

        {/* Main Inbox Interface Grid */}
        {allConversations.length === 0 && !buyerMessagingActive ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-amber-200 bg-gradient-to-br from-white via-amber-50 to-blue-50 p-8 text-center shadow-sm dark:border-amber-500/20 dark:from-slate-900 dark:via-amber-950/20 dark:to-blue-950/20">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-lg shadow-amber-500/20">
              <LockKeyhole className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-black text-slate-900 dark:text-white">
              Supplier messaging is not active
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-slate-500 dark:text-slate-300">
              Your existing buyer conversations remain securely stored. Choose a buyer package with Message suppliers to read and continue them.
            </p>
            <Link
              href="/packages?audience=BUYER"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700"
            >
              View Buyer Packages <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : allConversations.length === 0 ? (
          /* Empty State when no conversations exist */
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center shadow-xs max-w-xl mx-auto space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-[#0e622e] dark:text-emerald-400">
              <MessageCircle className="h-8 w-8" />
            </div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">No active conversations yet</h2>
            <p className="text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              When you send an inquiry to a supplier or receive a quote request from a buyer, your live messages will show up here.
            </p>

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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left Column: Conversation List */}
            <div className={`lg:col-span-4 space-y-4 ${selectedLeadId ? "hidden lg:block" : "block"}`}>
              
              {/* Search & Filter Controls */}
              <div className="bg-white dark:bg-slate-900 p-3.5 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-3 py-2">
                  <Search className="h-4 w-4 text-slate-400 flex-shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search messages..."
                    className="w-full bg-transparent text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none font-medium"
                  />
                </div>

                {/* Filter Pills */}
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {FILTERS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setActiveFilter(f)}
                      className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                        activeFilter === f
                          ? "bg-[#0e622e] text-white shadow-xs"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Thread Cards Stack */}
              <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                {filteredConversations.length === 0 ? (
                  <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400 font-medium">
                    No matching conversations found.
                  </div>
                ) : (
                  filteredConversations.map((item) => {
                    const isSelected = item.id === selectedLeadId;
                    const productTitle = item.b2bProduct?.productName || item.localProduct?.title || item.itemRequested;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setSelectedLeadId(item.id)}
                        className={`w-full text-left p-4 rounded-2xl border transition-all flex flex-col gap-2 ${
                          isSelected
                            ? "bg-white dark:bg-slate-900 border-[#0e622e] dark:border-emerald-500 shadow-md ring-1 ring-[#0e622e]/20"
                            : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-black text-slate-700 dark:text-slate-300 shrink-0">
                              {item.counterpartyName.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {item.counterpartyName}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                              item.conversationType === "BUYING"
                                ? "bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400"
                                : "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                            }`}>
                              {item.conversationType}
                            </span>
                            {item.unreadCount > 0 && (
                              <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
                            )}
                          </div>
                        </div>

                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {productTitle}
                        </p>

                        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {formatRelativeTime(item.createdAt)}
                          </span>
                          {item.unreadCount > 0 ? (
                            <span className="font-bold text-rose-600 dark:text-rose-400">
                              {item.unreadCount} unread
                            </span>
                          ) : (
                            <span className="font-medium">{item.replyCount} messages</span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Column: Selected Thread View */}
            <div className={`lg:col-span-8 ${!selectedLeadId ? "hidden lg:block" : "block"}`}>
              {activeLead ? (
                <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col min-h-[580px]">
                  
                  {/* Thread Header */}
                  <div className="bg-slate-900 text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setSelectedLeadId(null)}
                        className="lg:hidden p-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
                      >
                        <ArrowLeft className="h-5 w-5" />
                      </button>

                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-sm sm:text-base font-bold text-white">
                            {activeLead.counterpartyName}
                          </h2>
                          <span className="text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-400/30 px-2 py-0.5 rounded-full">
                            {activeLead.conversationType} THREAD
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">
                          Inquiry regarding: <span className="font-semibold text-white">{activeLead.b2bProduct?.productName || activeLead.localProduct?.title || activeLead.itemRequested}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                        Status: {activeLead.status}
                      </span>
                    </div>
                  </div>

                  {/* Thread Conversation Component */}
                  <div className="p-4 sm:p-6 flex-1 bg-slate-50/50 dark:bg-slate-950/30">
                    <LeadThread
                      leadId={activeLead.id}
                      alwaysOpen
                      hideTrigger
                      bare
                      onReplied={() => fetchConversations()}
                    />
                  </div>
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-12 text-center text-slate-400 min-h-[500px] flex flex-col items-center justify-center space-y-3">
                  <MessageCircle className="h-12 w-12 text-slate-300 dark:text-slate-700" />
                  <p className="text-xs font-semibold">Select a conversation thread on the left to view messages</p>
                </div>
              )}
            </div>

          </div>
        )}

      </div>

      <div className="hidden lg:block mt-12">
        <MarketplaceFooter />
      </div>
    </div>
  );
}
