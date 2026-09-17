"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Tag,
  Plus,
  Eye,
  MessageSquare,
  Clock,
  CheckCircle2,
  Archive,
  ExternalLink,
  ChevronRight,
  Loader2,
  Search,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";

interface AdItem {
  id: string;
  slug: string;
  title: string;
  price: string;
  category: string;
  subcategory?: string | null;
  condition?: string | null;
  city: string;
  district?: string | null;
  region: string;
  image: string;
  contact: string;
  sellerName?: string | null;
  status: "APPROVED" | "PENDING" | "ARCHIVED" | "REJECTED";
  viewCount: number;
  inquiriesCount: number;
  expiresAt?: string | null;
  createdAt: string;
}

interface Counts {
  all: number;
  active: number;
  pending: number;
  archived: number;
}

export default function MyAdsPage() {
  const { data: session, isPending: sessionLoading } = authClient.useSession();

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [ads, setAds] = useState<AdItem[]>([]);
  const [counts, setCounts] = useState<Counts>({ all: 0, active: 0, pending: 0, archived: 0 });
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchAds = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/marketplace/local/my-ads?status=${statusFilter}`);
      if (!res.ok) throw new Error("Failed to fetch ads");
      const data = await res.json();
      setAds(data.ads || []);
      if (data.counts) {
        setCounts(data.counts);
      }
    } catch (err) {
      console.error("Error fetching user ads:", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    if (session?.user) {
      fetchAds();
    }
  }, [session, fetchAds]);

  const handleArchiveAd = async (id: string) => {
    if (!confirm("Are you sure you want to mark this ad as archived / sold?")) return;
    setActionLoadingId(id);
    try {
      const res = await fetch(`/api/marketplace/local/my-ads?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to archive");
      await fetchAds();
    } catch (err) {
      console.error("Archive error:", err);
      alert("Failed to update ad status.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredAds = ads.filter((ad) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      ad.title.toLowerCase().includes(query) ||
      ad.category.toLowerCase().includes(query) ||
      (ad.district && ad.district.toLowerCase().includes(query))
    );
  });

  if (sessionLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 bg-white rounded-3xl border border-neutral-200 text-center shadow-sm">
        <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <Tag className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-neutral-900 mb-2">
          Sign In to View Your Classified Ads
        </h2>
        <p className="text-sm text-neutral-600 mb-6">
          Access your listings, manage customer inquiries, and track ad performance in one unified place.
        </p>
        <Link
          href={`/sign-in?callbackUrl=${encodeURIComponent("/mydashboard/my-ads")}`}
          className="inline-flex py-3 px-6 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold rounded-xl shadow-sm transition"
        >
          Sign In Now
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50/60 pb-20 pt-6 sm:pt-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Breadcrumb & Navigation */}
        <div className="flex items-center gap-2 text-xs font-semibold text-neutral-500 mb-3">
          <Link href="/mydashboard" className="hover:text-neutral-900 transition">
            Dashboard
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-neutral-900">My Classified Ads</span>
        </div>

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
              My Classified Ads
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              Manage your personal marketplace ads, view stats, and monitor buyers reaching out.
            </p>
          </div>

          <Link
            href="/marketplace/local/post"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold rounded-2xl shadow-sm hover:shadow transition"
          >
            <Plus className="w-4 h-4" /> Post Free Ad
          </Link>
        </div>

        {/* Status Filter Tabs & Search */}
        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-neutral-200 shadow-sm mb-6">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            {/* Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
              {[
                { key: "ALL", label: "All Ads", count: counts.all },
                { key: "APPROVED", label: "Active", count: counts.active },
                { key: "PENDING", label: "Under Review", count: counts.pending },
                { key: "ARCHIVED", label: "Archived / Sold", count: counts.archived },
              ].map((tab) => {
                const isActive = statusFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition ${
                      isActive
                        ? "bg-amber-500 text-neutral-950 shadow-sm"
                        : "bg-neutral-100/80 text-neutral-600 hover:bg-neutral-200/80 hover:text-neutral-900"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        isActive
                          ? "bg-amber-600 text-neutral-950"
                          : "bg-neutral-200 text-neutral-700"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search your ads..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* Ads Listing Grid / Table */}
        {loading ? (
          <div className="min-h-[300px] flex items-center justify-center bg-white rounded-3xl border border-neutral-200">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
          </div>
        ) : filteredAds.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-neutral-200 shadow-sm">
            <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Tag className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-neutral-900 mb-2">
              No ads found
            </h3>
            <p className="text-sm text-neutral-500 max-w-sm mx-auto mb-6">
              {searchQuery
                ? "No ads match your search keywords."
                : statusFilter !== "ALL"
                ? `You have no ${statusFilter.toLowerCase()} ads right now.`
                : "You haven't posted any classified ads yet. Post your first ad today for free!"}
            </p>
            <Link
              href="/marketplace/local/post"
              className="inline-flex items-center gap-2 px-6 py-3 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold rounded-xl shadow-sm transition"
            >
              <Plus className="w-4 h-4" /> Post Your First Ad
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredAds.map((ad) => {
              const isApproved = ad.status === "APPROVED";
              const isPending = ad.status === "PENDING";
              const isArchived = ad.status === "ARCHIVED";

              return (
                <div
                  key={ad.id}
                  className="bg-white rounded-3xl border border-neutral-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
                >
                  {/* Image & Status Overlay */}
                  <div className="relative aspect-[16/10] bg-neutral-100 overflow-hidden">
                    {ad.image ? (
                      <Image
                        src={ad.image}
                        alt={ad.title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-neutral-400">
                        No image
                      </div>
                    )}

                    {/* Status Badge */}
                    <div className="absolute top-3 left-3">
                      {isApproved && (
                        <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500 text-white shadow-sm flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Active
                        </span>
                      )}
                      {isPending && (
                        <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500 text-neutral-950 shadow-sm flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> Under Review
                        </span>
                      )}
                      {isArchived && (
                        <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-neutral-800 text-neutral-200 shadow-sm flex items-center gap-1">
                          <Archive className="w-3.5 h-3.5" /> Archived / Sold
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-white bg-neutral-950/70 backdrop-blur-md px-3 py-1 rounded-xl">
                      <span className="flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-amber-400" /> {ad.viewCount} views
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5 text-blue-400" /> {ad.inquiriesCount} leads
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-neutral-400 mb-1">
                        <span>{ad.category}</span>
                        {ad.district && <span>• {ad.district}</span>}
                      </div>

                      <h3 className="font-bold text-neutral-900 text-base leading-snug line-clamp-2 mb-2">
                        {ad.title}
                      </h3>

                      <div className="text-lg font-black text-emerald-600 mb-3">
                        {ad.price}
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
                      <Link
                        href="/marketplace/local/products"
                        className="inline-flex items-center text-xs font-bold text-neutral-600 hover:text-neutral-900 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5 mr-1" /> View in Feed
                      </Link>

                      {ad.status !== "ARCHIVED" && (
                        <button
                          type="button"
                          disabled={actionLoadingId === ad.id}
                          onClick={() => handleArchiveAd(ad.id)}
                          className="text-xs font-semibold text-neutral-500 hover:text-red-600 transition disabled:opacity-50"
                        >
                          {actionLoadingId === ad.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            "Mark as Sold"
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
