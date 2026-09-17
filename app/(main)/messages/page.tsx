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
  LockKeyhole,
  WifiOff,
  EyeOff,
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
  const [buyerMessagingActive, setBuyerMessagingActive] = useState(false);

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
        setBuyerMessagingActive(Boolean(data.buyerMessagingActive));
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

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push(`/sign-in?callbackUrl=${encodeURIComponent("/messages")}`);
    } else if (session?.user) {
      void fetchConversations();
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

  const hideConversation = async () => {
    if (!activeLead || hidingConversation) return;
    if (!window.confirm("Remove this conversation from your inbox? The other participant will keep their copy.")) return;
    setHidingConversation(true);
    try {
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
        
        {/* Header Bar */}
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

        {/* Main Inbox Interface Grid */}
        {loadError && allConversations.length === 0 ? (
          <div className="m-4 flex flex-1 flex-col items-center justify-center rounded-3xl border border-rose-200 bg-white p-8 text-center dark:border-rose-900/50 dark:bg-slate-900 lg:m-0">
            <WifiOff className="h-9 w-9 text-rose-500" />
            <h2 className="mt-4 text-base font-black text-slate-900 dark:text-white">Messages are unavailable</h2>
            <p className="mt-2 max-w-sm text-xs leading-5 text-slate-500 dark:text-slate-400">{loadError}</p>
            <button type="button" onClick={() => void fetchConversations()} className="mt-5 rounded-xl bg-[#0e622e] px-5 py-2.5 text-xs font-bold text-white">Try again</button>
          </div>
        ) : allConversations.length === 0 && !buyerMessagingActive ? (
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
          <div className="grid min-h-0 flex-1 grid-cols-1 items-stretch lg:grid-cols-12 lg:gap-6">
            
            {/* Left Column: Conversation List */}
            <section aria-label="Conversations" data-testid="mobile-conversation-list" className={`min-h-0 flex-col lg:col-span-4 lg:flex lg:gap-4 ${selectedLeadId ? "hidden lg:flex" : "flex"}`}>
              
              {/* Search & Filter Controls */}
              <div className="space-y-3 border-b border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 lg:rounded-3xl lg:border lg:p-3.5">
                <div className="flex items-center gap-2">
                  <label className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/60">
                    <Search className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="sr-only">Search conversations</span>
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search messages..."
                      className="w-full min-w-0 bg-transparent text-base font-medium text-slate-800 placeholder-slate-400 focus:outline-none dark:text-slate-100 sm:text-sm"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => void fetchConversations(true)}
                    disabled={refreshing}
                    aria-label="Sync conversations"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300 lg:hidden"
                  >
                    <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                  </button>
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
              <div className="min-h-0 flex-1 touch-pan-y space-y-2 overflow-y-auto overscroll-contain px-3 py-3 [scrollbar-gutter:stable] [-webkit-overflow-scrolling:touch] lg:max-h-[600px] lg:px-0 lg:py-0 lg:pr-1">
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
                        onClick={() => openConversation(item.id)}
                        aria-label={`Open conversation with ${item.counterpartyName} about ${productTitle}`}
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
            </section>

            {/* Right Column: Selected Thread View */}
            <section aria-label="Active conversation" data-testid="mobile-active-conversation" className={`min-h-0 lg:col-span-8 ${!selectedLeadId ? "hidden lg:block" : "flex"}`}>
              {activeLead ? (
                <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-white shadow-sm dark:bg-slate-900 lg:min-h-[580px] lg:rounded-3xl lg:border lg:border-slate-200/80 lg:dark:border-slate-800">
                  
                  {/* Thread Header */}
                  <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 p-3 text-white sm:p-5">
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
                          <span className="font-semibold text-white">{activeLead.b2bProduct?.productName || activeLead.localProduct?.title || activeLead.itemRequested}</span>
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

                  {/* Thread Conversation Component */}
                  <div className="min-h-0 flex-1 bg-slate-50/50 dark:bg-slate-950/30 lg:p-6">
                    <LeadThread
                      key={activeLead.id}
                      leadId={activeLead.id}
                      unreadCount={activeLead.unreadCount}
                      alwaysOpen
                      hideTrigger
                      bare
                      onReplied={() => void fetchConversations(true)}
                    />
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
