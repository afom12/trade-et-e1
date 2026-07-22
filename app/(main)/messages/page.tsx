"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  Search,
  MessageCircle,
  Store,
  Handshake,
  Globe,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";

const FILTERS = ["All", "Unread", "Buying", "Selling"] as const;

const START_SHORTCUTS = [
  { label: "Local Marketplace", href: "/marketplace/local", icon: Store, color: "text-[#0e622e] bg-emerald-50 border-emerald-200" },
  { label: "B2B Trade", href: "/marketplace/b2b", icon: Handshake, color: "text-[#0d9488] bg-teal-50 border-teal-200" },
  { label: "Global Marketplace", href: "/global", icon: Globe, color: "text-orange-600 bg-orange-50 border-orange-200" },
];

export default function MessagesPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [activeFilter, setActiveFilter] = useState<(typeof FILTERS)[number]>("All");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push(`/sign-in?callbackUrl=${encodeURIComponent("/messages")}`);
    }
  }, [isPending, session, router]);

  if (isPending || !session?.user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#16a34a]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f6f8] pb-24 lg:pb-16 font-sans">
      <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 space-y-5">
        {/* Header */}
        <div>
          <h1 className="text-xl font-black text-[#0c244b]">Messages</h1>
          <p className="text-xs font-medium text-slate-500 mt-0.5">
            Conversations with sellers and buyers across TradEx
          </p>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs">
          <div className="flex flex-1 items-center gap-2 px-2.5">
            <Search className="h-4 w-4 text-slate-400 flex-shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="w-full py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none font-medium"
            />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setActiveFilter(f)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-extrabold transition ${
                activeFilter === f
                  ? "bg-[#0e622e] text-white shadow-sm"
                  : "bg-white text-slate-500 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Empty State */}
        <div className="rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-2xs">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
            <MessageCircle className="h-8 w-8 text-[#0e622e]" />
          </div>
          <h2 className="text-sm font-black text-slate-900">No messages yet</h2>
          <p className="mx-auto mt-1.5 max-w-xs text-xs font-medium leading-relaxed text-slate-500">
            When you contact a seller or receive a buyer inquiry, your conversations will show up here.
          </p>
        </div>

        {/* Start a Conversation Shortcuts */}
        <div className="space-y-2.5">
          <h2 className="px-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
            Start a Conversation
          </h2>
          <div className="space-y-2">
            {START_SHORTCUTS.map((s) => (
              <Link
                key={s.label}
                href={s.href}
                className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 hover:border-emerald-200 hover:bg-emerald-50/30 active:scale-[0.98] transition"
              >
                <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border ${s.color}`}>
                  <s.icon className="h-4.5 w-4.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-extrabold text-slate-900">{s.label}</p>
                  <p className="text-[10.5px] font-medium text-slate-400">Browse listings & message a seller</p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-300 flex-shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="hidden lg:block">
        <MarketplaceFooter />
      </div>
    </div>
  );
}
