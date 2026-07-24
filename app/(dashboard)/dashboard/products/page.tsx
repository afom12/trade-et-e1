"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Image from "next/image";
import {
  Package,
  Search,
  Plus,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  Edit,
  Phone,
  Mail,
  Loader2,
  X,
  Building2,
  Store,
  Globe2,
  Layers,
  Upload,
  ImageIcon,
  Eye,
  ShieldAlert,
  Zap,
  CheckSquare,
  Square,
  Filter,
  Check,
  Ban,
  ArrowUpDown,
  Sparkles,
  Tag,
  DollarSign,
  Award,
  Anchor,
  CreditCard,
  FileText,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";

interface ProductItem {
  id: number | string;
  productName: string;
  description?: string | null;
  quality?: string | null;
  transaction?: string | null;
  categoryId?: number | null;
  category?: string | null;
  quantity?: string | null;
  moq?: string | null;
  price?: string | null;
  destination?: string | null;
  paymentTerm?: string | null;
  location?: string | null;
  district?: string | null;
  image?: string | null;
  contact?: string | null;
  email?: string | null;
  sellerCompany?: string | null;
  status: "Approved" | "Pending" | "Rejected";
  isFeatured?: boolean;
  packageTier?: string;
  createdAt?: string;
  marketplace?: string; // "b2b", "local-b2b", "local-b2c"
  track?: string;
}

const B2B_CATEGORIES: Record<number, string> = {
  1: "Coffee & Tea",
  2: "Fruits & Veggies",
  3: "Pulses & Oilseeds",
  5: "Spices & Herbs",
  6: "Machinery & Equipment",
  7: "Textiles & Apparel",
  8: "Construction & Building Materials",
  99: "Other Categories",
};

export default function AdminB2BProductsPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedMarketplace, setSelectedMarketplace] = useState<string>("all");
  const [updatingId, setUpdatingId] = useState<string | number | null>(null);

  // Multi-Select Bulk Actions State
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());

  // Modals & Image Mode
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [imageInputMode, setImageInputMode] = useState<"file" | "url">("file");
  const [viewingProduct, setViewingProduct] = useState<ProductItem | null>(null);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    transaction: "Seller",
    productName: "",
    description: "",
    quality: "",
    categoryId: "1",
    quantity: "1 container",
    destination: "",
    price: "",
    paymentTerm: "Negotiable",
    contact: "",
    email: "",
    image: "",
    status: "Approved" as "Approved" | "Pending" | "Rejected",
  });

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.append("search", search.trim());
      if (selectedCategory !== "ALL") params.append("category", selectedCategory);
      if (statusFilter !== "ALL") params.append("status", statusFilter);

      let fetchedItems: ProductItem[] = [];

      if (selectedMarketplace === "local-b2b" || selectedMarketplace === "local-b2c") {
        const res = await fetch(`/api/admin/local-products?${params.toString()}`);
        const data = await res.json();
        if (res.ok) {
          fetchedItems = (data.products || []).map((p: any) => ({
            ...p,
            productName: p.title || p.productName,
            quality: p.moq ? `MOQ: ${p.moq}` : p.condition || "Local",
            quantity: p.moq || p.price || "1 Item",
            marketplace: p.track === "B2B_WHOLESALE" ? "local-b2b" : "local-b2c",
            status: p.status === "APPROVED" ? "Approved" : p.status === "PENDING" ? "Pending" : "Rejected",
          }));
        }
      } else if (selectedMarketplace === "b2b") {
        const res = await fetch(`/api/admin/products?${params.toString()}`);
        const data = await res.json();
        if (res.ok) {
          fetchedItems = (data.products || []).map((p: any) => ({ ...p, marketplace: "b2b" }));
        }
      } else {
        // "all"
        const [b2bRes, localRes] = await Promise.all([
          fetch(`/api/admin/products?${params.toString()}`),
          fetch(`/api/admin/local-products?${params.toString()}`),
        ]);
        const b2bData = await b2bRes.json();
        const localData = await localRes.json();
        const b2bList = (b2bData.products || []).map((p: any) => ({ ...p, marketplace: "b2b" }));
        const localList = (localData.products || []).map((p: any) => ({
          ...p,
          productName: p.title || p.productName,
          quality: p.moq ? `MOQ: ${p.moq}` : p.condition || "Local",
          quantity: p.moq || p.price || "1 Item",
          marketplace: p.track === "B2B_WHOLESALE" ? "local-b2b" : "local-b2c",
          status: p.status === "APPROVED" ? "Approved" : p.status === "PENDING" ? "Pending" : "Rejected",
        }));
        fetchedItems = [...b2bList, ...localList];
      }

      setProducts(fetchedItems);
    } catch (err) {
      console.error("Error loading products:", err);
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory, statusFilter, selectedMarketplace]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Compute KPI Statistics
  const stats = useMemo(() => {
    const total = products.length;
    const approved = products.filter((p) => p.status === "Approved").length;
    const pending = products.filter((p) => p.status === "Pending").length;
    const rejected = products.filter((p) => p.status === "Rejected").length;
    return { total, approved, pending, rejected };
  }, [products]);

  // Filtered Products List for instant search UX
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchesName = p.productName.toLowerCase().includes(query);
        const matchesContact = p.contact?.toLowerCase().includes(query);
        const matchesEmail = p.email?.toLowerCase().includes(query);
        const matchesQuality = p.quality?.toLowerCase().includes(query);
        if (!matchesName && !matchesContact && !matchesEmail && !matchesQuality) {
          return false;
        }
      }
      if (statusFilter !== "ALL" && p.status.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (selectedCategory !== "ALL" && String(p.categoryId) !== selectedCategory) {
        return false;
      }
      return true;
    });
  }, [products, search, statusFilter, selectedCategory]);

  // Zero-Latency Optimistic Single Item Status Update
  const handleUpdateStatus = async (
    id: string | number,
    newStatus: "Approved" | "Pending" | "Rejected",
    marketplace = "b2b"
  ) => {
    const previousProducts = [...products];
    setProducts((prev) =>
      prev.map((p) => (String(p.id) === String(id) ? { ...p, status: newStatus } : p))
    );
    setUpdatingId(id);

    try {
      const endpoint = marketplace === "b2b" ? "/api/admin/products" : "/api/admin/local-products";
      const apiStatus = marketplace === "b2b" ? newStatus : newStatus === "Approved" ? "APPROVED" : newStatus === "Pending" ? "PENDING" : "REJECTED";

      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: apiStatus }),
      });

      if (!res.ok) {
        setProducts(previousProducts);
        alert("Failed to update status on server.");
      }
    } catch (err) {
      console.error("Error updating status:", err);
      setProducts(previousProducts);
    } finally {
      setUpdatingId(null);
    }
  };

  // Zero-Latency Optimistic Toggle Featured Action
  const handleToggleFeatured = async (id: string | number, currentFeatured: boolean) => {
    const nextFeatured = !currentFeatured;
    const previousProducts = [...products];

    setProducts((prev) =>
      prev.map((p) => (String(p.id) === String(id) ? { ...p, isFeatured: nextFeatured } : p))
    );

    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isFeatured: nextFeatured }),
      });

      if (!res.ok) {
        setProducts(previousProducts);
        alert("Failed to update featured status.");
      }
    } catch (err) {
      console.error("Error toggling featured status:", err);
      setProducts(previousProducts);
    }
  };

  // Zero-Latency Optimistic Single Item Delete
  const handleDelete = async (id: string | number, marketplace = "b2b") => {
    if (!confirm("Are you sure you want to delete this product listing?")) return;

    const previousProducts = [...products];
    setProducts((prev) => prev.filter((p) => String(p.id) !== String(id)));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });

    try {
      const endpoint =
        marketplace === "b2b"
          ? `/api/admin/products?id=${id}`
          : `/api/admin/local-products?id=${id}`;

      const res = await fetch(endpoint, { method: "DELETE" });
      if (!res.ok) {
        setProducts(previousProducts);
        alert("Failed to delete product from database.");
      }
    } catch (err) {
      console.error("Error deleting product:", err);
      setProducts(previousProducts);
    }
  };

  // Bulk Selection Handlers
  const toggleSelectAll = () => {
    if (selectedIds.size === filteredProducts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredProducts.map((p) => p.id)));
    }
  };

  const toggleSelectItem = (id: string | number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Multi-Select Bulk Actions
  const handleBulkStatusUpdate = async (newStatus: "Approved" | "Pending" | "Rejected") => {
    if (selectedIds.size === 0) return;
    const idsToUpdate = Array.from(selectedIds);

    const previousProducts = [...products];
    setProducts((prev) =>
      prev.map((p) => (selectedIds.has(p.id) ? { ...p, status: newStatus } : p))
    );

    try {
      await Promise.all(
        idsToUpdate.map((id) => {
          const item = previousProducts.find((p) => String(p.id) === String(id));
          const marketplace = item?.marketplace || "b2b";
          const endpoint = marketplace === "b2b" ? "/api/admin/products" : "/api/admin/local-products";
          const apiStatus = marketplace === "b2b" ? newStatus : newStatus === "Approved" ? "APPROVED" : newStatus === "Pending" ? "PENDING" : "REJECTED";

          return fetch(endpoint, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, status: apiStatus }),
          });
        })
      );
    } catch (err) {
      console.error("Bulk status update error:", err);
      setProducts(previousProducts);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Are you sure you want to delete ${selectedIds.size} selected listings?`)) return;

    const idsToDelete = Array.from(selectedIds);
    const previousProducts = [...products];

    setProducts((prev) => prev.filter((p) => !selectedIds.has(p.id)));
    setSelectedIds(new Set());

    try {
      await Promise.all(
        idsToDelete.map((id) => {
          const item = previousProducts.find((p) => String(p.id) === String(id));
          const marketplace = item?.marketplace || "b2b";
          const endpoint =
            marketplace === "b2b"
              ? `/api/admin/products?id=${id}`
              : `/api/admin/local-products?id=${id}`;
          return fetch(endpoint, { method: "DELETE" });
        })
      );
    } catch (err) {
      console.error("Bulk delete error:", err);
      setProducts(previousProducts);
    }
  };

  // Add Modal Submission
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: formData.productName,
          description: formData.description,
          quality: formData.quality,
          transaction: formData.transaction,
          categoryId: Number(formData.categoryId),
          price: formData.price,
          quantity: formData.quantity,
          destination: formData.destination,
          paymentTerm: formData.paymentTerm,
          contact: formData.contact,
          email: formData.email,
          image: formData.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
          status: formData.status,
        }),
      });

      if (res.ok) {
        setIsAddModalOpen(false);
        fetchProducts();
      } else {
        alert("Failed to create product listing.");
      }
    } catch (err) {
      console.error("Add error:", err);
    }
  };

  return (
    <div className="space-y-6 p-6 sm:p-8 bg-[#f8fafc] dark:bg-[#0b1020] text-slate-800 dark:text-slate-100 min-h-screen transition-colors duration-200">
      {/* Top Title & Header Actions (Matching Image 1) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800/60 text-xs font-semibold mb-2">
            <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> High-Performance B2B Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            B2B Products & Moderation
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage global trade offers, local Ethiopian wholesale listings, and supplier product verification.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={() => fetchProducts()}
            variant="outline"
            size="sm"
            className="border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl h-10 px-4 shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-2 ${loading ? "animate-spin text-emerald-600" : ""}`} /> Refresh
          </Button>

          <Button
            onClick={() => setIsAddModalOpen(true)}
            size="sm"
            className="bg-[#059669] hover:bg-[#047857] text-white font-semibold text-xs rounded-xl shadow-md h-10 px-5 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Product Listing
          </Button>
        </div>
      </div>

      {/* KPI Metric Summary Cards (Matching Image 1) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-sm rounded-2xl">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Total B2B Products</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stats.total}</h3>
              <p className="text-[10px] text-slate-400">All submitted products</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-800/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-sm rounded-2xl">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Active / Approved</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stats.approved}</h3>
              <p className="text-[10px] text-slate-400">Live and visible listings</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-800/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-sm rounded-2xl">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">Pending Moderation</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stats.pending}</h3>
              <p className="text-[10px] text-slate-400">Awaiting review</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-100 dark:border-amber-800/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-sm rounded-2xl">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">Rejected / Inactive</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stats.rejected}</h3>
              <p className="text-[10px] text-slate-400">Not approved listings</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/60 border border-red-100 dark:border-red-800/40 text-red-600 dark:text-red-400 flex items-center justify-center">
              <XCircle className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Toolbar & Marketplace Switcher (Matching Image 1) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Marketplace Track Tabs */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-2">
            {[
              { id: "all", label: "All Marketplaces", icon: <Globe2 className="w-3.5 h-3.5" /> },
              { id: "b2b", label: "Global B2B Exports", icon: <Globe2 className="w-3.5 h-3.5" /> },
              { id: "local-b2b", label: "Local B2B Wholesale", badge: "ET" },
              { id: "local-b2c", label: "Retail B2C", icon: <Store className="w-3.5 h-3.5" /> },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setSelectedMarketplace(m.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                  selectedMarketplace === m.id
                    ? "bg-emerald-50 text-emerald-700 border-b-2 border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-400 font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50"
                }`}
              >
                {m.badge ? (
                  <span className="px-1 py-0.5 rounded text-[9px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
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
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs font-medium">
            {["ALL", "Approved", "Pending", "Rejected"].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg transition font-semibold cursor-pointer ${
                  statusFilter === status
                    ? "bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Search & Category Filter Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 relative">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search by product title, supplier phone, email, or quality..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-10 font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
            />
          </div>

          <div className="sm:col-span-4">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl h-10 px-3 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="ALL">All B2B Categories</option>
              {Object.entries(B2B_CATEGORIES).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Floating Multi-Select Bulk Actions Bar */}
      {selectedIds.size > 0 && (
        <div className="bg-emerald-900 text-white border border-emerald-700 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-200">
            <CheckSquare className="w-4 h-4 text-emerald-300" />
            <span>{selectedIds.size} listings selected for bulk action</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={() => handleBulkStatusUpdate("Approved")}
              size="sm"
              className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" /> Approve Selected
            </Button>

            <Button
              onClick={() => handleBulkStatusUpdate("Rejected")}
              size="sm"
              variant="outline"
              className="border-amber-400 bg-amber-950/40 text-amber-300 font-semibold text-xs rounded-xl flex items-center gap-1.5"
            >
              <Ban className="w-3.5 h-3.5" /> Reject Selected
            </Button>

            <Button
              onClick={handleBulkDelete}
              size="sm"
              variant="destructive"
              className="bg-red-600 hover:bg-red-700 font-bold text-xs rounded-xl flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Selected
            </Button>

            <Button
              onClick={() => setSelectedIds(new Set())}
              size="sm"
              variant="ghost"
              className="text-slate-300 hover:text-white text-xs"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Main Data Table (Matching Image 1) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <Table>
          <TableHeader className="bg-slate-50/80 dark:bg-slate-950/80 border-b border-slate-200/80 dark:border-slate-800">
            <TableRow className="border-slate-200/80 dark:border-slate-800 hover:bg-transparent">
              <TableHead className="w-10 text-center">
                <input
                  type="checkbox"
                  checked={selectedIds.size > 0 && selectedIds.size === filteredProducts.length}
                  onChange={toggleSelectAll}
                  className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
              </TableHead>
              <TableHead className="text-slate-700 dark:text-slate-300 font-bold text-xs">Product & Specs</TableHead>
              <TableHead className="text-slate-700 dark:text-slate-300 font-bold text-xs">Market Track</TableHead>
              <TableHead className="text-slate-700 dark:text-slate-300 font-bold text-xs">Price & Batch</TableHead>
              <TableHead className="text-slate-700 dark:text-slate-300 font-bold text-xs">Supplier Contact</TableHead>
              <TableHead className="text-slate-700 dark:text-slate-300 font-bold text-xs">Status</TableHead>
              <TableHead className="text-right text-slate-700 dark:text-slate-300 font-bold text-xs">Moderation Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto mb-2" />
                  <p className="text-xs font-semibold">Loading B2B products...</p>
                </TableCell>
              </TableRow>
            ) : filteredProducts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-slate-500">
                  <Package className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-500">No B2B product listings match your search filters.</p>
                </TableCell>
              </TableRow>
            ) : (
              filteredProducts.map((p) => (
                <TableRow
                  key={p.id}
                  className={`border-b border-slate-100 dark:border-slate-800/80 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition ${
                    selectedIds.has(p.id) ? "bg-emerald-50/50 dark:bg-emerald-950/20" : ""
                  }`}
                >
                  {/* Select Checkbox */}
                  <TableCell className="text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(p.id)}
                      onChange={() => toggleSelectItem(p.id)}
                      className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                  </TableCell>

                  {/* Product & Specs */}
                  <TableCell className="py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="relative w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 overflow-hidden flex-shrink-0">
                        {p.image ? (
                          <img src={p.image} alt={p.productName} className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-slate-400 dark:text-slate-700 m-auto" />
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1">{p.productName}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                          <span className="text-slate-700 dark:text-slate-300 font-medium">{p.quality || "Standard"}</span>
                          {p.categoryId && (
                            <span className="text-slate-400 dark:text-slate-500">• {B2B_CATEGORIES[p.categoryId] || "Category #" + p.categoryId}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </TableCell>

                  {/* Market Track */}
                  <TableCell className="text-xs font-medium">
                    {p.marketplace === "b2b" ? (
                      <Badge className="bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800/60 text-[10px] font-semibold px-2.5 py-1 rounded-lg">
                        <Globe2 className="w-3 h-3 mr-1" /> Global Export
                      </Badge>
                    ) : p.marketplace === "local-b2b" ? (
                      <Badge className="bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 text-[10px] font-semibold px-2.5 py-1 rounded-lg">
                        <Store className="w-3 h-3 mr-1" /> Ethio Wholesale
                      </Badge>
                    ) : (
                      <Badge className="bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-800/60 text-[10px] font-semibold px-2.5 py-1 rounded-lg">
                        Retail B2C
                      </Badge>
                    )}
                  </TableCell>

                  {/* Price & Batch */}
                  <TableCell>
                    <div className="text-xs font-bold text-[#059669] dark:text-emerald-400">{p.price || "Negotiable"}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{p.quantity || "1 Batch"}</div>
                  </TableCell>

                  {/* Contact */}
                  <TableCell>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-[#059669] dark:text-emerald-400" /> {p.contact || "N/A"}
                    </div>
                    {p.email && (
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[150px] mt-0.5">{p.email}</div>
                    )}
                  </TableCell>

                  {/* Status Badge */}
                  <TableCell>
                    {p.status === "Approved" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                      </span>
                    ) : p.status === "Pending" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-400 text-[11px] font-semibold">
                        <Clock className="w-3.5 h-3.5" /> Pending
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-400 text-[11px] font-semibold">
                        <XCircle className="w-3.5 h-3.5" /> Rejected
                      </span>
                    )}
                  </TableCell>

                  {/* Actions (Matching Image 1) */}
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Quick Approve */}
                      {p.status !== "Approved" && (
                        <Button
                          onClick={() => handleUpdateStatus(p.id, "Approved", p.marketplace)}
                          disabled={updatingId === p.id}
                          size="sm"
                          className="bg-[#059669] hover:bg-[#047857] text-white font-semibold text-[11px] h-8 px-2.5 rounded-xl"
                          title="Approve Listing"
                        >
                          Approve
                        </Button>
                      )}

                      {/* Quick Reject */}
                      {p.status !== "Rejected" && (
                        <Button
                          onClick={() => handleUpdateStatus(p.id, "Rejected", p.marketplace)}
                          disabled={updatingId === p.id}
                          size="sm"
                          variant="outline"
                          className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-[11px] h-8 px-2.5 rounded-xl shadow-xs"
                          title="Reject Listing"
                        >
                          <XCircle className="w-3.5 h-3.5 mr-1 text-red-500" /> Reject
                        </Button>
                      )}

                      {/* Toggle Featured Showcase Deal */}
                      {p.marketplace === "b2b" && (
                        <Button
                          onClick={() => handleToggleFeatured(p.id, Boolean(p.isFeatured))}
                          size="sm"
                          variant="outline"
                          className={
                            p.isFeatured
                              ? "bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300 font-semibold text-[11px] h-8 px-2.5 rounded-xl shadow-xs"
                              : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium text-[11px] h-8 px-2.5 rounded-xl shadow-xs"
                          }
                          title={p.isFeatured ? "Unfeature Showcase Deal" : "Feature in B2B Showcase"}
                        >
                          <Sparkles className="w-3.5 h-3.5 mr-1 text-amber-500" />
                          {p.isFeatured ? "Featured" : "Feature"}
                        </Button>
                      )}

                      {/* Detail View */}
                      <Button
                        onClick={() => setViewingProduct(p)}
                        size="sm"
                        variant="outline"
                        className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white h-8 px-2.5 rounded-xl text-[11px] font-medium shadow-xs"
                        title="View Details"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1 text-blue-500" /> View
                      </Button>

                      {/* Delete */}
                      <Button
                        onClick={() => handleDelete(p.id, p.marketplace)}
                        size="sm"
                        variant="ghost"
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/50 h-8 w-8 p-0 rounded-xl"
                        title="Delete Product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* Table Footer Pagination Bar (Matching Image 1) */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-slate-50/50 dark:bg-slate-950/50 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          <div>
            Showing <span className="font-semibold text-slate-800 dark:text-slate-200">1</span> to{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{filteredProducts.length}</span> of{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{products.length}</span> products
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <Button size="sm" variant="outline" className="h-8 w-8 p-0 rounded-lg border-slate-200 dark:border-slate-800" disabled>
                &lt;
              </Button>
              <Button size="sm" className="h-8 w-8 p-0 rounded-lg bg-[#059669] text-white font-bold">
                1
              </Button>
              <Button size="sm" variant="outline" className="h-8 w-8 p-0 rounded-lg border-slate-200 dark:border-slate-800">
                2
              </Button>
              <Button size="sm" variant="outline" className="h-8 w-8 p-0 rounded-lg border-slate-200 dark:border-slate-800">
                3
              </Button>
              <Button size="sm" variant="outline" className="h-8 w-8 p-0 rounded-lg border-slate-200 dark:border-slate-800">
                &gt;
              </Button>
            </div>

            <select className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg h-8 px-2 text-xs text-slate-700 dark:text-slate-300 font-medium">
              <option>10 / page</option>
              <option>25 / page</option>
              <option>50 / page</option>
            </select>
          </div>
        </div>
      </div>

      {/* Product Detail Modal */}
      {viewingProduct && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Package className="w-5 h-5 text-[#059669]" /> Product Details
              </h3>
              <button onClick={() => setViewingProduct(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="w-full h-48 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-hidden">
                {viewingProduct.image ? (
                  <img src={viewingProduct.image} alt={viewingProduct.productName} className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="w-10 h-10 text-slate-400 m-auto" />
                )}
              </div>

              <div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">{viewingProduct.productName}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{viewingProduct.description || "No description provided."}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-slate-400 block text-[10px]">Quality Grade:</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">{viewingProduct.quality || "Standard"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Price:</span>
                  <span className="font-bold text-[#059669] dark:text-emerald-400">{viewingProduct.price || "Negotiable"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Quantity / Batch:</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{viewingProduct.quantity || "1 Batch"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Port / Dest:</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">{viewingProduct.destination || "Djibouti Port"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Supplier Phone:</span>
                  <span className="font-semibold text-[#059669] dark:text-emerald-400">{viewingProduct.contact || "N/A"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Payment Term:</span>
                  <span className="font-medium text-amber-600 dark:text-amber-400">{viewingProduct.paymentTerm || "Negotiable"}</span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button onClick={() => setViewingProduct(null)} className="bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs rounded-xl">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add Product Modal (Matching Image 2 Pixel-Perfect) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 sm:p-8 max-w-5xl w-full shadow-2xl space-y-6 my-auto text-slate-800 dark:text-slate-100 transition-all">
            {/* Modal Header (Matching Image 2) */}
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800/80 pb-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center flex-shrink-0 border border-emerald-100 dark:border-emerald-800/50">
                  <Package className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Add New Product</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Fill in the product details below to add it to your global export catalog.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Container (Landscape 2-Column Grid Layout matching Image 2) */}
            <form onSubmit={handleAddSubmit} className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Specs & Logistics */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Product Title */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Product Title <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input
                          required
                          placeholder="e.g. Sidama Grade 1 Specialty Washed"
                          value={formData.productName}
                          onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                          className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    {/* Category */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Category <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <Layers className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <select
                          value={formData.categoryId}
                          onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                          className="w-full pl-9 bg-[#f8fafc] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 text-xs font-medium rounded-xl h-11 px-3 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                        >
                          {Object.entries(B2B_CATEGORIES).map(([id, name]) => (
                            <option key={id} value={id}>{name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Transaction Role */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Transaction Role <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <select
                          value={formData.transaction}
                          onChange={(e) => setFormData({ ...formData, transaction: e.target.value })}
                          className="w-full pl-9 bg-[#f8fafc] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 text-xs font-medium rounded-xl h-11 px-3 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                        >
                          <option value="Seller">Seller (Offer)</option>
                          <option value="Buyer">Buyer (RFQ)</option>
                          <option value="Leasing">Leasing</option>
                        </select>
                      </div>
                    </div>

                    {/* Indicative Price */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Indicative Price <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <DollarSign className="w-4 h-4 text-[#059669] absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input
                          placeholder="e.g. $4,250 / Ton"
                          value={formData.price}
                          onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                          className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Supplier Phone */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Supplier Phone <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-[#059669] absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input
                          required
                          placeholder="+251911223344"
                          value={formData.contact}
                          onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                          className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    {/* Quantity / Batch */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Quantity / Batch</label>
                      <div className="relative">
                        <Package className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input
                          placeholder="1 container"
                          value={formData.quantity}
                          onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                          className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Quality / Grade */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Quality / Grade</label>
                      <div className="relative">
                        <Award className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input
                          placeholder="e.g. Grade 1, Hass, Sidama Grade 4"
                          value={formData.quality}
                          onChange={(e) => setFormData({ ...formData, quality: e.target.value })}
                          className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    {/* Destination Port */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Destination Port</label>
                      <div className="relative">
                        <Anchor className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input
                          placeholder="e.g. Djibouti Port"
                          value={formData.destination}
                          onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                          className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Supplier Email */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Supplier Email</label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#059669] absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input
                          type="email"
                          placeholder="e.g. info@supplier.com"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    {/* Payment Term */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Payment Term</label>
                      <div className="relative">
                        <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <select
                          value={formData.paymentTerm}
                          onChange={(e) => setFormData({ ...formData, paymentTerm: e.target.value })}
                          className="w-full pl-9 bg-[#f8fafc] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 text-xs font-medium rounded-xl h-11 px-3 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                        >
                          <option value="Negotiable">Negotiable</option>
                          <option value="LC / Escrow">LC / Escrow</option>
                          <option value="TT / Advance">TT / Advance</option>
                          <option value="CAD / Open Account">CAD / Open Account</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Appwrite Media Upload & Description (Matching Image 2) */}
                <div className="lg:col-span-5 space-y-4">
                  {/* Appwrite Storage Drag & Drop Image Dropzone OR Image Web Link Input */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Product Image</label>
                      {/* Mode Switcher Tabs */}
                      <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg text-[10px] font-semibold border border-slate-200 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => setImageInputMode("file")}
                          className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                            imageInputMode === "file"
                              ? "bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 font-bold shadow-xs"
                              : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                          }`}
                        >
                          ☁️ File Upload
                        </button>
                        <button
                          type="button"
                          onClick={() => setImageInputMode("url")}
                          className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                            imageInputMode === "url"
                              ? "bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 font-bold shadow-xs"
                              : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                          }`}
                        >
                          🔗 Web Link / URL
                        </button>
                      </div>
                    </div>

                    {imageInputMode === "file" ? (
                      <div className="relative border-2 border-dashed border-emerald-300 dark:border-emerald-800/80 rounded-2xl bg-emerald-50/20 dark:bg-emerald-950/20 p-5 text-center transition group">
                        {formData.image ? (
                          <div className="relative w-full h-44 rounded-xl overflow-hidden bg-slate-900 group">
                            <img src={formData.image} alt="Upload preview" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setFormData((prev) => ({ ...prev, image: "" }))}
                              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-slate-950/80 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer hover:bg-red-600 transition"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <label className="flex flex-col items-center justify-center h-44 cursor-pointer space-y-2.5">
                            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400 flex items-center justify-center group-hover:scale-110 transition shadow-sm">
                              <Upload className="w-6 h-6" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                Drag & drop your image here
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                                or click to browse files (PNG, JPG, WEBP)
                              </p>
                            </div>
                            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-400 text-[10px] font-medium">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Recommended: 1200x1200px • Max 5MB
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                try {
                                  const uploadFormData = new FormData();
                                  uploadFormData.append("file", file);
                                  const res = await fetch("/api/upload", { method: "POST", body: uploadFormData });
                                  const data = await res.json();
                                  if (data.url) setFormData((prev) => ({ ...prev, image: data.url }));
                                } catch (err) {
                                  console.error("Appwrite upload error:", err);
                                }
                              }}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3 p-4 rounded-2xl bg-emerald-50/20 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <div className="relative">
                          <Globe2 className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                          <Input
                            placeholder="Paste image web link (e.g. https://example.com/image.jpg)..."
                            value={formData.image}
                            onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                            className="pl-9 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 focus:border-emerald-500"
                          />
                        </div>
                        {formData.image && (
                          <div className="relative w-full h-32 rounded-xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <img
                              src={formData.image}
                              alt="URL Preview"
                              className="w-full h-full object-cover"
                              onError={(e) => (e.currentTarget.src = "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd")}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Detailed Description Field */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Description</label>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {(formData.description || "").length} / 2000
                      </span>
                    </div>
                    <div className="relative">
                      <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <textarea
                        rows={5}
                        maxLength={2000}
                        placeholder="Provide detailed specs, moisture content, export packaging, port logistics, origin..."
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="w-full pl-9 bg-[#f8fafc] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl p-3 outline-none focus:ring-2 focus:ring-emerald-500 font-normal resize-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer Controls (Matching Image 2) */}
              <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 pt-4">
                <Button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  variant="outline"
                  className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl px-5 h-11 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs flex items-center gap-1.5"
                >
                  <X className="w-4 h-4" /> Cancel
                </Button>

                <Button
                  type="submit"
                  className="bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs rounded-xl px-6 h-11 shadow-md shadow-emerald-600/20 flex items-center gap-2"
                >
                  <Check className="w-4 h-4" /> Save Product
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
