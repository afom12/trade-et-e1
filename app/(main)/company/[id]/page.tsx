"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  MapPin,
  Globe,
  Phone,
  Mail,
  ShieldCheck,
  CheckCircle2,
  Award,
  Sparkles,
  Package,
  FileText,
  MessageCircle,
  Share2,
  Calendar,
  Users,
  Lock,
  ArrowLeft,
  Loader2,
  Check,
  Star,
  Factory,
  Plane,
  Headphones,
  Clock,
  Send,
  CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SmartLeadModal } from "@/components/smart-lead-modal";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { useToast } from "@/hooks/use-toast";
import { redirectToInquirySignIn } from "@/lib/inquiry-auth";

/**
 * Public company storefront.
 *
 * Every value rendered here comes from the API: either content the company
 * entered in its dashboard profile editor, or a figure derived from its real
 * activity (approved listings, lead inbox, buyer reviews, verified documents).
 * When a company has not provided something, the section is omitted — this page
 * never fills gaps with sample copy, because buyers read it as fact.
 */

type ExportMarket = { name: string; share: string | null };
type CompanyUpdate = { date: string | null; message: string };
type LabelledEntry = { label: string; detail: string | null };

interface CompanyProfileData {
  id: string;
  legalName: string;
  displayName: string;
  tagline: string | null;
  description: string | null;
  profileGenerated: boolean;
  logoUrl: string | null;
  bannerUrl: string | null;
  aboutImageUrl: string | null;
  countryCode: string;
  region: string | null;
  city: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  registrationNo: string | null;
  tinNumber: string | null;
  status: string;
  isVerified: boolean;
  isTrustBadge: boolean;
  trustBadgeLevel: string | null;
  businessTrack: string;
  memberSince: string;

  yearEstablished: number | null;
  employeeCount: string | null;
  facilitiesCount: number | null;
  operatingHours: string | null;
  onTimeDeliveryRate: number | null;
  exportMarkets: ExportMarket[];
  exportCapabilities: string[];
  companyUpdates: CompanyUpdate[];
  certifications: LabelledEntry[];
  whyBuyReasons: string[];
  shippingTerms: string | null;
  packagingDetails: string | null;
  oemCapability: string | null;
  paymentTerms: string | null;

  exportMarketsCount: number;
  productsCount: number;
  b2bProductsCount: number;
  localProductsCount: number;
  teamSize: number;
  responseRate: number | null;
  avgResponseHours: number | null;
  totalInquiries: number;
  reviewCount: number;
  averageRating: number | null;

  viewerAccess: {
    unlocked: boolean;
    hasActiveSubscription: boolean;
    isPending: boolean;
    canUnlock: boolean;
    deskCurated: boolean;
    packageName: string | null;
    remaining: number | null;
    isUnlimited: boolean;
  };
  supplierHasActivePackage: boolean;
  verification: { status: string; verifiedAt: string | null } | null;
  documents: Array<{
    id: string;
    type: string;
    label: string;
    status: string;
    issueDate: string | null;
    expiryDate: string | null;
  }>;
  reviews: Array<{
    id: string;
    reviewerName: string;
    reviewerCountry: string;
    rating: number;
    comment: string;
    isVerifiedBuyer: boolean;
    createdAt: string;
  }>;
  b2bProducts: Array<{
    id: string;
    productName: string;
    slug: string | null;
    description: string | null;
    price: string | null;
    currency: string;
    quantity: string | null;
    image: string | null;
  }>;
  localProducts: Array<{
    id: string;
    title: string;
    slug: string | null;
    description: string | null;
    price: string | null;
    image: string | null;
  }>;
}

type TabId = "overview" | "products" | "documents" | "export" | "reviews" | "contact";

export default function PublicCompanyProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const companyId = resolvedParams.id;
  const { toast } = useToast();

  const [company, setCompany] = useState<CompanyProfileData | null>(null);
  // Set when the seller is locked by an admin: say so instead of "not found".
  const [unavailable, setUnavailable] = useState(false);
  // Set when the profile could not be loaded (server or network error), as opposed to not existing.
  const [loadFailed, setLoadFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>("overview");

  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [inquiryProduct, setInquiryProduct] = useState<string | null>(null);
  const [profileGatingModalOpen, setProfileGatingModalOpen] = useState(false);

  const [inlineInquiry, setInlineInquiry] = useState("");
  const [inlineName, setInlineName] = useState("");
  const [inlinePhone, setInlinePhone] = useState("");
  const [inlineEmail, setInlineEmail] = useState("");
  const [inlineCountry, setInlineCountry] = useState("Ethiopia");
  const [inlineSubmitting, setInlineSubmitting] = useState(false);

  const [reviewName, setReviewName] = useState("");
  const [reviewCountry, setReviewCountry] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const [unlocking, setUnlocking] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setLoadFailed(false);
      const res = await fetch(`/api/company/${encodeURIComponent(companyId)}`, { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.company) {
        setCompany(data.company);
      } else if (res.status === 404) {
        setUnavailable(data?.code === "SELLER_LOCKED");
      } else {
        // A server or database error is not "not found": offer a retry.
        setLoadFailed(true);
      }
    } catch (err) {
      console.error("Failed to load company profile:", err);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  /**
   * Opens the contact details for free. If the user is not signed in,
   * prompts them to sign in.
   */
  const handleRevealContact = async () => {
    if (!company) return;
    if (company.viewerAccess.unlocked) return;
    if (!company.viewerAccess.canUnlock) {
      setProfileGatingModalOpen(true);
      return;
    }

    setUnlocking(true);
    try {
      const res = await fetch("/api/buyer/suppliers/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId: company.id }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        toast({
          title: "Couldn't unlock supplier",
          description: data.error || "Please try again.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Supplier contact details revealed",
        description: `Full contact details for ${company.displayName} are now visible.`,
      });
      await loadProfile();
    } catch (err) {
      console.error("Failed to unlock supplier:", err);
      toast({
        title: "Couldn't unlock supplier",
        description: "Please check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setUnlocking(false);
    }
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast({
        title: "Link Copied!",
        description: "Company profile link copied to clipboard.",
      });
    }
  };

  const handleOpenContact = (productName?: string) => {
    setInquiryProduct(productName || null);
    setLeadModalOpen(true);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewComment.trim()) {
      toast({
        title: "Required Fields",
        description: "Please enter your name and review comment.",
        variant: "destructive",
      });
      return;
    }

    try {
      setReviewSubmitting(true);
      const res = await fetch(`/api/company/${encodeURIComponent(companyId)}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewerName: reviewName,
          reviewerCountry: reviewCountry,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });

      const data = await res.json();
      if (res.ok && data.review) {
        toast({
          title: "⭐ Review Submitted!",
          description: "Thank you for your rating and review.",
        });
        setCompany((prev) => {
          if (!prev) return prev;
          const reviews = [data.review, ...prev.reviews];
          const reviewCount = prev.reviewCount + 1;
          const ratingTotal = prev.averageRating
            ? prev.averageRating * prev.reviewCount + data.review.rating
            : data.review.rating;
          return {
            ...prev,
            reviews,
            reviewCount,
            averageRating: Number((ratingTotal / reviewCount).toFixed(1)),
          };
        });
        setReviewName("");
        setReviewComment("");
      } else {
        toast({
          title: "Submission Failed",
          description: data.error || "Could not submit review.",
          variant: "destructive",
        });
      }
    } catch (err) {
      console.error("Failed to submit review:", err);
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleInlineInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineInquiry.trim() || !inlineName.trim() || !inlinePhone.trim()) {
      toast({
        title: "Required Fields",
        description: "Please enter your message, full name, and contact phone number.",
        variant: "destructive",
      });
      return;
    }

    try {
      setInlineSubmitting(true);
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: inlineName.trim(),
          phone: inlinePhone.trim(),
          email: inlineEmail.trim() || undefined,
          itemRequested: `Inquiry for ${company?.displayName || "Supplier"}`,
          requestedAmount: "1 Bulk Order / RFQ",
          notes: `${inlineInquiry.trim()}\n\n[Buyer Country: ${inlineCountry}]`,
          track: company?.businessTrack || "international_b2b",
          source: "DIRECT_CONTACT",
          targetCompanyId: company?.id,
        }),
      });

      const data = await res.json();

      if (res.status === 401) {
        redirectToInquirySignIn();
        return;
      }

      if (res.ok) {
        toast({
          title: "🚀 Inquiry Sent!",
          description: `Your inquiry has been sent directly to ${company?.displayName || "the supplier"}'s leads inbox and email.`,
        });
        setInlineInquiry("");
        setInlineName("");
        setInlinePhone("");
        setInlineEmail("");
      } else {
        toast({
          title: "Sending Failed",
          description: data.error || "Could not send inquiry. Please try again.",
          variant: "destructive",
        });
      }
    } catch (err) {
      console.error("Failed to send inline inquiry:", err);
    } finally {
      setInlineSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center pt-6 sm:pt-8 pb-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
          <p className="text-xs font-semibold text-slate-500">Loading digital company profile...</p>
        </div>
      </div>
    );
  }

  if (!company && loadFailed) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-6 sm:pt-8 pb-20 px-4">
        <div className="max-w-md mx-auto text-center bg-white dark:bg-slate-900 rounded-xl p-8 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="h-16 w-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto text-slate-500">
            <Building2 className="h-8 w-8" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">We couldn&apos;t load this profile</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Something went wrong on our side. The company is still listed; please try again in a moment.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => void loadProfile()}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition"
            >
              Try again
            </button>
            <Link
              href="/marketplace/b2b/suppliers"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition"
            >
              <ArrowLeft className="h-4 w-4" />
              Browse suppliers
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-6 sm:pt-8 pb-20 px-4">
        <div className="max-w-md mx-auto text-center bg-white dark:bg-slate-900 rounded-xl p-8 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="h-16 w-16 bg-amber-50 dark:bg-amber-950/40 rounded-full flex items-center justify-center mx-auto text-amber-600">
            <Building2 className="h-8 w-8" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {unavailable ? "Seller temporarily unavailable" : "Company Profile Not Found"}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {unavailable
              ? "This seller's profile and listings are paused for now. Explore other suppliers meanwhile."
              : "The requested company profile could not be found or may be undergoing verification."}
          </p>
          <Link
            href="/marketplace/b2b/suppliers"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Browse Verified Suppliers
          </Link>
        </div>
      </div>
    );
  }

  const location = [company.city, company.region].filter(Boolean).join(", ");
  const hasExportSection =
    company.shippingTerms || company.packagingDetails || company.oemCapability || company.paymentTerms;
  const catalogEmpty = company.b2bProducts.length === 0 && company.localProducts.length === 0;

  // Trust signals are only rendered when there is something real behind them.
  const trustSignals = [
    company.isVerified && {
      icon: ShieldCheck,
      title: "Business Verified",
      detail: `Identity and registration reviewed by TradeEthiopia${
        company.verification?.verifiedAt
          ? ` on ${new Date(company.verification.verifiedAt).toLocaleDateString()}`
          : ""
      }`,
    },
    company.exportMarketsCount > 0 && {
      icon: Plane,
      title: `${company.exportMarketsCount} Export Market${company.exportMarketsCount === 1 ? "" : "s"}`,
      detail: company.exportMarkets.map((m) => m.name).slice(0, 4).join(", "),
    },
    company.responseRate !== null && {
      icon: Headphones,
      title: `${company.responseRate}% Response Rate`,
      detail:
        company.avgResponseHours !== null
          ? `Replies to buyer inquiries in about ${company.avgResponseHours}h`
          : `Across ${company.totalInquiries} buyer inquir${company.totalInquiries === 1 ? "y" : "ies"}`,
    },
    company.averageRating !== null && {
      icon: Star,
      title: `${company.averageRating} / 5.0 Buyer Rating`,
      detail: `From ${company.reviewCount} verified buyer review${company.reviewCount === 1 ? "" : "s"}`,
    },
  ].filter(Boolean) as Array<{ icon: typeof ShieldCheck; title: string; detail: string }>;

  // Highlights mirror what the company actually has on record.
  const highlights = [
    company.productsCount > 0 && {
      icon: Package,
      value: String(company.productsCount),
      label: company.productsCount === 1 ? "Listed Product" : "Listed Products",
    },
    company.exportMarketsCount > 0 && {
      icon: Globe,
      value: String(company.exportMarketsCount),
      label: "Export Markets",
    },
    company.facilitiesCount !== null && {
      icon: Factory,
      value: String(company.facilitiesCount),
      label: company.facilitiesCount === 1 ? "Facility" : "Facilities",
    },
    company.employeeCount && { icon: Users, value: company.employeeCount, label: "Team Size" },
    company.onTimeDeliveryRate !== null && {
      icon: CheckCircle2,
      value: `${company.onTimeDeliveryRate}%`,
      label: "On-time Shipment",
    },
  ].filter(Boolean) as Array<{ icon: typeof Package; value: string; label: string }>;

  const tabs: Array<{ id: TabId; label: string; icon: typeof Building2; show: boolean }> = [
    { id: "overview", label: "Company Overview", icon: Building2, show: true },
    {
      id: "products",
      label: `Product Catalog (${company.productsCount})`,
      icon: Package,
      show: true,
    },
    {
      id: "documents",
      label: `Certifications (${company.certifications.length + company.documents.length})`,
      icon: Award,
      show: company.certifications.length + company.documents.length > 0,
    },
    { id: "export", label: "Export Capability", icon: Globe, show: Boolean(hasExportSection) },
    { id: "reviews", label: `Reviews (${company.reviewCount})`, icon: Star, show: true },
    { id: "contact", label: "Contact & Trade Desk", icon: Phone, show: true },
  ];
  const visibleTabs = tabs.filter((tab) => tab.show);

  return (
    <div className="min-h-screen bg-[#f4f6f9] dark:bg-slate-950 font-sans flex flex-col justify-between">
      <div>
        {/* ── 1. HERO COVER HEADER ── */}
        <div className="relative bg-[#0c182a] text-white overflow-hidden">
          {company.bannerUrl && (
            <div
              className="absolute inset-0 bg-cover bg-center opacity-40 mix-blend-overlay"
              style={{ backgroundImage: `url(${company.bannerUrl})` }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0c182a] via-[#0c182a]/90 to-[#0c182a]/80" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-4">
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
              {company.isVerified ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/90 border border-white/10 text-[11px] font-bold text-emerald-400 shadow-xs">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Verified TradeEthiopia Storefront</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/90 border border-white/10 text-[11px] font-bold text-slate-300 shadow-xs">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Verification In Progress</span>
                </div>
              )}

              <button
                onClick={handleShare}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/80 border border-white/10 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 transition"
              >
                <Share2 className="w-3.5 h-3.5" /> Share
              </button>
            </div>

            {/* Identity Row */}
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 pt-1">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                {/* Logo */}
                <div className="relative h-24 w-24 sm:h-28 sm:w-28 rounded-2xl bg-white dark:bg-slate-900 p-2.5 shadow-xl ring-2 ring-white/20 dark:ring-slate-900 flex items-center justify-center shrink-0 overflow-hidden">
                  {company.logoUrl ? (
                    <img
                      src={company.logoUrl}
                      alt={company.displayName}
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <Building2 className="h-10 w-10 text-slate-400" />
                  )}
                  {company.isVerified && (
                    <span className="absolute bottom-1 right-1 h-4.5 w-4.5 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-md">
                      <Check className="h-2.5 w-2.5 text-white font-black" />
                    </span>
                  )}
                </div>

                {/* Title & Metadata */}
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                      {company.displayName}
                    </h1>
                    {company.trustBadgeLevel && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[11px] font-black uppercase tracking-wide">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {company.trustBadgeLevel}
                      </span>
                    )}
                  </div>

                  {company.isVerified && (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>Verified Trade Supplier in {company.countryCode}</span>
                    </div>
                  )}

                  {company.tagline && (
                    <p className="text-xs text-slate-300 max-w-2xl font-medium leading-relaxed">
                      {company.tagline}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 pt-1 font-medium">
                    {location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-emerald-400 shrink-0" /> {location}, {company.countryCode}
                      </span>
                    )}
                    {company.yearEstablished && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-amber-400 shrink-0" /> Est. {company.yearEstablished}
                      </span>
                    )}
                    {company.employeeCount && (
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-sky-400 shrink-0" /> {company.employeeCount}
                      </span>
                    )}
                    {company.productsCount > 0 && (
                      <span className="flex items-center gap-1">
                        <Package className="h-3.5 w-3.5 text-purple-400 shrink-0" /> {company.productsCount}{" "}
                        {company.productsCount === 1 ? "Product" : "Products"}
                      </span>
                    )}
                    {company.averageRating !== null && (
                      <span className="flex items-center gap-1 text-amber-950 bg-amber-400 px-2 py-0.5 rounded text-[11px] font-black">
                        <Star className="h-3 w-3 fill-amber-950" /> {company.averageRating}/5.0 ({company.reviewCount})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto shrink-0">
                <Button
                  onClick={() => handleOpenContact()}
                  className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5 px-5 rounded-lg shadow-md gap-2"
                >
                  <MessageCircle className="h-4 w-4" /> Send Inquiry / RFQ
                </Button>
                <Button
                  onClick={() => setProfileGatingModalOpen(true)}
                  variant="outline"
                  className="flex-1 sm:flex-initial border-slate-700 bg-slate-900/90 hover:bg-slate-800 text-slate-200 text-xs font-bold py-2.5 px-4 rounded-lg gap-2"
                >
                  <Phone className="h-4 w-4 text-emerald-400" /> Contact Supplier
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* ── 2. TRUST SIGNALS ── */}
        {trustSignals.length > 0 && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-3 sm:mt-4 relative z-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
              {trustSignals.map((signal) => (
                <div
                  key={signal.title}
                  className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center gap-3"
                >
                  <div className="h-10 w-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center shrink-0">
                    <signal.icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">{signal.title}</h4>
                    <p className="text-[11px] text-slate-500 leading-tight line-clamp-2">{signal.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── 3. MAIN TWO-COLUMN CONTAINER ── */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Tabs */}
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar pb-0 mb-5">
            {visibleTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap ${
                  activeTab === tab.id
                    ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 bg-white dark:bg-slate-900 rounded-t-lg shadow-2xs"
                    : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                <tab.icon className="h-3.5 w-3.5" /> {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* ── LEFT COLUMN ── */}
            <div className="lg:col-span-8 space-y-5">
              {/* TAB 1: OVERVIEW */}
              {activeTab === "overview" && (
                <>
                  {company.description && (
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        About {company.displayName}
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                        <div className={company.aboutImageUrl ? "sm:col-span-8" : "sm:col-span-12"}>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium whitespace-pre-line">
                            {company.description}
                            {company.profileGenerated && (
                              <span className="mt-3 block text-[11px] font-semibold text-slate-400">
                                Platform-generated summary based on verified company and listing data.
                              </span>
                            )}
                          </p>
                        </div>

                        {company.aboutImageUrl && (
                          <div className="sm:col-span-4 rounded-lg bg-slate-100 dark:bg-slate-800 h-32 overflow-hidden border border-slate-200 dark:border-slate-700">
                            <img
                              src={company.aboutImageUrl}
                              alt={`${company.displayName} facility`}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {highlights.length > 0 && (
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">Company Highlights</h3>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-center">
                        {highlights.map((item) => (
                          <div
                            key={item.label}
                            className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1"
                          >
                            <item.icon className="h-4 w-4 mx-auto text-emerald-600" />
                            <p className="text-xs font-black text-slate-900 dark:text-white break-words">
                              {item.value}
                            </p>
                            <p className="text-[10px] text-slate-400 font-medium">{item.label}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Featured Products */}
                  {!catalogEmpty && (
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Featured Products</h3>
                        <button
                          onClick={() => setActiveTab("products")}
                          className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-1"
                        >
                          View all products →
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                        {company.b2bProducts.slice(0, 4).map((p) => (
                          <ProductCard
                            key={p.id}
                            image={p.image}
                            name={p.productName}
                            price={p.price ? `${p.currency} ${p.price}` : null}
                            priceLabel="FOB Price"
                            quantity={p.quantity}
                            onInquire={() => handleOpenContact(p.productName)}
                          />
                        ))}
                        {company.b2bProducts.length < 4 &&
                          company.localProducts.slice(0, 4 - company.b2bProducts.length).map((p) => (
                            <ProductCard
                              key={p.id}
                              image={p.image}
                              name={p.title}
                              price={p.price ? `ETB ${p.price}` : null}
                              priceLabel="Price"
                              quantity={null}
                              onInquire={() => handleOpenContact(p.title)}
                            />
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Export markets / capabilities / updates */}
                  {(company.exportMarkets.length > 0 ||
                    company.exportCapabilities.length > 0 ||
                    company.companyUpdates.length > 0) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {company.exportMarkets.length > 0 && (
                        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 space-y-2.5">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                            Export Markets
                          </h4>
                          <div className="space-y-1.5 text-xs">
                            {company.exportMarkets.map((market, idx) => (
                              <div key={`${market.name}-${idx}`} className="flex items-center justify-between gap-2">
                                <span className="text-slate-600 dark:text-slate-400 truncate font-medium">
                                  {market.name}
                                </span>
                                {market.share && (
                                  <span className="font-bold text-slate-900 dark:text-white shrink-0">
                                    {market.share}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {company.exportCapabilities.length > 0 && (
                        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 space-y-2.5">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                            Export Capabilities
                          </h4>
                          <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                            {company.exportCapabilities.map((capability, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-px" />
                                <span>{capability}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {company.companyUpdates.length > 0 && (
                        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 space-y-2.5">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                            Company Updates
                          </h4>
                          <div className="space-y-2 text-[11px]">
                            {company.companyUpdates.map((update, idx) => (
                              <div key={idx}>
                                {update.date && (
                                  <span className="text-[10px] text-slate-400 font-bold">{update.date}</span>
                                )}
                                <p className="text-slate-700 dark:text-slate-300 font-medium leading-tight">
                                  {update.message}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {!company.description && highlights.length === 0 && catalogEmpty && (
                    <EmptyState
                      icon={Building2}
                      title="This storefront is still being set up"
                      description={`${company.displayName} has not published its company details yet. You can still send an inquiry using the form on this page.`}
                    />
                  )}
                </>
              )}

              {/* TAB 2: PRODUCT CATALOG */}
              {activeTab === "products" && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-6">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Complete Product Catalog ({company.productsCount})
                    </h3>
                    <p className="text-xs text-slate-500">
                      All approved listings published by {company.displayName}
                    </p>
                  </div>

                  {catalogEmpty ? (
                    <EmptyState
                      icon={Package}
                      title="No products listed yet"
                      description="This supplier has not published any approved listings. Send an inquiry to ask what they can supply."
                    />
                  ) : (
                    <div className="space-y-6">
                      {company.b2bProducts.length > 0 && (
                        <section className="space-y-3">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            International B2B ({company.b2bProductsCount})
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                            {company.b2bProducts.map((p) => (
                              <ProductCard
                                key={p.id}
                                image={p.image}
                                name={p.productName}
                                badge="International B2B"
                                price={p.price ? `${p.currency} ${p.price}` : null}
                                priceLabel="FOB Price"
                                quantity={p.quantity}
                                onInquire={() => handleOpenContact(p.productName)}
                              />
                            ))}
                          </div>
                        </section>
                      )}

                      {company.localProducts.length > 0 && (
                        <section className="space-y-3">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Local Marketplace ({company.localProductsCount})
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                            {company.localProducts.map((p) => (
                              <ProductCard
                                key={p.id}
                                image={p.image}
                                name={p.title}
                                badge="Local Marketplace"
                                price={p.price ? `ETB ${p.price}` : null}
                                priceLabel="Price"
                                quantity={null}
                                onInquire={() => handleOpenContact(p.title)}
                              />
                            ))}
                          </div>
                        </section>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: CERTIFICATIONS & VERIFIED DOCUMENTS */}
              {activeTab === "documents" && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-6">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Award className="h-5 w-5 text-emerald-600" /> Certifications &amp; Verified Documents
                    </h3>
                    <p className="text-xs text-slate-500">
                      Certifications declared by the company, and business documents reviewed and approved by
                      TradeEthiopia
                    </p>
                  </div>

                  {company.documents.length > 0 && (
                    <section className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Verified by TradeEthiopia ({company.documents.length})
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {company.documents.map((doc) => (
                          <div
                            key={doc.id}
                            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-start gap-3.5"
                          >
                            <div className="h-10 w-10 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center shrink-0">
                              <ShieldCheck className="h-5 w-5" />
                            </div>
                            <div className="min-w-0 space-y-1">
                              <h4 className="text-xs font-bold text-slate-900 dark:text-white">{doc.label}</h4>
                              <span className="inline-block text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                                VERIFIED
                              </span>
                              {doc.expiryDate && (
                                <p className="text-[10px] text-slate-500 font-medium">
                                  Valid until {new Date(doc.expiryDate).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {company.certifications.length > 0 && (
                    <section className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Declared by the supplier ({company.certifications.length})
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {company.certifications.map((cert, idx) => (
                          <div
                            key={`${cert.label}-${idx}`}
                            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-start gap-3.5"
                          >
                            <div className="h-10 w-10 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                              <FileText className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-xs font-bold text-slate-900 dark:text-white">{cert.label}</h4>
                              {cert.detail && (
                                <p className="text-[11px] text-slate-500 font-medium">{cert.detail}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Supplier-declared certifications have not been independently audited by TradeEthiopia.
                      </p>
                    </section>
                  )}
                </div>
              )}

              {/* TAB 4: EXPORT CAPABILITY */}
              {activeTab === "export" && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-6">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Globe className="h-5 w-5 text-emerald-600" /> Export Capability &amp; Logistics
                    </h3>
                    <p className="text-xs text-slate-500">
                      Trade terms, shipping, packaging, and production capability as stated by {company.displayName}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    {company.shippingTerms && (
                      <CapabilityCard icon={Plane} title="Shipping & Logistics Terms" body={company.shippingTerms} />
                    )}
                    {company.packagingDetails && (
                      <CapabilityCard icon={Package} title="Packaging & Warehousing" body={company.packagingDetails} />
                    )}
                    {company.oemCapability && (
                      <CapabilityCard
                        icon={Factory}
                        title="OEM & Private Label Manufacturing"
                        body={company.oemCapability}
                      />
                    )}
                    {company.paymentTerms && (
                      <CapabilityCard icon={CreditCard} title="Payment Terms" body={company.paymentTerms} />
                    )}
                  </div>
                </div>
              )}

              {/* TAB 5: REVIEWS */}
              {activeTab === "reviews" && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-6">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Star className="h-5 w-5 fill-amber-400 text-amber-400" /> Customer Reviews ({company.reviewCount})
                      </h3>
                      <p className="text-xs text-slate-500">Feedback submitted by buyers on TradeEthiopia</p>
                    </div>

                    {company.averageRating !== null && (
                      <div className="flex items-center gap-3 bg-amber-50 dark:bg-amber-950/40 p-3 rounded-xl border border-amber-200 dark:border-amber-800/50">
                        <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
                          {company.averageRating}
                        </span>
                        <div>
                          <div className="flex text-amber-400 text-sm">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <span key={i} className={i < Math.round(company.averageRating!) ? "" : "opacity-25"}>
                                ★
                              </span>
                            ))}
                          </div>
                          <p className="text-[10px] text-slate-500 font-semibold">
                            {company.reviewCount} buyer {company.reviewCount === 1 ? "rating" : "ratings"}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    {company.reviews.length === 0 ? (
                      <EmptyState
                        icon={Star}
                        title="No reviews yet"
                        description="Be the first buyer to review this supplier using the form below."
                      />
                    ) : (
                      company.reviews.map((r) => (
                        <div
                          key={r.id}
                          className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-slate-900 dark:text-white">{r.reviewerName}</span>
                              {r.reviewerCountry && <span className="text-xs text-slate-500">{r.reviewerCountry}</span>}
                              {r.isVerifiedBuyer && (
                                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
                                  Verified Buyer
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 font-medium">
                              {new Date(r.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex text-amber-400 text-xs">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <span key={i} className={i < r.rating ? "" : "opacity-25"}>
                                ★
                              </span>
                            ))}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                            {r.comment}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Submit review */}
                  <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                      Write a Review
                    </h4>

                    <form onSubmit={handleReviewSubmit} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 block">
                            Your Name / Company
                          </label>
                          <input
                            type="text"
                            value={reviewName}
                            onChange={(e) => setReviewName(e.target.value)}
                            placeholder="e.g. Global Traders Ltd"
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-xs bg-transparent focus:ring-2 focus:ring-emerald-500 font-medium"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 block">
                            Country
                          </label>
                          <input
                            type="text"
                            value={reviewCountry}
                            onChange={(e) => setReviewCountry(e.target.value)}
                            placeholder="e.g. Germany"
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-xs bg-transparent focus:ring-2 focus:ring-emerald-500 font-medium"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 block">
                            Rating
                          </label>
                          <select
                            value={reviewRating}
                            onChange={(e) => setReviewRating(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-xs bg-transparent focus:ring-2 focus:ring-emerald-500 font-medium"
                          >
                            <option value={5}>★★★★★ (5/5 Excellent)</option>
                            <option value={4}>★★★★ (4/5 Very Good)</option>
                            <option value={3}>★★★ (3/5 Good)</option>
                            <option value={2}>★★ (2/5 Fair)</option>
                            <option value={1}>★ (1/5 Poor)</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 block">
                          Feedback
                        </label>
                        <textarea
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Share your experience working with this supplier..."
                          rows={3}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-xs bg-transparent focus:ring-2 focus:ring-emerald-500 font-medium"
                        />
                      </div>

                      <Button
                        type="submit"
                        disabled={reviewSubmitting}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 px-5 rounded-lg gap-2"
                      >
                        {reviewSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Star className="h-4 w-4" />}
                        Submit Review
                      </Button>
                    </form>
                  </div>
                </div>
              )}

              {/* TAB 6: CONTACT */}
              {activeTab === "contact" && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-6">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Phone className="h-5 w-5 text-emerald-600" /> Contact &amp; Trade Desk
                    </h3>
                    <p className="text-xs text-slate-500">Reach the sales department for {company.displayName}</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    {(company.addressLine1 || location) && (
                      <InfoTile label="Headquarters Address">
                        {[company.addressLine1, company.addressLine2, location, company.countryCode]
                          .filter(Boolean)
                          .join(", ")}
                      </InfoTile>
                    )}
                    {company.operatingHours && (
                      <InfoTile label="Operating Hours">{company.operatingHours}</InfoTile>
                    )}
                    {company.website && (
                      <InfoTile label="Website">
                        {/* Locked viewers receive a masked string, not a URL — linking it would produce a dead link. */}
                        {company.viewerAccess.unlocked ? (
                          <a
                            href={company.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-600 hover:underline break-all"
                          >
                            {company.website}
                          </a>
                        ) : (
                          <span className="break-all">{company.website}</span>
                        )}
                      </InfoTile>
                    )}
                    <InfoTile label="Member Since">
                      {new Date(company.memberSince).toLocaleDateString(undefined, {
                        month: "long",
                        year: "numeric",
                      })}
                    </InfoTile>
                  </div>

                  <Button
                    onClick={() => handleOpenContact()}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-xs gap-2"
                  >
                    <MessageCircle className="h-4 w-4" /> Send Direct RFQ Inquiry
                  </Button>
                </div>
              )}
            </div>

            {/* ── RIGHT SIDEBAR ── */}
            <div className="lg:col-span-4 space-y-5">
              {/* Quick Facts */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3.5">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Quick Facts
                </h4>

                <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <div className="h-9 w-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center shrink-0">
                    <Building2 className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h5 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {company.displayName}
                    </h5>
                    <span
                      className={`text-[10px] font-bold ${
                        company.isVerified ? "text-emerald-600" : "text-amber-600"
                      }`}
                    >
                      {company.isVerified ? "Verified Supplier" : "Verification Pending"}
                    </span>
                  </div>
                </div>

                {/* Contact details are masked server-side until this viewer has
                    unlocked the supplier with a sourcing package. */}
                <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    {company.viewerAccess.unlocked && company.phone ? (
                      <a href={`tel:${company.phone}`} className="font-semibold hover:underline">
                        {company.phone}
                      </a>
                    ) : (
                      <span className="font-semibold">{company.phone ?? "Not provided"}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    {company.viewerAccess.unlocked && company.email ? (
                      <a href={`mailto:${company.email}`} className="font-semibold truncate hover:underline">
                        {company.email}
                      </a>
                    ) : (
                      <span className="font-semibold truncate">{company.email ?? "Not provided"}</span>
                    )}
                  </div>

                  {location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span className="font-semibold">
                        {location}, {company.countryCode}
                      </span>
                    </div>
                  )}

                  {company.viewerAccess.unlocked ? (
                    <p className="mt-1 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-2 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> Unlocked with your package
                    </p>
                  ) : (
                    <Button
                      onClick={handleRevealContact}
                      disabled={unlocking}
                      variant="outline"
                      className="w-full text-xs font-bold border-emerald-600 text-emerald-600 hover:bg-emerald-50 rounded-lg mt-1"
                    >
                      {unlocking ? "Unlocking…" : "View Full Contact Details"}
                    </Button>
                  )}

                  {company.viewerAccess.canUnlock && !company.viewerAccess.unlocked && (
                    <p className="text-center text-[10px] text-slate-500">
                      Uses 1 of{" "}
                      {company.viewerAccess.isUnlimited ? "unlimited" : company.viewerAccess.remaining} remaining
                      unlocks
                    </p>
                  )}

                  {company.viewerAccess.deskCurated && (
                    <p className="text-center text-[10px] text-slate-500">
                      {company.viewerAccess.packageName} unlocks are arranged by our sourcing desk — tap above and
                      we&apos;ll open this supplier for you.
                    </p>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                  <FactRow label="Business Type" value={formatTrack(company.businessTrack)} />
                  {company.yearEstablished && (
                    <FactRow label="Year Established" value={String(company.yearEstablished)} />
                  )}
                  {company.employeeCount && <FactRow label="Staff Size" value={company.employeeCount} />}
                  {company.productsCount > 0 && (
                    <FactRow label="Listed Products" value={String(company.productsCount)} />
                  )}
                  {company.registrationNo && company.isVerified && (
                    <FactRow label="Registration No." value={company.registrationNo} />
                  )}
                </div>
              </div>

              {/* Response Performance — only with real inbox history */}
              {company.responseRate !== null && (
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Response Performance
                  </h4>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                      <p className="text-xs font-black text-emerald-600">{company.responseRate}%</p>
                      <p className="text-[10px] text-slate-400 font-medium">Response Rate</p>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                      <p className="text-xs font-black text-emerald-600">
                        {company.avgResponseHours !== null ? `${company.avgResponseHours}h` : "—"}
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium">Avg Response</p>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                      <p className="text-xs font-black text-emerald-600">{company.totalInquiries}</p>
                      <p className="text-[10px] text-slate-400 font-medium">Inquiries Handled</p>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Measured from inquiries this supplier received on TradeEthiopia.
                  </p>
                </div>
              )}

              {/* Inline Inquiry */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Send Inquiry / RFQ
                </h4>

                <form onSubmit={handleInlineInquirySubmit} className="space-y-2.5">
                  <textarea
                    value={inlineInquiry}
                    onChange={(e) => setInlineInquiry(e.target.value)}
                    placeholder="What are you looking for?"
                    rows={3}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 text-xs bg-transparent focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />

                  <input
                    type="text"
                    value={inlineName}
                    onChange={(e) => setInlineName(e.target.value)}
                    placeholder="Your Full Name *"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-xs bg-transparent focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />

                  <input
                    type="tel"
                    value={inlinePhone}
                    onChange={(e) => setInlinePhone(e.target.value)}
                    placeholder="Phone Number (e.g. +251911223344) *"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-xs bg-transparent focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />

                  <input
                    type="email"
                    value={inlineEmail}
                    onChange={(e) => setInlineEmail(e.target.value)}
                    placeholder="Email Address (Optional)"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-xs bg-transparent focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />

                  <select
                    value={inlineCountry}
                    onChange={(e) => setInlineCountry(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-xs bg-transparent focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    <option value="Ethiopia">Ethiopia</option>
                    <option value="United States">United States</option>
                    <option value="Germany">Germany</option>
                    <option value="China">China</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="Other">Other Country</option>
                  </select>

                  <Button
                    type="submit"
                    disabled={inlineSubmitting}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5 rounded-lg shadow-xs gap-2"
                  >
                    {inlineSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    Send Inquiry
                  </Button>
                </form>
              </div>

              {/* Why buy — company's own words */}
              {company.whyBuyReasons.length > 0 && (
                <div className="bg-gradient-to-br from-emerald-50/80 to-white dark:from-emerald-950/20 dark:to-slate-900 p-5 rounded-xl border border-emerald-200 dark:border-emerald-800 space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Why Buy From This Supplier?
                  </h4>

                  <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                    {company.whyBuyReasons.map((reason, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Free Sign-In Modal */}
        {profileGatingModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in">
            <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6">
              <button
                type="button"
                onClick={() => setProfileGatingModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                ✕
              </button>

              <div className="text-center max-w-xl mx-auto space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-extrabold uppercase">
                  <Lock className="w-3.5 h-3.5" /> Sign In Required
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Sign in to view supplier contact details
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Direct phone numbers and verified contact details for {company.displayName} are free for registered users. Sign in or create a free account to continue.
                </p>
              </div>

              <div className="space-y-2">
                <Link
                  href={`/sign-in?callbackUrl=${encodeURIComponent(`/company/${company.id}`)}`}
                  className="block w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm text-center py-3 transition shadow-md"
                >
                  Sign in for free
                </Link>
                <button
                  type="button"
                  onClick={() => setProfileGatingModalOpen(false)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        <SmartLeadModal
          isOpen={leadModalOpen}
          onClose={() => {
            setLeadModalOpen(false);
            setInquiryProduct(null);
          }}
          defaultItemRequested={
            inquiryProduct
              ? `Inquiry for "${inquiryProduct}" (${company.displayName})`
              : `General Inquiry for ${company.displayName}`
          }
          source="PRODUCT_INQUIRY"
        />
      </div>

      <MarketplaceFooter />
    </div>
  );
}

/* ── sub-components ─────────────────────────── */

function ProductCard({
  image,
  name,
  badge,
  price,
  priceLabel,
  quantity,
  onInquire,
}: {
  image: string | null;
  name: string;
  badge?: string;
  price: string | null;
  priceLabel: string;
  quantity: string | null;
  onInquire: () => void;
}) {
  return (
    <div className="bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-800 p-2.5 space-y-2 flex flex-col justify-between">
      <div className="space-y-2">
        <div className="h-28 w-full rounded-lg bg-white dark:bg-slate-800 overflow-hidden flex items-center justify-center">
          {image ? (
            <img src={image} alt={name} className="h-full w-full object-cover" />
          ) : (
            <Package className="h-7 w-7 text-slate-400" />
          )}
        </div>
        <div>
          {badge && (
            <span className="text-[10px] font-extrabold uppercase text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
              {badge}
            </span>
          )}
          <h4 className="text-xs font-bold text-slate-900 dark:text-white mt-1 line-clamp-2">{name}</h4>
          <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {price ? `${priceLabel}: ${price}` : "Request a quote"}
          </p>
          {quantity && <p className="text-[10px] text-slate-400 font-medium">Min. Order: {quantity}</p>}
        </div>
      </div>

      <Button
        onClick={onInquire}
        className="w-full text-center py-1 text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg"
      >
        Inquire Quote
      </Button>
    </div>
  );
}

function CapabilityCard({
  icon: Icon,
  title,
  body,
}: {
  icon: typeof Plane;
  title: string;
  body: string;
}) {
  return (
    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-2 border border-slate-200/80 dark:border-slate-800">
      <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
        <Icon className="h-4 w-4 text-emerald-600" /> {title}
      </h4>
      <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed whitespace-pre-line">{body}</p>
    </div>
  );
}

function InfoTile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-2">
      <span className="text-[10px] font-bold uppercase text-slate-400">{label}</span>
      <p className="font-bold text-slate-900 dark:text-white">{children}</p>
    </div>
  );
}

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-slate-400 font-medium shrink-0">{label}</span>
      <span className="font-bold text-slate-900 dark:text-white truncate text-right">{value}</span>
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Package;
  title: string;
  description: string;
}) {
  return (
    <div className="p-10 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
      <Icon className="h-10 w-10 mx-auto text-slate-300 dark:text-slate-700" />
      <p className="text-xs font-bold text-slate-600 dark:text-slate-300">{title}</p>
      <p className="text-xs text-slate-400 max-w-sm mx-auto">{description}</p>
    </div>
  );
}

/* ── helpers ─────────────────────────────────── */

function formatTrack(track: string) {
  if (track === "international_b2b") return "International B2B Exporter";
  if (track === "local_ecommerce") return "Local Wholesale Supplier";
  return "Global Trade Supplier";
}

// Contact masking lives in the API (app/api/company/[id]/route.ts): masking
// client-side would still ship the real phone and email in the JSON payload.
