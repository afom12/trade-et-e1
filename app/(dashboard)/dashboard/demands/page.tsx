"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Megaphone,
  Loader2,
  Check,
  X,
  AlertCircle,
  RefreshCw,
  Building2,
  Clock,
  Users,
  Globe2,
  Store,
  Plus,
  Search,
  Filter,
  Eye,
  Trash2,
  Phone,
  Mail,
  MapPin,
  DollarSign,
  Package,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock3,
  Archive,
  Copy,
  ExternalLink,
  LayoutGrid,
  Table as TableIcon,
  Sparkles,
  ShieldCheck,
  MessageSquare,
  MoreHorizontal,
  Edit,
  ArrowUpRight,
  Send,
  UserCheck,
  UserX,
  History,
  PhoneCall,
  CheckSquare,
  ListChecks,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/hooks/use-toast";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { B2B_CATEGORIES, LOCAL_CATEGORIES } from "@/lib/listing-options";

type DemandStatus = "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "CLOSED" | "EXPIRED";
type TrackFilter = "all" | "international_b2b" | "local_ecommerce" | "africa";

interface SupplierResponse {
  id: string;
  demandId: string;
  companyId: string;
  userId: string;
  message: string | null;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  respondedAt: string | null;
  createdAt: string;
  company: {
    id: string;
    displayName: string;
    legalName: string;
    phone: string | null;
    email: string | null;
    city: string | null;
    businessTrack: string;
    logoUrl: string | null;
  };
  user: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  };
}

interface DemandItem {
  id: string;
  title: string;
  description: string;
  category: string | null;
  quantity: string;
  budget: string | null;
  destination: string | null;
  track: "international_b2b" | "local_ecommerce" | "global";
  status: DemandStatus;
  moderationNote: string | null;
  contactName: string;
  contactPhone: string;
  contactEmail: string | null;
  createdAt: string;
  expiresAt: string;
  maxResponders: number;
  user: { id: string; name: string; email: string } | null;
  company: { id: string; displayName: string } | null;
  _count: { contactRequests: number };
  contactRequests?: SupplierResponse[];
}

const STATUS_CONFIG: Record<
  DemandStatus,
  { label: string; icon: any; color: string; badgeClass: string; bg: string }
> = {
  PENDING_REVIEW: {
    label: "Pending Review",
    icon: Clock3,
    color: "text-amber-600 dark:text-amber-400",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800",
    bg: "bg-amber-500",
  },
  APPROVED: {
    label: "Live / Approved",
    icon: CheckCircle2,
    color: "text-emerald-600 dark:text-emerald-400",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800",
    bg: "bg-emerald-600",
  },
  REJECTED: {
    label: "Rejected",
    icon: XCircle,
    color: "text-rose-600 dark:text-rose-400",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800",
    bg: "bg-rose-600",
  },
  CLOSED: {
    label: "Closed",
    icon: Archive,
    color: "text-slate-600 dark:text-slate-400",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    bg: "bg-slate-500",
  },
  EXPIRED: {
    label: "Expired",
    icon: Clock,
    color: "text-slate-500 dark:text-slate-500",
    badgeClass: "bg-slate-100 text-slate-500 border-slate-300 dark:bg-slate-800 dark:text-slate-500 dark:border-slate-700",
    bg: "bg-slate-400",
  },
};

export default function AdminDemandsPage() {
  const [demands, setDemands] = useState<DemandItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<DemandStatus | "ALL">("ALL");
  const [selectedTrack, setSelectedTrack] = useState<TrackFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [responseFilter, setResponseFilter] = useState<"all" | "has_responses" | "no_responses">("all");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Bulk Selection State
  const [selectedDemandIds, setSelectedDemandIds] = useState<string[]>([]);
  const [bulkActing, setBulkActing] = useState(false);

  // Moderation action states
  const [actingId, setActingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  // Modals
  const [viewingDemand, setViewingDemand] = useState<DemandItem | null>(null);
  const [inspectingResponsesDemand, setInspectingResponsesDemand] = useState<DemandItem | null>(null);
  const [editingDemand, setEditingDemand] = useState<DemandItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Demand Form State
  const [newDemandForm, setNewDemandForm] = useState({
    title: "",
    track: "international_b2b" as "international_b2b" | "local_ecommerce",
    category: "",
    quantity: "",
    budget: "",
    destination: "",
    contactName: "",
    contactPhone: "",
    contactEmail: "",
    description: "",
    durationDays: 30,
    maxResponders: 10,
    publishDirectly: true,
  });

  const fetchDemands = useCallback(async () => {
    setLoading(true);
    try {
      const trackParam =
        selectedTrack === "international_b2b"
          ? "&track=international_b2b"
          : selectedTrack === "local_ecommerce"
          ? "&track=local_ecommerce"
          : "";
      const res = await fetch(`/api/admin/demands?status=${statusFilter}${trackParam}`);
      const data = await res.json();
      if (res.ok) {
        setDemands(data.demands || []);
        setCounts(data.counts || {});
      }
    } catch (err) {
      console.error("Failed to load demands:", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, selectedTrack]);

  useEffect(() => {
    fetchDemands();
  }, [fetchDemands]);

  const act = async (id: string, action: "APPROVE" | "REJECT" | "CLOSE" | "PENDING_REVIEW", moderationNote?: string) => {
    setActingId(id);
    try {
      const res = await fetch("/api/admin/demands", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, moderationNote }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({
          title:
            action === "APPROVE"
              ? "Sourcing demand published live"
              : action === "REJECT"
              ? "Demand rejected"
              : action === "PENDING_REVIEW"
              ? "Moved to Pending Review"
              : "Demand closed",
          description: action === "APPROVE" ? "Certified suppliers can now view and submit proposals." : undefined,
        });
        setRejectingId(null);
        setRejectNote("");
        if (viewingDemand?.id === id) setViewingDemand(data.demand || null);
        if (inspectingResponsesDemand?.id === id) setInspectingResponsesDemand(data.demand || null);
        fetchDemands();
      } else {
        toast({ title: "Couldn't update demand", description: data.error, variant: "destructive" });
      }
    } catch (err) {
      console.error("Failed to update demand:", err);
    } finally {
      setActingId(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDemand) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/demands", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingDemand),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: "Demand updated successfully" });
        setEditingDemand(null);
        fetchDemands();
      } else {
        toast({ title: "Update failed", description: data.error, variant: "destructive" });
      }
    } catch (err) {
      console.error("Edit error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to permanently delete this buyer demand?")) return;
    setActingId(id);
    try {
      const res = await fetch(`/api/admin/demands?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        toast({ title: "Demand deleted permanently" });
        if (viewingDemand?.id === id) setViewingDemand(null);
        if (inspectingResponsesDemand?.id === id) setInspectingResponsesDemand(null);
        if (editingDemand?.id === id) setEditingDemand(null);
        setSelectedDemandIds((prev) => prev.filter((item) => item !== id));
        fetchDemands();
      } else {
        const data = await res.json();
        toast({ title: "Failed to delete", description: data.error, variant: "destructive" });
      }
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setActingId(null);
    }
  };

  const handleCreateDemand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDemandForm.title.trim() || !newDemandForm.quantity.trim() || !newDemandForm.contactPhone.trim()) {
      toast({ title: "Missing fields", description: "Title, quantity, and phone are required.", variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/demands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newDemandForm),
      });
      const data = await res.json();
      if (res.ok) {
        toast({
          title: "Buyer Demand Posted",
          description: newDemandForm.publishDirectly
            ? "Demand is now live on the marketplace."
            : "Demand saved to pending review queue.",
        });
        setIsAddModalOpen(false);
        setNewDemandForm({
          title: "",
          track: "international_b2b",
          category: "",
          quantity: "",
          budget: "",
          destination: "",
          contactName: "",
          contactPhone: "",
          contactEmail: "",
          description: "",
          durationDays: 30,
          maxResponders: 10,
          publishDirectly: true,
        });
        fetchDemands();
      } else {
        toast({ title: "Error creating demand", description: data.error, variant: "destructive" });
      }
    } catch (err) {
      console.error("Create error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered demands
  const filteredDemands = useMemo(() => {
    return demands.filter((d) => {
      // Category filter
      if (selectedCategory !== "ALL" && d.category !== selectedCategory) {
        return false;
      }
      // Responses Filter
      const respCount = d._count?.contactRequests || d.contactRequests?.length || 0;
      if (responseFilter === "has_responses" && respCount === 0) return false;
      if (responseFilter === "no_responses" && respCount > 0) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = d.title.toLowerCase().includes(q);
        const matchDesc = d.description?.toLowerCase().includes(q);
        const matchContact =
          d.contactName?.toLowerCase().includes(q) ||
          d.contactPhone?.includes(q) ||
          d.contactEmail?.toLowerCase().includes(q);
        const matchDest = d.destination?.toLowerCase().includes(q);
        const matchCat = d.category?.toLowerCase().includes(q);
        const matchCompany = d.company?.displayName?.toLowerCase().includes(q);
        const matchSupplierResp = d.contactRequests?.some(
          (cr) =>
            cr.company.displayName.toLowerCase().includes(q) ||
            cr.company.legalName.toLowerCase().includes(q) ||
            cr.message?.toLowerCase().includes(q)
        );
        if (!matchTitle && !matchDesc && !matchContact && !matchDest && !matchCat && !matchCompany && !matchSupplierResp) {
          return false;
        }
      }
      return true;
    });
  }, [demands, selectedCategory, responseFilter, searchQuery]);

  // Bulk Selection Helpers
  const isAllSelected =
    filteredDemands.length > 0 && filteredDemands.every((d) => selectedDemandIds.includes(d.id));
  const isSomeSelected =
    filteredDemands.some((d) => selectedDemandIds.includes(d.id)) && !isAllSelected;

  const toggleSelect = (id: string) => {
    setSelectedDemandIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (isAllSelected) {
      const filteredIds = new Set(filteredDemands.map((d) => d.id));
      setSelectedDemandIds((prev) => prev.filter((id) => !filteredIds.has(id)));
    } else {
      const combined = new Set([...selectedDemandIds, ...filteredDemands.map((d) => d.id)]);
      setSelectedDemandIds(Array.from(combined));
    }
  };

  const clearSelection = () => {
    setSelectedDemandIds([]);
  };

  const handleBulkAction = async (action: "APPROVE" | "PENDING_REVIEW" | "CLOSE" | "DELETE") => {
    if (selectedDemandIds.length === 0) return;

    if (action === "DELETE") {
      if (!confirm(`Are you sure you want to permanently delete ${selectedDemandIds.length} selected buyer demands?`)) {
        return;
      }
    }

    setBulkActing(true);
    try {
      if (action === "DELETE") {
        const res = await fetch(`/api/admin/demands?ids=${selectedDemandIds.join(",")}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (res.ok) {
          toast({
            title: `Deleted ${data.count || selectedDemandIds.length} Demands`,
            description: "Selected demands have been permanently removed.",
          });
          clearSelection();
          fetchDemands();
        } else {
          toast({ title: "Bulk delete failed", description: data.error, variant: "destructive" });
        }
      } else {
        const res = await fetch("/api/admin/demands", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: selectedDemandIds, action }),
        });
        const data = await res.json();
        if (res.ok) {
          const actionLabels: Record<string, string> = {
            APPROVE: "approved & published live",
            PENDING_REVIEW: "moved to pending review",
            CLOSE: "closed early",
          };
          toast({
            title: "Bulk Action Completed",
            description: `${data.count || selectedDemandIds.length} demands ${actionLabels[action] || "updated"}.`,
          });
          clearSelection();
          fetchDemands();
        } else {
          toast({ title: "Bulk update failed", description: data.error, variant: "destructive" });
        }
      }
    } catch (err) {
      console.error("Bulk action failed:", err);
      toast({ title: "Bulk action error", description: "Network request failed.", variant: "destructive" });
    } finally {
      setBulkActing(false);
    }
  };

  // Aggregated Stats
  const totalStats = useMemo(() => {
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const approved = counts["APPROVED"] || 0;
    const pending = counts["PENDING_REVIEW"] || 0;
    const totalResponses = demands.reduce((acc, d) => acc + (d._count?.contactRequests || 0), 0);
    return { total, approved, pending, totalResponses };
  }, [counts, demands]);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: `Copied ${label}`, description: text });
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f8fafc] p-3 sm:p-4 lg:p-5 text-slate-800 transition-colors duration-200 dark:bg-[#0b1020] dark:text-slate-100 space-y-3 pb-20">
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /> Buyer Demands & Supplier Responses
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage procurement requests, moderate quotes, inspect supplier responses, and post sourcing RFQs.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            onClick={() => fetchDemands()}
            variant="outline"
            size="sm"
            className="border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg h-8.5 px-3 shadow-2xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin text-emerald-600" : ""}`} /> Refresh
          </Button>

          <Button
            onClick={() => setIsAddModalOpen(true)}
            size="sm"
            className="bg-[#059669] hover:bg-[#047857] text-white font-semibold text-xs rounded-lg shadow-xs h-8.5 px-3.5 flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Post Buyer Demand
          </Button>
        </div>
      </div>

      {/* ── KPI Metric Summary Cards (Interactive Filters) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {/* Total Demands */}
        <div
          onClick={() => {
            setStatusFilter("ALL");
            setResponseFilter("all");
          }}
          className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between shadow-2xs ${
            statusFilter === "ALL" && responseFilter === "all"
              ? "bg-slate-50 dark:bg-slate-800/80 border-slate-400 dark:border-slate-600 ring-1 ring-slate-300 dark:ring-slate-700"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
          }`}
          title="Show All Demands"
        >
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">Total Demands</p>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-tight mt-0.5">
              {totalStats.total}
            </h3>
          </div>
          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-800/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4" />
          </div>
        </div>

        {/* Live / Approved */}
        <div
          onClick={() => {
            setStatusFilter("APPROVED");
            setResponseFilter("all");
          }}
          className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between shadow-2xs ${
            statusFilter === "APPROVED" && responseFilter === "all"
              ? "bg-emerald-50/60 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600 ring-1 ring-emerald-300 dark:ring-emerald-700"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-800"
          }`}
          title="Filter Live Approved Demands"
        >
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 truncate">Live on Marketplace</p>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-tight mt-0.5">
              {totalStats.approved}
            </h3>
          </div>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-800/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        {/* Needs Review */}
        <div
          onClick={() => {
            setStatusFilter("PENDING_REVIEW");
            setResponseFilter("all");
          }}
          className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between shadow-2xs ${
            statusFilter === "PENDING_REVIEW"
              ? "bg-amber-50/60 dark:bg-amber-950/40 border-amber-400 dark:border-amber-600 ring-1 ring-amber-300 dark:ring-amber-700"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-800"
          }`}
          title="Filter Needs Review"
        >
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 truncate">Needs Review</p>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-tight mt-0.5">
              {totalStats.pending}
            </h3>
          </div>
          <div className="relative w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-100 dark:border-amber-800/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
            {totalStats.pending > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
              </span>
            )}
          </div>
        </div>

        {/* Supplier Responses (Click to filter demands with quotes) */}
        <div
          onClick={() => setResponseFilter(responseFilter === "has_responses" ? "all" : "has_responses")}
          className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between shadow-2xs ${
            responseFilter === "has_responses"
              ? "bg-purple-50/70 dark:bg-purple-950/40 border-purple-400 dark:border-purple-600 ring-1 ring-purple-300 dark:ring-purple-700"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-800"
          }`}
          title="Click to view demands with supplier quotes"
        >
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 truncate">Supplier Responses</p>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-tight mt-0.5">
              {totalStats.totalResponses}
            </h3>
          </div>
          <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/60 border border-purple-100 dark:border-purple-800/40 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* ── Filter Toolbar & Multi-Direction Channels ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-2.5 sm:p-3 space-y-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Multi-Direction Channels */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none max-w-full">
            {[
              { id: "all", label: "All Trade Tracks", icon: <Globe2 className="w-3.5 h-3.5" /> },
              { id: "international_b2b", label: "Global Export B2B", icon: <Globe2 className="w-3.5 h-3.5" /> },
              { id: "local_ecommerce", label: "Ethio Wholesale", badge: "ET" },
              { id: "africa", label: "Africa Trade", icon: <Store className="w-3.5 h-3.5" /> },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setSelectedTrack(m.id as TrackFilter);
                  setSelectedCategory("ALL");
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  selectedTrack === m.id
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-700 font-bold shadow-2xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50"
                }`}
              >
                {m.badge ? (
                  <span className="px-1 py-0.2 rounded text-[8.5px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                    {m.badge}
                  </span>
                ) : (
                  m.icon
                )}
                {m.label}
              </button>
            ))}
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200/80 dark:border-slate-800 text-xs font-medium shrink-0">
            {(["ALL", "PENDING_REVIEW", "APPROVED", "REJECTED", "CLOSED"] as const).map((status) => {
              const label =
                status === "ALL"
                  ? "All"
                  : status === "PENDING_REVIEW"
                  ? "Needs Review"
                  : status === "APPROVED"
                  ? "Live"
                  : status === "REJECTED"
                  ? "Rejected"
                  : "Closed";
              const count = status === "ALL" ? totalStats.total : counts[status] || 0;
              const isAlert = status === "PENDING_REVIEW" && count > 0;

              return (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-2.5 py-1 rounded-md transition text-[11px] font-semibold cursor-pointer flex items-center gap-1 ${
                    statusFilter === status
                      ? "bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-2xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {label}
                  {count > 0 && (
                    <span
                      className={`inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-1 text-[9px] font-bold tabular-nums ${
                        isAlert ? "bg-amber-500 text-white" : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search, Category Selector, View Mode & Inline Select All */}
        <div className="flex flex-col sm:flex-row items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/60">
          {/* Select All Checkbox beside Search Bar */}
          {filteredDemands.length > 0 && (
            <label
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300 select-none shrink-0 transition"
              title={isAllSelected ? "Deselect All" : `Select all ${filteredDemands.length} demands`}
            >
              <input
                type="checkbox"
                checked={isAllSelected}
                ref={(el) => {
                  if (el) el.indeterminate = isSomeSelected;
                }}
                onChange={toggleSelectAll}
                className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
              />
              <span className="hidden sm:inline">
                {isAllSelected ? "Deselect All" : "Select All"}
              </span>
              <span className="text-slate-400 font-normal">({filteredDemands.length})</span>
            </label>
          )}

          <div className="relative flex-1 w-full">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search demand title, specs, buyer contact, or supplier proposal messages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            {/* Category Dropdown */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium"
            >
              <option value="ALL">All Categories</option>
              {B2B_CATEGORIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
              {LOCAL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 shrink-0">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1 rounded-md text-xs cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-white dark:bg-slate-800 text-emerald-600 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                }`}
                title="Grid Cards View"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`p-1 rounded-md text-xs cursor-pointer ${
                  viewMode === "table"
                    ? "bg-white dark:bg-slate-800 text-emerald-600 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                }`}
                title="Compact Table View"
              >
                <TableIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Content: Demands Grid / Table ── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
          <Loader2 className="w-7 h-7 animate-spin text-emerald-600 mb-2" />
          <p className="text-xs font-semibold text-slate-500">Loading buyer demands & supplier responses...</p>
        </div>
      ) : filteredDemands.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs text-center p-6">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
            <Megaphone className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">No buyer demands found</h3>
          <p className="text-xs text-slate-500 max-w-sm mt-1">
            {searchQuery
              ? `No requests match "${searchQuery}". Try adjusting search filters.`
              : "There are no buyer demands in this section. You can post a new demand now."}
          </p>
          <Button
            onClick={() => setIsAddModalOpen(true)}
            size="sm"
            className="mt-4 bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 mr-1" /> Post Sourcing Demand
          </Button>
        </div>
      ) : viewMode === "grid" ? (
        /* ── GRID CARDS VIEW ── */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredDemands.map((demand) => {
            const isIntl = demand.track === "international_b2b";
            const expired = new Date(demand.expiresAt) <= new Date();
            const config = STATUS_CONFIG[demand.status] || STATUS_CONFIG.PENDING_REVIEW;
            const StatusIcon = config.icon;
            const responseCount = demand.contactRequests?.length || demand._count?.contactRequests || 0;
            const isSelected = selectedDemandIds.includes(demand.id);

            return (
              <div
                key={demand.id}
                className={`bg-white dark:bg-slate-900 rounded-xl border shadow-2xs hover:shadow-sm transition-all flex flex-col justify-between overflow-hidden group ${
                  isSelected
                    ? "border-emerald-500 dark:border-emerald-500 ring-2 ring-emerald-400/50 dark:ring-emerald-600/40 bg-emerald-50/20 dark:bg-emerald-950/15"
                    : "border-slate-200/80 dark:border-slate-800"
                }`}
              >
                <div className="p-3.5 space-y-2.5">
                  {/* Channel & Status Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(demand.id)}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600 shrink-0"
                        title="Select demand for bulk action"
                      />
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${
                          isIntl
                            ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                        }`}
                      >
                        {isIntl ? <Globe2 className="w-2.5 h-2.5" /> : <Store className="w-2.5 h-2.5" />}
                        {isIntl ? "Global B2B" : "Ethio Wholesale"}
                      </span>
                    </div>

                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${config.badgeClass}`}>
                      <StatusIcon className="w-2.5 h-2.5" />
                      {config.label}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1 group-hover:text-emerald-600 transition-colors">
                      {demand.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                      {demand.description}
                    </p>
                  </div>

                  {/* Specs Pill Chips */}
                  <div className="grid grid-cols-2 gap-1.5 text-xs bg-slate-50 dark:bg-slate-950/50 p-2 rounded-lg border border-slate-100 dark:border-slate-800/80">
                    <div className="min-w-0">
                      <span className="text-[9.5px] font-bold uppercase text-slate-400 block">Quantity</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block text-[11.5px]">
                        {demand.quantity}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[9.5px] font-bold uppercase text-slate-400 block">Target Budget</span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400 truncate block text-[11.5px]">
                        {demand.budget || "Negotiable"}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[9.5px] font-bold uppercase text-slate-400 block">Category</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300 truncate block text-[11px]">
                        {demand.category || "General"}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[9.5px] font-bold uppercase text-slate-400 block">Destination</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300 truncate block text-[11px]">
                        {demand.destination || "Not specified"}
                      </span>
                    </div>
                  </div>

                  {/* Buyer & Responses Strip */}
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate text-[11px]">
                        {demand.company?.displayName || demand.contactName}
                      </span>
                    </div>

                    <button
                      onClick={() => setInspectingResponsesDemand(demand)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-bold transition cursor-pointer ${
                        responseCount > 0
                          ? "bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                      title="Inspect supplier responses"
                    >
                      <MessageSquare className="w-2.5 h-2.5" />
                      {responseCount} {responseCount === 1 ? "Quote" : "Quotes"}
                    </button>
                  </div>

                  {/* Moderation Note */}
                  {demand.moderationNote && (
                    <p className="text-[10.5px] text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 p-1.5 rounded-md border border-rose-200/60 dark:border-rose-900/60">
                      Reason: {demand.moderationNote}
                    </p>
                  )}
                </div>

                {/* Action Toolbar */}
                <div className="bg-slate-50/80 dark:bg-slate-950/40 p-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setViewingDemand(demand)}
                      className="h-7 px-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-md cursor-pointer"
                    >
                      <Eye className="w-3 h-3 mr-1" /> View
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingDemand(demand)}
                      className="h-7 px-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-md cursor-pointer"
                      title="Edit Sourcing Demand"
                    >
                      <Edit className="w-3 h-3 mr-1" /> Edit
                    </Button>
                  </div>

                  <div className="flex items-center gap-1">
                    {demand.status === "PENDING_REVIEW" && (
                      <Button
                        size="sm"
                        disabled={actingId === demand.id}
                        onClick={() => act(demand.id, "APPROVE")}
                        className="h-7 px-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-md shadow-2xs cursor-pointer"
                      >
                        {actingId === demand.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3 mr-1" />}
                        Approve
                      </Button>
                    )}

                    {/* More Actions Dropdown */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-md cursor-pointer"
                        >
                          <MoreHorizontal className="w-3.5 h-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44 text-xs font-medium">
                        <DropdownMenuItem onClick={() => setInspectingResponsesDemand(demand)} className="cursor-pointer">
                          <MessageSquare className="w-3.5 h-3.5 mr-2 text-purple-600" /> View Quotes ({responseCount})
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => copyToClipboard(`${demand.contactName} (${demand.contactPhone})`, "Buyer Contact")}
                          className="cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5 mr-2 text-blue-600" /> Copy Contact
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {demand.status !== "APPROVED" && (
                          <DropdownMenuItem onClick={() => act(demand.id, "APPROVE")} className="cursor-pointer text-emerald-600 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5 mr-2 text-emerald-600" /> Publish Live
                          </DropdownMenuItem>
                        )}
                        {demand.status !== "PENDING_REVIEW" && (
                          <DropdownMenuItem onClick={() => act(demand.id, "PENDING_REVIEW")} className="cursor-pointer text-amber-600">
                            <Clock3 className="w-3.5 h-3.5 mr-2 text-amber-600" /> Move to Review
                          </DropdownMenuItem>
                        )}
                        {demand.status !== "CLOSED" && (
                          <DropdownMenuItem onClick={() => act(demand.id, "CLOSE")} className="cursor-pointer text-slate-600">
                            <Archive className="w-3.5 h-3.5 mr-2 text-slate-600" /> Close Early
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          onClick={() => {
                            setRejectingId(demand.id);
                            setRejectNote("");
                          }}
                          className="cursor-pointer text-rose-600"
                        >
                          <XCircle className="w-3.5 h-3.5 mr-2 text-rose-600" /> Reject Request
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleDelete(demand.id)}
                          className="cursor-pointer text-rose-700 font-bold focus:text-rose-700"
                        >
                          <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete Permanently
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {/* Inline Reject Form */}
                {rejectingId === demand.id && (
                  <div className="p-2.5 bg-rose-50/90 dark:bg-rose-950/80 border-t border-rose-200 dark:border-rose-900 space-y-2">
                    <input
                      autoFocus
                      placeholder="Reason shown to buyer (optional)..."
                      value={rejectNote}
                      onChange={(e) => setRejectNote(e.target.value)}
                      className="w-full px-2 py-1 text-xs rounded border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                    <div className="flex justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={actingId === demand.id}
                        onClick={() => act(demand.id, "REJECT", rejectNote || undefined)}
                        className="h-6 px-2 text-[11px] font-bold"
                      >
                        {actingId === demand.id ? <Loader2 className="w-3 h-3 animate-spin" /> : "Confirm Reject"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setRejectingId(null)}
                        className="h-6 px-2 text-[11px]"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* ── HIGH DENSITY TABLE VIEW ── */
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-3 w-8">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = isSomeSelected;
                    }}
                    onChange={toggleSelectAll}
                    className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
                    title="Select all demands in table"
                  />
                </th>
                <th className="py-2.5 px-3">Sourcing Demand</th>
                <th className="py-2.5 px-3">Track</th>
                <th className="py-2.5 px-3">Volume & Budget</th>
                <th className="py-2.5 px-3">Buyer Contact</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Quotes</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredDemands.map((demand) => {
                const isIntl = demand.track === "international_b2b";
                const config = STATUS_CONFIG[demand.status] || STATUS_CONFIG.PENDING_REVIEW;
                const StatusIcon = config.icon;
                const responseCount = demand.contactRequests?.length || demand._count?.contactRequests || 0;
                const isSelected = selectedDemandIds.includes(demand.id);

                return (
                  <tr
                    key={demand.id}
                    className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors ${
                      isSelected ? "bg-emerald-50/40 dark:bg-emerald-950/20" : ""
                    }`}
                  >
                    <td className="py-2.5 px-3 w-8">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(demand.id)}
                        className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
                      />
                    </td>

                    <td className="py-2.5 px-3 min-w-[200px]">
                      <p className="font-bold text-slate-900 dark:text-white line-clamp-1">{demand.title}</p>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{demand.description}</p>
                    </td>

                    <td className="py-2.5 px-3 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${
                          isIntl
                            ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                        }`}
                      >
                        {isIntl ? "Global B2B" : "Ethio Wholesale"}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 min-w-[140px]">
                      <p className="font-semibold text-slate-900 dark:text-white">{demand.quantity}</p>
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                        {demand.budget || "Negotiable"}
                      </p>
                    </td>

                    <td className="py-2.5 px-3 min-w-[160px]">
                      <p className="font-medium text-slate-900 dark:text-white">{demand.contactName}</p>
                      <p className="text-[11px] text-slate-500">{demand.contactPhone}</p>
                    </td>

                    <td className="py-2.5 px-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${config.badgeClass}`}>
                        <StatusIcon className="w-2.5 h-2.5" />
                        {config.label}
                      </span>
                    </td>

                    <td className="py-2.5 px-3">
                      <button
                        onClick={() => setInspectingResponsesDemand(demand)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-bold transition cursor-pointer ${
                          responseCount > 0
                            ? "bg-purple-50 hover:bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
                            : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        {responseCount} {responseCount === 1 ? "Quote" : "Quotes"}
                      </button>
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setViewingDemand(demand)}
                          className="h-7 w-7 p-0 rounded-md hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingDemand(demand)}
                          className="h-7 w-7 p-0 rounded-md hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                          title="Edit Demand"
                        >
                          <Edit className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                        </Button>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-slate-600 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-md cursor-pointer"
                            >
                              <MoreHorizontal className="w-3.5 h-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44 text-xs font-medium">
                            <DropdownMenuItem onClick={() => setInspectingResponsesDemand(demand)} className="cursor-pointer">
                              <MessageSquare className="w-3.5 h-3.5 mr-2 text-purple-600" /> View Quotes ({responseCount})
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => copyToClipboard(`${demand.contactName} (${demand.contactPhone})`, "Buyer Contact")}
                              className="cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5 mr-2 text-blue-600" /> Copy Contact
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {demand.status !== "APPROVED" && (
                              <DropdownMenuItem onClick={() => act(demand.id, "APPROVE")} className="cursor-pointer text-emerald-600 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5 mr-2 text-emerald-600" /> Publish Live
                              </DropdownMenuItem>
                            )}
                            {demand.status !== "PENDING_REVIEW" && (
                              <DropdownMenuItem onClick={() => act(demand.id, "PENDING_REVIEW")} className="cursor-pointer text-amber-600">
                                <Clock3 className="w-3.5 h-3.5 mr-2 text-amber-600" /> Move to Review
                              </DropdownMenuItem>
                            )}
                            {demand.status !== "CLOSED" && (
                              <DropdownMenuItem onClick={() => act(demand.id, "CLOSE")} className="cursor-pointer text-slate-600">
                                <Archive className="w-3.5 h-3.5 mr-2 text-slate-600" /> Close Early
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handleDelete(demand.id)}
                              className="cursor-pointer text-rose-700 font-bold"
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── FLOATING BULK ACTION BAR ── */}
      {selectedDemandIds.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 bg-slate-900/95 dark:bg-slate-950/95 text-white backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-2xl border border-slate-700/80 animate-in fade-in slide-in-from-bottom-5 duration-200 max-w-[95vw] overflow-x-auto">
          <div className="flex items-center gap-2 pr-3 border-r border-slate-700 shrink-0">
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500 text-slate-950 text-[11px] font-extrabold">
              {selectedDemandIds.length}
            </span>
            <span className="text-xs font-semibold whitespace-nowrap">Selected</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              size="sm"
              disabled={bulkActing}
              onClick={() => handleBulkAction("APPROVE")}
              className="h-8 px-3 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              {bulkActing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              Publish Live
            </Button>

            <Button
              size="sm"
              variant="outline"
              disabled={bulkActing}
              onClick={() => handleBulkAction("PENDING_REVIEW")}
              className="h-8 px-2.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700 rounded-lg cursor-pointer flex items-center gap-1.5"
            >
              <Clock3 className="w-3.5 h-3.5 text-amber-400" />
              Move to Review
            </Button>

            <Button
              size="sm"
              variant="outline"
              disabled={bulkActing}
              onClick={() => handleBulkAction("CLOSE")}
              className="h-8 px-2.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700 rounded-lg cursor-pointer flex items-center gap-1.5"
            >
              <Archive className="w-3.5 h-3.5" />
              Close
            </Button>

            <Button
              size="sm"
              disabled={bulkActing}
              onClick={() => handleBulkAction("DELETE")}
              className="h-8 px-2.5 text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-lg cursor-pointer flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </Button>

            <Button
              size="sm"
              variant="ghost"
              onClick={clearSelection}
              className="h-8 w-8 p-0 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer ml-1"
              title="Clear selection"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ── MODAL 1: INSPECT SUPPLIER RESPONSES & QUOTES ── */}
      {inspectingResponsesDemand && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-xl overflow-hidden my-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">Supplier Quotes & Proposals</h2>
                  <p className="text-[11px] text-slate-500 truncate">For: &ldquo;{inspectingResponsesDemand.title}&rdquo;</p>
                </div>
              </div>
              <button
                onClick={() => setInspectingResponsesDemand(null)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Content List */}
            <div className="p-4 sm:p-5 space-y-3 max-h-[70vh] overflow-y-auto text-xs">
              {!inspectingResponsesDemand.contactRequests || inspectingResponsesDemand.contactRequests.length === 0 ? (
                <div className="text-center py-12 space-y-2">
                  <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                    <MessageSquare className="w-6 h-6" />
                  </div>
                  <p className="font-bold text-slate-700 dark:text-slate-300 text-sm">No supplier quotes yet</p>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Suppliers have not submitted pricing or proposals for this demand yet. Live demands are browsable on the marketplace.
                  </p>
                </div>
              ) : (
                inspectingResponsesDemand.contactRequests.map((resp) => {
                  const isAccepted = resp.status === "ACCEPTED";
                  const isDeclined = resp.status === "DECLINED";

                  return (
                    <div
                      key={resp.id}
                      className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 space-y-2"
                    >
                      {/* Supplier Company Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold text-xs shrink-0">
                            {resp.company.displayName.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <h4 className="font-bold text-slate-900 dark:text-white text-xs">{resp.company.displayName}</h4>
                              {resp.company.city && (
                                <Badge variant="secondary" className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[9px] px-1 py-0 font-medium">
                                  {resp.company.city}
                                </Badge>
                              )}
                            </div>
                            <p className="text-[10.5px] text-slate-500">
                              Representative: {resp.user.name || "Company Member"} ({resp.user.email || "—"})
                            </p>
                          </div>
                        </div>

                        {/* Status Chip */}
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            isAccepted
                              ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                              : isDeclined
                              ? "bg-rose-50 text-rose-700 border-rose-300"
                              : "bg-amber-50 text-amber-700 border-amber-300"
                          }`}
                        >
                          {isAccepted ? "Accepted by Buyer" : isDeclined ? "Declined by Buyer" : "Pending Buyer Review"}
                        </span>
                      </div>

                      {/* Proposal Message */}
                      <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 text-xs text-slate-700 dark:text-slate-300">
                        <p className="font-semibold text-slate-900 dark:text-white text-[11px] mb-0.5">Supplier Proposal:</p>
                        <p className="whitespace-pre-wrap">{resp.message || "No custom message provided. Supplier requested connection."}</p>
                      </div>

                      {/* Contact & Action Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                        <div className="flex items-center gap-3">
                          {resp.company.phone && (
                            <a
                              href={`tel:${resp.company.phone}`}
                              className="text-emerald-600 hover:underline flex items-center gap-1 font-semibold"
                            >
                              <Phone className="w-3 h-3" /> {resp.company.phone}
                            </a>
                          )}
                          {resp.company.email && (
                            <a
                              href={`mailto:${resp.company.email}`}
                              className="text-blue-600 hover:underline flex items-center gap-1 font-semibold"
                            >
                              <Mail className="w-3 h-3" /> {resp.company.email}
                            </a>
                          )}
                        </div>
                        <span>Submitted {formatRelativeTime(resp.createdAt)}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200/80 dark:border-slate-800 flex justify-end">
              <Button size="sm" variant="outline" onClick={() => setInspectingResponsesDemand(null)} className="h-8 text-xs">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2: EDIT SOURCING DEMAND ── */}
      {editingDemand && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-xl overflow-hidden my-auto">
            <div className="flex items-center justify-between p-4 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Edit Buyer Sourcing Demand</h2>
              </div>
              <button
                onClick={() => setEditingDemand(null)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-4 sm:p-5 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="space-y-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Title</label>
                  <Input
                    required
                    value={editingDemand.title}
                    onChange={(e) => setEditingDemand({ ...editingDemand, title: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Trade Channel</label>
                    <select
                      value={editingDemand.track}
                      onChange={(e) =>
                        setEditingDemand({
                          ...editingDemand,
                          track: e.target.value as "international_b2b" | "local_ecommerce",
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200"
                    >
                      <option value="international_b2b">Global Export B2B</option>
                      <option value="local_ecommerce">Ethio Wholesale</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Category</label>
                    <select
                      value={editingDemand.category || ""}
                      onChange={(e) => setEditingDemand({ ...editingDemand, category: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200"
                    >
                      <option value="">Select Category</option>
                      {B2B_CATEGORIES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                      {LOCAL_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Quantity / Volume</label>
                    <Input
                      required
                      value={editingDemand.quantity}
                      onChange={(e) => setEditingDemand({ ...editingDemand, quantity: e.target.value })}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Target Budget</label>
                    <Input
                      value={editingDemand.budget || ""}
                      onChange={(e) => setEditingDemand({ ...editingDemand, budget: e.target.value })}
                      className="h-9 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Destination / Port</label>
                    <Input
                      value={editingDemand.destination || ""}
                      onChange={(e) => setEditingDemand({ ...editingDemand, destination: e.target.value })}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Contact Name</label>
                    <Input
                      required
                      value={editingDemand.contactName}
                      onChange={(e) => setEditingDemand({ ...editingDemand, contactName: e.target.value })}
                      className="h-9 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Contact Phone</label>
                    <Input
                      required
                      value={editingDemand.contactPhone}
                      onChange={(e) => setEditingDemand({ ...editingDemand, contactPhone: e.target.value })}
                      className="h-9 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Contact Email</label>
                    <Input
                      value={editingDemand.contactEmail || ""}
                      onChange={(e) => setEditingDemand({ ...editingDemand, contactEmail: e.target.value })}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Description & Specs</label>
                  <textarea
                    rows={3}
                    value={editingDemand.description}
                    onChange={(e) => setEditingDemand({ ...editingDemand, description: e.target.value })}
                    className="w-full p-2.5 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Lifecycle Status</label>
                  <select
                    value={editingDemand.status}
                    onChange={(e) => setEditingDemand({ ...editingDemand, status: e.target.value as DemandStatus })}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 font-bold"
                  >
                    <option value="APPROVED">Live / Approved</option>
                    <option value="PENDING_REVIEW">Pending Review</option>
                    <option value="CLOSED">Closed Early</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditingDemand(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} size="sm" className="bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs">
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Check className="w-3.5 h-3.5 mr-1" />}
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 3: POST BUYER DEMAND (ADMIN CREATION) ── */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-xl overflow-hidden my-auto">
            <div className="flex items-center justify-between p-4 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                  <Megaphone className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">Post Buyer Sourcing Demand (RFQ)</h2>
                  <p className="text-[11px] text-slate-500">Publish a new demand directly to the marketplace.</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateDemand} className="p-4 sm:p-5 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Sourcing Demand Title <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    required
                    placeholder="e.g., Looking for 500 Tons Ethiopian Yirgacheffe Grade 1 Coffee Beans"
                    value={newDemandForm.title}
                    onChange={(e) => setNewDemandForm({ ...newDemandForm, title: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Trade Channel</label>
                    <select
                      value={newDemandForm.track}
                      onChange={(e) =>
                        setNewDemandForm({
                          ...newDemandForm,
                          track: e.target.value as "international_b2b" | "local_ecommerce",
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200"
                    >
                      <option value="international_b2b">Global Export B2B</option>
                      <option value="local_ecommerce">Ethio Wholesale</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Category</label>
                    <select
                      value={newDemandForm.category}
                      onChange={(e) => setNewDemandForm({ ...newDemandForm, category: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200"
                    >
                      <option value="">Select Category</option>
                      {B2B_CATEGORIES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                      {LOCAL_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      Quantity / Volume <span className="text-rose-500">*</span>
                    </label>
                    <Input
                      required
                      placeholder="e.g. 500 Quintals, 10 Containers"
                      value={newDemandForm.quantity}
                      onChange={(e) => setNewDemandForm({ ...newDemandForm, quantity: e.target.value })}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Target Budget (Optional)</label>
                    <Input
                      placeholder="e.g., $2,800 / Ton or ETB 14,000 / Bag"
                      value={newDemandForm.budget}
                      onChange={(e) => setNewDemandForm({ ...newDemandForm, budget: e.target.value })}
                      className="h-9 text-xs"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Destination / Delivery Port</label>
                    <Input
                      placeholder="e.g., Djibouti Free Port, Addis Ababa Kaliti"
                      value={newDemandForm.destination}
                      onChange={(e) => setNewDemandForm({ ...newDemandForm, destination: e.target.value })}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                  <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-emerald-600" /> Buyer Contact Information
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-0.5">
                        Contact Person <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        required
                        placeholder="e.g. Abebe Bekele"
                        value={newDemandForm.contactName}
                        onChange={(e) => setNewDemandForm({ ...newDemandForm, contactName: e.target.value })}
                        className="h-8 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-0.5">
                        Phone Number <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        required
                        placeholder="e.g. 0911223344 or +251..."
                        value={newDemandForm.contactPhone}
                        onChange={(e) => setNewDemandForm({ ...newDemandForm, contactPhone: e.target.value })}
                        className="h-8 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-0.5">Email (Optional)</label>
                      <Input
                        placeholder="buyer@domain.com"
                        value={newDemandForm.contactEmail}
                        onChange={(e) => setNewDemandForm({ ...newDemandForm, contactEmail: e.target.value })}
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Specifications & Requirements
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Specify grade, moisture content, packaging preference, payment terms (LC, TT, CAD)..."
                    value={newDemandForm.description}
                    onChange={(e) => setNewDemandForm({ ...newDemandForm, description: e.target.value })}
                    className="w-full p-2.5 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">Listing Duration:</span>
                    <select
                      value={newDemandForm.durationDays}
                      onChange={(e) => setNewDemandForm({ ...newDemandForm, durationDays: Number(e.target.value) })}
                      className="px-2 py-1 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md"
                    >
                      <option value={15}>15 Days</option>
                      <option value={30}>30 Days</option>
                      <option value={60}>60 Days</option>
                      <option value={90}>90 Days</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={newDemandForm.publishDirectly}
                      onChange={(e) => setNewDemandForm({ ...newDemandForm, publishDirectly: e.target.checked })}
                      className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                    />
                    Publish Live Immediately (Approved)
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsAddModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} size="sm" className="bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs">
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Plus className="w-3.5 h-3.5 mr-1.5" />}
                  Post Demand
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 4: FULL DEMAND VIEWER ── */}
      {viewingDemand && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl shadow-xl overflow-hidden my-auto">
            <div className="flex items-center justify-between p-4 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">Sourcing Demand Details</h2>
              </div>
              <button
                onClick={() => setViewingDemand(null)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{viewingDemand.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed whitespace-pre-wrap">
                  {viewingDemand.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Quantity / Volume</span>
                  <span className="font-bold text-slate-900 dark:text-white text-xs">{viewingDemand.quantity}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Target Budget</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                    {viewingDemand.budget || "Negotiable"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Category</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 text-xs">
                    {viewingDemand.category || "Uncategorized"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Destination Port</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 text-xs">
                    {viewingDemand.destination || "Not specified"}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/40 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 space-y-1.5">
                <p className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" /> Verified Buyer Contact
                </p>
                <div className="space-y-1 text-slate-700 dark:text-slate-300">
                  <p className="flex items-center gap-2">
                    <span className="font-semibold">{viewingDemand.contactName}</span>
                    {viewingDemand.company?.displayName && (
                      <span className="text-slate-500">({viewingDemand.company.displayName})</span>
                    )}
                  </p>
                  <p className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                    <Phone className="w-3 h-3 text-emerald-600" /> {viewingDemand.contactPhone}
                  </p>
                  {viewingDemand.contactEmail && (
                    <p className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                      <Mail className="w-3 h-3 text-emerald-600" /> {viewingDemand.contactEmail}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between text-slate-500 gap-2 text-[11px] pt-2 border-t border-slate-100 dark:border-slate-800">
                <span>Posted {formatRelativeTime(viewingDemand.createdAt)}</span>
                <span>Expires {new Date(viewingDemand.expiresAt).toLocaleDateString()}</span>
                <button
                  onClick={() => {
                    setViewingDemand(null);
                    setInspectingResponsesDemand(viewingDemand);
                  }}
                  className="font-bold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer flex items-center gap-1"
                >
                  <MessageSquare className="w-3 h-3" />
                  {viewingDemand._count?.contactRequests || 0} quotes received &rarr;
                </button>
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
              <Button
                size="sm"
                variant="destructive"
                onClick={() => handleDelete(viewingDemand.id)}
                className="h-8 text-xs gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </Button>

              <div className="flex items-center gap-1.5">
                {viewingDemand.status === "PENDING_REVIEW" && (
                  <Button
                    size="sm"
                    onClick={() => act(viewingDemand.id, "APPROVE")}
                    className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 mr-1" /> Approve & Publish
                  </Button>
                )}
                {viewingDemand.status === "APPROVED" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => act(viewingDemand.id, "CLOSE")}
                    className="h-8 text-xs cursor-pointer"
                  >
                    Close Demand
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => setViewingDemand(null)} className="h-8 text-xs cursor-pointer">
                  Done
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
