"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArchiveRestore,
  Archive,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  MoreVertical,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  LockKeyhole,
  ArrowRight,
  CalendarClock,
  Clock,
  EyeOff,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/hooks/use-toast";
import { notifySellerPackagesChanged } from "@/lib/seller-packages-events";
import type { Marketplace } from "@/lib/new-pkgcontroller/policy";
import { usePathname } from "next/navigation";
import { MARKETPLACE_TAB } from "@/lib/seller-package-display";
import { packagesHrefFrom } from "@/lib/seller-return-to";
import { formatMarketplaceLabel } from "@/lib/seller-package-cart";
import { pickRenewablePackage, type RenewablePackage, type SubscriptionRow } from "@/lib/seller-package-renewal";
import {
  B2B_CATEGORIES,
  CURRENCIES,
  LOCAL_CATEGORIES,
  LOCAL_CONDITIONS,
  LOCAL_UNITS,
  PAYMENT_TERMS,
  QUALITY_GRADES,
  type ListingStatus,
} from "@/lib/listing-options";

type ListingKind = "b2b" | "local";

interface ListingsPanelProps {
  companyId: string;
  kind: ListingKind;
  /**
   * Posts of one marketplace and its own post allowance. B2B defaults to
   * International B2B; local defaults to Local B2B (LOCAL_SHOP = retail ads).
   */
  marketplace?: Marketplace;
}

/** Union of the B2B and Local product shapes — only `kind` decides which half applies. */
interface Listing {
  id: string;
  status: ListingStatus;
  createdAt: string;
  image: string | null;
  contact: string;
  email: string | null;
  description: string | null;
  price: string | null;
  currency?: string;
  // B2B
  productName?: string;
  quality?: string | null;
  categoryId?: number | null;
  quantity?: string | null;
  paymentTerm?: string | null;
  destination?: string | null;
  location?: string | null;
  // Local
  title?: string;
  category?: string;
  condition?: string | null;
  moq?: string | null;
  unit?: string | null;
  city?: string;
  region?: string | null;
  district?: string | null;
  subtitle?: string | null;
  brand?: string | null;
}

interface Quota {
  used: number;
  max: number | null;
  packageName: string | null;
  hasActiveSubscription: boolean;
  entitlements?: {
    featuredListings: boolean;
    verifiedBadgeEligible: boolean;
    leadAccess: boolean;
    analyticsAccess: boolean;
    prioritySupport: boolean;
    marketplaceVisibility: boolean;
    sellerCanPostProducts: boolean;
    sellerCanMessage: boolean;
    sellerCanViewProfiles: boolean;
    sellerCanReceiveInquiries: boolean;
    sellerCanRespondDemands: boolean;
    companyProfileVisibility: boolean;
    maxTeamMembers: number;
  } | null;
  /** Free trial on this marketplace (lib/seller-trial.ts); null without one. */
  trial?: { status: "ACTIVE" | "ENDED"; endsAt: string } | null;
}

const STATUS_META: Record<ListingStatus, { label: string; className: string; hint: string }> = {
  DRAFT: {
    label: "Draft",
    className: "bg-zinc-500/10 text-zinc-600 border-zinc-500/30",
    hint: "Not submitted yet.",
  },
  PENDING: {
    label: "In review",
    className: "bg-amber-500/10 text-amber-600 border-amber-500/30",
    hint: "Our team is reviewing this. It isn't visible to buyers yet.",
  },
  APPROVED: {
    label: "Live",
    className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30",
    hint: "Visible to buyers on the marketplace.",
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-rose-500/10 text-rose-600 border-rose-500/30",
    hint: "Not approved. Edit the details and it will be reviewed again.",
  },
  ARCHIVED: {
    label: "Archived",
    className: "bg-slate-500/10 text-slate-500 border-slate-500/30",
    hint: "Taken off the marketplace. Restore it any time.",
  },
};

const FILTER_ORDER: ListingStatus[] = ["APPROVED", "PENDING", "REJECTED", "ARCHIVED", "DRAFT"];

const emptyForm = {
  name: "",
  description: "",
  price: "",
  currency: "USD",
  image: "",
  contact: "",
  email: "",
  // B2B
  quality: "Standard",
  categoryId: 1,
  quantity: "",
  paymentTerm: PAYMENT_TERMS[0] as string,
  destination: "",
  location: "",
  // Local
  category: LOCAL_CATEGORIES[0] as string,
  condition: LOCAL_CONDITIONS[0] as string,
  moq: "",
  unit: LOCAL_UNITS[0] as string,
  city: "",
  region: "",
  district: "",
  subtitle: "",
  brand: "",
};

type ListingForm = typeof emptyForm;

export function ListingsPanel({ companyId, kind, marketplace }: ListingsPanelProps) {
  const isB2b = kind === "b2b";
  const apiBase = isB2b ? "/api/company/b2b-products" : "/api/company/local-products";
  const dashboardBase = "/mydashboard/seller";
  const dashboardTab = isB2b ? "international" : "local";
  // Packages remembers this page, so after paying the seller comes straight back here.
  const pathname = usePathname();
  const here = pathname.includes("/post-product")
    ? `${dashboardBase}/post-product?companyId=${companyId}${marketplace ? `&tab=${MARKETPLACE_TAB[marketplace]}` : ""}`
    : `${dashboardBase}/listings?companyId=${companyId}${marketplace ? `&marketplace=${marketplace}` : ""}`;
  const packagesHref = packagesHrefFrom(companyId, here, { tab: dashboardTab, marketplace });

  const [listings, setListings] = useState<Listing[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [quota, setQuota] = useState<Quota | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [loading, setLoading] = useState(true);
  const [upgradePromptOpen, setUpgradePromptOpen] = useState(false);
  /** The seller's last package on this marketplace, for one-tap renewal. */
  const [renewable, setRenewable] = useState<RenewablePackage | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ListingStatus | "ALL">("ALL");

  const [editing, setEditing] = useState<Listing | null>(null);
  const [form, setForm] = useState<ListingForm>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const editingId = editing?.id;

  /* The editor opens above the list; bring it into view (desktop) — on phones it is full-screen. */
  useEffect(() => {
    if (editingId) editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [editingId]);

  const setField = <K extends keyof ListingForm>(key: K, value: ListingForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  /* ── Debounce the search box so typing doesn't hammer the API ── */
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  /* Filters reset paging at the call site so we never fetch a stale page first. */
  const applyStatusFilter = (status: ListingStatus | "ALL") => {
    setStatusFilter(status);
    setPage(1);
  };

  const fetchListings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ companyId, page: String(page) });
      if (query) params.set("q", query);
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (marketplace) params.set("marketplace", marketplace);

      const res = await fetch(`${apiBase}?${params}`);
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Couldn't load listings",
          description: data.error ?? "Please try again.",
          variant: "destructive",
        });
        return;
      }
      setListings(data.products ?? []);
      setCounts(data.counts ?? {});
      setQuota(data.quota ?? null);
      setTotal(data.total ?? 0);
      setPageSize(data.pageSize ?? 12);
    } catch {
      toast({
        title: "Couldn't load listings",
        description: "Check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [apiBase, companyId, marketplace, page, query, statusFilter]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  /* ── Editing ── */

  const openEditForm = (listing: Listing) => {
    setEditing(listing);
    setForm({
      ...emptyForm,
      name: (isB2b ? listing.productName : listing.title) ?? "",
      description: listing.description ?? "",
      price: listing.price ?? "",
      currency: listing.currency || (isB2b ? "USD" : "ETB"),
      image: listing.image ?? "",
      contact: listing.contact ?? "",
      email: listing.email ?? "",
      quality: listing.quality || "Standard",
      categoryId: listing.categoryId ?? 1,
      quantity: listing.quantity ?? "",
      paymentTerm: listing.paymentTerm || PAYMENT_TERMS[0],
      destination: listing.destination ?? "",
      location: listing.location ?? "",
      category: listing.category || LOCAL_CATEGORIES[0],
      condition: listing.condition || LOCAL_CONDITIONS[0],
      moq: listing.moq ?? "",
      unit: listing.unit || LOCAL_UNITS[0],
      city: listing.city ?? "",
      region: listing.region ?? "",
      district: listing.district ?? "",
      subtitle: listing.subtitle ?? "",
      brand: listing.brand ?? "",
    });
  };

  const closeForm = () => {
    setEditing(null);
    setForm(emptyForm);
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.url) {
        setField("image", data.url);
        toast({ title: "Image uploaded", description: data.isFallback ? "Used placeholder image" : "Ready to save" });
      } else {
        toast({ title: "Upload failed", description: "Please try again.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Upload failed", description: "Please try again.", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSubmitting(true);
    try {
      const body = isB2b
        ? {
            id: editing.id,
            companyId,
            productName: form.name,
            description: form.description || null,
            quality: form.quality,
            categoryId: form.categoryId,
            price: form.price,
            currency: form.currency,
            quantity: form.quantity,
            paymentTerm: form.paymentTerm,
            destination: form.destination,
            location: form.location,
            contact: form.contact,
            email: form.email || null,
            image: form.image || null,
          }
        : {
            id: editing.id,
            companyId,
            title: form.name,
            subtitle: form.subtitle || null,
            brand: form.brand || null,
            description: form.description || null,
            category: form.category,
            condition: form.condition,
            price: form.price,
            currency: form.currency,
            moq: form.moq || null,
            unit: form.unit || null,
            city: form.city,
            region: form.region || null,
            district: form.district || null,
            contact: form.contact,
            email: form.email || null,
            image: form.image || "",
          };

      const res = await fetch(apiBase, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Couldn't save changes",
          description: data.error ?? "Please try again.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Listing updated",
        description:
          data.product?.status === "APPROVED"
            ? "Your changes are live on the marketplace."
            : editing.status === "APPROVED"
              ? "Because it was live, it goes back for review before returning to the marketplace."
              : "Your changes were saved.",
      });
      closeForm();
      fetchListings();
    } catch {
      toast({ title: "Couldn't save changes", description: "Check your connection.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Archive / restore ── */

  const handleStatusAction = async (listing: Listing, action: "archive" | "restore") => {
    setBusyId(listing.id);
    try {
      const res = await fetch(apiBase, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: listing.id, companyId, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: action === "archive" ? "Couldn't archive listing" : "Couldn't restore listing",
          description: data.error ?? "Please try again.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: action === "archive" ? "Listing archived" : "Listing restored",
        description:
          action === "archive"
            ? "It's off the marketplace. Its post still counts toward your package's limit."
            : data.product?.status === "APPROVED"
              ? "It's live on the marketplace again."
              : "It's back in the review queue and will go live once approved.",
      });
      if (editing?.id === listing.id) closeForm();
      fetchListings();
      notifySellerPackagesChanged();
    } catch {
      toast({ title: "Something went wrong", description: "Check your connection.", variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  /* ── Delete (behind confirmation) ── */

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setBusyId(target.id);
    try {
      const res = await fetch(`${apiBase}?id=${target.id}&companyId=${companyId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({
          title: "Couldn't delete listing",
          description: data.error ?? "Please try again.",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Listing deleted", description: "It has been permanently removed." });
      if (editing?.id === target.id) closeForm();
      fetchListings();
      notifySellerPackagesChanged();
    } catch {
      toast({ title: "Couldn't delete listing", description: "Check your connection.", variant: "destructive" });
    } finally {
      setBusyId(null);
      setDeleteTarget(null);
    }
  };

  /* ── Derived ── */

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const quotaFull = quota?.max != null && quota.used >= quota.max;
  // During the free trial the seller may post, and the posts show, without a package.
  const trialActive = quota?.trial?.status === "ACTIVE";
  const postingLocked =
    quota !== null &&
    (!quota.hasActiveSubscription || (!trialActive && !quota.entitlements?.sellerCanPostProducts));
  const visibilityLocked =
    quota !== null &&
    (!quota.hasActiveSubscription || (!trialActive && !quota.entitlements?.marketplaceVisibility));
  const trialEndsOn = quota?.trial
    ? new Date(quota.trial.endsAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : null;
  const trialPostsLeft = quota?.max != null ? Math.max(0, quota.max - quota.used) : 0;
  const availableFilters = useMemo(
    () => FILTER_ORDER.filter((status) => (counts[status] ?? 0) > 0),
    [counts]
  );
  const isFiltered = query !== "" || statusFilter !== "ALL";

  /* ── Package status: renew the package the seller already had ── */
  const market = marketplace ?? (isB2b ? "INTERNATIONAL_B2B" : "LOCAL_B2B");
  const marketLabel = formatMarketplaceLabel(market);
  const postHref = `${dashboardBase}/post-product?tab=${MARKETPLACE_TAB[market] ?? dashboardTab}&companyId=${companyId}`;
  const needsPackage = quota !== null && !quota.hasActiveSubscription;
  useEffect(() => {
    if (!needsPackage) return;
    let cancelled = false;
    fetch(`/api/new-pkgcontroller/subscriptions?companyId=${encodeURIComponent(companyId)}&limit=50`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { subscriptions?: SubscriptionRow[] } | null) => {
        if (!cancelled) setRenewable(data?.subscriptions ? pickRenewablePackage(data.subscriptions, market) : null);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [needsPackage, companyId, market]);
  const renewHref =
    needsPackage && renewable?.status === "EXPIRED"
      ? packagesHrefFrom(companyId, here, { tab: dashboardTab, marketplace, renewPlanId: renewable.planId })
      : null;
  const savedCount = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const savedLine =
    savedCount > 0 ? `Your ${savedCount} ${savedCount === 1 ? "product is" : "products are"} saved but hidden from buyers.` : null;
  const packageNotice: PackageNoticeProps | null = !quota
    ? null
    : needsPackage
      ? renewable?.status === "PENDING"
        ? {
            tone: "sky",
            icon: Clock,
            title: "Payment pending",
            body: `${renewable.planName} starts as soon as your payment is confirmed.`,
            primary: { label: "Complete payment", href: packagesHref },
          }
        : renewHref && renewable
          ? {
              tone: "amber",
              icon: CalendarClock,
              title: `${renewable.planName} has expired`,
              body: savedLine ? `${savedLine} Renew to show them again.` : "Renew to post and show products again.",
              primary: { label: "Renew package", href: renewHref },
            }
          : quota.trial?.status === "ENDED"
            ? {
                tone: "amber",
                icon: CalendarClock,
                title: "Your free trial has ended",
                body: savedLine
                  ? `${savedLine} Choose a package to show them and keep posting.`
                  : `Choose a package to keep posting on ${marketLabel}.`,
                primary: { label: "Choose a package", href: packagesHref },
              }
            : {
                tone: "amber",
                icon: Package,
                title: "No active package",
                body: savedLine ? `${savedLine} Get a package to show them.` : "Get a package to start posting products.",
                primary: { label: "Choose a package", href: packagesHref },
              }
      : quotaFull
        ? {
            tone: "amber",
            icon: Package,
            title: trialActive ? `You've used your ${quota.max} free trial posts` : `All ${quota.max} posts used`,
            body: trialActive
              ? "Your trial posts stay live. Get a package to post more."
              : "Archived or deleted posts still count. Upgrade to post more.",
            primary: { label: "Get more posts", href: packagesHref },
          }
        : visibilityLocked && !loading
          ? {
              tone: "amber",
              icon: EyeOff,
              title: "Products hidden from buyers",
              body: "Your package doesn't include product visibility.",
              primary: { label: "Upgrade package", href: packagesHref },
            }
          : trialActive && !loading
            ? {
                tone: "emerald",
                icon: Sparkles,
                title: `Free trial · ${trialPostsLeft} of ${quota.max} free posts left`,
                body: `No payment needed until ${trialEndsOn}. Posts are reviewed before they go live.`,
                primary: { label: "Post a product", href: postHref },
                secondary: { label: "See packages", href: packagesHref },
              }
            : null;

  return (
    <div className="space-y-4">
      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-[#0f172a] dark:text-white">My Listings</h2>
          <p className="hidden text-xs text-[#64748b] dark:text-slate-400 sm:block">
            Manage the products you posted. While your package is active, posts and edits go live on its marketplace right away.
          </p>
        </div>
        {/* `disabled` does nothing on an anchor, so swap the element out entirely. */}
        {postingLocked ? (
          <Button
            size="sm"
            variant="outline"
            className="shrink-0 gap-1.5 self-start border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
            title="A package with product posting is required"
            onClick={() => setUpgradePromptOpen(true)}
          >
            <LockKeyhole className="h-4 w-4" />
            Post Product
          </Button>
        ) : quotaFull ? (
          <Button size="sm" disabled className="shrink-0 gap-1.5 self-start" title="No listing slots left">
            <Plus className="h-4 w-4" />
            Post Product
          </Button>
        ) : (
          <Button asChild size="sm" className="shrink-0 gap-1.5 self-start bg-emerald-600 text-white hover:bg-emerald-700">
            <Link href={`${dashboardBase}/post-product?tab=${dashboardTab}&companyId=${companyId}`}>
              <Plus className="h-4 w-4" />
              Post Product
            </Link>
          </Button>
        )}
      </div>

      {/* ── Package status: one card, one action ── */}
      {quota && quota.hasActiveSubscription && !quotaFull && quota.max != null && quota.max < 9999 && (
        <Card className="gap-0 p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-[#0f172a] dark:text-white">
              {quota.used} of {quota.max} posts used
              {quota.packageName ? (
                <span className="font-normal text-[#64748b] dark:text-slate-400"> · {quota.packageName}</span>
              ) : null}
            </p>
            <span className="text-[11px] font-medium text-[#64748b] dark:text-slate-400">
              {quota.max - quota.used} left
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Posts used"
            aria-valuemin={0}
            aria-valuemax={quota.max}
            aria-valuenow={quota.used}
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
          >
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${Math.min(100, (quota.used / quota.max) * 100)}%` }}
            />
          </div>
          {quota.entitlements && (
            <div className="mt-3 hidden flex-wrap gap-1.5 border-t pt-3 sm:flex">
              {[
                ["Show products", quota.entitlements.marketplaceVisibility],
                ["Post products", quota.entitlements.sellerCanPostProducts],
                ["Lead inbox", quota.entitlements.leadAccess],
                ["Message buyers", quota.entitlements.sellerCanMessage],
                ["View companies", quota.entitlements.sellerCanViewProfiles],
                ["Receive inquiries", quota.entitlements.sellerCanReceiveInquiries],
                ["Respond to demands", quota.entitlements.sellerCanRespondDemands],
                ["Show company profile", quota.entitlements.companyProfileVisibility],
              ].map(([label, enabled]) => (
                <Badge
                  key={String(label)}
                  variant="outline"
                  className={enabled ? "border-emerald-300 text-emerald-700" : "text-muted-foreground opacity-60"}
                >
                  {enabled ? "✓" : "×"} {String(label)}
                </Badge>
              ))}
              {quota.entitlements.prioritySupport && (
                <Badge variant="outline" className="border-sky-300 text-sky-700">
                  Priority support service
                </Badge>
              )}
            </div>
          )}
        </Card>
      )}
      {quota && quota.hasActiveSubscription && (quota.max == null || quota.max >= 9999) && (
        <p className="text-xs font-semibold text-[#0f172a] dark:text-white">
          {quota.used} active {quota.used === 1 ? "listing" : "listings"} ·{" "}
          <span className="text-emerald-600 dark:text-emerald-400">{quota.packageName ?? "Package"}: unlimited</span>
        </p>
      )}

      {packageNotice && <PackageNotice {...packageNotice} />}

      {/* ── Search + status filters ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search your listings…"
            className="pl-9"
            aria-label="Search listings"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {/* Phones: one swipeable row of chips instead of wrapping lines. */}
        <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          <FilterChip active={statusFilter === "ALL"} onClick={() => applyStatusFilter("ALL")}>
            All
          </FilterChip>
          {availableFilters.map((status) => (
            <FilterChip
              key={status}
              active={statusFilter === status}
              onClick={() => applyStatusFilter(status)}
            >
              {STATUS_META[status].label} ({counts[status]})
            </FilterChip>
          ))}
        </div>
      </div>

      {/* ── Edit form ── */}
      {/* Phones: a full-screen editor with a pinned Save bar, so it can't
          open off-screen above the list the seller scrolled through. */}
      {editing && (
        <Card
          ref={editorRef}
          role="region"
          aria-label="Edit listing"
          className="gap-0 p-5 max-sm:fixed max-sm:inset-0 max-sm:m-0 max-sm:z-[60] max-sm:overflow-y-auto max-sm:overscroll-contain max-sm:rounded-none max-sm:border-0 max-sm:p-0 max-sm:shadow-none"
        >
          <div className="mb-4 flex items-start justify-between gap-3 max-sm:sticky max-sm:top-0 max-sm:z-10 max-sm:mb-0 max-sm:items-center max-sm:border-b max-sm:bg-card max-sm:px-4 max-sm:pb-3 max-sm:pt-[max(0.75rem,env(safe-area-inset-top))]">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-[#94a3b8]">Edit Listing</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-[#0f172a] dark:text-white">
                {isB2b ? editing.productName : editing.title}
              </p>
            </div>
            <Button type="button" size="icon" variant="ghost" onClick={closeForm} aria-label="Close editor" className="shrink-0">
              <X className="h-4 w-4" />
            </Button>
          </div>

          {editing.status === "APPROVED" && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400 max-sm:mx-4 max-sm:mb-0 max-sm:mt-4">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>
                This listing is <strong>live</strong>. Your changes show on the marketplace as soon as you save.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 max-sm:px-4 max-sm:pt-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="listing-name">{isB2b ? "Product Name" : "Title"}</Label>
              <Input
                id="listing-name"
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                required
              />
            </div>

            {isB2b ? (
              <>
                <SelectField
                  id="listing-category"
                  label="Category"
                  value={String(form.categoryId)}
                  onChange={(v) => setField("categoryId", Number(v))}
                  options={B2B_CATEGORIES.map((c) => ({ value: String(c.id), label: c.name }))}
                />
                <SelectField
                  id="listing-quality"
                  label="Quality Grade"
                  value={form.quality}
                  onChange={(v) => setField("quality", v)}
                  options={QUALITY_GRADES.map((g) => ({ value: g, label: g }))}
                />
              </>
            ) : (
              <>
                <SelectField
                  id="listing-category"
                  label="Category"
                  value={form.category}
                  onChange={(v) => setField("category", v)}
                  options={LOCAL_CATEGORIES.map((c) => ({ value: c, label: c }))}
                />
                <SelectField
                  id="listing-condition"
                  label="Condition"
                  value={form.condition}
                  onChange={(v) => setField("condition", v)}
                  options={LOCAL_CONDITIONS.map((c) => ({ value: c, label: c }))}
                />
              </>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="listing-price">Price</Label>
              <Input
                id="listing-price"
                value={form.price}
                onChange={(e) => setField("price", e.target.value)}
                placeholder="e.g. Inquire Bulk Quote"
              />
            </div>
            <SelectField
              id="listing-currency"
              label="Currency"
              value={form.currency}
              onChange={(v) => setField("currency", v)}
              options={CURRENCIES.map((c) => ({ value: c, label: c }))}
            />

            {isB2b ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="listing-qty">Quantity</Label>
                  <Input
                    id="listing-qty"
                    value={form.quantity}
                    onChange={(e) => setField("quantity", e.target.value)}
                    placeholder="1 container"
                  />
                </div>
                <SelectField
                  id="listing-payment"
                  label="Payment Term"
                  value={form.paymentTerm}
                  onChange={(v) => setField("paymentTerm", v)}
                  options={PAYMENT_TERMS.map((t) => ({ value: t, label: t }))}
                />
                <div className="space-y-1.5">
                  <Label htmlFor="listing-destination">Destination</Label>
                  <Input
                    id="listing-destination"
                    value={form.destination}
                    onChange={(e) => setField("destination", e.target.value)}
                    placeholder="Djibouti Port"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="listing-location">Origin / Location</Label>
                  <Input
                    id="listing-location"
                    value={form.location}
                    onChange={(e) => setField("location", e.target.value)}
                    placeholder="Addis Ababa, Ethiopia"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="listing-moq">MOQ</Label>
                  <Input
                    id="listing-moq"
                    value={form.moq}
                    onChange={(e) => setField("moq", e.target.value)}
                    placeholder="10 quintals"
                  />
                </div>
                <SelectField
                  id="listing-unit"
                  label="Unit"
                  value={form.unit}
                  onChange={(v) => setField("unit", v)}
                  options={LOCAL_UNITS.map((u) => ({ value: u, label: u }))}
                />
                <div className="space-y-1.5">
                  <Label htmlFor="listing-city">City</Label>
                  <Input
                    id="listing-city"
                    value={form.city}
                    onChange={(e) => setField("city", e.target.value)}
                    placeholder="Addis Ababa"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="listing-district">District</Label>
                  <Input
                    id="listing-district"
                    value={form.district}
                    onChange={(e) => setField("district", e.target.value)}
                    placeholder="Bole"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="listing-brand">Brand</Label>
                  <Input
                    id="listing-brand"
                    value={form.brand}
                    onChange={(e) => setField("brand", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="listing-subtitle">Subtitle</Label>
                  <Input
                    id="listing-subtitle"
                    value={form.subtitle}
                    onChange={(e) => setField("subtitle", e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="listing-contact">Contact Phone</Label>
              <Input
                id="listing-contact"
                value={form.contact}
                onChange={(e) => setField("contact", e.target.value)}
                required
                placeholder="+2519xxxxxxxx"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="listing-email">Contact Email</Label>
              <Input
                id="listing-email"
                type="email"
                value={form.email}
                onChange={(e) => setField("email", e.target.value)}
                placeholder="sales@yourcompany.com"
              />
            </div>

            {/* Image: upload, matching the Post Product wizard */}
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Product Image</Label>
              <div className="flex items-center gap-3">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-800">
                  {form.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.image} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <ImagePlus className="h-5 w-5 text-slate-400" />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageUpload(file);
                      e.target.value = "";
                    }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="gap-1.5"
                  >
                    {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                    {form.image ? "Replace" : "Upload"}
                  </Button>
                  {form.image && (
                    <Button type="button" size="sm" variant="ghost" onClick={() => setField("image", "")}>
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="listing-description">Description</Label>
              <textarea
                id="listing-description"
                value={form.description}
                onChange={(e) => setField("description", e.target.value)}
                rows={3}
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                placeholder="Specs, quality grade, packaging, terms…"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:col-span-2 max-sm:sticky max-sm:bottom-0 max-sm:-mx-4 max-sm:flex-row-reverse max-sm:flex-nowrap max-sm:border-t max-sm:bg-card max-sm:px-4 max-sm:pt-3 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <Button type="submit" disabled={submitting || uploading} className="gap-2 bg-emerald-600 text-white hover:bg-emerald-700 max-sm:h-11 max-sm:flex-1">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
              <Button type="button" variant="ghost" onClick={closeForm} className="max-sm:h-11">
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* ── List ── */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        </div>
      ) : listings.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 px-4 py-10 text-center sm:p-12">
          <span className="mb-1 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/5">
            <Package className="h-7 w-7" aria-hidden />
          </span>
          {isFiltered ? (
            <>
              <p className="text-sm text-[#64748b] dark:text-slate-400">No listings match your filters.</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSearchInput("");
                  setStatusFilter("ALL");
                }}
              >
                Clear filters
              </Button>
            </>
          ) : (
            <>
              <p className="text-base font-bold text-[#0f172a] dark:text-white">Start selling on {marketLabel}</p>
              <p className="max-w-sm text-sm text-[#64748b] dark:text-slate-400">
                {trialActive
                  ? `You have ${trialPostsLeft} free ${trialPostsLeft === 1 ? "post" : "posts"}, no payment needed.`
                  : postingLocked
                    ? "Choose a package to post your products here."
                    : "Add your first product. It only takes a few minutes."}
              </p>
              {postingLocked ? (
                <Button size="sm" className="mt-1 gap-1.5" onClick={() => setUpgradePromptOpen(true)}>
                  <LockKeyhole className="h-3.5 w-3.5" />
                  Unlock product posting
                </Button>
              ) : (
                <Button asChild className="mt-1 h-11 gap-1.5 bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700 sm:h-10">
                  <Link href={postHref}>
                    <Plus className="h-4 w-4" />
                    Post your first product
                  </Link>
                </Button>
              )}
              {!postingLocked && (
                <ol className="mt-4 grid w-full max-w-md gap-2 text-left sm:grid-cols-3" aria-label="How posting works">
                  {[
                    ["Add photos and details", "Name, price and a clear photo."],
                    ["We review it", "Usually within a day."],
                    ["Buyers contact you", "Enquiries come to your Inbox."],
                  ].map(([step, hint], index) => (
                    <li key={step} className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-white/[0.04]">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">
                        {index + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#0f172a] dark:text-white">{step}</span>
                        <span className="block text-[11px] leading-4 text-[#64748b] dark:text-slate-400">{hint}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}
        </Card>
      ) : (
        <div className="space-y-2">
          {listings.map((listing) => {
            const title = (isB2b ? listing.productName : listing.title) ?? "Untitled";
            const meta = isB2b ? listing.quantity : listing.moq ? `MOQ: ${listing.moq}` : null;
            const status =
              listing.status === "APPROVED" && visibilityLocked
                ? {
                    label: "Hidden — package inactive",
                    className: "bg-amber-500/10 text-amber-700 border-amber-500/30",
                    hint: "Saved in your account, but not visible to buyers until package access is restored.",
                  }
                : STATUS_META[listing.status];
            const isArchived = listing.status === "ARCHIVED";
            const busy = busyId === listing.id;

            return (
              <Card key={listing.id} className="gap-0 p-3 sm:p-4">
                <div className="flex items-start gap-3 sm:items-center">
                  {/* Phones: tapping the photo or title opens the editor. */}
                  <button
                    type="button"
                    onClick={() => openEditForm(listing)}
                    tabIndex={-1}
                    aria-hidden
                    className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800 sm:pointer-events-none sm:h-11 sm:w-11 sm:rounded-lg"
                  >
                    {listing.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={listing.image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Package className="h-5 w-5 text-slate-400" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold leading-snug text-[#0f172a] dark:text-white sm:line-clamp-1">
                      {title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#64748b] dark:text-slate-400">
                      {[listing.price, meta].filter(Boolean).join(" · ") || "No price set"}
                    </p>
                    <Badge variant="outline" className={`mt-1.5 text-[10px] sm:hidden ${status.className}`} title={status.hint}>
                      {status.label}
                    </Badge>
                  </div>

                  {/* Phones: one ⋮ menu instead of three small icon buttons.
                      Non-modal so the delete dialog it opens keeps the page interactive. */}
                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={busy}
                        aria-label={`Actions for ${title}`}
                        className="-mr-1 h-10 w-10 shrink-0 text-slate-500 sm:hidden"
                      >
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreVertical className="h-4 w-4" />}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem onSelect={() => openEditForm(listing)} className="gap-2 py-2.5">
                        <Pencil className="h-4 w-4" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => handleStatusAction(listing, isArchived ? "restore" : "archive")}
                        className="gap-2 py-2.5"
                      >
                        {isArchived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                        {isArchived ? "Restore to marketplace" : "Archive"}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onSelect={() => setDeleteTarget(listing)}
                        className="gap-2 py-2.5 text-rose-600 focus:bg-rose-50 focus:text-rose-700 dark:focus:bg-rose-950"
                      >
                        <Trash2 className="h-4 w-4" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
                    <Badge variant="outline" className={`text-[10px] ${status.className}`} title={status.hint}>
                      {status.label}
                    </Badge>

                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => openEditForm(listing)}
                      aria-label={`Edit ${title}`}
                      className="h-8 w-8 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>

                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => handleStatusAction(listing, isArchived ? "restore" : "archive")}
                      aria-label={`${isArchived ? "Restore" : "Archive"} ${title}`}
                      title={isArchived ? "Restore to marketplace" : "Archive (take off marketplace)"}
                      className="h-8 w-8 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10"
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isArchived ? (
                        <ArchiveRestore className="h-3.5 w-3.5" />
                      ) : (
                        <Archive className="h-3.5 w-3.5" />
                      )}
                    </Button>

                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => setDeleteTarget(listing)}
                      aria-label={`Delete ${title}`}
                      title="Delete permanently"
                      className="h-8 w-8 text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Status guidance — tells the supplier what to actually do next */}
                {(listing.status === "REJECTED" || listing.status === "PENDING" || isArchived) && (
                  <p className="mt-2.5 border-t border-slate-100 pt-2 text-[11px] text-[#64748b] dark:border-white/5 dark:text-slate-400">
                    {status.hint}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* ── Pagination ── */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-[#64748b] dark:text-slate-400">
            Page {page} of {totalPages} · {total} {total === 1 ? "listing" : "listings"}
          </p>
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="gap-1"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="gap-1"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* ── Delete confirmation ── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this listing permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleteTarget ? (isB2b ? deleteTarget.productName : deleteTarget.title) : ""}&rdquo; will be
              removed for good. This can&apos;t be undone. If you only want to take it off the marketplace, archive it
              instead — you can restore an archived listing any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            {deleteTarget && deleteTarget.status !== "ARCHIVED" && (
              <Button
                variant="outline"
                onClick={() => {
                  const target = deleteTarget;
                  setDeleteTarget(null);
                  handleStatusAction(target, "archive");
                }}
              >
                Archive instead
              </Button>
            )}
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-rose-600"
            >
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={upgradePromptOpen} onOpenChange={setUpgradePromptOpen}>
        <AlertDialogContent className="overflow-hidden border-emerald-200 p-0 dark:border-emerald-500/20">
          <div className="bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-6 dark:from-emerald-950/40 dark:via-slate-950 dark:to-amber-950/30">
            <AlertDialogHeader>
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/25">
                <Sparkles className="h-6 w-6" />
              </div>
              <AlertDialogTitle>{renewHref ? "Renew to keep posting" : "Unlock product posting"}</AlertDialogTitle>
              <AlertDialogDescription className="leading-6">
                {renewHref
                  ? `Renew ${renewable?.planName ?? "your package"} to post again. Your saved products stay safe.`
                  : "You need an active package to post. Your saved products stay safe."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="mt-5">
              <AlertDialogCancel>Not now</AlertDialogCancel>
              <AlertDialogAction asChild className="bg-emerald-600 hover:bg-emerald-700">
                <Link href={renewHref ?? packagesHref}>
                  {renewHref ? "Renew package" : "View packages"}
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Link>
              </AlertDialogAction>
            </AlertDialogFooter>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ── Sub-components ── */

type PackageNoticeProps = {
  tone: "amber" | "sky" | "emerald";
  icon: LucideIcon;
  title: string;
  body: string;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
};

const NOTICE_TONES: Record<PackageNoticeProps["tone"], { border: string; icon: string }> = {
  amber: {
    border: "border-amber-200 dark:border-amber-500/25",
    icon: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  },
  sky: {
    border: "border-sky-200 dark:border-sky-500/25",
    icon: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  },
  emerald: {
    border: "border-emerald-200 dark:border-emerald-500/25",
    icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
};

/** The one package message on My Listings: what happened, and the single next step. */
function PackageNotice({ tone, icon: Icon, title, body, primary, secondary }: PackageNoticeProps) {
  const colors = NOTICE_TONES[tone];
  return (
    <section
      role="status"
      aria-label={title}
      className={`flex flex-col gap-3 rounded-2xl border bg-white p-4 shadow-sm dark:bg-white/[0.03] sm:flex-row sm:items-center ${colors.border}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${colors.icon}`}>
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#0f172a] dark:text-white">{title}</p>
          <p className="mt-0.5 text-xs leading-5 text-[#64748b] dark:text-slate-400">{body}</p>
        </div>
      </div>
      <div className="flex flex-col gap-1 sm:shrink-0 sm:flex-row-reverse sm:items-center sm:gap-2">
        <Button asChild className="h-11 gap-1.5 bg-emerald-600 font-semibold text-white hover:bg-emerald-700 sm:h-9">
          <Link href={primary.href}>
            {primary.label}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Button>
        {secondary ? (
          <Button asChild variant="ghost" className="h-10 text-xs font-semibold text-[#64748b] sm:h-9">
            <Link href={secondary.href}>{secondary.label}</Link>
          </Button>
        ) : null}
      </div>
    </section>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-8 shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
        active
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/5"
      }`}
    >
      {children}
    </button>
  );
}

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50 dark:bg-transparent"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-white dark:bg-slate-800">
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
