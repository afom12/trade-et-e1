"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Lock,
  LockOpen,
  Edit,
  RefreshCw,
  MapPin,
  Mail,
  Phone,
  ShieldCheck,
  Package,
  X,
  Star,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";

interface CompanyItem {
  id: string;
  displayName: string;
  legalName: string | null;
  businessTrack: string;
  city: string | null;
  region: string | null;
  countryCode: string;
  phone: string | null;
  email: string | null;
  status: "VERIFIED" | "PENDING_VERIFICATION" | "DRAFT" | "REJECTED" | "SUSPENDED";
  isTrustBadge?: boolean;
  createdAt: string;
  _count?: {
    b2bProducts?: number;
    localProducts?: number;
    members?: number;
  };
  /** Profile readiness (lib/company-readiness.ts). */
  readiness?: {
    percent: number;
    publicReady: boolean;
    missingRequired: string[];
  } | null;
}

export default function AdminSuppliersPage() {
  const { toast } = useToast();
  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [trackFilter, setTrackFilter] = useState<string>("ALL");

  // Add / Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<CompanyItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form Fields
  const [displayName, setDisplayName] = useState("");
  const [legalName, setLegalName] = useState("");
  const [businessTrack, setBusinessTrack] = useState("international_b2b");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [countryCode, setCountryCode] = useState("ET");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"VERIFIED" | "PENDING_VERIFICATION" | "DRAFT" | "REJECTED">("VERIFIED");

  // Delete Confirmation Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingCompany, setDeletingCompany] = useState<CompanyItem | null>(null);
  const [lockReason, setLockReason] = useState("");
  const [locking, setLocking] = useState(false);

  const fetchCompanies = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (trackFilter !== "ALL") params.set("track", trackFilter);

      const res = await fetch(`/api/admin/companies?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setCompanies(data.companies || []);
      } else {
        toast({ title: "Failed to load companies", description: data.error, variant: "destructive" });
      }
    } catch (err) {
      console.error("Error loading companies:", err);
      toast({ title: "Connection error", description: "Failed to load companies list.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, trackFilter, toast]);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  const resetForm = () => {
    setEditingCompany(null);
    setDisplayName("");
    setLegalName("");
    setBusinessTrack("international_b2b");
    setCity("");
    setRegion("");
    setCountryCode("ET");
    setPhone("");
    setEmail("");
    setStatus("VERIFIED");
  };

  const openEditModal = (company: CompanyItem) => {
    setEditingCompany(company);
    setDisplayName(company.displayName);
    setLegalName(company.legalName || "");
    setBusinessTrack(company.businessTrack);
    setCity(company.city || "");
    setRegion(company.region || "");
    setCountryCode(company.countryCode || "ET");
    setPhone(company.phone || "");
    setEmail(company.email || "");
    // A locked seller's status is managed by the lock, not this form.
    setStatus(company.status === "SUSPENDED" ? "PENDING_VERIFICATION" : company.status);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      toast({ title: "Validation Error", description: "Company name is required.", variant: "destructive" });
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        displayName: displayName.trim(),
        legalName: legalName.trim() || undefined,
        businessTrack,
        city: city.trim() || undefined,
        region: region.trim() || undefined,
        countryCode: countryCode.trim().toUpperCase() || "ET",
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        // Sending a status for a locked seller is refused by the API; leave it to the lock.
        ...(editingCompany?.status === "SUSPENDED" ? {} : { status }),
      };

      const url = editingCompany ? `/api/admin/companies/${editingCompany.id}` : "/api/admin/companies";
      const method = editingCompany ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        toast({
          title: editingCompany ? "Supplier Updated" : "Supplier Created",
          description: `${displayName} has been saved successfully.`,
        });
        setModalOpen(false);
        resetForm();
        fetchCompanies();
      } else {
        toast({ title: "Save Failed", description: data.error || "An error occurred.", variant: "destructive" });
      }
    } catch (err) {
      console.error("Submit supplier error:", err);
      toast({ title: "Save Failed", description: "Please check your connection.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleVerification = async (company: CompanyItem) => {
    const newStatus = company.status === "VERIFIED" ? "DRAFT" : "VERIFIED";

    // Optimistic UI Update (Instant response)
    setCompanies((prev) =>
      prev.map((c) => (c.id === company.id ? { ...c, status: newStatus } : c))
    );

    try {
      const res = await fetch(`/api/admin/companies/${company.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        toast({
          title: newStatus === "VERIFIED" ? "Supplier Verified" : "Supplier Status Updated",
          description: `${company.displayName} status is now ${newStatus}.`,
        });
      } else {
        // Revert optimistic update on failure
        setCompanies((prev) =>
          prev.map((c) => (c.id === company.id ? { ...c, status: company.status } : c))
        );
        const data = await res.json();
        toast({ title: "Update Failed", description: data.error, variant: "destructive" });
      }
    } catch (err) {
      // Revert optimistic update on error
      setCompanies((prev) =>
        prev.map((c) => (c.id === company.id ? { ...c, status: company.status } : c))
      );
      toast({ title: "Error", description: "Could not toggle verification status.", variant: "destructive" });
    }
  };

  const handleToggleFeatured = async (company: CompanyItem) => {
    const newFeatured = !company.isTrustBadge;
    const newStatus = newFeatured ? "VERIFIED" : company.status;

    // Optimistic UI Update (Instant response)
    setCompanies((prev) =>
      prev.map((c) => (c.id === company.id ? { ...c, isTrustBadge: newFeatured, status: newStatus } : c))
    );

    try {
      const res = await fetch(`/api/admin/companies/${company.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isTrustBadge: newFeatured, status: newStatus }),
      });
      if (res.ok) {
        toast({
          title: newFeatured ? "Featured on Home Page" : "Removed from Home Featured",
          description: `${company.displayName} is ${
            newFeatured
              ? company.readiness?.publicReady === false
                ? "now verified and featured. It is listed on the home page after companies with complete profiles until its own is complete."
                : "now verified and featured on the home page."
              : "no longer featured."
          }`,
        });
      } else {
        // Revert optimistic update on failure
        setCompanies((prev) =>
          prev.map((c) => (c.id === company.id ? { ...c, isTrustBadge: company.isTrustBadge, status: company.status } : c))
        );
        const data = await res.json();
        toast({ title: "Update Failed", description: data.error, variant: "destructive" });
      }
    } catch (err) {
      // Revert optimistic update on error
      setCompanies((prev) =>
        prev.map((c) => (c.id === company.id ? { ...c, isTrustBadge: company.isTrustBadge, status: company.status } : c))
      );
      toast({ title: "Error", description: "Could not toggle home featured status.", variant: "destructive" });
    }
  };

  // Companies are never deleted (their documents, products, packages and
  // payments must be kept). Locking hides a seller and is fully reversible.
  const handleLockToggle = async () => {
    if (!deletingCompany) return;
    const unlocking = deletingCompany.status === "SUSPENDED";
    if (!unlocking && lockReason.trim().length < 5) {
      toast({ title: "Reason required", description: "Write the reason the seller will see (at least 5 characters).", variant: "destructive" });
      return;
    }
    try {
      setLocking(true);
      const res = await fetch(`/api/admin/companies/${deletingCompany.id}/lock`, {
        method: unlocking ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: unlocking ? undefined : JSON.stringify({ reason: lockReason.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast({
          title: unlocking ? "Seller unlocked" : "Seller locked",
          description: unlocking
            ? `${deletingCompany.displayName}'s listings, posting and messaging are restored.`
            : `${deletingCompany.displayName} is hidden from the marketplace. Nothing was deleted.`,
        });
        setDeleteModalOpen(false);
        setDeletingCompany(null);
        setLockReason("");
        fetchCompanies();
      } else {
        toast({ title: unlocking ? "Unlock failed" : "Lock failed", description: data.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Could not change the seller lock.", variant: "destructive" });
    } finally {
      setLocking(false);
    }
  };

  return (
    <div className="space-y-6 w-full min-w-0 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="h-6 w-6 text-[#0b4627] dark:text-emerald-400 shrink-0" />
            Supplier & Company Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-2xl">
            Add, verify, and manage suppliers across International B2B and Local Marketplaces. Verified companies appear on the Home Page verified suppliers list; complete profiles (logo, tagline, About text, city, contact and an approved product) are shown first.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => fetchCompanies()}
            variant="outline"
            size="sm"
            className="gap-1.5 border-slate-200 text-[#0b4627] hover:bg-slate-50 text-xs font-medium dark:border-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
          <Button
            asChild
            size="sm"
            className="gap-1.5 bg-[#0b4627] hover:bg-[#08351d] text-white text-xs font-medium shadow-sm"
          >
            <Link href="/dashboard/suppliers/new">
              <Plus className="h-4 w-4" /> Add Supplier Company
            </Link>
          </Button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <Card className="border-slate-200/80 dark:border-slate-800 shadow-2xs">
        <CardContent className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search company name, city, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs h-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 text-xs px-3 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-normal focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="VERIFIED">Verified Only</option>
              <option value="PENDING_VERIFICATION">Pending Verification</option>
              <option value="DRAFT">Draft</option>
              <option value="REJECTED">Rejected</option>
            </select>

            <select
              value={trackFilter}
              onChange={(e) => setTrackFilter(e.target.value)}
              className="h-9 text-xs px-3 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-normal focus:outline-none"
            >
              <option value="ALL">All Marketplace Tracks</option>
              <option value="international_b2b">International B2B</option>
              <option value="local_ecommerce">Local Marketplace</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Companies List Table */}
      <Card className="border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
        <CardHeader className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-800 py-3.5 px-4 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
              Registered & Admin Suppliers ({companies.length})
            </CardTitle>
            <CardDescription className="text-[11px] text-slate-500">
              Verified suppliers are highlighted and featured on platform landing pages.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/70 dark:bg-slate-900/70 text-[11px] font-medium tracking-wide">
                <TableHead>Company Name</TableHead>
                <TableHead>Track & Location</TableHead>
                <TableHead>Contact Info</TableHead>
                <TableHead>Products</TableHead>
                <TableHead>Profile</TableHead>
                <TableHead>Verification Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-xs text-slate-400">
                    Loading suppliers list...
                  </TableCell>
                </TableRow>
              ) : companies.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-xs text-slate-400">
                    No suppliers found matching your criteria.
                  </TableCell>
                </TableRow>
              ) : (
                companies.map((company) => {
                  const b2bCount = company._count?.b2bProducts ?? 0;
                  const localCount = company._count?.localProducts ?? 0;
                  const totalProducts = b2bCount + localCount;

                  return (
                    <TableRow key={company.id} className="text-xs hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                      <TableCell className="text-slate-900 dark:text-white">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-950 text-[#0b4627] dark:text-emerald-400 font-medium text-xs shrink-0">
                            {company.displayName.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900 dark:text-white">{company.displayName}</p>
                            {company.legalName && company.legalName !== company.displayName && (
                              <p className="text-[10px] text-slate-400 font-medium">{company.legalName}</p>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="space-y-1">
                          <Badge variant="outline" className="text-[10px] uppercase font-medium tracking-wide py-0.5 px-2">
                            {company.businessTrack === "international_b2b" ? "International B2B" : "Local B2C/B2B"}
                          </Badge>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                            <span>{[company.city, company.region, company.countryCode].filter(Boolean).join(", ") || "Ethiopia"}</span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                          {company.email ? (
                            <div className="flex items-center gap-1.5">
                              <Mail className="h-3 w-3 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[160px]">{company.email}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">No email</span>
                          )}
                          {company.phone && (
                            <div className="flex items-center gap-1.5">
                              <Phone className="h-3 w-3 text-slate-400 shrink-0" />
                              <span>{company.phone}</span>
                            </div>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-medium">
                          <Package className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          <span>{totalProducts} Listing{totalProducts === 1 ? "" : "s"}</span>
                        </div>
                      </TableCell>

                      <TableCell>
                        {company.readiness ? (
                          <Link
                            href={`/dashboard/suppliers/${company.id}`}
                            className="group block w-[130px] space-y-1"
                            title={
                              company.readiness.publicReady
                                ? "Complete: shown first in public supplier lists"
                                : company.status === "VERIFIED"
                                  ? `Listed after complete profiles. Missing: ${company.readiness.missingRequired.join(", ")}`
                                  : `Not listed (not verified). Missing: ${company.readiness.missingRequired.join(", ")}`
                            }
                          >
                            <div className="flex items-center justify-between text-[10.5px] font-medium">
                              <span
                                className={
                                  company.readiness.publicReady
                                    ? "text-emerald-700 dark:text-emerald-400"
                                    : "text-amber-700 dark:text-amber-400"
                                }
                              >
                                {company.readiness.publicReady
                                  ? "Complete"
                                  : company.status === "VERIFIED"
                                    ? `Incomplete · ${company.readiness.missingRequired.length} left`
                                    : "Not listed"}
                              </span>
                              <span className="text-slate-500">{company.readiness.percent}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                              <div
                                className={`h-full rounded-full ${
                                  company.readiness.publicReady ? "bg-emerald-500" : "bg-amber-500"
                                }`}
                                style={{ width: `${company.readiness.percent}%` }}
                              />
                            </div>
                            <span className="block text-[10px] font-medium text-[#0b4627] group-hover:underline dark:text-emerald-400">
                              {company.readiness.publicReady ? "Manage profile" : "Continue setup →"}
                            </span>
                          </Link>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          {company.status === "VERIFIED" ? (
                            <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800 text-[10.5px] font-medium tracking-wide flex items-center gap-1 w-fit">
                              <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" /> VERIFIED
                            </Badge>
                          ) : company.status === "PENDING_VERIFICATION" ? (
                            <Badge className="bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 text-[10.5px] font-medium tracking-wide flex items-center gap-1 w-fit">
                              <Clock className="h-3 w-3 text-amber-600 shrink-0" /> PENDING
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[10.5px] font-medium tracking-wide w-fit">
                              {company.status}
                            </Badge>
                          )}
                          {company.isTrustBadge && (
                            <span title="Featured on Main Home Page">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500 shrink-0" />
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            asChild
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                            title="Manage Full Company Profile"
                          >
                            <Link href={`/dashboard/suppliers/${company.id}`}>
                              <Building2 className="h-3.5 w-3.5" />
                            </Link>
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleToggleFeatured(company)}
                            className={`h-7 w-7 transition-all ${
                              company.isTrustBadge
                                ? "bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-400"
                                : "text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            }`}
                            title={company.isTrustBadge ? "Featured on Home Page (Click to unfeature)" : "Feature on Home Page"}
                          >
                            <Star className={`h-4 w-4 ${company.isTrustBadge ? "fill-amber-400 text-amber-500" : ""}`} />
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleToggleVerification(company)}
                            className="h-7 text-[10.5px] font-medium px-2 py-0"
                            title={company.status === "VERIFIED" ? "Mark Unverified" : "Mark Verified"}
                          >
                            <ShieldCheck className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                            {company.status === "VERIFIED" ? "Unverify" : "Verify"}
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditModal(company)}
                            className="h-7 w-7 text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                            title="Edit Supplier"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setDeletingCompany(company);
                              setLockReason("");
                              setDeleteModalOpen(true);
                            }}
                            className={
                              company.status === "SUSPENDED"
                                ? "h-7 w-7 text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50"
                                : "h-7 w-7 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                            }
                            title={company.status === "SUSPENDED" ? "Unlock seller" : "Lock seller (hide from marketplace)"}
                            aria-label={company.status === "SUSPENDED" ? "Unlock seller" : "Lock seller"}
                          >
                            {company.status === "SUSPENDED" ? <LockOpen className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add / Edit Modal Overlay */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-[#0b4627] dark:text-emerald-400" />
                <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                  {editingCompany ? "Edit Supplier Company" : "Add New Supplier Company"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div className="space-y-1.5">
                <Label htmlFor="displayName" className="font-medium">Company Display Name *</Label>
                <Input
                  id="displayName"
                  placeholder="e.g. Ermi Trading PLC"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="h-9 text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="legalName" className="font-medium">Legal Name</Label>
                  <Input
                    id="legalName"
                    placeholder="e.g. Ermi Trading PLC"
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="businessTrack" className="font-medium">Marketplace Track</Label>
                  <select
                    id="businessTrack"
                    value={businessTrack}
                    onChange={(e) => setBusinessTrack(e.target.value)}
                    className="h-9 text-xs w-full rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 px-3 font-normal text-slate-800 dark:text-slate-200"
                  >
                    <option value="international_b2b">International B2B</option>
                    <option value="local_ecommerce">Local Marketplace</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1.5">
                  <Label htmlFor="city" className="font-medium">City</Label>
                  <Input
                    id="city"
                    placeholder="e.g. Addis Ababa"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="region" className="font-medium">Region</Label>
                  <Input
                    id="region"
                    placeholder="e.g. Addis Ababa"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="countryCode" className="font-medium">Country Code</Label>
                  <Input
                    id="countryCode"
                    placeholder="e.g. ET"
                    maxLength={2}
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="h-9 text-xs uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="font-medium">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="supplier@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone" className="font-medium">Phone Number</Label>
                  <Input
                    id="phone"
                    placeholder="+251 91 123 4567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="status" className="font-medium">Verification Status</Label>
                {editingCompany?.status === "SUSPENDED" && (
                  <p className="text-[11px] text-rose-600">This seller is locked. Unlock it before changing its verification status.</p>
                )}
                <select
                  id="status"
                  value={status}
                  disabled={editingCompany?.status === "SUSPENDED"}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="h-9 text-xs w-full rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 px-3 font-normal text-slate-800 dark:text-slate-200"
                >
                  <option value="VERIFIED">Verified</option>
                  <option value="PENDING_VERIFICATION">Pending Verification</option>
                  <option value="DRAFT">Draft</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                  className="text-xs h-9"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#0b4627] hover:bg-[#08351d] text-white text-xs font-medium h-9"
                >
                  {submitting ? "Saving..." : editingCompany ? "Update Supplier" : "Create Supplier"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lock / unlock confirmation (companies are never deleted) */}
      {deleteModalOpen && deletingCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lock-dialog-title"
            className="relative w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
          >
            {deletingCompany.status === "SUSPENDED" ? (
              <>
                <h3 id="lock-dialog-title" className="text-base font-semibold tracking-tight text-emerald-700 flex items-center gap-2">
                  <LockOpen className="h-5 w-5" /> Unlock {deletingCompany.displayName}?
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Their listings become visible again and posting and messaging are restored. The seller is notified.
                </p>
              </>
            ) : (
              <>
                <h3 id="lock-dialog-title" className="text-base font-semibold tracking-tight text-rose-600 flex items-center gap-2">
                  <Lock className="h-5 w-5" /> Lock {deletingCompany.displayName}?
                </h3>
                <ul className="list-disc space-y-1 pl-5 text-xs text-slate-600 dark:text-slate-400">
                  <li>Their listings are hidden and posting and messaging are paused.</li>
                  <li>
                    <strong className="text-slate-900 dark:text-white">Nothing is deleted.</strong> Profile, documents, products,
                    packages and payment history are kept.
                  </li>
                  <li>You can unlock at any time to restore everything.</li>
                </ul>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200">Reason the seller will see</span>
                  <textarea
                    value={lockReason}
                    onChange={(e) => setLockReason(e.target.value)}
                    rows={3}
                    maxLength={500}
                    placeholder="e.g. Company created by mistake, or listings break marketplace rules."
                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </label>
              </>
            )}
            <div className="flex items-center justify-end gap-2 pt-2 border-t dark:border-slate-800">
              <Button variant="outline" onClick={() => setDeleteModalOpen(false)} disabled={locking} className="text-xs h-9">
                Cancel
              </Button>
              <Button
                variant={deletingCompany.status === "SUSPENDED" ? "default" : "destructive"}
                onClick={() => void handleLockToggle()}
                disabled={locking || (deletingCompany.status !== "SUSPENDED" && lockReason.trim().length < 5)}
                className="text-xs h-9 font-medium"
              >
                {locking ? "Working…" : deletingCompany.status === "SUSPENDED" ? "Unlock seller" : "Lock seller"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
