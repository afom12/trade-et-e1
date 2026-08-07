"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { compressImage } from "@/lib/image-compression";
import Link from "next/link";
import {
  AlertTriangle,
  ArchiveRestore,
  Archive,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  LockKeyhole,
  ArrowRight,
  Sparkles,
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
import { toast } from "@/hooks/use-toast";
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

export function ListingsPanel({ companyId, kind }: ListingsPanelProps) {
  const isB2b = kind === "b2b";
  const apiBase = isB2b ? "/api/company/b2b-products" : "/api/company/local-products";
  const dashboardBase = "/mydashboard/seller";
  const dashboardTab = isB2b ? "international" : "local";

  const [listings, setListings] = useState<Listing[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [quota, setQuota] = useState<Quota | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [loading, setLoading] = useState(true);
  const [upgradePromptOpen, setUpgradePromptOpen] = useState(false);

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
  }, [apiBase, companyId, page, query, statusFilter]);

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
      const compressed = await compressImage(file);
      const formData = new FormData();
      formData.append("file", compressed);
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
          editing.status === "APPROVED"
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
            ? "It's off the marketplace and no longer uses a listing slot."
            : "It's back in the review queue and will go live once approved.",
      });
      if (editing?.id === listing.id) closeForm();
      fetchListings();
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
  const postingLocked =
    quota !== null &&
    (!quota.hasActiveSubscription || !quota.entitlements?.sellerCanPostProducts);
  const visibilityLocked =
    quota !== null &&
    (!quota.hasActiveSubscription || !quota.entitlements?.marketplaceVisibility);
  const availableFilters = useMemo(
    () => FILTER_ORDER.filter((status) => (counts[status] ?? 0) > 0),
    [counts]
  );
  const isFiltered = query !== "" || statusFilter !== "ALL";

  return (
    <div className="space-y-4">
      {/* ── Header ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#0f172a] dark:text-white">My Listings</h2>
          <p className="text-xs text-[#64748b] dark:text-slate-400">
            Manage the products you posted. Edits are re-reviewed before they go back on the marketplace.
          </p>
        </div>
        {/* `disabled` does nothing on an anchor, so swap the element out entirely. */}
        {postingLocked ? (
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 self-start border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
            title="A package with product posting is required"
            onClick={() => setUpgradePromptOpen(true)}
          >
            <LockKeyhole className="h-4 w-4" />
            Post Product
          </Button>
        ) : quotaFull ? (
          <Button size="sm" disabled className="gap-1.5 self-start" title="No listing slots left">
            <Plus className="h-4 w-4" />
            Post Product
          </Button>
        ) : (
          <Button asChild size="sm" className="gap-1.5 self-start">
            <Link href={`${dashboardBase}/post-product?tab=${dashboardTab}&companyId=${companyId}`}>
              <Plus className="h-4 w-4" />
              Post Product
            </Link>
          </Button>
        )}
      </div>

      {/* ── Quota ── */}
      {quota && (
        <Card className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0f172a] dark:text-white">
              {quota.max == null || quota.max >= 9999 ? (
                <>
                  {quota.used} active {quota.used === 1 ? "listing" : "listings"} ·{" "}
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {quota.packageName ?? "Package"} — unlimited
                  </span>
                </>
              ) : (
                <>
                  {quota.used} of {quota.max} listing slots used
                </>
              )}
            </p>
            <p className="mt-0.5 text-[11px] text-[#64748b] dark:text-slate-400">
              Live and in-review listings use a slot. Archiving one frees it up.
            </p>
            </div>
          {quota.max != null && quota.max < 9999 && (
            <div className="flex items-center gap-3">
              <div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className={`h-full rounded-full transition-all ${quotaFull ? "bg-rose-500" : "bg-emerald-500"}`}
                  style={{ width: `${Math.min(100, (quota.used / quota.max) * 100)}%` }}
                />
              </div>
              {quotaFull && (
                <Button asChild size="sm" variant="outline" className="h-7 text-[11px]">
                  <Link href={`${dashboardBase}/packages?tab=${dashboardTab}&companyId=${companyId}`}>Upgrade</Link>
                </Button>
              )}
            </div>
          )}
          </div>
          {quota.entitlements && quota.hasActiveSubscription && (
            <div className="flex flex-wrap gap-1.5 border-t pt-3">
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

      {visibilityLocked && !loading && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-300/70 bg-gradient-to-r from-amber-50 to-orange-50 p-4 text-amber-950 shadow-sm dark:border-amber-500/30 dark:from-amber-500/10 dark:to-orange-500/10 dark:text-amber-200 sm:flex-row sm:items-center">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white">
            <LockKeyhole className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold">Your products are currently hidden</p>
            <p className="mt-0.5 text-xs leading-5 text-amber-800 dark:text-amber-300">
              Existing listings are saved, but buyers cannot see them until an active package includes product visibility.
            </p>
          </div>
          <Button asChild size="sm" className="shrink-0 bg-amber-700 text-white hover:bg-amber-800">
            <Link href={`${dashboardBase}/packages?tab=${dashboardTab}&companyId=${companyId}`}>
              Restore visibility
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      )}

      {quotaFull && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>
            You&apos;ve used every listing slot. Archive a listing you no longer need, or request a bigger package to
            post more.
          </p>
        </div>
      )}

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
        <div className="flex flex-wrap gap-1.5">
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
      {editing && (
        <Card className="p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#94a3b8]">Edit Listing</p>
              <p className="mt-0.5 text-sm font-semibold text-[#0f172a] dark:text-white">
                {isB2b ? editing.productName : editing.title}
              </p>
            </div>
            <Button type="button" size="icon" variant="ghost" onClick={closeForm} aria-label="Close editor">
              <X className="h-4 w-4" />
            </Button>
          </div>

          {editing.status === "APPROVED" && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>
                This listing is <strong>live</strong>. Saving changes takes it off the marketplace and sends it back
                for review until it&apos;s approved again.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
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

            <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
              <Button type="submit" disabled={submitting || uploading} className="gap-2">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
              <Button type="button" variant="ghost" onClick={closeForm}>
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
        <Card className="flex flex-col items-center gap-2 p-12 text-center">
          <Package className="h-10 w-10 text-slate-300 dark:text-slate-600" />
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
              <p className="text-sm text-[#64748b] dark:text-slate-400">
                You haven&apos;t posted any products yet.
              </p>
              {postingLocked ? (
                <Button size="sm" className="mt-1 gap-1.5" onClick={() => setUpgradePromptOpen(true)}>
                  <LockKeyhole className="h-3.5 w-3.5" />
                  Unlock product posting
                </Button>
              ) : (
                <Button asChild size="sm" className="mt-1 gap-1.5">
                  <Link href={`${dashboardBase}/post-product?tab=${dashboardTab}&companyId=${companyId}`}>
                    <Plus className="h-3.5 w-3.5" />
                    Post your first product
                  </Link>
                </Button>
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
              <Card key={listing.id} className="p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                    {listing.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={listing.image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Package className="h-5 w-5 text-slate-400" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#0f172a] dark:text-white">{title}</p>
                    <p className="truncate text-xs text-[#64748b] dark:text-slate-400">
                      {[listing.price, meta].filter(Boolean).join(" · ") || "No price set"}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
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
                  <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-[#64748b] dark:border-white/5 dark:text-slate-400">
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
              <AlertDialogTitle>Unlock product posting</AlertDialogTitle>
              <AlertDialogDescription className="leading-6">
                Choose an active seller package that includes <strong>Post products</strong>. Your existing products remain saved and can become visible again when the package also includes <strong>Show products</strong>.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="mt-5">
              <AlertDialogCancel>Not now</AlertDialogCancel>
              <AlertDialogAction asChild className="bg-emerald-600 hover:bg-emerald-700">
                <Link href={`${dashboardBase}/packages?tab=${dashboardTab}&companyId=${companyId}`}>
                  View packages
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
      className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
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
