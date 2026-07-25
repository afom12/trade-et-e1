"use client";

import { useCallback, useEffect, useState } from "react";
import { Tag, Plus, Pencil, Trash2, Loader2, AlertCircle, X, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";

type PackageTrack = "INTERNATIONAL_B2B" | "LOCAL_B2B";
type PackageAudience = "SELLER" | "BUYER";

interface PackageItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: string;
  currency: string;
  durationDays: number;
  maxRequests: number;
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
  track: PackageTrack;
  audience: PackageAudience;
  isPopular: boolean;
  isActive: boolean;
  summaryText: string;
}

const emptyForm: PackageForm = {
  slug: "",
  name: "",
  description: "",
  price: "",
  currency: "ETB",
  durationDays: "365",
  maxRequests: "10",
  track: "INTERNATIONAL_B2B",
  audience: "SELLER",
  isPopular: false,
  isActive: true,
  summaryText: "",
};

export default function AdminServicePackagesPage() {
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [audienceFilter, setAudienceFilter] = useState<"ALL" | "SELLER" | "BUYER">("ALL");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PackageForm>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchPackages = useCallback(async () => {
    setLoading(true);
    try {
      const url = audienceFilter === "ALL" ? "/api/admin/service-packages" : `/api/admin/service-packages?audience=${audienceFilter}`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) setPackages(data.packages || []);
    } catch (err) {
      console.error("Failed to load packages:", err);
    } finally {
      setLoading(false);
    }
  }, [audienceFilter]);

  useEffect(() => {
    fetchPackages();
  }, [fetchPackages]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (pkg: PackageItem) => {
    setEditingId(pkg.id);
    setForm({
      slug: pkg.slug,
      name: pkg.name,
      description: pkg.description,
      price: String(pkg.price),
      currency: pkg.currency,
      durationDays: String(pkg.durationDays),
      maxRequests: String(pkg.maxRequests),
      track: pkg.track,
      audience: pkg.audience,
      isPopular: pkg.isPopular,
      isActive: pkg.isActive,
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
      const body = isEdit
        ? {
            id: editingId,
            name: form.name,
            description: form.description,
            price: form.price,
            currency: form.currency,
            durationDays: form.durationDays,
            maxRequests: form.maxRequests,
            isPopular: form.isPopular,
            isActive: form.isActive,
            features: { summary },
          }
        : {
            slug: form.slug,
            name: form.name,
            description: form.description,
            price: form.price,
            currency: form.currency,
            durationDays: form.durationDays,
            maxRequests: form.maxRequests,
            track: form.track,
            audience: form.audience,
            isPopular: form.isPopular,
            isActive: form.isActive,
            features: { summary },
          };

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

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <Tag className="w-7 h-7 text-primary" /> Service Packages
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage pricing and details for every package buyers and sellers can request. Changes apply immediately.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button onClick={() => fetchPackages()} variant="outline" size="sm" className="gap-1.5">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
          <Button onClick={openCreate} size="sm" className="gap-1.5">
            <Plus className="w-4 h-4" /> New Package
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {(["ALL", "SELLER", "BUYER"] as const).map((a) => (
          <Button
            key={a}
            variant={audienceFilter === a ? "default" : "outline"}
            size="sm"
            onClick={() => setAudienceFilter(a)}
            className="text-xs"
          >
            {a === "ALL" ? "All Packages" : a === "SELLER" ? "Seller Packages" : "Buyer Packages"}
          </Button>
        ))}
      </div>

      {formOpen && (
        <Card className="bg-card">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg">{editingId ? "Edit Package" : "New Package"}</CardTitle>
              <CardDescription>Price and duration take effect immediately for new requests.</CardDescription>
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
                <div className="space-y-1.5">
                  <Label>Slug (unique, lowercase-hyphenated)</Label>
                  <Input
                    value={form.slug}
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    placeholder="e.g. buyer-intl-package-4"
                    required
                  />
                </div>
              )}
              {!editingId && (
                <div className="space-y-1.5">
                  <Label>Audience</Label>
                  <select
                    value={form.audience}
                    onChange={(e) => setForm((f) => ({ ...f, audience: e.target.value as PackageAudience }))}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                  >
                    <option value="SELLER">Seller</option>
                    <option value="BUYER">Buyer</option>
                  </select>
                </div>
              )}
              {!editingId && (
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
                <Label>{form.audience === "BUYER" ? "Max Suppliers Unlocked" : "Max Requests / Leads"}</Label>
                <Input type="number" min="1" value={form.maxRequests} onChange={(e) => setForm((f) => ({ ...f, maxRequests: e.target.value }))} required />
              </div>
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
                  checked={form.isPopular}
                  onChange={(e) => setForm((f) => ({ ...f, isPopular: e.target.checked }))}
                  className="h-4 w-4 rounded border-input"
                />
                <Label className="cursor-pointer">Mark as Popular</Label>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                  className="h-4 w-4 rounded border-input"
                />
                <Label className="cursor-pointer">Active (visible to requesters)</Label>
              </label>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={submitting} className="gap-2">
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? "Save Changes" : "Create Package"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="bg-card">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2">
              <Loader2 className="w-7 h-7 text-primary animate-spin" />
            </div>
          ) : packages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-2">
              <AlertCircle className="w-10 h-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No packages found.</p>
            </div>
          ) : (
            <div className="divide-y">
              {packages.map((pkg) => (
                <div key={pkg.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-foreground">{pkg.name}</p>
                      <Badge variant="outline" className="text-[9px]">{pkg.audience}</Badge>
                      <Badge variant="outline" className="text-[9px]">{pkg.track === "INTERNATIONAL_B2B" ? "International B2B" : "Local B2B"}</Badge>
                      {pkg.isPopular && <Badge className="text-[9px] bg-amber-500">Popular</Badge>}
                      {!pkg.isActive && <Badge variant="outline" className="text-[9px] text-rose-500 border-rose-300">Inactive</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{pkg.description}</p>
                    <p className="text-xs font-semibold text-foreground mt-1">
                      {Number(pkg.price).toLocaleString()} {pkg.currency} · {pkg.durationDays}d · {pkg.maxRequests}{" "}
                      {pkg.audience === "BUYER" ? "suppliers" : "requests"} · {pkg._count.subscriptions} subscriptions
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
