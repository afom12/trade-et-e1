"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Image from "next/image";
import { compressImage } from "@/lib/image-compressor";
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
  Compass,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { B2B_CATEGORIES as SHARED_B2B_CATEGORIES, LOCAL_CATEGORIES } from "@/lib/listing-options";

interface ProductItem {
  id: number | string;
  companyId?: string | null;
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
  postedBy?: string | null;
  sellerCompany?: string | null;
  status: "Approved" | "Pending" | "Rejected";
  isFeatured?: boolean;
  isLatest?: boolean;
  packageTier?: string;
  createdAt?: string;
  marketplace?: string; // "b2b", "local-b2b", "local-b2c", "africa"
  track?: string;
  country?: string | null;
  countryCode?: string | null;
  flag?: string | null;
  seller?: string | null;
}

interface CompanyOption {
  id: string;
  displayName: string;
  businessTrack: "international_b2b" | "local_ecommerce";
  status: string;
}

type AfricaProductApiItem = {
  id: string;
  title: string;
  price: string;
  category: string;
  country: string;
  countryCode: string;
  flag?: string | null;
  image: string;
  seller: string;
  productUrl?: string | null;
  moq?: string | null;
  description?: string | null;
  status: string;
  createdAt?: string;
};

type LocalProductApiItem = Omit<Partial<ProductItem>, "status"> & {
  title?: string;
  condition?: string | null;
  status: string;
  track?: string;
};

interface ProductPagination {
  nextCursor?: string | null;
  hasMore?: boolean;
}

interface StatusTally {
  approved: number;
  pending: number;
  rejected: number;
  total: number;
}

type MarketplaceKey = "all" | "b2b" | "local-b2b" | "local-b2c" | "africa";

const EMPTY_TALLY: StatusTally = { approved: 0, pending: 0, rejected: 0, total: 0 };

function getSubscriptionStars(p: ProductItem): number {
  const tier = (p.packageTier || "").toUpperCase();
  const seller = (p.postedBy || p.sellerCompany || p.seller || p.email || "").toLowerCase();

  if (tier.includes("5") || tier.includes("DIAMOND") || tier.includes("ENTERPRISE")) return 5;
  if (tier.includes("4") || tier.includes("PLATINUM")) return 4;
  if (tier.includes("3") || tier.includes("GOLD") || tier.includes("PREMIUM")) return 3;
  if (tier.includes("2") || tier.includes("SILVER") || tier.includes("PRO")) return 2;
  if (tier.includes("1") || tier.includes("BRONZE") || tier.includes("STARTER")) return 1;

  // Infer based on company / user account status
  if (seller.includes("tradeethiopia business") || seller.includes("tradethiopiaapi@gmail.com")) return 3;
  if (seller.includes("nat trading") || seller.includes("testnati@gmail.com")) return 2;
  if (seller.includes("nat@gmail.com") || seller.includes("nat")) return 1;
  if (p.isFeatured) return 3;

  return 0;
}

const B2B_CATEGORIES: Record<number, string> = Object.fromEntries(
  SHARED_B2B_CATEGORIES.map((category) => [category.id, category.name]),
) as Record<number, string>;

const AFRICA_CATEGORIES = ["Agriculture", "Textile", "Building"];

const AFRICA_COUNTRIES: Array<{ name: string; code: string; flag: string }> = [
  { name: "Nigeria", code: "ng", flag: "🇳🇬" },
  { name: "Kenya", code: "ke", flag: "🇰🇪" },
  { name: "Ghana", code: "gh", flag: "🇬🇭" },
  { name: "Egypt", code: "eg", flag: "🇪🇬" },
  { name: "South Africa", code: "za", flag: "🇿🇦" },
  { name: "Uganda", code: "ug", flag: "🇺🇬" },
];

export default function AdminB2BProductsPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedMarketplace, setSelectedMarketplace] = useState<string>("all");
  const [updatingId, setUpdatingId] = useState<string | number | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [pageState, setPageState] = useState({
    b2bCursor: null as string | null,
    localCursor: null as string | null,
    africaCursor: null as string | null,
    b2bHasMore: false,
    localHasMore: false,
    africaHasMore: false,
  });

  // Multi-Select Bulk Actions State
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());

  // Server-side status breakdown. Derived from grouped COUNT queries rather than
  // the loaded rows, so the KPI cards and tab counts stay correct no matter
  // which status tab is active or how far the table has been paginated.
  const [counts, setCounts] = useState<Record<MarketplaceKey, StatusTally> | null>(null);

  // Modals & Image Mode
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [imageInputMode, setImageInputMode] = useState<"file" | "url">("file");
  const [viewingProduct, setViewingProduct] = useState<ProductItem | null>(null);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [companyOptions, setCompanyOptions] = useState<CompanyOption[]>([]);

  // Form states
  const [formData, setFormData] = useState({
    companyId: "",
    transaction: "Seller",
    productName: "",
    description: "",
    quality: "",
    categoryId: "1",
    quantity: "1 container",
    destination: "",
    price: "",
    paymentTerm: "Negotiable",
    sellerCompany: "",
    postedBy: "",
    contact: "",
    email: "",
    image: "",
    isFeatured: false,
    isLatest: false,
    status: "Approved" as "Approved" | "Pending" | "Rejected",
  });

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set("limit", "40");
      if (search.trim()) params.append("search", search.trim());
      if (selectedCategory !== "ALL") params.append("category", selectedCategory);
      params.append("status", statusFilter);

      let fetchedItems: ProductItem[] = [];

      if (selectedMarketplace === "local-b2b") {
        params.append("track", "B2B_WHOLESALE");
        const res = await fetch(`/api/admin/local-products?${params.toString()}`);
        const data = await res.json();
        if (res.ok) {
          fetchedItems = (data.products || []).map((p: LocalProductApiItem) => ({
            ...p,
            productName: p.title || p.productName,
            quality: p.moq ? `MOQ: ${p.moq}` : p.condition || "Local Wholesale",
            quantity: p.moq || p.price || "1 Unit",
            marketplace: "local-b2b",
            status: p.status === "APPROVED" ? "Approved" : p.status === "PENDING" ? "Pending" : "Rejected",
          }));
          setPageState({
            b2bCursor: null,
            localCursor: data.pagination?.nextCursor ?? null,
            africaCursor: null,
            b2bHasMore: false,
            localHasMore: Boolean(data.pagination?.hasMore),
            africaHasMore: false,
          });
        }
      } else if (selectedMarketplace === "local-b2c") {
        params.append("track", "B2C_RETAIL");
        const res = await fetch(`/api/admin/local-products?${params.toString()}`);
        const data = await res.json();
        if (res.ok) {
          fetchedItems = (data.products || []).map((p: LocalProductApiItem) => ({
            ...p,
            productName: p.title || p.productName,
            quality: p.condition || "Retail",
            quantity: p.price || "1 Item",
            marketplace: "local-b2c",
            status: p.status === "APPROVED" ? "Approved" : p.status === "PENDING" ? "Pending" : "Rejected",
          }));
          setPageState({
            b2bCursor: null,
            localCursor: data.pagination?.nextCursor ?? null,
            africaCursor: null,
            b2bHasMore: false,
            localHasMore: Boolean(data.pagination?.hasMore),
            africaHasMore: false,
          });
        }
      } else if (selectedMarketplace === "b2b") {
        const res = await fetch(`/api/admin/products?${params.toString()}`);
        const data = await res.json();
        if (res.ok) {
          fetchedItems = (data.products || []).map((p: ProductItem) => ({ ...p, marketplace: "b2b" }));
          setPageState({
            b2bCursor: data.pagination?.nextCursor ?? null,
            localCursor: null,
            africaCursor: null,
            b2bHasMore: Boolean(data.pagination?.hasMore),
            localHasMore: false,
            africaHasMore: false,
          });
        }
      } else if (selectedMarketplace === "africa") {
        const res = await fetch(`/api/admin/africa-products?${params.toString()}`);
        const data = await res.json();
        if (res.ok) {
          fetchedItems = (data.products || []).map((p: AfricaProductApiItem) => ({
            ...p,
            productName: p.title,
            quality: p.moq ? `MOQ: ${p.moq}` : p.category || "Africa Product",
            quantity: p.moq || "1 Unit",
            destination: p.country,
            contact: p.seller,
            category: p.category,
            marketplace: "africa",
            status: p.status === "APPROVED" ? "Approved" : p.status === "PENDING" ? "Pending" : "Rejected",
          }));
          setPageState({
            b2bCursor: null,
            localCursor: null,
            africaCursor: data.pagination?.nextCursor ?? null,
            b2bHasMore: false,
            localHasMore: false,
            africaHasMore: Boolean(data.pagination?.hasMore),
          });
        }
      } else {
        // "all"
        const [b2bRes, localRes, africaRes] = await Promise.all([
          fetch(`/api/admin/products?${params.toString()}`),
          fetch(`/api/admin/local-products?${params.toString()}`),
          fetch(`/api/admin/africa-products?${params.toString()}`),
        ]);
        const b2bData = await b2bRes.json();
        const localData = await localRes.json();
        const africaData = await africaRes.json();
        const b2bList = (b2bData.products || []).map((p: ProductItem) => ({ ...p, marketplace: "b2b" }));
        const localList = (localData.products || []).map((p: LocalProductApiItem) => ({
          ...p,
          productName: p.title || p.productName,
          quality: p.moq ? `MOQ: ${p.moq}` : p.condition || "Local",
          quantity: p.moq || p.price || "1 Item",
          marketplace: p.track === "B2B_WHOLESALE" ? "local-b2b" : "local-b2c",
          status: p.status === "APPROVED" ? "Approved" : p.status === "PENDING" ? "Pending" : "Rejected",
        }));
        const africaList = (africaData.products || []).map((p: AfricaProductApiItem) => ({
          ...p,
          productName: p.title,
          quality: p.moq ? `MOQ: ${p.moq}` : p.category || "Africa Product",
          quantity: p.moq || "1 Unit",
          destination: p.country,
          contact: p.seller,
          category: p.category,
          marketplace: "africa",
          status: p.status === "APPROVED" ? "Approved" : p.status === "PENDING" ? "Pending" : "Rejected",
        }));
        fetchedItems = [...b2bList, ...localList, ...africaList];
        setPageState({
          b2bCursor: b2bData.pagination?.nextCursor ?? null,
          localCursor: localData.pagination?.nextCursor ?? null,
          africaCursor: africaData.pagination?.nextCursor ?? null,
          b2bHasMore: Boolean(b2bData.pagination?.hasMore),
          localHasMore: Boolean(localData.pagination?.hasMore),
          africaHasMore: Boolean(africaData.pagination?.hasMore),
        });
      }

      setProducts(fetchedItems);
    } catch (err) {
      console.error("Error loading products:", err);
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory, statusFilter, selectedMarketplace]);

  const handleSyncLocalListings = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/marketplace/local/sync", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setSyncStatus(`Successfully synced! Found ${data.newItemsScraped} new listings.`);
        await Promise.all([fetchProducts(), fetchCounts()]);
        setTimeout(() => setSyncStatus(null), 5000);
      } else {
        setSyncStatus(`Sync issue: ${data.error}`);
      }
    } catch (err) {
      setSyncStatus(`Sync error: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSyncAfricaListings = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/marketplace/africa/sync", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setSyncStatus(`Successfully synced! Found ${data.newItemsScraped} new African listings.`);
        await Promise.all([fetchProducts(), fetchCounts()]);
        setTimeout(() => setSyncStatus(null), 5000);
      } else {
        setSyncStatus(`Sync issue: ${data.error}`);
      }
    } catch (err) {
      setSyncStatus(`Sync error: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const loadMoreProducts = async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const baseParams = new URLSearchParams({
        limit: "40",
        status: statusFilter,
      });
      if (search.trim()) baseParams.set("search", search.trim());
      if (selectedCategory !== "ALL") baseParams.set("category", selectedCategory);

      const requests: Array<
        Promise<{ items: ProductItem[]; marketplace: "b2b" | "local" | "africa"; pagination: ProductPagination }>
      > = [];

      if ((selectedMarketplace === "all" || selectedMarketplace === "b2b") && pageState.b2bHasMore && pageState.b2bCursor) {
        const params = new URLSearchParams(baseParams);
        params.set("cursor", pageState.b2bCursor);
        requests.push(
          fetch(`/api/admin/products?${params}`).then(async (response) => {
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Unable to load more B2B products");
            return {
              items: (data.products || []).map((product: ProductItem) => ({ ...product, marketplace: "b2b" })),
              marketplace: "b2b" as const,
              pagination: data.pagination,
            };
          }),
        );
      }

      if ((selectedMarketplace === "all" || selectedMarketplace.startsWith("local-")) && pageState.localHasMore && pageState.localCursor) {
        const params = new URLSearchParams(baseParams);
        params.set("cursor", pageState.localCursor);
        if (selectedMarketplace === "local-b2b") params.set("track", "B2B_WHOLESALE");
        if (selectedMarketplace === "local-b2c") params.set("track", "B2C_RETAIL");
        requests.push(
          fetch(`/api/admin/local-products?${params}`).then(async (response) => {
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Unable to load more local products");
            return {
              items: (data.products || []).map((product: LocalProductApiItem) => ({
                ...product,
                productName: product.title || product.productName,
                quality: product.moq ? `MOQ: ${product.moq}` : product.condition || "Local",
                quantity: product.moq || product.price || "1 Item",
                marketplace: product.track === "B2B_WHOLESALE" ? "local-b2b" : "local-b2c",
                status: product.status === "APPROVED" ? "Approved" : product.status === "PENDING" ? "Pending" : "Rejected",
              })),
              marketplace: "local" as const,
              pagination: data.pagination,
            };
          }),
        );
      }

      if ((selectedMarketplace === "all" || selectedMarketplace === "africa") && pageState.africaHasMore && pageState.africaCursor) {
        const params = new URLSearchParams(baseParams);
        params.set("cursor", pageState.africaCursor);
        requests.push(
          fetch(`/api/admin/africa-products?${params}`).then(async (response) => {
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Unable to load more Africa products");
            return {
              items: (data.products || []).map((product: AfricaProductApiItem) => ({
                ...product,
                productName: product.title,
                quality: product.moq ? `MOQ: ${product.moq}` : product.category || "Africa Product",
                quantity: product.moq || "1 Unit",
                destination: product.country,
                contact: product.seller,
                category: product.category,
                marketplace: "africa",
                status: product.status === "APPROVED" ? "Approved" : product.status === "PENDING" ? "Pending" : "Rejected",
              })),
              marketplace: "africa" as const,
              pagination: data.pagination,
            };
          }),
        );
      }

      const pages = await Promise.all(requests);
      const incoming = pages.flatMap((page) => page.items);
      setProducts((current) => {
        const known = new Set(current.map((product) => `${product.marketplace}:${product.id}`));
        return [...current, ...incoming.filter((product) => !known.has(`${product.marketplace}:${product.id}`))];
      });
      setPageState((current) => {
        const next = { ...current };
        for (const page of pages) {
          if (page.marketplace === "b2b") {
            next.b2bCursor = page.pagination?.nextCursor ?? null;
            next.b2bHasMore = Boolean(page.pagination?.hasMore);
          } else if (page.marketplace === "africa") {
            next.africaCursor = page.pagination?.nextCursor ?? null;
            next.africaHasMore = Boolean(page.pagination?.hasMore);
          } else {
            next.localCursor = page.pagination?.nextCursor ?? null;
            next.localHasMore = Boolean(page.pagination?.hasMore);
          }
        }
        return next;
      });
    } catch (error) {
      console.error("Error loading more admin products:", error);
      alert(error instanceof Error ? error.message : "Unable to load more products");
    } finally {
      setLoadingMore(false);
    }
  };

  const fetchCounts = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/pending-counts");
      if (!res.ok) return;
      const data = await res.json();
      if (data.byMarketplace) setCounts(data.byMarketplace);
    } catch (err) {
      console.error("Error loading product counts:", err);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Counts are marketplace-wide, so they only need refetching when the
  // underlying data changes — not when filters or search change.
  useEffect(() => {
    fetchCounts();
  }, [fetchCounts]);

  useEffect(() => {
    async function fetchCompanyOptions() {
      try {
        const response = await fetch("/api/admin/companies");
        const data = await response.json().catch(() => ({}));
        if (response.ok && Array.isArray(data.companies)) {
          setCompanyOptions(data.companies);
        }
      } catch (error) {
        console.error("Failed to load company assignment options:", error);
      }
    }
    void fetchCompanyOptions();
  }, []);

  const openProductEditor = (product: ProductItem) => {
    setEditingProduct(product);
    setSelectedMarketplace(product.marketplace || "b2b");
    setFormData({
      companyId: product.companyId || "",
      transaction: product.transaction || "Seller",
      productName: product.productName,
      description: product.description || "",
      quality: product.quality || "",
      categoryId: String(product.categoryId ?? product.category ?? "1"),
      quantity: product.quantity || product.moq || "",
      destination: product.destination || product.country || product.district || "",
      price: product.price || "",
      paymentTerm: product.paymentTerm || "Negotiable",
      sellerCompany: product.sellerCompany || product.postedBy || product.seller || "",
      postedBy: product.sellerCompany || product.postedBy || product.seller || "",
      contact: product.contact || (product as any).productUrl || "0904944444",
      email: product.email || "",
      image: product.image || "",
      isFeatured: Boolean(product.isFeatured),
      isLatest: Boolean(product.isLatest),
      status: product.status,
    });
    setIsEditModalOpen(true);
  };

  const closeProductForm = () => {
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setEditingProduct(null);
  };

  // Keep Add-Product form defaults sensible when switching marketplace tabs
  useEffect(() => {
    if (selectedMarketplace === "africa") {
      setFormData((prev) => ({
        ...prev,
        categoryId: AFRICA_CATEGORIES.includes(prev.categoryId) ? prev.categoryId : "Agriculture",
        destination: AFRICA_COUNTRIES.some((c) => c.name === prev.destination) ? prev.destination : "Nigeria",
      }));
    } else if (selectedMarketplace === "local-b2b" || selectedMarketplace === "local-b2c") {
      setFormData((prev) => ({
        ...prev,
        categoryId: LOCAL_CATEGORIES.includes(prev.categoryId as (typeof LOCAL_CATEGORIES)[number])
          ? prev.categoryId
          : LOCAL_CATEGORIES[0],
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        categoryId: Object.prototype.hasOwnProperty.call(B2B_CATEGORIES, Number(prev.categoryId))
          ? prev.categoryId
          : "1",
      }));
    }
  }, [selectedMarketplace]);

  // KPI statistics for the marketplace currently in view, straight from the
  // aggregate endpoint (null until the first load resolves).
  const stats = counts ? counts[selectedMarketplace as MarketplaceKey] ?? EMPTY_TALLY : null;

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
      if (selectedCategory !== "ALL") {
        const matchesCategoryId = p.categoryId != null && String(p.categoryId) === selectedCategory;
        const matchesCategoryName = Boolean(p.category) && p.category === selectedCategory;
        if (!matchesCategoryId && !matchesCategoryName) {
          return false;
        }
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
      const endpoint =
        marketplace === "b2b"
          ? "/api/admin/products"
          : marketplace === "africa"
            ? "/api/admin/africa-products"
            : "/api/admin/local-products";
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setProducts(previousProducts);
        alert(data?.error || "Failed to update status on server.");
      }
    } catch (err) {
      console.error("Error updating status:", err);
      setProducts(previousProducts);
    } finally {
      setUpdatingId(null);
      fetchCounts();
    }
  };

  // Zero-Latency Optimistic Toggle Featured Action
  const handleToggleFeatured = async (id: string | number, currentFeatured: boolean) => {
    const nextFeatured = !currentFeatured;
    const previousProducts = [...products];

    setProducts((prev) =>
      prev.map((p) => (String(p.id) === String(id) ? { ...p, isFeatured: nextFeatured } : p))
    );
    setUpdatingId(id);

    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isFeatured: nextFeatured }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setProducts(previousProducts);
        alert(data?.error || "Failed to update featured status.");
      }
    } catch (err) {
      console.error("Error toggling featured status:", err);
      setProducts(previousProducts);
    } finally {
      setUpdatingId(null);
    }
  };

  // Zero-Latency Optimistic Toggle Latest Action
  const handleToggleLatest = async (id: string | number, currentLatest: boolean) => {
    const nextLatest = !currentLatest;
    const previousProducts = [...products];

    setProducts((prev) =>
      prev.map((p) => (String(p.id) === String(id) ? { ...p, isLatest: nextLatest } : p))
    );
    setUpdatingId(id);

    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isLatest: nextLatest }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setProducts(previousProducts);
        alert(data?.error || "Failed to update latest status.");
      }
    } catch (err) {
      console.error("Error toggling latest status:", err);
      setProducts(previousProducts);
    } finally {
      setUpdatingId(null);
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
          : marketplace === "africa"
            ? `/api/admin/africa-products?id=${id}`
            : `/api/admin/local-products?id=${id}`;

      const res = await fetch(endpoint, { method: "DELETE" });
      if (!res.ok) {
        setProducts(previousProducts);
        alert("Failed to delete product from database.");
      }
    } catch (err) {
      console.error("Error deleting product:", err);
      setProducts(previousProducts);
    } finally {
      fetchCounts();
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
      const responses = await Promise.all(
        idsToUpdate.map((id) => {
          const item = previousProducts.find((p) => String(p.id) === String(id));
          const marketplace = item?.marketplace || "b2b";
          const endpoint =
            marketplace === "b2b"
              ? "/api/admin/products"
              : marketplace === "africa"
                ? "/api/admin/africa-products"
                : "/api/admin/local-products";
          return fetch(endpoint, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, status: newStatus }),
          });
        })
      );
      if (responses.some((response) => !response.ok)) {
        throw new Error("One or more products could not be updated");
      }
      setSelectedIds(new Set());
    } catch (err) {
      console.error("Bulk status update error:", err);
      setProducts(previousProducts);
    } finally {
      fetchCounts();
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
      const responses = await Promise.all(
        idsToDelete.map((id) => {
          const item = previousProducts.find((p) => String(p.id) === String(id));
          const marketplace = item?.marketplace || "b2b";
          const endpoint =
            marketplace === "b2b"
              ? `/api/admin/products?id=${id}`
              : marketplace === "africa"
                ? `/api/admin/africa-products?id=${id}`
                : `/api/admin/local-products?id=${id}`;
          return fetch(endpoint, { method: "DELETE" });
        })
      );
      if (responses.some((response) => !response.ok)) {
        throw new Error("One or more products could not be deleted");
      }
    } catch (err) {
      console.error("Bulk delete error:", err);
      setProducts(previousProducts);
    } finally {
      fetchCounts();
    }
  };

  // Add Modal Submission
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isLocalTrack = selectedMarketplace === "local-b2b" || selectedMarketplace === "local-b2c";
      const isAfricaTrack = selectedMarketplace === "africa";
      const endpoint = isLocalTrack
        ? "/api/admin/local-products"
        : isAfricaTrack
          ? "/api/admin/africa-products"
          : "/api/admin/products";

      const payload = isLocalTrack
        ? {
          id: editingProduct?.id,
          companyId: formData.companyId || null,
          title: formData.productName,
          description: formData.description,
          subtitle: formData.description,
          track: selectedMarketplace === "local-b2b" ? "B2B_WHOLESALE" : "B2C_RETAIL",
          category: formData.categoryId || "General",
          price: formData.price,
          contact: formData.contact || "+251911000000",
          district: formData.destination || "Bole",
          sellerCompany: "Verified Supplier",
          image: formData.image || "",
          email: formData.email || null,
          status: formData.status === "Approved" ? "APPROVED" : formData.status === "Pending" ? "PENDING" : "REJECTED",
        }
        : isAfricaTrack
          ? {
            id: editingProduct?.id,
            title: formData.productName,
            description: formData.description,
            category: AFRICA_CATEGORIES.includes(formData.categoryId) ? formData.categoryId : "Agriculture",
            country: formData.destination || "Nigeria",
            seller: formData.sellerCompany || formData.postedBy || "African Supplier",
            contact: formData.contact || "0904944444",
            email: formData.email || undefined,
            price: formData.price,
            moq: formData.quantity,
            image: formData.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
            status: formData.status === "Approved" ? "APPROVED" : formData.status === "Pending" ? "PENDING" : "REJECTED",
          }
          : {
            id: editingProduct?.id,
            companyId: formData.companyId || null,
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
            email: formData.email || undefined,
            image: formData.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
            isFeatured: formData.isFeatured,
            isLatest: formData.isLatest,
            status: formData.status,
          };

      const res = await fetch(endpoint, {
        method: editingProduct ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        closeProductForm();
        setFormData(
          isAfricaTrack
            ? {
              companyId: "",
              productName: "",
              description: "",
              quality: "",
              transaction: "Seller",
              categoryId: "Agriculture",
              price: "ETB 1,200",
              quantity: "10 units",
              destination: "Nigeria",
              paymentTerm: "Negotiable",
              sellerCompany: "",
              postedBy: "",
              contact: "",
              email: "",
              image: "",
              isFeatured: false,
              isLatest: false,
              status: "Approved",
            }
            : {
              companyId: "",
              productName: "",
              description: "",
              quality: "Grade 1 Specialty",
              transaction: "Seller",
              categoryId: "1",
              price: "ETB 1,000",
              quantity: "1 Unit",
              destination: "Addis Ababa",
              paymentTerm: "Negotiable",
              sellerCompany: "",
              postedBy: "",
              contact: "+251911000000",
              email: "",
              image: "",
              isFeatured: false,
              isLatest: false,
              status: "Approved",
            },
        );
        fetchProducts();
        fetchCounts();
      } else {
        alert(data.error || "Failed to create product listing.");
      }
    } catch (err) {
      console.error("Add error:", err);
      alert("Error submitting product listing.");
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f8fafc] p-3 text-slate-800 transition-colors duration-200 dark:bg-[#0b1020] dark:text-slate-100 sm:p-6 lg:p-8">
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
            onClick={() => {
              fetchProducts();
              fetchCounts();
            }}
            variant="outline"
            size="sm"
            className="border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl h-10 px-4 shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-2 ${loading ? "animate-spin text-emerald-600" : ""}`} /> Refresh
          </Button>

          {selectedMarketplace === "local-b2c" && (
            <Button
              onClick={handleSyncLocalListings}
              disabled={isSyncing}
              variant="outline"
              size="sm"
              className="border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-xs font-semibold rounded-xl h-10 px-4 shadow-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-2 ${isSyncing ? "animate-spin" : ""}`} />
              {isSyncing ? "Syncing listings..." : "Sync Classifieds"}
            </Button>
          )}

          {selectedMarketplace === "africa" && (
            <Button
              onClick={handleSyncAfricaListings}
              disabled={isSyncing}
              variant="outline"
              size="sm"
              className="border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-xs font-semibold rounded-xl h-10 px-4 shadow-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-2 ${isSyncing ? "animate-spin" : ""}`} />
              {isSyncing ? "Syncing listings..." : "Sync Africa Marketplace"}
            </Button>
          )}

          <Button
            onClick={() => {
              setEditingProduct(null);
              setIsEditModalOpen(false);
              setIsAddModalOpen(true);
            }}
            size="sm"
            className="bg-[#059669] hover:bg-[#047857] text-white font-semibold text-xs rounded-xl shadow-md h-10 px-5 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            {selectedMarketplace === "local-b2b"
              ? "Add Local B2B Product"
              : selectedMarketplace === "local-b2c"
                ? "Add Local Retail Product"
                : selectedMarketplace === "africa"
                  ? "Add Africa Product"
                  : "Add B2B Export Product"}
          </Button>
        </div>
      </div>

      {syncStatus && (
        <div className="bg-emerald-50/90 dark:bg-emerald-950/40 backdrop-blur-xs border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold px-4 py-3 rounded-2xl flex items-center gap-2.5 shadow-sm">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
          {syncStatus}
        </div>
      )}

      {/* KPI Metric Summary Cards (Matching Image 1) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-sm rounded-2xl">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Total B2B Products</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stats ? stats.total : "—"}</h3>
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
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stats ? stats.approved : "—"}</h3>
              <p className="text-[10px] text-slate-400">Live and visible listings</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-800/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card
          onClick={() => stats && stats.pending > 0 && setStatusFilter("Pending")}
          className={`bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm rounded-2xl transition ${stats && stats.pending > 0
              ? "border-amber-300 dark:border-amber-700/60 ring-1 ring-amber-200/70 dark:ring-amber-800/40 cursor-pointer hover:border-amber-400"
              : "border-slate-200/80 dark:border-slate-800"
            }`}
        >
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">Pending Moderation</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stats ? stats.pending : "—"}</h3>
              <p className="text-[10px] text-slate-400">
                {stats && stats.pending > 0 ? "Click to review now" : "Awaiting review"}
              </p>
            </div>
            <div className="relative w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-100 dark:border-amber-800/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-6 h-6" />
              {stats && stats.pending > 0 ? (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-amber-500" />
                </span>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-sm rounded-2xl">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">Rejected / Inactive</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stats ? stats.rejected : "—"}</h3>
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
              { id: "africa", label: "Africa Marketplace", icon: <Compass className="w-3.5 h-3.5" /> },
            ].map((m) => {
              const marketPending = counts?.[m.id as MarketplaceKey]?.pending ?? 0;

              return (
                <button
                  key={m.id}
                  onClick={() => {
                    setSelectedMarketplace(m.id);
                    // Numeric International and text-based Local/Africa
                    // category values must never leak across marketplace tabs.
                    setSelectedCategory("ALL");
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${selectedMarketplace === m.id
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
                  {/* Pending-only: nothing renders when this track is clear. */}
                  {marketPending > 0 ? (
                    <span
                      title={`${marketPending} awaiting approval`}
                      className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold tabular-nums text-white"
                    >
                      {marketPending > 99 ? "99+" : marketPending}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs font-medium">
            {(["ALL", "Approved", "Pending", "Rejected"] as const).map((status) => {
              const count = stats
                ? status === "ALL"
                  ? stats.total
                  : status === "Approved"
                    ? stats.approved
                    : status === "Pending"
                      ? stats.pending
                      : stats.rejected
                : null;
              const isPendingAlert = status === "Pending" && count !== null && count > 0;

              return (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-lg transition font-semibold cursor-pointer flex items-center gap-1.5 ${statusFilter === status
                      ? "bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                >
                  {status}
                  {count !== null && (
                    <span
                      className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums ${isPendingAlert
                          ? "bg-amber-500 text-white"
                          : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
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
              {selectedMarketplace === "africa" ? (
                <>
                  <option value="ALL">All Africa Categories</option>
                  {AFRICA_CATEGORIES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </>
              ) : selectedMarketplace === "local-b2b" || selectedMarketplace === "local-b2c" ? (
                <>
                  <option value="ALL">All Local Categories</option>
                  {LOCAL_CATEGORIES.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </>
              ) : selectedMarketplace === "b2b" ? (
                <>
                  <option value="ALL">All B2B Categories</option>
                  {Object.entries(B2B_CATEGORIES).map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </>
              ) : (
                <option value="ALL">Select a marketplace to filter categories</option>
              )}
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
      <div className="max-w-full overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <Table className="w-full min-w-[900px] text-xs">
          <TableHeader className="bg-slate-50/90 dark:bg-slate-950/90 border-b border-slate-200/80 dark:border-slate-800">
            <TableRow className="border-slate-200/80 dark:border-slate-800 hover:bg-transparent">
              <TableHead className="w-9 py-2.5 text-center">
                <input
                  type="checkbox"
                  checked={selectedIds.size > 0 && selectedIds.size === filteredProducts.length}
                  onChange={toggleSelectAll}
                  className="rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
              </TableHead>
              <TableHead className="py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">Product & Specs</TableHead>
              <TableHead className="py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">Market Track</TableHead>
              <TableHead className="hidden py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 lg:table-cell whitespace-nowrap">Price & Batch</TableHead>
              <TableHead className="hidden py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 md:table-cell whitespace-nowrap">Posted By (Owner)</TableHead>
              <TableHead className="hidden py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 xl:table-cell whitespace-nowrap">Supplier Contact</TableHead>
              <TableHead className="py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">Status</TableHead>
              <TableHead className="py-2.5 text-right text-xs font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">Moderation Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-slate-500">
                  <Loader2 className="w-7 h-7 animate-spin text-emerald-600 mx-auto mb-2" />
                  <p className="text-xs font-semibold">Loading products...</p>
                </TableCell>
              </TableRow>
            ) : filteredProducts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-slate-500">
                  <Package className="w-9 h-9 text-slate-400 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-500">No product listings match your search filters.</p>
                </TableCell>
              </TableRow>
            ) : (
              filteredProducts.map((p) => (
                <TableRow
                  key={p.id}
                  className={`border-b border-slate-100 dark:border-slate-800/80 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition ${selectedIds.has(p.id) ? "bg-emerald-50/50 dark:bg-emerald-950/20" : ""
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
                  <TableCell className="whitespace-normal py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 overflow-hidden flex-shrink-0">
                        {p.image ? (
                          <img src={p.image} alt={p.productName} className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-slate-400 dark:text-slate-700 m-auto" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="block max-w-full truncate text-xs font-bold text-slate-900 dark:text-white" title={p.productName}>{p.productName}</div>
                        <div className="mt-0.5 flex min-w-0 items-center gap-1.5 overflow-hidden text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="max-w-[120px] truncate font-medium text-slate-700 dark:text-slate-300">
                            {p.moq ? (p.moq.toLowerCase().startsWith("moq:") ? p.moq : `MOQ: ${p.moq}`) : p.quality || "Standard"}
                          </span>
                        </div>

                        {/* Small Non-Disturbing Subscription Package Rating Stars */}
                        {(() => {
                          const starsCount = getSubscriptionStars(p);
                          return (
                            <div className="mt-1 flex items-center gap-1.5" title={starsCount > 0 ? `Subscribed Poster: Package Level ${starsCount}` : "Unsubscribed / Free Account"}>
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((starIdx) => (
                                  <Star
                                    key={starIdx}
                                    className={`w-3 h-3 ${starIdx <= starsCount
                                        ? "fill-amber-400 text-amber-400 drop-shadow-2xs"
                                        : "text-slate-200 dark:text-slate-800 fill-slate-100 dark:fill-slate-900/50"
                                      }`}
                                  />
                                ))}
                              </div>
                              <span className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded-md ${starsCount > 0
                                  ? "bg-amber-50 text-amber-800 border border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60"
                                  : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                                }`}>
                                {starsCount > 0 ? `Pkg ${starsCount}` : "Unsubscribed"}
                              </span>
                            </div>
                          );
                        })()}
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
                    ) : p.marketplace === "africa" ? (
                      <Badge className="bg-orange-50 dark:bg-orange-950 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-800/60 text-[10px] font-semibold px-2.5 py-1 rounded-lg">
                        <Compass className="w-3 h-3 mr-1" /> {p.flag ? `${p.flag} ` : ""}Africa
                      </Badge>
                    ) : (
                      <Badge className="bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-800/60 text-[10px] font-semibold px-2.5 py-1 rounded-lg">
                        Retail B2C
                      </Badge>
                    )}
                  </TableCell>

                  {/* Price & Batch */}
                  <TableCell className="hidden whitespace-normal lg:table-cell">
                    <div className="text-xs font-bold text-[#059669] dark:text-emerald-400">{p.price || "Negotiable"}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{p.quantity || "1 Batch"}</div>
                  </TableCell>

                  {/* Posted By Owner (Admin Exclusive Column) */}
                  <TableCell className="hidden whitespace-normal md:table-cell">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                      <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="truncate max-w-[140px]">{p.postedBy || p.sellerCompany || p.seller || "Verified User"}</span>
                    </div>
                    {p.email && (
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[140px] mt-0.5">{p.email}</div>
                    )}
                  </TableCell>

                  {/* Contact */}
                  <TableCell className="hidden whitespace-normal xl:table-cell">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-[#059669] dark:text-emerald-400" /> {p.contact || "N/A"}
                    </div>
                    {p.email && (
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[150px] mt-0.5">{p.email}</div>
                    )}
                  </TableCell>

                  {/* Status & Highlights Badges */}
                  <TableCell>
                    <div className="flex flex-col gap-1 items-start">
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

                      {p.isLatest && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/60 text-blue-700 dark:text-blue-300 text-[10px] font-extrabold uppercase">
                          <Clock className="w-3 h-3 text-blue-500" /> Latest Pick
                        </span>
                      )}

                      {p.isFeatured && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold uppercase">
                          <Sparkles className="w-3 h-3 text-amber-500" /> Featured
                        </span>
                      )}
                    </div>
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="whitespace-normal text-right">
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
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
                      <Button
                        onClick={() => handleToggleFeatured(p.id, Boolean(p.isFeatured))}
                        disabled={updatingId === p.id}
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

                      {/* Toggle Latest B2B Listing */}
                      <Button
                        onClick={() => handleToggleLatest(p.id, Boolean(p.isLatest))}
                        disabled={updatingId === p.id}
                        size="sm"
                        variant="outline"
                        className={
                          p.isLatest
                            ? "bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/60 dark:border-blue-800 dark:text-blue-300 font-semibold text-[11px] h-8 px-2.5 rounded-xl shadow-xs"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium text-[11px] h-8 px-2.5 rounded-xl shadow-xs"
                        }
                        title={p.isLatest ? "Remove from Homepage Latest Products" : "Set as Latest B2B Product"}
                      >
                        <Clock className="w-3.5 h-3.5 mr-1 text-blue-500" />
                        {p.isLatest ? "Latest" : "Set Latest"}
                      </Button>

                      {/* Detail View */}
                      <Button
                        onClick={() => openProductEditor(p)}
                        size="sm"
                        variant="outline"
                        className="h-8 rounded-xl border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-600 shadow-xs hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
                        title="Edit product and assignment"
                      >
                        <Edit className="mr-1 h-3.5 w-3.5 text-emerald-600" /> Edit
                      </Button>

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
            Showing{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{filteredProducts.length}</span>{" "}
            loaded products
          </div>

          {(pageState.b2bHasMore || pageState.localHasMore) && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loadingMore}
              onClick={() => void loadMoreProducts()}
              className="h-9 rounded-xl border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {loadingMore ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
              {loadingMore ? "Loading…" : "Load 40 more"}
            </Button>
          )}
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

              {/* Admin Posted By Owner Badge Box */}
              <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 p-4 space-y-1">
                <span className="text-[10px] font-black text-emerald-800 dark:text-emerald-400 uppercase tracking-widest block">Posted By (Product Owner / Seller)</span>
                <p className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  <span>{viewingProduct.postedBy || viewingProduct.sellerCompany || viewingProduct.seller || "Verified Member"}</span>
                </p>
                {viewingProduct.email && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold">{viewingProduct.email}</p>
                )}
              </div>
            </div>

            <div className="pt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  onClick={() => {
                    handleToggleLatest(viewingProduct.id, Boolean(viewingProduct.isLatest));
                    setViewingProduct((prev) => prev ? { ...prev, isLatest: !prev.isLatest } : null);
                  }}
                  size="sm"
                  variant="outline"
                  className={
                    viewingProduct.isLatest
                      ? "bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/60 dark:border-blue-800 text-xs font-bold rounded-xl"
                      : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl"
                  }
                >
                  <Clock className="w-3.5 h-3.5 mr-1 text-blue-500" />
                  {viewingProduct.isLatest ? "Latest Pick Active" : "Set as Latest Product"}
                </Button>

                <Button
                  onClick={() => {
                    handleToggleFeatured(viewingProduct.id, Boolean(viewingProduct.isFeatured));
                    setViewingProduct((prev) => prev ? { ...prev, isFeatured: !prev.isFeatured } : null);
                  }}
                  size="sm"
                  variant="outline"
                  className={
                    viewingProduct.isFeatured
                      ? "bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/60 text-xs font-bold rounded-xl"
                      : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl"
                  }
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1 text-amber-500" />
                  {viewingProduct.isFeatured ? "Featured Showcase Active" : "Feature in Showcase"}
                </Button>
              </div>

              <Button onClick={() => setViewingProduct(null)} className="bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs rounded-xl">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add Product Modal (Matching Image 2 Pixel-Perfect) */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 sm:p-8 max-w-5xl w-full shadow-2xl space-y-6 my-auto text-slate-800 dark:text-slate-100 transition-all">
            {/* Modal Header (Matching Image 2) */}
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800/80 pb-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center flex-shrink-0 border border-emerald-100 dark:border-emerald-800/50">
                  <Package className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                    {editingProduct
                      ? "Edit Product & Assignment"
                      : selectedMarketplace === "local-b2b"
                      ? "Add Local B2B Wholesale Product"
                      : selectedMarketplace === "local-b2c"
                        ? "Add Local Retail Product"
                        : selectedMarketplace === "africa"
                          ? "Add Africa Marketplace Product"
                          : "Add Global B2B Export Product"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {selectedMarketplace === "local-b2b"
                      ? "Fill in details to post a domestic wholesale product listing to the Ethiopian Local B2B marketplace."
                      : selectedMarketplace === "local-b2c"
                        ? "Fill in details to post a retail item to the Ethiopian Local B2C marketplace."
                        : selectedMarketplace === "africa"
                          ? "Fill in details to list a product from the pan-African marketplace catalog."
                          : "Fill in the product details below to add it to your global export catalog."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeProductForm}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Container (Landscape 2-Column Grid Layout matching Image 2) */}
            <form onSubmit={handleAddSubmit} className="space-y-6">
              {selectedMarketplace !== "africa" && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
                  <label className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-200">
                    Posted by company
                  </label>
                  <select
                    value={formData.companyId}
                    onChange={(event) =>
                      setFormData({ ...formData, companyId: event.target.value })
                    }
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="">Unassigned / original account</option>
                    {companyOptions
                      .filter((company) =>
                        selectedMarketplace === "b2b" || selectedMarketplace === "all"
                          ? company.businessTrack === "international_b2b"
                          : company.businessTrack === "local_ecommerce",
                      )
                      .map((company) => (
                        <option key={company.id} value={company.id}>
                          {company.displayName} ({company.status})
                        </option>
                      ))}
                  </select>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    This changes the public product owner. The original creator remains preserved for audit history.
                  </p>
                </div>
              )}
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
                          {selectedMarketplace === "africa"
                            ? AFRICA_CATEGORIES.map((name) => (
                              <option key={name} value={name}>{name}</option>
                            ))
                            : selectedMarketplace === "local-b2b" || selectedMarketplace === "local-b2c"
                              ? LOCAL_CATEGORIES.map((name) => (
                                <option key={name} value={name}>{name}</option>
                              ))
                            : Object.entries(B2B_CATEGORIES).map(([id, name]) => (
                              <option key={id} value={id}>{name}</option>
                            ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {selectedMarketplace === "africa" ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {/* Country */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Country <span className="text-red-500">*</span></label>
                          <div className="relative">
                            <Compass className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <select
                              value={formData.destination}
                              onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                              className="w-full pl-9 bg-[#f8fafc] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 text-xs font-medium rounded-xl h-11 px-3 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                            >
                              {AFRICA_COUNTRIES.map((c) => (
                                <option key={c.code} value={c.name}>{c.flag} {c.name}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Indicative Price */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Indicative Price <span className="text-red-500">*</span></label>
                          <div className="relative">
                            <DollarSign className="w-4 h-4 text-[#059669] absolute left-3 top-1/2 -translate-y-1/2" />
                            <Input
                              placeholder="e.g. ETB 1,200"
                              value={formData.price}
                              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                              className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {/* Supplier / Brand */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Supplier / Company Name <span className="text-red-500">*</span></label>
                          <div className="relative">
                            <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <Input
                              required
                              placeholder="e.g. Dangote Agri Equipment / Ghana Exporters"
                              value={formData.sellerCompany || formData.postedBy}
                              onChange={(e) => setFormData({ ...formData, sellerCompany: e.target.value, postedBy: e.target.value })}
                              className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                            />
                          </div>
                        </div>

                        {/* Supplier Phone / WhatsApp */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Supplier Phone / WhatsApp Number</label>
                          <div className="relative">
                            <Phone className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                            <Input
                              placeholder="e.g. 0904944444 or +254 700 000000"
                              value={formData.contact}
                              onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                              className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {/* Supplier Email */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Supplier / Contact Email</label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                            <Input
                              type="email"
                              placeholder="e.g. supplier@exportafrica.com"
                              value={formData.email}
                              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                              className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                            />
                          </div>
                        </div>

                        {/* MOQ / Batch Size */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">MOQ / Batch Size</label>
                          <div className="relative">
                            <Package className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                            <Input
                              placeholder="e.g. 10 units / 500 kg"
                              value={formData.quantity}
                              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                              className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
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

                      <div className="flex flex-wrap items-center gap-4 pt-2">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800 dark:text-slate-200">
                          <input
                            type="checkbox"
                            checked={formData.isLatest}
                            onChange={(e) => setFormData({ ...formData, isLatest: e.target.checked })}
                            className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                          />
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-blue-500" />
                            Mark as Latest Product (Promote on Homepage)
                          </span>
                        </label>

                        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800 dark:text-slate-200">
                          <input
                            type="checkbox"
                            checked={formData.isFeatured}
                            onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                            className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-slate-300"
                          />
                          <span className="flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                            Feature in B2B Showcase
                          </span>
                        </label>
                      </div>
                    </>
                  )}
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
                          className={`px-2.5 py-1 rounded-md transition cursor-pointer ${imageInputMode === "file"
                              ? "bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 font-bold shadow-xs"
                              : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                            }`}
                        >
                          ☁️ File Upload
                        </button>
                        <button
                          type="button"
                          onClick={() => setImageInputMode("url")}
                          className={`px-2.5 py-1 rounded-md transition cursor-pointer ${imageInputMode === "url"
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
                                  const optimizedFile = await compressImage(file);
                                  const uploadFormData = new FormData();
                                  uploadFormData.append("file", optimizedFile);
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
                  onClick={closeProductForm}
                  variant="outline"
                  className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl px-5 h-11 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs flex items-center gap-1.5"
                >
                  <X className="w-4 h-4" /> Cancel
                </Button>

                <Button
                  type="submit"
                  className="bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs rounded-xl px-6 h-11 shadow-md shadow-emerald-600/20 flex items-center gap-2"
                >
                  <Check className="w-4 h-4" /> {editingProduct ? "Save Changes" : "Save Product"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
