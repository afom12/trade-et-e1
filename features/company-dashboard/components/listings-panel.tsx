"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Package, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";

type ListingKind = "b2b" | "local";

interface ListingsPanelProps {
  companyId: string;
  kind: ListingKind;
}

interface B2bListing {
  id: string;
  productName: string;
  description: string | null;
  price: string | null;
  quantity: string | null;
  contact: string;
  email: string | null;
  image: string | null;
  status: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED" | "ARCHIVED";
  packageTier: string;
  createdAt: string;
}

interface LocalListing {
  id: string;
  title: string;
  description: string | null;
  price: string;
  moq: string | null;
  unit: string | null;
  contact: string;
  email: string | null;
  image: string | null;
  category: string;
  status: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED" | "ARCHIVED";
  createdAt: string;
}

type Listing = B2bListing | LocalListing;

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-zinc-500/10 text-zinc-600 border-zinc-500/30",
  PENDING: "bg-amber-500/10 text-amber-600 border-amber-500/30",
  APPROVED: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30",
  REJECTED: "bg-rose-500/10 text-rose-600 border-rose-500/30",
  ARCHIVED: "bg-zinc-500/10 text-zinc-600 border-zinc-500/30",
};

function isB2b(kind: ListingKind, listing: Listing): listing is B2bListing {
  return kind === "b2b";
}

const emptyForm = {
  name: "",
  price: "",
  quantityOrMoq: "",
  contact: "",
  email: "",
  category: "",
  description: "",
  image: "",
};

export function ListingsPanel({ companyId, kind }: ListingsPanelProps) {
  const apiBase = kind === "b2b" ? "/api/company/b2b-products" : "/api/company/local-products";
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [form, setForm] = useState(emptyForm);
  const setField = (key: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const fetchListings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}?companyId=${companyId}`);
      const data = await res.json();
      if (res.ok) setListings(data.products || []);
    } catch (err) {
      console.error("Failed to load listings:", err);
    } finally {
      setLoading(false);
    }
  }, [apiBase, companyId]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (listing: Listing) => {
    setEditingId(listing.id);
    if (isB2b(kind, listing)) {
      setForm({
        name: listing.productName,
        price: listing.price || "",
        quantityOrMoq: listing.quantity || "",
        contact: listing.contact,
        email: listing.email || "",
        category: "",
        description: listing.description || "",
        image: listing.image || "",
      });
    } else {
      const local = listing as LocalListing;
      setForm({
        name: local.title,
        price: local.price || "",
        quantityOrMoq: local.moq || "",
        contact: local.contact,
        email: local.email || "",
        category: local.category || "",
        description: local.description || "",
        image: local.image || "",
      });
    }
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const isEdit = !!editingId;
      const body =
        kind === "b2b"
          ? {
              companyId,
              ...(isEdit ? { id: editingId } : {}),
              productName: form.name,
              price: form.price,
              quantity: form.quantityOrMoq,
              contact: form.contact,
              email: form.email || undefined,
              description: form.description || undefined,
              image: form.image || undefined,
            }
          : {
              companyId,
              ...(isEdit ? { id: editingId } : {}),
              title: form.name,
              price: form.price,
              moq: form.quantityOrMoq,
              contact: form.contact,
              email: form.email || undefined,
              category: form.category || "General",
              description: form.description || undefined,
              image: form.image || undefined,
            };

      const res = await fetch(apiBase, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok) {
        toast({
          title: isEdit ? "Listing updated" : "Listing submitted",
          description: isEdit
            ? "Your changes will be re-reviewed before going live."
            : "It will appear once approved by our team.",
        });
        closeForm();
        fetchListings();
      } else {
        toast({ title: isEdit ? "Couldn't update listing" : "Couldn't create listing", description: data.error, variant: "destructive" });
      }
    } catch (err) {
      console.error("Failed to save listing:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`${apiBase}?id=${id}&companyId=${companyId}`, { method: "DELETE" });
      if (res.ok) {
        setListings((prev) => prev.filter((l) => l.id !== id));
        if (editingId === id) closeForm();
      }
    } catch (err) {
      console.error("Failed to delete listing:", err);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#0f172a] dark:text-white">My Listings</h2>
          <p className="text-xs text-[#64748b] dark:text-slate-400">
            You manage only your own listings. New and edited listings go to our team for approval before they go live.
          </p>
        </div>
        <Button size="sm" onClick={() => (showForm ? closeForm() : openCreateForm())} className="gap-1.5">
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? "Cancel" : "New Listing"}
        </Button>
      </div>

      {showForm && (
        <Card className="p-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-[#94a3b8]">
            {editingId ? "Edit Listing" : "New Listing"}
          </p>
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="listing-name">{kind === "b2b" ? "Product Name" : "Title"}</Label>
              <Input id="listing-name" value={form.name} onChange={setField("name")} required />
            </div>
            {kind === "local" && (
              <div className="space-y-1.5">
                <Label htmlFor="listing-category">Category</Label>
                <Input id="listing-category" value={form.category} onChange={setField("category")} required />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="listing-price">Price</Label>
              <Input id="listing-price" value={form.price} onChange={setField("price")} placeholder="e.g. Inquire Bulk Quote" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="listing-qty">{kind === "b2b" ? "Quantity" : "MOQ"}</Label>
              <Input id="listing-qty" value={form.quantityOrMoq} onChange={setField("quantityOrMoq")} placeholder={kind === "b2b" ? "1 container" : "10 quintals"} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="listing-contact">Contact Phone</Label>
              <Input id="listing-contact" value={form.contact} onChange={setField("contact")} required placeholder="+2519xxxxxxxx" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="listing-email">Contact Email</Label>
              <Input id="listing-email" type="email" value={form.email} onChange={setField("email")} placeholder="sales@yourcompany.com" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="listing-image">Image URL</Label>
              <Input id="listing-image" value={form.image} onChange={setField("image")} placeholder="https://…" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="listing-description">Description</Label>
              <textarea
                id="listing-description"
                value={form.description}
                onChange={setField("description")}
                rows={3}
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                placeholder="Specs, quality grade, packaging, terms…"
              />
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <Button type="submit" disabled={submitting} className="gap-2">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingId ? "Save Changes" : "Submit Listing"}
              </Button>
              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={deletingId === editingId}
                  onClick={() => handleDelete(editingId)}
                  className="gap-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950"
                >
                  {deletingId === editingId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  Delete
                </Button>
              )}
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        </div>
      ) : listings.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-12 text-center">
          <Package className="h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="text-sm text-[#64748b] dark:text-slate-400">No listings yet. Create your first one above.</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {listings.map((listing) => {
            const title = isB2b(kind, listing) ? listing.productName : (listing as LocalListing).title;
            const meta = isB2b(kind, listing) ? listing.quantity : `MOQ: ${(listing as LocalListing).moq || "—"}`;
            const image = listing.image;
            return (
              <Card key={listing.id} className="flex items-center gap-3 p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={image} alt={title} className="h-full w-full object-cover" />
                  ) : (
                    <Package className="h-5 w-5 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#0f172a] dark:text-white">{title}</p>
                  <p className="truncate text-xs text-[#64748b] dark:text-slate-400">
                    {listing.price} {meta ? `· ${meta}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant="outline" className={`text-[10px] ${STATUS_COLORS[listing.status]}`}>
                    {listing.status}
                  </Badge>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => openEditForm(listing)}
                    className="h-8 w-8 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    disabled={deletingId === listing.id}
                    onClick={() => handleDelete(listing.id)}
                    className="h-8 w-8 text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
                  >
                    {deletingId === listing.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
