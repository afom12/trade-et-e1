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
  ArrowUp,
  ArrowDown,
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
  MoreHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { B2B_CATEGORIES as SHARED_B2B_CATEGORIES, LOCAL_CATEGORIES } from "@/lib/listing-options";
import { ALL_AFRICAN_COUNTRIES } from "@/features/marketplaces/data/african-countries";
import {
  EMPTY_AFRICA_ADMIN_DETAILS,
  africaAdminDetailsFromProduct,
  africaAdminDetailsToPayload,
  type AfricaAdminDetails,
} from "@/features/africa-trade/components/admin/africa-admin-details";
import { AfricaAdminDetailsFields } from "@/features/africa-trade/components/admin/africa-admin-details-fields";
import {
  ADMIN_PRODUCT_SORT_OPTIONS,
  postedLabel,
  sortAdminProducts,
  waitingDays,
  type AdminProductSortKey,
} from "@/lib/admin-product-sort";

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

  if (tier.includes("5") || tier.includes("DIAMOND") || tier.includes("ENTERPRISE")) return 5;
  if (tier.includes("4") || tier.includes("PLATINUM")) return 4;
  if (tier.includes("3") || tier.includes("GOLD") || tier.includes("PREMIUM")) return 3;
  if (tier.includes("2") || tier.includes("SILVER") || tier.includes("PRO")) return 2;
  if (tier.includes("1") || tier.includes("BRONZE") || tier.includes("STARTER")) return 1;

  if (p.isFeatured) return 3;

  return 0;
}

/** Arrow for a sortable column header: both ways when inactive, else the active direction. */
function SortIcon({ direction }: { direction: "asc" | "desc" | null }) {
  if (direction === "asc") return <ArrowUp className="h-3 w-3 text-emerald-600" aria-hidden />;
  if (direction === "desc") return <ArrowDown className="h-3 w-3 text-emerald-600" aria-hidden />;
  return <ArrowUpDown className="h-3 w-3 text-slate-400" aria-hidden />;
}

const B2B_CATEGORIES: Record<number, string> = Object.fromEntries(
  SHARED_B2B_CATEGORIES.map((category) => [category.id, category.name]),
) as Record<number, string>;

// Values map onto the Africa Trade category keys (features/africa-trade/data/categories.ts).
const AFRICA_CATEGORIES = [
  "Agriculture",
  "Food & Beverages",
  "Machinery",
  "Textile",
  "Leather & Hides",
  "Building",
  "Minerals",
  "Electronics & Technology",
  "Energy",
  "Automotive & Parts",
  "Beauty & Personal Care",
  "Chemicals & Plastics",
  "Other",
];

const RETAIL_B2C_CATEGORIES = [
  "Vehicles",
  "Property & Real Estate",
  "Phones & Tablets",
  "Electronics & Appliances",
  "Home, Furniture & Living",
  "Fashion & Clothing",
  "Beauty & Personal Care",
  "Agriculture & Food",
  "Commercial Equipment & Tools",
  "Coffee Machines",
  "Services",
  "Jobs & CVs",
  "Babies & Kids",
  "Sports, Leisure & Outdoors",
  "Other",
] as const;

// All 54 countries; the API rejects anything else instead of defaulting to Nigeria.
const AFRICA_COUNTRIES: Array<{ name: string; code: string; flag: string }> = ALL_AFRICAN_COUNTRIES;

export default function AdminB2BProductsPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  // Listings waiting for review come first by default.
  const [sortKey, setSortKey] = useState<AdminProductSortKey>("review");
  const [selectedMarketplace, setSelectedMarketplace] = useState<string>("all");
  const [updatingId, setUpdatingId] = useState<string | number | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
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
  // Africa Trade trade terms, kept apart from the shared form so other
  // marketplaces' payloads are unchanged.
  const [africaDetails, setAfricaDetails] = useState<AfricaAdminDetails>(EMPTY_AFRICA_ADMIN_DETAILS);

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
      // No invented fallback: an empty contact stays empty.
      contact: product.contact || (product as any).productUrl || "",
      email: product.email || "",
      image: product.image || "",
      isFeatured: Boolean(product.isFeatured),
      isLatest: Boolean(product.isLatest),
      status: product.status,
    });
    setAfricaDetails(
      product.marketplace === "africa"
        ? africaAdminDetailsFromProduct(product as unknown as Record<string, unknown>)
        : EMPTY_AFRICA_ADMIN_DETAILS,
    );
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
        // No default country: the admin must choose one (the API rejects a missing country).
        destination: AFRICA_COUNTRIES.some((c) => c.name === prev.destination) ? prev.destination : "",
      }));
    } else if (selectedMarketplace === "local-b2c") {
      setFormData((prev) => ({
        ...prev,
        categoryId: (RETAIL_B2C_CATEGORIES as readonly string[]).includes(prev.categoryId)
          ? prev.categoryId
          : RETAIL_B2C_CATEGORIES[0],
      }));
    } else if (selectedMarketplace === "local-b2b") {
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
        const matchesName = (p.productName || "").toLowerCase().includes(query);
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
        const prodCat = (p.category || "").toLowerCase().trim();
        const selCat = selectedCategory.toLowerCase().trim();
        const matchesCategoryName = Boolean(prodCat) && (
          prodCat === selCat ||
          prodCat.includes(selCat) ||
          selCat.includes(prodCat) ||
          selCat.split(/[&,/]+/).some((part) => part.trim().length > 2 && prodCat.includes(part.trim())) ||
          prodCat.split(/[&,/]+/).some((part) => part.trim().length > 2 && selCat.includes(part.trim()))
        );
        if (!matchesCategoryId && !matchesCategoryName) {
          return false;
        }
      }
      return true;
    });
  }, [products, search, statusFilter, selectedCategory]);

  // The three marketplaces load separately; the merged rows are ordered here.
  const sortedProducts = useMemo(() => sortAdminProducts(filteredProducts, sortKey), [filteredProducts, sortKey]);
  const sortLabel = ADMIN_PRODUCT_SORT_OPTIONS.find((option) => option.value === sortKey)?.label ?? "";
  const hasMoreToLoad = pageState.b2bHasMore || pageState.localHasMore || pageState.africaHasMore;
  // Total for the active status tab; only comparable when no search or category narrows the list.
  const matchingTotal =
    stats && !search.trim() && selectedCategory === "ALL"
      ? statusFilter === "ALL"
        ? stats.total
        : statusFilter === "Approved"
          ? stats.approved
          : statusFilter === "Pending"
            ? stats.pending
            : stats.rejected
      : null;
  /** First click sorts one way, the next click the other way. */
  const toggleSort = (first: AdminProductSortKey, second: AdminProductSortKey) =>
    setSortKey((current) => (current === first ? second : first));

  // Zero-Latency Optimistic Single Item Status Update
  const handleUpdateStatus = async (
    id: string | number,
    newStatus: "Approved" | "Pending" | "Rejected",
    marketplace?: string
  ) => {
    const previousProducts = [...products];
    setProducts((prev) =>
      prev.map((p) => (String(p.id) === String(id) ? { ...p, status: newStatus } : p))
    );
    setUpdatingId(id);

    const item = previousProducts.find((p) => String(p.id) === String(id));
    const resolvedMarketplace =
      marketplace && marketplace !== "all"
        ? marketplace
        : item?.marketplace && item.marketplace !== "all"
          ? item.marketplace
          : selectedMarketplace;

    const endpoint =
      resolvedMarketplace === "africa"
        ? "/api/admin/africa-products"
        : resolvedMarketplace === "local-b2b" || resolvedMarketplace === "local-b2c"
          ? "/api/admin/local-products"
          : "/api/admin/products";

    try {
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
  const handleToggleLatest = async (
    id: string | number,
    currentLatest: boolean,
    marketplace?: string
  ) => {
    const nextLatest = !currentLatest;
    const previousProducts = [...products];

    setProducts((prev) =>
      prev.map((p) => (String(p.id) === String(id) ? { ...p, isLatest: nextLatest } : p))
    );
    setUpdatingId(id);

    const item = previousProducts.find((p) => String(p.id) === String(id));
    const resolvedMarketplace =
      marketplace && marketplace !== "all"
        ? marketplace
        : item?.marketplace && item.marketplace !== "all"
          ? item.marketplace
          : selectedMarketplace;

    const endpoint =
      resolvedMarketplace === "africa"
        ? "/api/admin/africa-products"
        : resolvedMarketplace === "local-b2b" || resolvedMarketplace === "local-b2c"
          ? "/api/admin/local-products"
          : "/api/admin/products";

    try {
      const res = await fetch(endpoint, {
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
  const handleDelete = async (id: string | number, marketplace?: string) => {
    if (!confirm("Are you sure you want to delete this product listing?")) return;

    const previousProducts = [...products];
    setProducts((prev) => prev.filter((p) => String(p.id) !== String(id)));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });

    const item = previousProducts.find((p) => String(p.id) === String(id));
    const resolvedMarketplace =
      marketplace && marketplace !== "all"
        ? marketplace
        : item?.marketplace && item.marketplace !== "all"
          ? item.marketplace
          : selectedMarketplace;

    try {
      const endpoint =
        resolvedMarketplace === "africa"
          ? `/api/admin/africa-products?id=${id}`
          : resolvedMarketplace === "local-b2b" || resolvedMarketplace === "local-b2c"
            ? `/api/admin/local-products?id=${id}`
            : `/api/admin/products?id=${id}`;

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
          const marketplace = item?.marketplace || selectedMarketplace;
          const endpoint =
            marketplace === "africa"
              ? "/api/admin/africa-products"
              : marketplace === "local-b2b" || marketplace === "local-b2c"
                ? "/api/admin/local-products"
                : "/api/admin/products";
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
          const marketplace = item?.marketplace || selectedMarketplace;
          const endpoint =
            marketplace === "africa"
              ? `/api/admin/africa-products?id=${id}`
              : marketplace === "local-b2b" || marketplace === "local-b2c"
                ? `/api/admin/local-products?id=${id}`
                : `/api/admin/products?id=${id}`;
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
            category: AFRICA_CATEGORIES.includes(formData.categoryId) ? formData.categoryId : "Other",
            // Validated server-side against the 54 African countries; never defaulted.
            country: formData.destination,
            // Linking a supplier company routes inquiries to its inbox; the
            // free-text label is only used when no company is linked.
            companyId: formData.companyId || null,
            seller: formData.sellerCompany || formData.postedBy || "",
            contact: formData.contact || "",
            price: formData.price,
            moq: formData.quantity,
            image: formData.image || "",
            status: formData.status === "Approved" ? "APPROVED" : formData.status === "Pending" ? "PENDING" : "REJECTED",
            ...africaAdminDetailsToPayload(africaDetails),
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
        setAfricaDetails(EMPTY_AFRICA_ADMIN_DETAILS);
        setFormData(
          isAfricaTrack
            ? {
              companyId: "",
              productName: "",
              description: "",
              quality: "",
              transaction: "Seller",
              categoryId: "Agriculture",
              price: "",
              quantity: "",
              destination: "",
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
    <div className="min-h-screen overflow-x-hidden bg-[#f8fafc] p-3 sm:p-4 lg:p-5 text-slate-800 transition-colors duration-200 dark:bg-[#0b1020] dark:text-slate-100 space-y-3">
      {/* Top Title & Header Actions (Streamlined & Compact) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Products & Moderation
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Review, sort and manage listings across Global Export, Ethiopian wholesale, Africa and retail.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            onClick={() => {
              fetchProducts();
              fetchCounts();
            }}
            variant="outline"
            size="sm"
            className="border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg h-8.5 px-3 shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin text-emerald-600" : ""}`} /> Refresh
          </Button>

          <Button
            onClick={() => {
              setEditingProduct(null);
              setIsEditModalOpen(false);
              setIsAddModalOpen(true);
            }}
            size="sm"
            className="bg-[#059669] hover:bg-[#047857] text-white font-semibold text-xs rounded-lg shadow-xs h-8.5 px-3.5 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            {selectedMarketplace === "local-b2b"
              ? "Add Local B2B"
              : selectedMarketplace === "local-b2c"
                ? "Add Local Retail"
                : selectedMarketplace === "africa"
                  ? "Add Africa Product"
                  : "Add B2B Export Product"}
          </Button>
        </div>
      </div>

      {/* KPI Metric Summary Cards (Compact & Interactive) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {/* Total Products */}
        <div
          onClick={() => setStatusFilter("ALL")}
          className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between shadow-2xs ${statusFilter === "ALL"
              ? "bg-slate-50 dark:bg-slate-800/80 border-slate-400 dark:border-slate-600 ring-1 ring-slate-300 dark:ring-slate-700"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          title="Show All Products"
        >
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">Total Products</p>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-tight mt-0.5">
              {stats ? stats.total : "—"}
            </h3>
          </div>
          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-800/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Package className="w-4 h-4" />
          </div>
        </div>

        {/* Active / Approved */}
        <div
          onClick={() => setStatusFilter("Approved")}
          className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between shadow-2xs ${statusFilter === "Approved"
              ? "bg-emerald-50/60 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600 ring-1 ring-emerald-300 dark:ring-emerald-700"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-800"
            }`}
          title="Filter Approved Products"
        >
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 truncate">Active / Approved</p>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-tight mt-0.5">
              {stats ? stats.approved : "—"}
            </h3>
          </div>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-800/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        {/* Pending Moderation */}
        <div
          onClick={() => setStatusFilter("Pending")}
          className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between shadow-2xs ${statusFilter === "Pending"
              ? "bg-amber-50/60 dark:bg-amber-950/40 border-amber-400 dark:border-amber-600 ring-1 ring-amber-300 dark:ring-amber-700"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-800"
            }`}
          title="Filter Pending Moderation"
        >
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 truncate">Pending Review</p>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-tight mt-0.5">
              {stats ? stats.pending : "—"}
            </h3>
          </div>
          <div className="relative w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-100 dark:border-amber-800/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
            {stats && stats.pending > 0 ? (
              <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
              </span>
            ) : null}
          </div>
        </div>

        {/* Rejected */}
        <div
          onClick={() => setStatusFilter("Rejected")}
          className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between shadow-2xs ${statusFilter === "Rejected"
              ? "bg-red-50/60 dark:bg-red-950/40 border-red-400 dark:border-red-600 ring-1 ring-red-300 dark:ring-red-700"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-red-300 dark:hover:border-red-800"
            }`}
          title="Filter Rejected Products"
        >
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-semibold text-red-600 dark:text-red-400 truncate">Rejected</p>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-tight mt-0.5">
              {stats ? stats.rejected : "—"}
            </h3>
          </div>
          <div className="w-8 h-8 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-100 dark:border-red-800/40 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
            <XCircle className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Filter Toolbar & Marketplace Switcher (Compact & Optimized) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-2.5 sm:p-3 space-y-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Marketplace Track Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none max-w-full">
            {[
              { id: "all", label: "All Markets", icon: <Globe2 className="w-3.5 h-3.5" /> },
              { id: "b2b", label: "Global Export", icon: <Globe2 className="w-3.5 h-3.5" /> },
              { id: "local-b2b", label: "Ethio Wholesale", badge: "ET" },
              { id: "africa", label: "Africa Export", icon: <Compass className="w-3.5 h-3.5" /> },
              { id: "local-b2c", label: "Retail B2C", icon: <Store className="w-3.5 h-3.5" /> },
            ].map((m) => {
              const marketPending = counts?.[m.id as MarketplaceKey]?.pending ?? 0;

              return (
                <button
                  key={m.id}
                  onClick={() => {
                    setSelectedMarketplace(m.id);
                    setSelectedCategory("ALL");
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${selectedMarketplace === m.id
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
                  {marketPending > 0 ? (
                    <span
                      title={`${marketPending} awaiting approval`}
                      className="inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold tabular-nums text-white"
                    >
                      {marketPending > 99 ? "99+" : marketPending}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200/80 dark:border-slate-800 text-xs font-medium shrink-0">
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
                  className={`px-2.5 py-1 rounded-md transition text-[11px] font-semibold cursor-pointer flex items-center gap-1 ${statusFilter === status
                      ? "bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-2xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                >
                  {status}
                  {count !== null && (
                    <span
                      className={`inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-1 text-[9px] font-bold tabular-nums ${isPendingAlert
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
        <div className="flex flex-col sm:flex-row items-center gap-2">
          <div className="relative flex-1 w-full">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search product, supplier phone, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8.5 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-lg h-8.5 font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500 shadow-2xs"
            />
          </div>

          <label className="w-full sm:w-52 shrink-0 flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden />
            <span className="sr-only">Sort listings</span>
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as AdminProductSortKey)}
              className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-lg h-8.5 px-2.5 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer shadow-2xs"
            >
              {ADMIN_PRODUCT_SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <div className="w-full sm:w-56 shrink-0">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-lg h-8.5 px-2.5 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer shadow-2xs"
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
              ) : selectedMarketplace === "local-b2c" ? (
                <>
                  <option value="ALL">All Retail B2C Categories</option>
                  {RETAIL_B2C_CATEGORIES.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </>
              ) : selectedMarketplace === "local-b2b" ? (
                <>
                  <option value="ALL">All Local Wholesale Categories</option>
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

      {/* Review queue: listings waiting for approval */}
      {stats && stats.pending > 0 && statusFilter !== "Pending" && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
          <span className="flex items-center gap-1.5 font-semibold">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            {stats.pending} {stats.pending === 1 ? "listing is" : "listings are"} waiting for review
          </span>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setStatusFilter("Pending");
              setSortKey("oldest");
            }}
            className="h-7 rounded-lg bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Review now, oldest first
          </Button>
        </div>
      )}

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

      {/* Main Data Table (Compact & Screen-Responsive) */}
      <div className="max-w-full overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <Table className="w-full text-xs">
          <TableHeader className="bg-slate-50/90 dark:bg-slate-950/90 border-b border-slate-200/80 dark:border-slate-800">
            <TableRow className="border-slate-200/80 dark:border-slate-800 hover:bg-transparent">
              <TableHead className="w-8 py-2 px-1.5 text-center">
                <input
                  type="checkbox"
                  checked={selectedIds.size > 0 && selectedIds.size === filteredProducts.length}
                  onChange={toggleSelectAll}
                  className="h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
              </TableHead>
              <TableHead className="py-2 px-2 text-[11px] font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap" aria-sort={sortKey === "name" ? "ascending" : "none"}>
                <button type="button" className="inline-flex items-center gap-1 cursor-pointer hover:text-slate-900 dark:hover:text-white" onClick={() => setSortKey("name")}>
                  Product & Specs <SortIcon direction={sortKey === "name" ? "asc" : null} />
                </button>
              </TableHead>
              <TableHead className="py-2 px-2 text-[11px] font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">Market Track</TableHead>
              <TableHead className="py-2 px-2 text-[11px] font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap hidden sm:table-cell" aria-sort={sortKey === "price-desc" ? "descending" : sortKey === "price-asc" ? "ascending" : "none"}>
                <button type="button" className="inline-flex items-center gap-1 cursor-pointer hover:text-slate-900 dark:hover:text-white" onClick={() => toggleSort("price-desc", "price-asc")}>
                  Price & Batch <SortIcon direction={sortKey === "price-desc" ? "desc" : sortKey === "price-asc" ? "asc" : null} />
                </button>
              </TableHead>
              <TableHead className="py-2 px-2 text-[11px] font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap hidden md:table-cell" aria-sort={sortKey === "newest" ? "descending" : sortKey === "oldest" ? "ascending" : "none"}>
                <button type="button" className="inline-flex items-center gap-1 cursor-pointer hover:text-slate-900 dark:hover:text-white" onClick={() => toggleSort("newest", "oldest")}>
                  Posted <SortIcon direction={sortKey === "newest" ? "desc" : sortKey === "oldest" ? "asc" : null} />
                </button>
              </TableHead>
              <TableHead className="py-2 px-2 text-[11px] font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap hidden md:table-cell">Posted By (Owner)</TableHead>
              <TableHead className="py-2 px-2 text-[11px] font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap hidden lg:table-cell">Supplier Contact</TableHead>
              <TableHead className="py-2 px-2 text-[11px] font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap text-center">
                <button type="button" className="inline-flex items-center gap-1 cursor-pointer hover:text-slate-900 dark:hover:text-white" onClick={() => setSortKey("review")} title="Pending first">
                  Status <SortIcon direction={sortKey === "review" ? "asc" : null} />
                </button>
              </TableHead>
              <TableHead className="py-2 px-2 text-right text-[11px] font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap pr-3">Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-slate-500">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-600 mx-auto mb-1.5" />
                  <p className="text-xs font-semibold">Loading products...</p>
                </TableCell>
              </TableRow>
            ) : sortedProducts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-slate-500">
                  <Package className="w-8 h-8 text-slate-400 mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-slate-500">No product listings match your search filters.</p>
                </TableCell>
              </TableRow>
            ) : (
              sortedProducts.map((p) => (
                <TableRow
                  key={p.id}
                  className={`border-b border-slate-150 dark:border-slate-800/80 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition ${selectedIds.has(p.id) ? "bg-emerald-50/50 dark:bg-emerald-950/20" : p.status === "Pending" ? "bg-amber-50/40 dark:bg-amber-950/10" : ""
                    } ${p.status === "Pending" ? "border-l-2 border-l-amber-400" : ""}`}
                >
                  {/* Select Checkbox */}
                  <TableCell className="text-center px-1.5 py-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(p.id)}
                      onChange={() => toggleSelectItem(p.id)}
                      className="h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                  </TableCell>

                  {/* Product & Specs */}
                  <TableCell className="whitespace-normal py-2 px-2 max-w-[170px] lg:max-w-[210px]">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="relative w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 overflow-hidden shrink-0 shadow-2xs">
                        {p.image ? (
                          <img src={p.image} alt={p.productName} className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-slate-400 dark:text-slate-700 m-auto" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="block truncate text-xs font-bold text-slate-900 dark:text-white leading-tight" title={p.productName}>
                          {p.productName}
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400 truncate leading-tight">
                          {p.moq ? (p.moq.toLowerCase().startsWith("moq:") ? p.moq : `MOQ: ${p.moq}`) : p.quality || "Standard"}
                        </div>

                        {/* Stars & Subscription Badge */}
                        {(() => {
                          const starsCount = getSubscriptionStars(p);
                          return (
                            <div className="mt-0.5 flex items-center gap-1" title={starsCount > 0 ? `Subscribed Poster: Package Level ${starsCount}` : "Unsubscribed / Free Account"}>
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((starIdx) => (
                                  <Star
                                    key={starIdx}
                                    className={`w-2.5 h-2.5 ${starIdx <= starsCount
                                        ? "fill-amber-400 text-amber-400"
                                        : "text-slate-200 dark:text-slate-800 fill-slate-100 dark:fill-slate-900/50"
                                      }`}
                                  />
                                ))}
                              </div>
                              <span className={`text-[9px] font-bold px-1 py-0 rounded ${starsCount > 0
                                  ? "bg-amber-50 text-amber-800 border border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60"
                                  : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                                }`}>
                                {starsCount > 0 ? `Pkg ${starsCount}` : "Unsub"}
                              </span>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </TableCell>

                  {/* Market Track */}
                  <TableCell className="py-2 px-2 whitespace-nowrap">
                    {p.marketplace === "b2b" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 text-[10.5px] font-semibold">
                        <Globe2 className="w-3 h-3 text-blue-500" /> Global Export
                      </span>
                    ) : p.marketplace === "local-b2b" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 text-[10.5px] font-semibold">
                        <Store className="w-3 h-3 text-emerald-500" /> Ethio Wholesale
                      </span>
                    ) : p.marketplace === "africa" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50 dark:bg-orange-950/70 border border-orange-200 dark:border-orange-800 text-orange-600 dark:text-orange-400 text-[10.5px] font-semibold">
                        <Compass className="w-3 h-3 text-orange-500" /> {p.flag ? `${p.flag} ` : ""}Africa
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/70 border border-purple-200 dark:border-purple-800 text-purple-600 dark:text-purple-400 text-[10.5px] font-semibold">
                        <Store className="w-3 h-3 text-purple-500" /> Retail B2C
                      </span>
                    )}
                  </TableCell>

                  {/* Price & Batch */}
                  <TableCell className="py-2 px-2 whitespace-nowrap hidden sm:table-cell">
                    <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 leading-tight">
                      {p.price ? (p.price.startsWith("ETB") || p.price.startsWith("$") ? p.price : `ETB ${p.price}`) : "Negotiable"}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                      {p.quantity || "As Requested"}
                    </div>
                  </TableCell>

                  {/* Posted */}
                  <TableCell className="py-2 px-2 whitespace-nowrap hidden md:table-cell">
                    {(() => {
                      const waited = p.status === "Pending" ? waitingDays(p.createdAt) : null;
                      return (
                        <>
                          <div
                            className="text-xs font-medium text-slate-700 dark:text-slate-300 leading-tight"
                            title={p.createdAt ? new Date(p.createdAt).toLocaleString() : undefined}
                          >
                            {postedLabel(p.createdAt) ?? "—"}
                          </div>
                          {waited !== null && (
                            <div className="mt-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-400 leading-tight">
                              Waiting {waited} days
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </TableCell>

                  {/* Posted By (Owner) */}
                  <TableCell className="py-2 px-2 whitespace-nowrap max-w-[130px] hidden md:table-cell">
                    <div className="flex items-center gap-1 text-xs font-bold text-slate-900 dark:text-slate-100">
                      <Store className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="truncate max-w-[115px]" title={p.postedBy || p.sellerCompany || p.seller || "Tradethiopia Business"}>
                        {p.postedBy || p.sellerCompany || p.seller || "Tradethiopia"}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[115px] mt-0.5" title={p.email || ""}>
                      {p.email || <span className="italic text-slate-400">No email</span>}
                    </div>
                  </TableCell>

                  {/* Supplier Contact */}
                  <TableCell className="py-2 px-2 whitespace-nowrap max-w-[130px] hidden lg:table-cell">
                    <div className="flex items-center gap-1 text-xs font-medium text-slate-800 dark:text-slate-200">
                      <Phone className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="truncate max-w-[115px]" title={p.contact || ""}>
                        {p.contact || <span className="italic text-slate-400">No phone</span>}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[115px] mt-0.5" title={p.email || ""}>
                      {p.email || <span className="italic text-slate-400">No email</span>}
                    </div>
                  </TableCell>

                  {/* Status & Highlights Icons */}
                  <TableCell className="py-2 px-2 whitespace-nowrap">
                    <div className="flex items-center justify-center gap-1">
                      {p.status === "Approved" ? (
                        <span
                          title="Status: Approved"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 shadow-2xs transition hover:scale-105"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        </span>
                      ) : p.status === "Pending" ? (
                        <span
                          title="Status: Pending"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-600 dark:text-amber-400 shadow-2xs transition hover:scale-105"
                        >
                          <Clock className="w-3.5 h-3.5 text-amber-500" />
                        </span>
                      ) : (
                        <span
                          title="Status: Rejected"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 shadow-2xs transition hover:scale-105"
                        >
                          <XCircle className="w-3.5 h-3.5 text-red-500" />
                        </span>
                      )}

                      {p.isLatest && (
                        <span
                          title="Latest Pick (Featured on Homepage)"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-300 shadow-2xs transition hover:scale-105"
                        >
                          <Clock className="w-3.5 h-3.5 text-blue-500" />
                        </span>
                      )}

                      {p.isFeatured && (
                        <span
                          title="Featured in B2B Showcase"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-600 dark:text-amber-300 shadow-2xs transition hover:scale-105"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        </span>
                      )}
                    </div>
                  </TableCell>

                  {/* Moderation Actions */}
                  <TableCell className="py-2 px-2 whitespace-nowrap text-right pr-3">
                    <div className="flex items-center justify-end gap-1">
                      {/* Quick review for pending listings */}
                      {p.status === "Pending" && (
                        <>
                          <Button
                            type="button"
                            onClick={() => handleUpdateStatus(p.id, "Approved", p.marketplace)}
                            disabled={updatingId === p.id}
                            size="sm"
                            className="h-7 gap-1 rounded-lg bg-emerald-600 px-2 text-[11px] font-semibold text-white hover:bg-emerald-700"
                            aria-label={`Approve ${p.productName}`}
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden /> Approve
                          </Button>
                          <Button
                            type="button"
                            onClick={() => handleUpdateStatus(p.id, "Rejected", p.marketplace)}
                            disabled={updatingId === p.id}
                            size="sm"
                            variant="outline"
                            className="h-7 w-7 rounded-lg border-red-200 bg-white p-0 text-red-600 hover:bg-red-50 dark:border-red-900 dark:bg-slate-800"
                            title="Reject"
                            aria-label={`Reject ${p.productName}`}
                          >
                            <Ban className="h-3.5 w-3.5" aria-hidden />
                          </Button>
                        </>
                      )}

                      {/* View Details Button */}
                      <Button
                        onClick={() => setViewingProduct(p)}
                        size="sm"
                        variant="outline"
                        className="h-7 w-7 p-0 rounded-lg border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-300 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        title="View Details"
                      >
                        <Eye className="h-3.5 w-3.5 text-blue-500" />
                      </Button>

                      {/* Edit Product & Assignment */}
                      <Button
                        onClick={() => openProductEditor(p)}
                        size="sm"
                        variant="outline"
                        className="h-7 w-7 p-0 rounded-lg border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-300 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        title="Edit Product & Company"
                      >
                        <Edit className="h-3.5 w-3.5 text-slate-700 dark:text-slate-300" />
                      </Button>

                      {/* More Actions Dropdown Menu */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 w-7 p-0 rounded-lg border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            title="More Actions"
                          >
                            <MoreHorizontal className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-38 rounded-xl p-1 shadow-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          {p.status !== "Approved" && (
                            <DropdownMenuItem
                              onClick={() => handleUpdateStatus(p.id, "Approved", p.marketplace)}
                              disabled={updatingId === p.id}
                              className="cursor-pointer text-emerald-600 focus:text-emerald-700 focus:bg-emerald-50 dark:focus:bg-emerald-950/50 font-medium text-xs py-2 rounded-lg"
                            >
                              <CheckCircle2 className="mr-2 h-4 w-4 text-emerald-600" />
                              Approve
                            </DropdownMenuItem>
                          )}
                          {p.status !== "Rejected" && (
                            <DropdownMenuItem
                              onClick={() => handleUpdateStatus(p.id, "Rejected", p.marketplace)}
                              disabled={updatingId === p.id}
                              className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50 dark:focus:bg-red-950/50 font-medium text-xs py-2 rounded-lg"
                            >
                              <XCircle className="mr-2 h-4 w-4 text-red-500" />
                              Reject
                            </DropdownMenuItem>
                          )}
                          {(!p.marketplace || p.marketplace === "b2b") && (
                            <DropdownMenuItem
                              onClick={() => handleToggleFeatured(p.id, Boolean(p.isFeatured))}
                              disabled={updatingId === p.id}
                              className="cursor-pointer font-medium text-xs py-2 text-amber-700 focus:text-amber-800 focus:bg-amber-50 dark:focus:bg-amber-950/50 rounded-lg"
                            >
                              <Sparkles className="mr-2 h-4 w-4 text-amber-500" />
                              {p.isFeatured ? "Unfeature" : "Feature"}
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => handleToggleLatest(p.id, Boolean(p.isLatest), p.marketplace)}
                            disabled={updatingId === p.id}
                            className="cursor-pointer font-medium text-xs py-2 text-blue-700 focus:text-blue-800 focus:bg-blue-50 dark:focus:bg-blue-950/50 rounded-lg"
                          >
                            <Clock className="mr-2 h-4 w-4 text-blue-500" />
                            {p.isLatest ? "Unmark Latest" : "Latest"}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="my-1 border-slate-100 dark:border-slate-800" />
                          <DropdownMenuItem
                            onClick={() => handleDelete(p.id, p.marketplace)}
                            className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50 dark:focus:bg-red-950/50 font-medium text-xs py-2 rounded-lg"
                          >
                            <Trash2 className="mr-2 h-4 w-4 text-red-500" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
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
            <span className="font-semibold text-slate-800 dark:text-slate-200">{sortedProducts.length}</span>
            {matchingTotal !== null ? <> of <span className="font-semibold text-slate-800 dark:text-slate-200">{matchingTotal}</span></> : null}{" "}
            listings · {sortLabel}
            {hasMoreToLoad ? <span className="block text-[11px] text-slate-400 sm:inline"> · Sorting covers the loaded listings; load more to include the rest.</span> : null}
          </div>

          {hasMoreToLoad && (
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
                    handleToggleLatest(viewingProduct.id, Boolean(viewingProduct.isLatest), viewingProduct.marketplace);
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

                {(!viewingProduct.marketplace || viewingProduct.marketplace === "b2b") && (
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
                )}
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
              {(
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
                  <label className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-200">
                    {selectedMarketplace === "africa" ? "Supplier company (Africa Trade)" : "Posted by company"}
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
                        selectedMarketplace === "b2b" || selectedMarketplace === "all" || selectedMarketplace === "africa"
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
                    {selectedMarketplace === "africa"
                      ? "Inquiries go to the linked supplier's leads inbox. Leave unassigned to send them to the TradeEthiopia trade desk; the listing is then labelled accordingly."
                      : "This changes the public product owner. The original creator remains preserved for audit history."}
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
                            : selectedMarketplace === "local-b2c"
                              ? RETAIL_B2C_CATEGORIES.map((name) => (
                                <option key={name} value={name}>{name}</option>
                              ))
                            : selectedMarketplace === "local-b2b"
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
                              required
                              value={formData.destination}
                              onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                              className="w-full pl-9 bg-[#f8fafc] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 text-xs font-medium rounded-xl h-11 px-3 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                            >
                              <option value="" disabled>Select a country…</option>
                              {AFRICA_COUNTRIES.map((c) => (
                                <option key={c.code} value={c.name}>{c.flag} {c.name}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Indicative Price */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Price as written (leave empty for “Price on request”)</label>
                          <div className="relative">
                            <DollarSign className="w-4 h-4 text-[#059669] absolute left-3 top-1/2 -translate-y-1/2" />
                            <Input
                              placeholder="e.g. 2.45 USD / kg"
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
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Listed by {formData.companyId ? "(optional — company linked above)" : <span className="text-red-500">*</span>}
                          </label>
                          <div className="relative">
                            <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <Input
                              required={!formData.companyId}
                              placeholder="Name of the business that supplied this listing"
                              value={formData.sellerCompany || formData.postedBy}
                              onChange={(e) => setFormData({ ...formData, sellerCompany: e.target.value, postedBy: e.target.value })}
                              className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                            />
                          </div>
                        </div>

                        {/* Supplier Phone / WhatsApp */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Reference contact (admin only, never shown publicly)</label>
                          <div className="relative">
                            <Phone className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                            <Input
                              placeholder="e.g. +254 700 000000"
                              value={formData.contact}
                              onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                              className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {/* (No email field: Africa catalogue rows have no email column.
                            A linked supplier company's own contact details are used.) */}

                        {/* MOQ / Batch Size */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">MOQ / Batch Size</label>
                          <div className="relative">
                            <Package className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                            <Input
                              placeholder="e.g. 500 kg"
                              value={formData.quantity}
                              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                              className="pl-9 bg-[#f8fafc] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl h-11 font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500"
                            />
                          </div>
                        </div>
                      </div>

                      <AfricaAdminDetailsFields value={africaDetails} onChange={setAfricaDetails} />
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
