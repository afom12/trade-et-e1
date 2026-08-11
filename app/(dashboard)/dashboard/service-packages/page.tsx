"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Tag, Pencil, Trash2, Loader2, AlertCircle, X, RefreshCw, Store, ShoppingCart, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";

type PackageTrack = "INTERNATIONAL_B2B" | "LOCAL_B2B";
type PackageAudience = "SELLER" | "BUYER";

/**
 * Seller and buyer packages live on one table but consult different
 * entitlement columns at runtime (lib/company-access.ts vs lib/buyer-access.ts).
 * This screen only ever shows the set that the chosen audience actually reads,
 * so an admin can't quietly configure a limit nothing will enforce.
 */

/** Seller listing/team limits read as unlimited at this value. */
const UNLIMITED_SELLER = 9999;
/** Buyer unlocks, RFQs and wishlist read as unlimited at this value. */
const UNLIMITED_BUYER = 999;

interface PackageItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: string;
  currency: string;
  durationDays: number;
  maxRequests: number;
  // Seller-only
  maxListings: number;
  featuredListings: boolean;
  verifiedBadgeEligible: boolean;
  leadAccess: boolean;
  marketplaceVisibility: boolean;
  sellerCanPostProducts: boolean;
  sellerCanMessage: boolean;
  sellerCanViewProfiles: boolean;
  sellerCanAccessSupplierContacts: boolean;
  sellerCanReceiveInquiries: boolean;
  sellerCanRespondDemands: boolean;
  companyProfileVisibility: boolean;
  maxTeamMembers: number;
  // Buyer-only
  buyerMaxRfqs: number;
  buyerMaxSavedProducts: number;
  buyerCanPostRequests: boolean;
  buyerCanSaveProducts: boolean;
  buyerCanViewSupplierProfiles: boolean;
  buyerCanUnlockSupplierContacts: boolean;
  buyerSelfServeUnlock: boolean;
  buyerCanMessageSuppliers: boolean;
  // Shared
  analyticsAccess: boolean;
  prioritySupport: boolean;
  track: PackageTrack;
  audience: PackageAudience;
  isPopular: boolean;
  isActive: boolean;
  features: { summary?: string[] };
  _count: { subscriptions: number };
}

interface PackageForm {
  slug: string;
  name: string;
  description: string;
  price: string;
  currency: string;
  durationDays: string;
  maxRequests: string;
  maxListings: string;
  featuredListings: boolean;
  verifiedBadgeEligible: boolean;
  leadAccess: boolean;
  marketplaceVisibility: boolean;
  sellerCanPostProducts: boolean;
  sellerCanMessage: boolean;
  sellerCanViewProfiles: boolean;
  sellerCanAccessSupplierContacts: boolean;
  sellerCanReceiveInquiries: boolean;
  sellerCanRespondDemands: boolean;
  companyProfileVisibility: boolean;
  maxTeamMembers: string;
  buyerMaxRfqs: string;
  buyerMaxSavedProducts: string;
  buyerCanPostRequests: boolean;
  buyerCanSaveProducts: boolean;
  buyerCanViewSupplierProfiles: boolean;
  buyerCanUnlockSupplierContacts: boolean;
  buyerSelfServeUnlock: boolean;
  buyerCanMessageSuppliers: boolean;
  analyticsAccess: boolean;
  prioritySupport: boolean;
  track: PackageTrack;
  audience: PackageAudience;
  isPopular: boolean;
  isActive: boolean;
  summaryText: string;
}

type BooleanFormKey = {
  [K in keyof PackageForm]: PackageForm[K] extends boolean ? K : never;
}[keyof PackageForm];

const emptyForm: PackageForm = {
  slug: "",
  name: "",
  description: "",
  price: "",
  currency: "ETB",
  durationDays: "365",
  maxRequests: "10",
  maxListings: "5",
  featuredListings: false,
  verifiedBadgeEligible: false,
  leadAccess: false,
  marketplaceVisibility: true,
  sellerCanPostProducts: false,
  sellerCanMessage: false,
  sellerCanViewProfiles: false,
  sellerCanAccessSupplierContacts: false,
  sellerCanReceiveInquiries: false,
  sellerCanRespondDemands: false,
  companyProfileVisibility: false,
  maxTeamMembers: "1",
  buyerMaxRfqs: "100",
  buyerMaxSavedProducts: "999",
  buyerCanPostRequests: false,
  buyerCanSaveProducts: false,
  buyerCanViewSupplierProfiles: false,
  buyerCanUnlockSupplierContacts: false,
  buyerSelfServeUnlock: false,
  buyerCanMessageSuppliers: false,
  analyticsAccess: false,
  prioritySupport: false,
  track: "INTERNATIONAL_B2B",
  audience: "SELLER",
  isPopular: false,
  isActive: true,
  summaryText: "",
};

const SELLER_TOGGLES: { key: BooleanFormKey; label: string; hint: string }[] = [
  { key: "sellerCanPostProducts", label: "Post products", hint: "Create, edit and restore B2B product listings." },
  { key: "marketplaceVisibility", label: "Show products", hint: "Approved products appear in marketplace results." },
  { key: "companyProfileVisibility", label: "Show company profile", hint: "The seller profile appears publicly on the platform." },
  { key: "sellerCanViewProfiles", label: "View company profiles", hint: "Open other companies' full business profiles." },
  { key: "sellerCanAccessSupplierContacts", label: "Access supplier contacts", hint: "Reveal verified suppliers' protected phone and email details while this seller package is active." },
  { key: "sellerCanReceiveInquiries", label: "Receive inquiries", hint: "Buyers can send inquiries to this seller." },
  { key: "leadAccess", label: "Lead inbox", hint: "Open incoming buyer leads and RFQs." },
  { key: "sellerCanMessage", label: "Message buyers", hint: "Read and reply in buyer conversations." },
  { key: "sellerCanRespondDemands", label: "Respond to demands", hint: "Contact buyers on matching public demands." },
  { key: "featuredListings", label: "Featured products", hint: "Products qualify for promoted placement." },
];

const BUYER_TOGGLES: { key: BooleanFormKey; label: string; hint: string }[] = [
  {
    key: "buyerCanPostRequests",
    label: "Post buying requests",
    hint: "Ask suppliers for prices, quantities and delivery terms.",
  },
  {
    key: "buyerCanMessageSuppliers",
    label: "Message suppliers",
    hint: "Send product inquiries and read supplier replies.",
  },
  {
    key: "buyerCanViewSupplierProfiles",
    label: "View supplier profiles",
    hint: "Open full supplier company profiles without revealing private contacts.",
  },
  {
    key: "buyerCanUnlockSupplierContacts",
    label: "Unlock supplier contacts",
    hint: "Reveal protected supplier phone numbers, emails and contact people.",
  },
  {
    key: "buyerSelfServeUnlock",
    label: "Unlock contacts yourself",
    hint: "Buyer chooses which supplier contacts to unlock without admin assistance.",
  },
  {
    key: "buyerCanSaveProducts",
    label: "Save products",
    hint: "Keep products in the buyer dashboard for later review.",
  },
];

const SHARED_TOGGLES: { key: BooleanFormKey; label: string; hint: string }[] = [
  { key: "prioritySupport", label: "Priority support", hint: "Routed ahead of standard support queue." },
];

const TRACK_LABEL: Record<PackageTrack, string> = {
  INTERNATIONAL_B2B: "International B2B",
  LOCAL_B2B: "Local B2B",
};

/** `maxRequests` is shared storage with a different meaning per audience. */
function maxRequestsLabel(audience: PackageAudience) {
  return audience === "BUYER" ? "Supplier contact unlocks" : "Verified buyer leads";
}

function formatLimit(value: number, unlimitedAt: number) {
  return value >= unlimitedAt ? "Unlimited" : String(value);
}

export default function AdminServicePackagesPage() {
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [audienceFilter, setAudienceFilter] = useState<"ALL" | PackageAudience>("ALL");
  const [trackFilter, setTrackFilter] = useState<"ALL" | PackageTrack>("ALL");

  const [exchangeRate, setExchangeRate] = useState("125.0");
  const [updatingRate, setUpdatingRate] = useState(false);

  const fetchExchangeRate = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/exchange-rate");
      const data = await res.json();
      if (res.ok && data.rate) setExchangeRate(String(data.rate));
    } catch (err) {
      console.error("Failed to load exchange rate:", err);
    }
  }, []);

  useEffect(() => {
    fetchExchangeRate();
  }, [fetchExchangeRate]);

  const handleSaveRate = async () => {
    setUpdatingRate(true);
    try {
      const res = await fetch("/api/admin/exchange-rate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rate: exchangeRate }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: "Exchange Rate Updated", description: `1 USD = ${data.rate} ETB` });
      } else {
        toast({ title: "Update Failed", description: data.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "Update Failed", description: "Failed to update exchange rate.", variant: "destructive" });
    } finally {
      setUpdatingRate(false);
    }
  };

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PackageForm>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchPackages = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (audienceFilter !== "ALL") params.set("audience", audienceFilter);
      if (trackFilter !== "ALL") params.set("track", trackFilter);
      const query = params.toString();
      const res = await fetch(`/api/admin/service-packages${query ? `?${query}` : ""}`);
      const data = await res.json();
      if (res.ok) setPackages(data.packages || []);
    } catch (err) {
      console.error("Failed to load packages:", err);
    } finally {
      setLoading(false);
    }
  }, [audienceFilter, trackFilter]);

  useEffect(() => {
    fetchPackages();
  }, [fetchPackages]);

  const grouped = useMemo(
    () => ({
      SELLER: packages.filter((p) => p.audience === "SELLER"),
      BUYER: packages.filter((p) => p.audience === "BUYER"),
    }),
    [packages]
  );

  const openCreate = (audience: PackageAudience) => {
    setEditingId(null);
    setForm({ ...emptyForm, audience });
    setFormOpen(true);
  };

  const openEdit = (pkg: PackageItem) => {
    setEditingId(pkg.id);
    setForm({
      slug: pkg.slug ?? "",
      name: pkg.name ?? "",
      description: pkg.description ?? "",
      price: pkg.price ? String(pkg.price) : "0",
      currency: pkg.currency ?? "ETB",
      durationDays: pkg.durationDays ? String(pkg.durationDays) : "365",
      maxRequests: pkg.maxRequests != null ? String(pkg.maxRequests) : "10",
      maxListings: pkg.maxListings != null ? String(pkg.maxListings) : "5",
      featuredListings: Boolean(pkg.featuredListings),
      verifiedBadgeEligible: Boolean(pkg.verifiedBadgeEligible),
      leadAccess: Boolean(pkg.leadAccess),
      marketplaceVisibility: Boolean(pkg.marketplaceVisibility),
      sellerCanPostProducts: Boolean(pkg.sellerCanPostProducts),
      sellerCanMessage: Boolean(pkg.sellerCanMessage),
      sellerCanViewProfiles: Boolean(pkg.sellerCanViewProfiles),
      sellerCanAccessSupplierContacts: Boolean(pkg.sellerCanAccessSupplierContacts),
      sellerCanReceiveInquiries: Boolean(pkg.sellerCanReceiveInquiries),
      sellerCanRespondDemands: Boolean(pkg.sellerCanRespondDemands),
      companyProfileVisibility: Boolean(pkg.companyProfileVisibility),
      maxTeamMembers: pkg.maxTeamMembers != null ? String(pkg.maxTeamMembers) : "1",
      buyerMaxRfqs: pkg.buyerMaxRfqs != null ? String(pkg.buyerMaxRfqs) : "100",
      buyerMaxSavedProducts: pkg.buyerMaxSavedProducts != null ? String(pkg.buyerMaxSavedProducts) : "999",
      buyerCanPostRequests: Boolean(pkg.buyerCanPostRequests),
      buyerCanSaveProducts: Boolean(pkg.buyerCanSaveProducts),
      buyerCanViewSupplierProfiles: Boolean(pkg.buyerCanViewSupplierProfiles),
      buyerCanUnlockSupplierContacts: Boolean(pkg.buyerCanUnlockSupplierContacts),
      buyerSelfServeUnlock: Boolean(pkg.buyerSelfServeUnlock),
      buyerCanMessageSuppliers: Boolean(pkg.buyerCanMessageSuppliers),
      analyticsAccess: Boolean(pkg.analyticsAccess),
      prioritySupport: Boolean(pkg.prioritySupport),
      track: pkg.track ?? "INTERNATIONAL_B2B",
      audience: pkg.audience ?? "SELLER",
      isPopular: Boolean(pkg.isPopular),
      isActive: Boolean(pkg.isActive),
      summaryText: (pkg.features?.summary || []).join("\n"),
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const summary = form.summaryText.split("\n").map((s) => s.trim()).filter(Boolean);
      const isEdit = !!editingId;
      const isBuyer = form.audience === "BUYER";

      // Only send the entitlements this audience actually reads, so a buyer
      // package can never carry stale seller limits (or vice versa).
      const audienceFields = isBuyer
        ? {
            buyerMaxRfqs: form.buyerMaxRfqs,
            buyerMaxSavedProducts: form.buyerMaxSavedProducts,
            buyerCanPostRequests: form.buyerCanPostRequests,
            buyerCanSaveProducts: form.buyerCanSaveProducts,
            buyerCanViewSupplierProfiles: form.buyerCanViewSupplierProfiles,
            buyerCanUnlockSupplierContacts: form.buyerCanUnlockSupplierContacts,
            buyerSelfServeUnlock:
              form.buyerCanUnlockSupplierContacts && form.buyerSelfServeUnlock,
            buyerCanMessageSuppliers: form.buyerCanMessageSuppliers,
          }
        : {
            maxListings: form.maxListings,
            featuredListings: form.featuredListings,
            verifiedBadgeEligible: form.verifiedBadgeEligible,
            leadAccess: form.leadAccess,
            marketplaceVisibility: form.marketplaceVisibility,
            sellerCanPostProducts: form.sellerCanPostProducts,
            sellerCanMessage: form.sellerCanMessage,
            sellerCanViewProfiles: form.sellerCanViewProfiles,
            sellerCanAccessSupplierContacts: form.sellerCanAccessSupplierContacts,
            sellerCanReceiveInquiries: form.sellerCanReceiveInquiries,
            sellerCanRespondDemands: form.sellerCanRespondDemands,
            companyProfileVisibility: form.companyProfileVisibility,
            maxTeamMembers: form.maxTeamMembers,
          };

      const common = {
        name: form.name,
        description: form.description,
        price: form.price,
        currency: form.currency,
        durationDays: form.durationDays,
        maxRequests: form.maxRequests,
        ...audienceFields,
        analyticsAccess: isBuyer ? false : form.analyticsAccess,
        prioritySupport: isBuyer ? false : form.prioritySupport,
        isPopular: form.isPopular,
        isActive: form.isActive,
        features: { summary },
      };

      const body = isEdit
        ? { id: editingId, ...common }
        : { slug: form.slug, track: form.track, audience: form.audience, ...common };

      const res = await fetch("/api/admin/service-packages", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: isEdit ? "Package updated" : "Package created" });
        closeForm();
        fetchPackages();
      } else {
        toast({ title: "Couldn't save package", description: data.error, variant: "destructive" });
      }
    } catch (err) {
      console.error("Failed to save package:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (pkg: PackageItem) => {
    if (pkg._count.subscriptions > 0) {
      toast({
        title: "Can't delete",
        description: "This package has subscription history. Deactivate it instead.",
        variant: "destructive",
      });
      return;
    }
    setDeletingId(pkg.id);
    try {
      const res = await fetch(`/api/admin/service-packages?id=${pkg.id}`, { method: "DELETE" });
      if (res.ok) setPackages((prev) => prev.filter((p) => p.id !== pkg.id));
    } catch (err) {
      console.error("Failed to delete package:", err);
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleActive = async (pkg: PackageItem) => {
    try {
      const res = await fetch("/api/admin/service-packages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pkg.id, isActive: !pkg.isActive }),
      });
      if (res.ok) {
        setPackages((prev) => prev.map((p) => (p.id === pkg.id ? { ...p, isActive: !p.isActive } : p)));
      }
    } catch (err) {
      console.error("Failed to toggle package status:", err);
    }
  };

  const isBuyerForm = form.audience === "BUYER";

  const renderToggles = (toggles: { key: BooleanFormKey; label: string; hint: string }[]) => (
    <div className="grid gap-2 rounded-xl border p-4 sm:grid-cols-2">
      {toggles.map(({ key, label, hint }) => (
        <label
          key={key}
          className={`flex items-start gap-2 text-sm ${
            key === "buyerSelfServeUnlock" && !form.buyerCanUnlockSupplierContacts
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer"
          }`}
        >
          <input
            type="checkbox"
            checked={
              key === "buyerSelfServeUnlock" && !form.buyerCanUnlockSupplierContacts
                ? false
                : Boolean(form[key])
            }
            disabled={
              key === "buyerSelfServeUnlock" && !form.buyerCanUnlockSupplierContacts
            }
            onChange={(e) => setForm((current) => ({ ...current, [key]: e.target.checked }))}
            className="mt-0.5 h-4 w-4 rounded border-input"
          />
          <span>
            <span className="block font-medium">{label}</span>
            <span className="block text-[11px] text-muted-foreground">{hint}</span>
          </span>
        </label>
      ))}
    </div>
  );

  return (
    <div className="space-y-4 w-full min-w-0 pb-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <Tag className="w-7 h-7 text-primary" /> Service Packages
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Seller packages control selling limits; buyer packages control sourcing limits. Changes apply immediately.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button onClick={() => fetchPackages()} variant="outline" size="sm" className="gap-1.5">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
          <Button onClick={() => openCreate("SELLER")} size="sm" variant="outline" className="gap-1.5">
            <Store className="w-4 h-4" /> New Seller Package
          </Button>
          <Button onClick={() => openCreate("BUYER")} size="sm" className="gap-1.5">
            <ShoppingCart className="w-4 h-4" /> New Buyer Package
          </Button>
        </div>
      </div>

      {/* Exchange Rate Card */}
      <Card className="border border-emerald-500/20 bg-emerald-50/40 dark:bg-emerald-950/20">
        <CardContent className="pt-4 pb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                USD ↔ ETB Exchange Rate
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Sets conversion calculations for package pricing and Stripe card checkouts.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-bold whitespace-nowrap">1 USD =</span>
            <Input
              type="number"
              step="0.1"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(e.target.value)}
              className="w-24 h-9 text-xs font-bold text-center bg-background"
            />
            <span className="text-xs font-bold">ETB</span>
            <Button
              type="button"
              size="sm"
              disabled={updatingRate}
              onClick={handleSaveRate}
              className="h-9 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shrink-0"
            >
              {updatingRate ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save Rate"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto">
          {(["ALL", "INTERNATIONAL_B2B", "LOCAL_B2B"] as const).map((track) => (
            <Button
              key={track}
              variant={trackFilter === track ? "default" : "outline"}
              size="sm"
              onClick={() => setTrackFilter(track)}
              className="shrink-0 text-xs"
            >
              {track === "ALL" ? "All Services" : TRACK_LABEL[track]}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2 overflow-x-auto">
          {(["ALL", "SELLER", "BUYER"] as const).map((audience) => (
            <Button
              key={audience}
              variant={audienceFilter === audience ? "secondary" : "outline"}
              size="sm"
              onClick={() => setAudienceFilter(audience)}
              className="shrink-0 text-xs"
            >
              {audience === "ALL" ? "All Audiences" : audience === "SELLER" ? "Sellers" : "Buyers"}
            </Button>
          ))}
        </div>
      </div>

      {formOpen && (
        <Card className="bg-card">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                {isBuyerForm ? <ShoppingCart className="w-4 h-4" /> : <Store className="w-4 h-4" />}
                {editingId ? "Edit" : "New"} {isBuyerForm ? "Buyer" : "Seller"} Package
              </CardTitle>
              <CardDescription>
                {isBuyerForm
                  ? "Sourcing limits for buyers. Demand posting is deliberately near-free — RFQs are the inventory sold to sellers."
                  : "Selling limits for supplier companies. Price and duration take effect immediately for new requests."}
              </CardDescription>
            </div>
            <Button variant="ghost" size="icon" onClick={closeForm}>
              <X className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Name</Label>
                <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
              </div>

              {!editingId && (
                <>
                  <div className="space-y-1.5">
                    <Label>Slug (unique, lowercase-hyphenated)</Label>
                    <Input
                      value={form.slug}
                      onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                      placeholder={isBuyerForm ? "e.g. buyer-intl-package-4" : "e.g. b2b-package-6"}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Audience</Label>
                    <select
                      value={form.audience}
                      onChange={(e) => setForm((f) => ({ ...f, audience: e.target.value as PackageAudience }))}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                    >
                      <option value="SELLER">Seller — sells on the marketplace</option>
                      <option value="BUYER">Buyer — sources from the marketplace</option>
                    </select>
                    <p className="text-[11px] text-muted-foreground">
                      Fixed after creation: existing subscriptions resolve their entitlements by audience.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Track / Service</Label>
                    <select
                      value={form.track}
                      onChange={(e) => setForm((f) => ({ ...f, track: e.target.value as PackageTrack }))}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                    >
                      <option value="INTERNATIONAL_B2B">International B2B</option>
                      <option value="LOCAL_B2B">Local B2B</option>
                    </select>
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <Label>Price</Label>
                <Input type="number" min="0" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} required />
              </div>
              <div className="space-y-1.5">
                <Label>Currency</Label>
                <Input value={form.currency} onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))} required />
              </div>
              <div className="space-y-1.5">
                <Label>Duration (days)</Label>
                <Input type="number" min="1" value={form.durationDays} onChange={(e) => setForm((f) => ({ ...f, durationDays: e.target.value }))} required />
              </div>

              <div className="space-y-1.5">
                <Label>{maxRequestsLabel(form.audience)}</Label>
                <Input type="number" min="1" value={form.maxRequests} onChange={(e) => setForm((f) => ({ ...f, maxRequests: e.target.value }))} required />
                <p className="text-[11px] text-muted-foreground">
                  {isBuyerForm
                    ? `How many suppliers' contact details this buyer may reveal. ${UNLIMITED_BUYER}+ means unlimited.`
                    : "How many verified buyer leads this seller may open."}
                </p>
              </div>

              {isBuyerForm ? (
                <>
                  <div className="space-y-1.5">
                    <Label>Buying request limit (per 30 days)</Label>
                    <Input type="number" min="1" max="9999" value={form.buyerMaxRfqs} onChange={(e) => setForm((f) => ({ ...f, buyerMaxRfqs: e.target.value }))} required />
                    <p className="text-[11px] text-muted-foreground">
                      Maximum requests for supplier prices and terms. {UNLIMITED_BUYER}+ means unlimited.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Saved product limit</Label>
                    <Input type="number" min="1" max="9999" value={form.buyerMaxSavedProducts} onChange={(e) => setForm((f) => ({ ...f, buyerMaxSavedProducts: e.target.value }))} required />
                    <p className="text-[11px] text-muted-foreground">{UNLIMITED_BUYER}+ means unlimited (recommended).</p>
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>Buyer features</Label>
                    {renderToggles(BUYER_TOGGLES)}
                    <div className="rounded-xl border border-dashed bg-muted/40 p-4 opacity-70">
                      <label className="flex cursor-not-allowed items-start gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={false}
                          disabled
                          aria-disabled="true"
                          className="mt-0.5 h-4 w-4 rounded border-input"
                        />
                        <span>
                          <span className="block font-medium">AI Supplier Matching — Coming soon</span>
                          <span className="block text-[11px] text-muted-foreground">
                            Unavailable until the real supplier-matching service is implemented.
                          </span>
                        </span>
                      </label>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {["Buyer Analytics", "Priority Sourcing Support"].map((feature) => (
                        <div key={feature} className="rounded-xl border border-dashed bg-muted/40 p-4 opacity-70">
                          <label className="flex cursor-not-allowed items-start gap-2 text-sm">
                            <input type="checkbox" checked={false} disabled aria-disabled="true" className="mt-0.5 h-4 w-4 rounded border-input" />
                            <span>
                              <span className="block font-medium">{feature} — Coming soon</span>
                              <span className="block text-[11px] text-muted-foreground">
                                Unavailable until the complete service workflow is implemented.
                              </span>
                            </span>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <Label>Maximum active product posts</Label>
                    <Input type="number" min="1" max="9999" value={form.maxListings} onChange={(e) => setForm((f) => ({ ...f, maxListings: e.target.value }))} required />
                    <p className="text-[11px] text-muted-foreground">Use {UNLIMITED_SELLER} for an effectively unlimited package.</p>
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>Paid seller features</Label>
                    <p className="text-[11px] text-muted-foreground">
                      Company setup, registration documents, verification and product browsing stay free.
                    </p>
                    {renderToggles(SELLER_TOGGLES)}
                  </div>
                </>
              )}

              {!isBuyerForm && (
                <div className="space-y-2 sm:col-span-2">
                  <Label>Shared features</Label>
                  {renderToggles(SHARED_TOGGLES)}
                </div>
              )}

              <div className="space-y-1.5 sm:col-span-2">
                <Label>Description</Label>
                <Input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} required />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Summary highlights (one per line, shown on package cards)</Label>
                <textarea
                  value={form.summaryText}
                  onChange={(e) => setForm((f) => ({ ...f, summaryText: e.target.value }))}
                  rows={4}
                  className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.isPopular)}
                  onChange={(e) => setForm((f) => ({ ...f, isPopular: e.target.checked }))}
                  className="h-4 w-4 rounded border-input"
                />
                <Label className="cursor-pointer">Mark as Popular</Label>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.isActive)}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                  className="h-4 w-4 rounded border-input"
                />
                <Label className="cursor-pointer">Active (visible to requesters)</Label>
              </label>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={submitting} className="gap-2">
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? "Save Changes" : `Create ${isBuyerForm ? "Buyer" : "Seller"} Package`}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <Card className="bg-card">
          <CardContent className="flex items-center justify-center py-16">
            <Loader2 className="w-7 h-7 text-primary animate-spin" />
          </CardContent>
        </Card>
      ) : packages.length === 0 ? (
        <Card className="bg-card">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-2">
            <AlertCircle className="w-10 h-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No packages found.</p>
          </CardContent>
        </Card>
      ) : (
        (["SELLER", "BUYER"] as const)
          .filter((audience) => grouped[audience].length > 0)
          .map((audience) => (
            <Card key={audience} className="bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  {audience === "BUYER" ? <ShoppingCart className="w-4 h-4" /> : <Store className="w-4 h-4" />}
                  {audience === "BUYER" ? "Buyer Packages" : "Seller Packages"}
                  <Badge variant="outline" className="text-[10px]">{grouped[audience].length}</Badge>
                </CardTitle>
                <CardDescription>
                  {audience === "BUYER"
                    ? "Sourcing controls — buying requests, supplier access, messaging and saved products."
                    : "Selling limits — product posts, team seats, lead inbox access."}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y border-t">
                  {grouped[audience].map((pkg) => (
                    <div key={pkg.id} className="flex items-center justify-between gap-3 p-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-foreground">{pkg.name}</p>
                          <Badge variant="outline" className="text-[9px]">{TRACK_LABEL[pkg.track]}</Badge>
                          {pkg.isPopular && <Badge className="text-[9px] bg-amber-500">Popular</Badge>}
                          {!pkg.isActive && (
                            <Badge variant="outline" className="text-[9px] text-rose-500 border-rose-300">Inactive</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{pkg.description}</p>
                        <p className="text-xs font-semibold text-foreground mt-1">
                          {Number(pkg.price).toLocaleString()} {pkg.currency} · {pkg.durationDays}d ·{" "}
                          {formatLimit(pkg.maxRequests, UNLIMITED_BUYER)} {maxRequestsLabel(pkg.audience).toLowerCase()} ·{" "}
                          {pkg._count.subscriptions} subscriptions
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {pkg.audience === "BUYER"
                            ? [
                                `${formatLimit(pkg.buyerMaxRfqs, UNLIMITED_BUYER)} buying requests/30d`,
                                `${formatLimit(pkg.buyerMaxSavedProducts, UNLIMITED_BUYER)} saved`,
                                pkg.buyerCanPostRequests && "Post buying requests",
                                pkg.buyerCanMessageSuppliers && "Message suppliers",
                                pkg.buyerCanViewSupplierProfiles && "View supplier profiles",
                                pkg.buyerCanUnlockSupplierContacts && "Unlock supplier contacts",
                                pkg.buyerCanUnlockSupplierContacts &&
                                  (pkg.buyerSelfServeUnlock ? "Self-serve unlock" : "Desk-curated unlock"),
                                pkg.buyerCanSaveProducts && "Save products",
                                pkg.analyticsAccess && "Analytics",
                                pkg.prioritySupport && "Priority support",
                              ]
                                .filter(Boolean)
                                .join(" · ")
                            : [
                                `${formatLimit(pkg.maxListings, UNLIMITED_SELLER)} posts`,
                                pkg.sellerCanPostProducts && "Post products",
                                pkg.marketplaceVisibility && "Show products",
                                pkg.companyProfileVisibility && "Show profile",
                                pkg.sellerCanViewProfiles && "View profiles",
                                pkg.sellerCanAccessSupplierContacts && "Supplier contacts",
                                pkg.sellerCanReceiveInquiries && "Receive inquiries",
                                pkg.leadAccess && "Lead inbox",
                                pkg.sellerCanMessage && "Messaging",
                                pkg.sellerCanRespondDemands && "Demand responses",
                                pkg.featuredListings && "Featured products",
                                pkg.analyticsAccess && "Analytics",
                                pkg.prioritySupport && "Priority support",
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <label className="flex items-center cursor-pointer" title={pkg.isActive ? "Active" : "Inactive"}>
                          <input
                            type="checkbox"
                            checked={pkg.isActive}
                            onChange={() => handleToggleActive(pkg)}
                            className="h-4 w-4 rounded border-input"
                          />
                        </label>
                        <Button size="icon" variant="ghost" onClick={() => openEdit(pkg)} className="h-8 w-8">
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={deletingId === pkg.id}
                          onClick={() => handleDelete(pkg)}
                          className="h-8 w-8 text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
                        >
                          {deletingId === pkg.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))
      )}
    </div>
  );
}
