"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  PhoneCall,
  Package,
  Tag,
  RefreshCw,
  Loader2,
  AlertCircle,
  ArrowRight,
  Clock,
  BarChart2,
  Film,
  Sparkles,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface RecentProduct {
  id: string;
  name: string;
  price: string;
  category: string;
  quantity: string;
  createdAt: string;
  source: "b2b" | "local" | "africa";
}

interface DashboardStats {
  totalUsers: number;
  totalLeads: number;
  totalProducts: number;
  packages: {
    activeCount: number;
    pendingCount: number;
    totalActiveRevenue: number;
    byTrack: Record<string, { count: number; revenue: number }>;
  };
  recentProducts: RecentProduct[];
}

const SOURCE_LABELS: Record<RecentProduct["source"], string> = {
  b2b: "International B2B",
  local: "Local Marketplace",
  africa: "Africa Marketplace",
};

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/dashboard-stats");
      const data = await res.json();
      if (res.ok) setStats(data);
    } catch (err) {
      console.error("Failed to load dashboard stats:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const summaryCards = [
    { title: "Total Users", value: stats?.totalUsers ?? 0, icon: Users, bg: "bg-blue-50/70 border-blue-200/80 text-blue-700 dark:bg-blue-950/20 dark:border-blue-900/40 dark:text-blue-300" },
    { title: "Total Leads", value: stats?.totalLeads ?? 0, icon: PhoneCall, bg: "bg-emerald-50/70 border-emerald-200/80 text-emerald-700 dark:bg-emerald-950/20 dark:border-emerald-900/40 dark:text-emerald-300" },
    { title: "Total Products Listed", value: stats?.totalProducts ?? 0, icon: Package, bg: "bg-purple-50/70 border-purple-200/80 text-purple-700 dark:bg-purple-950/20 dark:border-purple-900/40 dark:text-purple-300" },
    { title: "Active Package Subscriptions", value: stats?.packages.activeCount ?? 0, icon: Tag, bg: "bg-amber-50/70 border-amber-200/80 text-amber-700 dark:bg-amber-950/20 dark:border-amber-900/40 dark:text-amber-300" },
  ];

  return (
    <div className="space-y-4 w-full min-w-0 pb-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 sm:gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-[#0b4627] dark:text-emerald-400 shrink-0" /> Report Analysis
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-2xl">
            Real-time overview of platform activity and package sales.
          </p>
        </div>
        <Button
          onClick={() => fetchStats()}
          variant="outline"
          size="sm"
          className="gap-1.5 shrink-0 border-slate-200 text-[#0b4627] hover:bg-slate-50 font-semibold shadow-2xs rounded-xl dark:border-slate-800 dark:text-emerald-400 text-xs h-8 px-3"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <div className="space-y-5">
        {/* Stat Summary Cards */}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((item) => (
            <article
              key={item.title}
              className={`rounded-2xl border p-4 shadow-2xs ${item.bg}`}
            >
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-[10.5px] font-bold uppercase tracking-wider">{item.title}</p>
                <item.icon className="h-4.5 w-4.5 opacity-90" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                {loading ? <Loader2 className="h-6 w-6 animate-spin text-slate-400" /> : item.value.toLocaleString()}
              </p>
            </article>
          ))}
        </div>

        {/* ── Quick Action: Promotions & Video Ads Manager Banner ── */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#030d1e] via-[#091e3d] to-[#030d1e] border border-slate-800 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-start gap-3.5">
            <span className="p-3 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
              <Film className="h-6 w-6" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-sm sm:text-base text-white tracking-tight">
                  Homepage Video & Advertisements Manager
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  New
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-xl font-normal leading-relaxed opacity-90">
                Post and manage high-quality promotional video showcases and hero banners displayed directly on the TradeEthiopia homepage.
              </p>
            </div>
          </div>

          <Link
            href="/dashboard/promotions"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0d7a45] hover:bg-[#0a6237] text-white text-xs font-bold shadow-md transition-all shrink-0 hover:scale-105 active:scale-95 border border-emerald-400/30"
          >
            Manage Video Ads <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Package Sales Overview Card */}
        <Card className="rounded-2xl border-slate-200/80 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <CardHeader className="p-4 sm:p-5 pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">Package Sales</CardTitle>
                <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Revenue from active International B2B &amp; Local B2B service package subscriptions.
                </CardDescription>
              </div>
              <Link
                href="/dashboard/packages"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0b4627] hover:bg-slate-50 shadow-2xs dark:border-slate-800 dark:bg-slate-950 dark:text-emerald-400"
              >
                Package Payments <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-6 pt-0">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-[#0b4627]" />
              </div>
            ) : stats && stats.packages.activeCount > 0 ? (
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">Active Revenue</p>
                  <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
                    {stats.packages.totalActiveRevenue.toLocaleString()} ETB
                  </p>
                </div>
                <div className="rounded-2xl border border-blue-200/80 bg-blue-50/50 p-4 dark:border-blue-900/40 dark:bg-blue-950/20">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-800 dark:text-blue-300">International B2B</p>
                  <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
                    {stats.packages.byTrack.INTERNATIONAL_B2B.count} active
                  </p>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                    {stats.packages.byTrack.INTERNATIONAL_B2B.revenue.toLocaleString()} ETB
                  </p>
                </div>
                <div className="rounded-2xl border border-purple-200/80 bg-purple-50/50 p-4 dark:border-purple-900/40 dark:bg-purple-950/20">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-purple-800 dark:text-purple-300">Local B2B</p>
                  <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{stats.packages.byTrack.LOCAL_B2B.count} active</p>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                    {stats.packages.byTrack.LOCAL_B2B.revenue.toLocaleString()} ETB
                  </p>
                </div>
                {stats.packages.pendingCount > 0 && (
                  <div className="sm:col-span-3 flex items-center gap-2 rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                    <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                    {stats.packages.pendingCount} package request{stats.packages.pendingCount === 1 ? "" : "s"} awaiting review.
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                <Tag className="h-8 w-8 text-slate-300" />
                <p className="font-bold text-slate-800 dark:text-slate-200">No package sales yet</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Revenue will appear here once companies purchase a service package.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recently Listed Products Table Card */}
        <Card className="rounded-2xl border-slate-200/80 bg-white shadow-2xs overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <CardHeader className="p-6 pb-4 flex flex-row items-center justify-between">
            <CardTitle className="text-xl font-extrabold text-slate-900 dark:text-white">Recently Listed Products</CardTitle>
            <Link
              href="/dashboard/products"
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs dark:border-slate-800 dark:text-slate-300"
            >
              See All
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-[#0b4627]" />
              </div>
            ) : !stats || stats.recentProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                <AlertCircle className="h-8 w-8 text-slate-300" />
                <p className="font-bold text-slate-800 dark:text-slate-200">No products listed yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-[#0b4627] hover:bg-[#0b4627] border-none text-white">
                      <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5">Product Name</TableHead>
                      <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5">Price</TableHead>
                      <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5">Category</TableHead>
                      <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5">Quantity</TableHead>
                      <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5">Marketplace</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.recentProducts.map((product) => (
                      <TableRow key={`${product.source}-${product.id}`} className="hover:bg-slate-50/80 transition-colors dark:hover:bg-slate-800/50">
                        <TableCell className="font-bold text-slate-900 dark:text-white py-4">{product.name}</TableCell>
                        <TableCell className="font-semibold text-slate-700 dark:text-slate-300">{product.price}</TableCell>
                        <TableCell className="text-slate-600 dark:text-slate-400">{product.category}</TableCell>
                        <TableCell className="text-slate-600 dark:text-slate-400">{product.quantity}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs font-semibold border-emerald-200 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800/40">
                            {SOURCE_LABELS[product.source]}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

