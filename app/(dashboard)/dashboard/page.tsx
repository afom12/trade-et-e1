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
    { title: "Total Users", value: stats?.totalUsers ?? 0, icon: Users, color: "text-blue-500" },
    { title: "Total Leads", value: stats?.totalLeads ?? 0, icon: PhoneCall, color: "text-emerald-500" },
    { title: "Total Products Listed", value: stats?.totalProducts ?? 0, icon: Package, color: "text-violet-500" },
    { title: "Active Package Subscriptions", value: stats?.packages.activeCount ?? 0, icon: Tag, color: "text-fuchsia-500" },
  ];

  return (
    <>
      <header className="flex items-center justify-between border-b border-slate-300/70 px-4 py-5 dark:border-white/10 md:px-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Report Analysis</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time overview of platform activity and package sales.
          </p>
        </div>
        <Button onClick={() => fetchStats()} variant="outline" size="sm" className="gap-1.5 shrink-0">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </header>

      <div className="space-y-4 p-4 md:p-6">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((item) => (
            <article
              key={item.title}
              className="rounded-2xl border border-slate-300/70 bg-white p-5 dark:border-white/10 dark:bg-[#0f172a]"
            >
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm text-slate-500 dark:text-slate-400">{item.title}</p>
                <item.icon className={`h-4 w-4 ${item.color}`} />
              </div>
              <p className="text-4xl font-bold">
                {loading ? <Loader2 className="h-8 w-8 animate-spin text-slate-300" /> : item.value.toLocaleString()}
              </p>
            </article>
          ))}
        </div>

        <Card className="bg-white dark:bg-[#0f172a]">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl">Package Sales</CardTitle>
                <CardDescription>
                  Revenue from active International B2B &amp; Local B2B service package subscriptions.
                </CardDescription>
              </div>
              <Link
                href="/dashboard/packages"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm dark:border-white/20"
              >
                Package Requests <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-slate-300" />
              </div>
            ) : stats && stats.packages.activeCount > 0 ? (
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                  <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Active Revenue</p>
                  <p className="mt-1 text-2xl font-bold">
                    {stats.packages.totalActiveRevenue.toLocaleString()} ETB
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                  <p className="text-xs uppercase text-slate-500 dark:text-slate-400">International B2B</p>
                  <p className="mt-1 text-2xl font-bold">
                    {stats.packages.byTrack.INTERNATIONAL_B2B.count} active
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {stats.packages.byTrack.INTERNATIONAL_B2B.revenue.toLocaleString()} ETB
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                  <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Local B2B</p>
                  <p className="mt-1 text-2xl font-bold">{stats.packages.byTrack.LOCAL_B2B.count} active</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {stats.packages.byTrack.LOCAL_B2B.revenue.toLocaleString()} ETB
                  </p>
                </div>
                {stats.packages.pendingCount > 0 && (
                  <div className="sm:col-span-3 flex items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-2.5 text-sm text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400">
                    <Clock className="h-4 w-4 shrink-0" />
                    {stats.packages.pendingCount} package request{stats.packages.pendingCount === 1 ? "" : "s"} awaiting review.
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                <Tag className="h-8 w-8 text-slate-300" />
                <p className="font-semibold text-slate-700 dark:text-slate-200">No package sales yet</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Revenue will appear here once companies purchase a service package.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-[#0f172a]">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl">Recently Listed Products</CardTitle>
              <Link
                href="/dashboard/products"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm dark:border-white/20"
              >
                See All
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-slate-300" />
              </div>
            ) : !stats || stats.recentProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                <AlertCircle className="h-8 w-8 text-slate-300" />
                <p className="font-semibold text-slate-700 dark:text-slate-200">No products listed yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product Name</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Marketplace</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.recentProducts.map((product) => (
                      <TableRow key={`${product.source}-${product.id}`}>
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell>{product.price}</TableCell>
                        <TableCell>{product.category}</TableCell>
                        <TableCell>{product.quantity}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs font-semibold">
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
    </>
  );
}
