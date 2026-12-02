"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Phone,
  Mail,
  Calendar,
  Search,
  RefreshCw,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Building2,
  User,
  Clock,
  Hourglass,
  Globe,
  MapPin,
  Leaf,
  RotateCcw,
  ShieldOff,
  Pencil,
  ArrowRightLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface SubscriptionItem {
  id: string;
  status: "ACTIVE" | "EXPIRED" | "CANCELLED" | "PENDING";
  createdAt: string;
  startDate: string;
  endDate: string;
  requestsRemaining: number;
  paymentReference: string | null;
  package: {
    id: string;
    name: string;
    price: string;
    currency: string;
    track: "INTERNATIONAL_B2B" | "LOCAL_B2B";
    audience: "SELLER" | "BUYER";
  };
  company: {
    id: string;
    displayName: string;
    legalName: string;
    phone: string | null;
    email: string | null;
    businessTrack: string;
  } | null;
  user: { id: string; name: string; email: string } | null;
}

interface PackageOption {
  id: string;
  name: string;
  price: string;
  currency: string;
  track: "INTERNATIONAL_B2B" | "LOCAL_B2B";
  audience: "SELLER" | "BUYER";
  maxRequests: number;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-800 border border-amber-200/80 font-bold dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800/40",
  ACTIVE: "bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-bold dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800/40",
  EXPIRED: "bg-rose-50 text-rose-800 border border-rose-200/80 font-bold dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-800/40",
  CANCELLED: "bg-slate-100 text-slate-700 border border-slate-200 font-bold dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

const TRACK_LABELS: Record<string, string> = {
  INTERNATIONAL_B2B: "International B2B",
  LOCAL_B2B: "Local B2B",
};

export default function AdminPackageRequestsPage() {
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [packageOptions, setPackageOptions] = useState<PackageOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("PENDING");
  const [audienceFilter, setAudienceFilter] = useState<"ALL" | "SELLER" | "BUYER">("ALL");
  const [trackFilter, setTrackFilter] = useState<"ALL" | "INTERNATIONAL_B2B" | "LOCAL_B2B">("ALL");
  const [actingId, setActingId] = useState<string | null>(null);
  const [paymentRefs, setPaymentRefs] = useState<Record<string, string>>({});
  const [confirmAction, setConfirmAction] = useState<{
    subscription: SubscriptionItem;
    action: "CANCEL" | "REACTIVATE";
  } | null>(null);
  const [packageChange, setPackageChange] = useState<{
    subscription: SubscriptionItem;
    packageId: string;
  } | null>(null);

  const fetchSubscriptions = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (trackFilter !== "ALL") params.set("track", trackFilter);
      const query = params.toString();
      const res = await fetch(`/api/admin/subscriptions${query ? `?${query}` : ""}`);
      const data = await res.json();
      if (res.ok) {
        setSubscriptions(data.subscriptions || []);
        setPackageOptions(data.packageOptions || []);
      }
    } catch (err) {
      console.error("Failed to load subscription requests:", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, trackFilter]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  const handleAction = async (
    id: string,
    action: "APPROVE" | "REJECT" | "CANCEL" | "REACTIVATE"
  ) => {
    setActingId(id);
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, paymentReference: paymentRefs[id]?.trim() || undefined }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({
          title:
            action === "APPROVE"
              ? "Package approved"
              : action === "REJECT"
                ? "Package rejected"
                : action === "CANCEL"
                  ? "Subscription access removed"
                  : "Subscription reactivated",
          description:
            action === "APPROVE" || action === "REACTIVATE"
              ? "The account's package features are now available."
              : action === "CANCEL"
                ? "Package access ended immediately; the payment record was retained."
                : "The request has been closed.",
        });
        setConfirmAction(null);
        fetchSubscriptions();
      } else {
        toast({ title: "Action failed", description: data.error || "Please try again.", variant: "destructive" });
      }
    } catch (err) {
      console.error("Failed to update subscription:", err);
    } finally {
      setActingId(null);
    }
  };

  const handlePackageChange = async () => {
    if (!packageChange?.packageId) return;
    const subscription = packageChange.subscription;
    setActingId(subscription.id);
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: subscription.id,
          action: "CHANGE_PACKAGE",
          packageId: packageChange.packageId,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast({
          title: "Couldn't change package",
          description: data?.error || "Please try again.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Package changed",
        description: "The new package features and allowance are now assigned to this subscription.",
      });
      setPackageChange(null);
      await fetchSubscriptions();
    } catch (error) {
      console.error("Failed to change subscription package:", error);
      toast({
        title: "Couldn't change package",
        description: "Check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setActingId(null);
    }
  };

  const filtered = subscriptions.filter((s) => {
    const q = search.toLowerCase();
    const matchesAudience = audienceFilter === "ALL" || s.package.audience === audienceFilter;
    const matchesSearch =
      !q ||
      s.company?.displayName.toLowerCase().includes(q) ||
      s.company?.legalName.toLowerCase().includes(q) ||
      s.package.name.toLowerCase().includes(q) ||
      s.user?.name.toLowerCase().includes(q);
    return matchesAudience && matchesSearch;
  });

  return (
    <div className="space-y-4 w-full min-w-0 pb-6">
      {/* Page Header Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Leaf className="w-5 h-5 text-[#0b4627] dark:text-emerald-400 shrink-0" />
            <span className="truncate">Package Payments &amp; Subscriptions</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-3xl">
            Manage local and international B2B subscriptions separately. Stripe-validated purchases appear as active
            automatically; approve pending requests only after confirming an offline payment.
          </p>
        </div>
        <Button
          onClick={() => fetchSubscriptions()}
          variant="outline"
          size="sm"
          className="gap-1.5 shrink-0 self-start sm:self-auto border-slate-200 text-[#0b4627] hover:bg-slate-50 font-semibold shadow-2xs rounded-xl dark:border-slate-800 dark:text-emerald-400 text-xs h-8 px-3"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {/* 5 Color-Coded Stat Cards - Responsive Grid Layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-3.5">
        {/* Card 1: PENDING REVIEW */}
        <div className="rounded-2xl border border-amber-200/80 bg-[#fffef0] p-3.5 shadow-2xs dark:bg-amber-950/20 dark:border-amber-900/50 flex flex-col justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="text-[10.5px] font-bold tracking-wider text-amber-700 uppercase dark:text-amber-300 truncate">
              PENDING REVIEW
            </span>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5">
            {subscriptions.filter((s) => s.status === "PENDING").length}
          </p>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">Awaiting approval</p>
        </div>

        {/* Card 2: ACTIVE */}
        <div className="rounded-2xl border border-emerald-200/80 bg-[#f0fdf4] p-3.5 shadow-2xs dark:bg-emerald-950/20 dark:border-emerald-900/50 flex flex-col justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-[10.5px] font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-300 truncate">
              ACTIVE
            </span>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5">
            {subscriptions.filter((s) => s.status === "ACTIVE").length}
          </p>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">Currently active</p>
        </div>

        {/* Card 3: EXPIRING SOON */}
        <div className="rounded-2xl border border-orange-200/80 bg-[#fffbeb] p-3.5 shadow-2xs dark:bg-orange-950/20 dark:border-orange-900/50 flex flex-col justify-between">
          <div className="flex items-center gap-2">
            <Hourglass className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
            <span className="text-[10.5px] font-bold tracking-wider text-orange-700 uppercase dark:text-orange-300 truncate">
              EXPIRING SOON (≤30D)
            </span>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5">
            {
              subscriptions.filter((s) => {
                if (s.status !== "ACTIVE" || !s.endDate) return false;
                const days = Math.ceil((new Date(s.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                return days > 0 && days <= 30;
              }).length
            }
          </p>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">Expiring soon</p>
        </div>

        {/* Card 4: INTERNATIONAL B2B */}
        <div className="rounded-2xl border border-blue-200/80 bg-[#eff6ff] p-3.5 shadow-2xs dark:bg-blue-950/20 dark:border-blue-900/50 flex flex-col justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="text-[10.5px] font-bold tracking-wider text-blue-700 uppercase dark:text-blue-300 truncate">
              INTERNATIONAL B2B
            </span>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5">
            {subscriptions.filter((s) => s.package.track === "INTERNATIONAL_B2B").length}
          </p>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">International subscriptions</p>
        </div>

        {/* Card 5: LOCAL B2B */}
        <div className="rounded-2xl border border-purple-200/80 bg-[#faf5ff] p-3.5 shadow-2xs dark:bg-purple-950/20 dark:border-purple-900/50 flex flex-col justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
            <span className="text-[10.5px] font-bold tracking-wider text-purple-700 uppercase dark:text-purple-300 truncate">
              LOCAL B2B
            </span>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5">
            {subscriptions.filter((s) => s.package.track === "LOCAL_B2B").length}
          </p>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">Local subscriptions</p>
        </div>
      </div>

      {/* Responsive Filter and Search Bar Toolbar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-3.5 min-w-0">
        {/* Top Search Input */}
        <div className="relative w-full sm:max-w-xs md:max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search by name or package..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-9 rounded-xl border-slate-200 bg-slate-50/50 text-xs font-medium focus-visible:ring-[#0b4627] dark:border-slate-800 dark:bg-slate-950"
          />
        </div>

        {/* Track Tabs Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {(["ALL", "INTERNATIONAL_B2B", "LOCAL_B2B"] as const).map((track) => {
            const isActive = trackFilter === track;
            return (
              <button
                key={track}
                onClick={() => setTrackFilter(track)}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all shrink-0 ${
                  isActive
                    ? "bg-[#0b4627] text-white shadow-2xs dark:bg-[#0b4627]"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {track === "ALL" ? "All Services" : TRACK_LABELS[track]}
              </button>
            );
          })}
        </div>

        {/* Audience and Status Badge Pills */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800/60 min-w-0">
          {/* Audience Filter Pills */}
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-thin">
            {(["ALL", "SELLER", "BUYER"] as const).map((audience) => {
              const isActive = audienceFilter === audience;
              return (
                <button
                  key={audience}
                  onClick={() => setAudienceFilter(audience)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-xl transition-all shrink-0 ${
                    isActive
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-400"
                  }`}
                >
                  {audience === "ALL" ? "All Requesters" : audience === "SELLER" ? "Sellers" : "Buyers"}
                </button>
              );
            })}
          </div>

          {/* Status Filter Badges */}
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-thin">
            {["PENDING", "ACTIVE", "EXPIRING_SOON", "EXPIRED", "CANCELLED", "ALL"].map((status) => {
              const isActive = statusFilter === status;
              return (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all shrink-0 ${
                    isActive
                      ? "bg-[#0b4627] text-white border-[#0b4627]"
                      : status === "PENDING"
                      ? "bg-amber-50/70 border-amber-200/80 text-amber-800 hover:bg-amber-100/80 dark:bg-amber-950/20 dark:border-amber-900/40 dark:text-amber-300"
                      : status === "ACTIVE"
                      ? "bg-emerald-50/70 border-emerald-200/80 text-emerald-800 hover:bg-emerald-100/80 dark:bg-emerald-950/20 dark:border-emerald-900/40 dark:text-emerald-300"
                      : status === "EXPIRING_SOON"
                      ? "bg-orange-50/70 border-orange-200/80 text-orange-800 hover:bg-orange-100/80 dark:bg-orange-950/20 dark:border-orange-900/40 dark:text-orange-300"
                      : status === "EXPIRED"
                      ? "bg-rose-50/70 border-rose-200/80 text-rose-800 hover:bg-rose-100/80 dark:bg-rose-950/20 dark:border-rose-900/40 dark:text-rose-300"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-400"
                  }`}
                >
                  {status === "EXPIRING_SOON" ? "⚠️ EXPIRING SOON (≤30D)" : status}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Subscriptions Data Table Card */}
      <Card className="rounded-2xl border-slate-200/80 shadow-2xs overflow-hidden dark:border-slate-800 dark:bg-slate-900 min-w-0">
        <CardHeader className="p-4 sm:p-5 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900">
          <div>
            <CardTitle className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {trackFilter === "ALL" ? "All subscriptions" : `${TRACK_LABELS[trackFilter]} subscriptions`}
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Stripe purchases activate automatically. Approve or reject only pending sales-assisted payments.
            </CardDescription>
          </div>

          {/* Credit Card Banner Graphic matching screenshot */}
          <div className="hidden lg:flex items-center gap-3 bg-emerald-50/60 border border-emerald-100 rounded-2xl px-3.5 py-2 dark:bg-emerald-950/20 dark:border-emerald-900/30 shrink-0">
            <div className="relative flex h-9 w-12 items-center justify-center rounded-lg bg-[#0b4627] text-white shadow-2xs">
              <div className="h-1.5 w-2.5 rounded-xs bg-amber-300 absolute left-1.5 top-1.5" />
              <CheckCircle2 className="h-3.5 w-3.5 text-white absolute right-1 bottom-1" />
            </div>
            <div className="text-[10.5px] leading-tight">
              <p className="font-bold text-[#0b4627] dark:text-emerald-400">Verified Offline Payments</p>
              <p className="text-slate-500 dark:text-slate-400">Sales-assisted approval</p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0 overflow-x-auto min-w-0 scrollbar-thin">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 sm:py-20 gap-3">
              <Loader2 className="w-7 h-7 sm:w-8 sm:h-8 text-[#0b4627] animate-spin" />
              <p className="text-xs font-semibold text-slate-500">Loading subscriptions...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 sm:py-20 text-center space-y-2">
              <AlertCircle className="w-10 h-10 text-slate-300 dark:text-slate-600" />
              <h4 className="font-bold text-slate-800 dark:text-slate-200">No requests found</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">No subscription requests matching your selected filters.</p>
            </div>
          ) : (
            <Table className="w-full text-left min-w-[700px]">
              <TableHeader>
                <TableRow className="bg-[#0b4627] hover:bg-[#0b4627] border-none text-white">
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4">Requester</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4">Contact</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4">Package</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4">Service</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4">Status</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4">Requested</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((s) => {
                  const isBuyer = s.package.audience === "BUYER";
                  return (
                    <TableRow key={s.id} className="hover:bg-slate-50/80 transition-colors dark:hover:bg-slate-800/50">
                      <TableCell className="font-medium py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 border border-slate-200/80 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300">
                            {isBuyer ? <User className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                              <span className="truncate">{s.company?.displayName ?? s.user?.name ?? "—"}</span>
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/60 shrink-0 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40">
                                {isBuyer ? "Buyer" : "Seller"}
                              </span>
                            </div>
                            <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                              {s.company?.legalName}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="py-3.5 px-4">
                        <div className="space-y-1 text-xs whitespace-nowrap">
                          {(s.company?.phone || s.user?.email) && !s.company?.phone && s.user?.email && (
                            <a href={`mailto:${s.user.email}`} className="flex items-center gap-1.5 text-slate-600 hover:text-[#0b4627] hover:underline dark:text-slate-400">
                              <Mail className="w-3 h-3 text-slate-400 shrink-0" /> <span className="truncate max-w-[140px]">{s.user.email}</span>
                            </a>
                          )}
                          {s.company?.phone && (
                            <a href={`tel:${s.company.phone}`} className="flex items-center gap-1.5 font-semibold text-[#0b4627] hover:underline dark:text-emerald-400">
                              <Phone className="w-3 h-3 text-[#0b4627] shrink-0" /> {s.company.phone}
                            </a>
                          )}
                          {s.company?.email && (
                            <a href={`mailto:${s.company.email}`} className="flex items-center gap-1.5 text-slate-600 hover:text-[#0b4627] hover:underline dark:text-slate-400">
                              <Mail className="w-3 h-3 text-slate-400 shrink-0" /> <span className="truncate max-w-[140px]">{s.company.email}</span>
                            </a>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">{s.package.name}</div>
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {s.package.price} {s.package.currency}
                        </div>
                        {s.paymentReference && (
                          <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                            Paid: {s.paymentReference}
                          </div>
                        )}
                      </TableCell>

                      <TableCell className="py-3.5 px-4 whitespace-nowrap">
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full border border-emerald-200/80 bg-emerald-50/60 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800/40">
                          {TRACK_LABELS[s.package.track]}
                        </span>
                      </TableCell>

                      <TableCell className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`text-xs px-2.5 py-1 rounded-md ${STATUS_COLORS[s.status] || ""}`}>
                          {s.status}
                        </span>
                      </TableCell>

                      <TableCell className="py-3.5 px-4 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {new Date(s.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </div>
                      </TableCell>

                      <TableCell className="py-3.5 px-4 text-right whitespace-nowrap">
                        {s.status === "PENDING" ? (
                          <div className="flex flex-col items-end gap-1.5">
                            <Input
                              placeholder="Payment ref (optional)"
                              value={paymentRefs[s.id] || ""}
                              onChange={(e) => setPaymentRefs((prev) => ({ ...prev, [s.id]: e.target.value }))}
                              className="h-7 w-36 sm:w-40 text-[11px] rounded-lg border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950"
                            />
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={actingId === s.id}
                                onClick={() => setPackageChange({ subscription: s, packageId: "" })}
                                className="h-7 rounded-xl px-2.5 text-xs font-bold"
                              >
                                <Pencil className="mr-1 h-3.5 w-3.5" />
                                Package
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={actingId === s.id}
                                onClick={() => handleAction(s.id, "REJECT")}
                                className="h-7 sm:h-8 px-2.5 sm:px-3 rounded-xl gap-1 text-xs font-bold text-rose-600 border-rose-200 hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950"
                              >
                                <XCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> Reject
                              </Button>
                              <Button
                                size="sm"
                                disabled={actingId === s.id}
                                onClick={() => handleAction(s.id, "APPROVE")}
                                className="h-7 sm:h-8 px-2.5 sm:px-3 rounded-xl gap-1 text-xs font-bold bg-[#0b4627] hover:bg-[#08361e] text-white shadow-2xs"
                              >
                                {actingId === s.id ? (
                                  <Loader2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                )}
                                Approve
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={actingId === s.id}
                              onClick={() => setPackageChange({ subscription: s, packageId: "" })}
                              className="h-8 rounded-xl border-blue-200 px-3 text-xs font-bold text-blue-700 hover:bg-blue-50 dark:border-blue-900/60 dark:text-blue-400 dark:hover:bg-blue-950"
                            >
                              <Pencil className="mr-1 h-3.5 w-3.5" />
                              Change package
                            </Button>
                            {s.status === "ACTIVE" && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={actingId === s.id}
                                onClick={() => setConfirmAction({ subscription: s, action: "CANCEL" })}
                                className="h-8 rounded-xl border-rose-200 px-3 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950"
                              >
                                <ShieldOff className="mr-1 h-3.5 w-3.5" />
                                Remove access
                              </Button>
                            )}
                            {(s.status === "CANCELLED" || s.status === "EXPIRED") && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={actingId === s.id}
                                onClick={() => setConfirmAction({ subscription: s, action: "REACTIVATE" })}
                                className="h-8 rounded-xl border-emerald-200 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900/60 dark:text-emerald-400 dark:hover:bg-emerald-950"
                              >
                                <RotateCcw className="mr-1 h-3.5 w-3.5" />
                                Reactivate
                              </Button>
                            )}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={!!confirmAction}
        onOpenChange={(open) => {
          if (!open && !actingId) setConfirmAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmAction?.action === "CANCEL"
                ? "Remove subscription access?"
                : "Reactivate this subscription?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction?.action === "CANCEL"
                ? `This immediately removes ${confirmAction.subscription.company?.displayName ?? confirmAction.subscription.user?.name ?? "this account"}'s access to ${confirmAction.subscription.package.name}. The payment and subscription record will be retained for audit history.`
                : `This starts a new ${confirmAction?.subscription.package.name} access period today, resets its allowance, and expires any conflicting active subscription for the same service.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!actingId}>Keep current status</AlertDialogCancel>
            <AlertDialogAction
              disabled={!confirmAction || !!actingId}
              onClick={(event) => {
                event.preventDefault();
                if (confirmAction) {
                  handleAction(confirmAction.subscription.id, confirmAction.action);
                }
              }}
              className={
                confirmAction?.action === "CANCEL"
                  ? "bg-rose-600 text-white hover:bg-rose-700"
                  : "bg-[#0b4627] text-white hover:bg-[#08361e]"
              }
            >
              {actingId && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              {confirmAction?.action === "CANCEL" ? "Remove access" : "Reactivate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!packageChange}
        onOpenChange={(open) => {
          if (!open && !actingId) setPackageChange(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="mb-1 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              <ArrowRightLeft className="h-5 w-5" />
            </div>
            <AlertDialogTitle>Change subscription package</AlertDialogTitle>
            <AlertDialogDescription>
              Select another active {packageChange?.subscription.package.audience.toLowerCase()} package for{" "}
              {packageChange?.subscription.company?.displayName ??
                packageChange?.subscription.user?.name ??
                "this account"}
              . Status, payment reference, and access dates will remain unchanged. The package allowance resets to the selected package limit.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-2">
            <label htmlFor="replacement-package" className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Replacement package
            </label>
            <select
              id="replacement-package"
              value={packageChange?.packageId ?? ""}
              onChange={(event) =>
                setPackageChange((current) =>
                  current ? { ...current, packageId: event.target.value } : current
                )
              }
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="">Select a compatible package</option>
              {packageOptions
                .filter(
                  (option) =>
                    packageChange &&
                    option.id !== packageChange.subscription.package.id &&
                    option.audience === packageChange.subscription.package.audience &&
                    option.track === packageChange.subscription.package.track
                )
                .map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name} — {option.price} {option.currency}
                  </option>
                ))}
            </select>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!actingId}>Keep current package</AlertDialogCancel>
            <AlertDialogAction
              disabled={!packageChange?.packageId || !!actingId}
              onClick={(event) => {
                event.preventDefault();
                void handlePackageChange();
              }}
              className="bg-blue-700 text-white hover:bg-blue-800"
            >
              {actingId && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Confirm package change
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
