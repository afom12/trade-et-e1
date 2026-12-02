"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Car,
  Building2,
  Smartphone,
  Tv,
  Sofa,
  Shirt,
  Sparkles,
  Sprout,
  Settings,
  Briefcase,
  GraduationCap,
  Baby,
  Dumbbell,
  Package,
  Upload,
  X,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Eye,
  MapPin,
  Phone,
  Tag,
  Loader2,
  Info,
  Flame,
  Check,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  MARKETPLACE_CATEGORIES,
  ETHIOPIA_REGIONS,
  CLASSIFIED_CONDITIONS,
  MarketplaceCategoryDef,
} from "@/lib/listing-options";
import { compressImage } from "@/lib/image-compressor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Map icon string to Lucide component
const iconMap: Record<string, React.ElementType> = {
  Car,
  Building2,
  Smartphone,
  Tv,
  Sofa,
  Shirt,
  Sparkles,
  Sprout,
  Settings,
  Briefcase,
  GraduationCap,
  Baby,
  Dumbbell,
  Package,
};

const WIZARD_STEPS = [
  { step: 1, title: "Category", desc: "Select category" },
  { step: 2, title: "Details", desc: "Item information" },
  { step: 3, title: "Photos", desc: "Add clear pictures" },
  { step: 4, title: "Location", desc: "Region & contact" },
  { step: 5, title: "Publish", desc: "Review & post" },
];

type RetailAccess = {
  hasCompany: boolean;
  canPost: boolean;
  used: number;
  maxListings: number;
  remaining: number;
  reason: "SELLER_REQUIRED" | "PACKAGE_REQUIRED" | "LISTING_LIMIT_REACHED" | null;
};

const ACCESS_GATE: Record<NonNullable<RetailAccess["reason"]>, { title: string; body: string; cta: string; href: string }> = {
  SELLER_REQUIRED: {
    title: "Become a seller to post on Local Market",
    body: "Local Market ads are posted with a Local Market seller package. Set up your seller workspace and choose a package to start posting.",
    cta: "Become a seller",
    href: "/marketplace/local/post?sell=1&sell_market=local_market",
  },
  PACKAGE_REQUIRED: {
    title: "A Local Market package is required",
    body: "Posting on Local Market is included in Local Market seller packages. Choose a package; once it is active you can post right away.",
    cta: "View packages",
    href: "/mydashboard/seller/packages",
  },
  LISTING_LIMIT_REACHED: {
    title: "You've used all your Local Market posts",
    body: "Archive an ad in My Ads to free a slot, or buy another Local Market package. Post limits from your active packages add up.",
    cta: "Buy more posts",
    href: "/mydashboard/seller/packages",
  },
};

export default function PostClassifiedAdPage() {
  const { data: session, isPending: sessionLoading } = authClient.useSession();

  const [currentStep, setCurrentStep] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState<MarketplaceCategoryDef | null>(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>("");

  // Details
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [isNegotiable, setIsNegotiable] = useState(false);
  const [condition, setCondition] = useState<string>("Used (Good)");
  const [brand, setBrand] = useState("");

  // Images
  const [images, setImages] = useState<string[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Location & Contact
  const [region, setRegion] = useState("Addis Ababa");
  const [district, setDistrict] = useState("");
  const [sellerName, setSellerName] = useState("");
  const [phone, setPhone] = useState("");

  // Submission
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdAd, setCreatedAd] = useState<{ id: string; slug: string } | null>(null);

  // Local Market ads are package-only; check access before showing the form.
  const [access, setAccess] = useState<RetailAccess | null>(null);
  const [accessError, setAccessError] = useState(false);
  const [accessAttempt, setAccessAttempt] = useState(0);
  useEffect(() => {
    if (!session?.user) return;
    const controller = new AbortController();
    setAccessError(false);
    fetch("/api/marketplace/local/post", { signal: controller.signal, cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("access check failed"))))
      .then((data: RetailAccess) => setAccess(data))
      .catch(() => {
        if (!controller.signal.aborted) setAccessError(true);
      });
    return () => controller.abort();
  }, [session?.user, accessAttempt]);

  // Pre-fill user data when session is ready
  useEffect(() => {
    if (session?.user) {
      if (session.user.name && !sellerName) {
        setSellerName(session.user.name);
      }
    }
  }, [session, sellerName]);

  // Selected region districts list
  const currentRegionDistricts =
    ETHIOPIA_REGIONS.find((r) => r.name === region)?.districts || [];

  // Handle image upload through /api/upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (images.length + files.length > 8) {
      setUploadError("You can upload a maximum of 8 photos.");
      return;
    }

    setUploadingImages(true);
    setUploadError(null);

    const uploadedUrls: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const compressed = await compressImage(file, {
          maxWidth: 1280,
          maxHeight: 1280,
          quality: 0.85,
        });

        const formData = new FormData();
        formData.append("file", compressed);
        formData.append("purpose", "image");

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          throw new Error("Upload failed");
        }

        const data = await res.json();
        if (data.url) {
          uploadedUrls.push(data.url);
        }
      } catch (err) {
        console.error("Photo upload error:", err);
        setUploadError("Some photos could not be uploaded. Please try again.");
      }
    }

    setImages((prev) => [...prev, ...uploadedUrls]);
    setUploadingImages(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleMakePrimary = (index: number) => {
    if (index === 0) return;
    setImages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      return [item, ...copy];
    });
  };

  // Validation per step
  const canProceedStep1 = selectedCategory !== null;
  const canProceedStep2 =
    title.trim().length >= 3 &&
    price.trim().length > 0 &&
    description.trim().length >= 10;
  const canProceedStep3 = images.length > 0;
  const canProceedStep4 =
    phone.trim().length >= 9 && sellerName.trim().length >= 2;

  const handleSubmit = async () => {
    if (!canProceedStep4) return;
    setIsSubmitting(true);
    setSubmitError(null);

    const priceText = isNegotiable
      ? `${price.trim()} ETB (Negotiable)`
      : `${price.trim()} ETB`;

    try {
      const res = await fetch("/api/marketplace/local/post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category: selectedCategory?.name || "Other",
          subcategory: selectedSubcategory || null,
          price: priceText,
          currency: "ETB",
          condition,
          brand: brand.trim() || null,
          images,
          region,
          city: region === "Addis Ababa" ? "Addis Ababa" : region,
          district: district || null,
          contact: phone.trim(),
          sellerName: sellerName.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to post ad.");
      }

      setCreatedAd(data.ad);
      setCurrentStep(6); // Success screen
      setAccessAttempt((n) => n + 1); // refresh posts left for "Post Another Product"
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred.";
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!sessionLoading && !session) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full text-center bg-white rounded-2xl p-8 border border-neutral-200 shadow-sm">
          <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Tag className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-neutral-900 mb-2">
            Sign in to Sell on Local Market
          </h2>
          <p className="text-sm text-neutral-600 mb-6">
            Sign in to verify your Local Market package and create a product listing.
          </p>
          <div className="space-y-3">
            <Link
              href={`/sign-in?callbackUrl=${encodeURIComponent("/marketplace/local/post")}`}
              className="w-full inline-flex items-center justify-center py-3 px-4 bg-amber-500 hover:bg-amber-600 text-neutral-900 font-bold rounded-xl shadow transition"
            >
              Sign In to Continue
            </Link>
            <Link
              href={`/sign-in?tab=signup&callbackUrl=${encodeURIComponent("/marketplace/local/post")}`}
              className="w-full inline-flex items-center justify-center py-3 px-4 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-medium rounded-xl transition"
            >
              Create Free Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // -------------------- Package gate --------------------
  // After a successful post the success screen shows even if that used the last slot.
  if (session && !createdAd && (accessError || !access || access.reason)) {
    const gate = access?.reason ? ACCESS_GATE[access.reason] : null;
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full text-center bg-white rounded-2xl p-8 border border-neutral-200 shadow-sm" role={gate || accessError ? "alert" : "status"}>
          {!gate && !accessError ? (
            <div className="flex flex-col items-center gap-3 text-sm text-neutral-500">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
              Checking your Local Market package…
            </div>
          ) : (
            <>
              <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Package className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-neutral-900 mb-2">
                {gate ? gate.title : "We couldn't check your package"}
              </h2>
              <p className="text-sm text-neutral-600 mb-6">
                {gate ? gate.body : "Check your connection and try again."}
              </p>
              <div className="space-y-3">
                {gate ? (
                  <Link
                    href={gate.href}
                    className="w-full inline-flex items-center justify-center py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow transition"
                  >
                    {gate.cta}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAccessAttempt((n) => n + 1)}
                    className="w-full inline-flex items-center justify-center py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow transition"
                  >
                    Try again
                  </button>
                )}
                {access?.reason === "LISTING_LIMIT_REACHED" && (
                  <Link
                    href="/mydashboard/my-ads"
                    className="w-full inline-flex items-center justify-center py-3 px-4 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-medium rounded-xl transition"
                  >
                    Manage My Ads
                  </Link>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // -------------------- Step 6: Success Celebration --------------------
  if (currentStep === 6 && createdAd) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-lg w-full text-center bg-white rounded-3xl p-8 sm:p-10 border border-neutral-200 shadow-xl">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 ring-8 ring-emerald-50">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Ad Published Successfully
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 mb-3">
            Your Classified Ad Is Live!
          </h1>
          <p className="text-sm text-neutral-600 mb-8">
            &quot;{title}&quot; is now visible to buyers across Addis Ababa and throughout Ethiopia. Buyers can call or reach out directly.
          </p>

          <div className="bg-neutral-50 rounded-2xl p-4 mb-8 text-left border border-neutral-100 flex items-center gap-4">
            {images[0] && (
              <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border">
                <Image
                  src={images[0]}
                  alt="Product thumbnail"
                  fill
                  className="object-cover"
                />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h4 className="font-bold text-sm text-neutral-900 truncate">
                {title}
              </h4>
              <p className="text-xs text-neutral-500 truncate">
                {selectedCategory?.name} • {region}
              </p>
              <p className="text-sm font-black text-emerald-600 mt-0.5">
                {price} ETB {isNegotiable && "(Negotiable)"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/marketplace/local/products"
              className="w-full inline-flex items-center justify-center py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition shadow-sm"
            >
              Browse Marketplace
            </Link>
            <Link
              href="/mydashboard/my-ads"
              className="w-full inline-flex items-center justify-center py-3 px-4 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-bold rounded-xl transition"
            >
              Manage My Ads
            </Link>
          </div>

          <button
            onClick={() => {
              // Reset wizard
              setTitle("");
              setDescription("");
              setPrice("");
              setImages([]);
              setDistrict("");
              setCreatedAd(null);
              setCurrentStep(1);
            }}
            className="mt-6 text-sm text-neutral-500 hover:text-neutral-800 font-medium underline"
          >
            Post Another Product
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50/60 pb-20 pt-6 sm:pt-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-600 uppercase tracking-wider mb-1">
              <Flame className="w-4 h-4" /> Local Ecommerce
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
              Post a Product
            </h1>
          </div>
          <Link
            href="/marketplace/local/products"
            className="inline-flex items-center text-xs font-semibold text-neutral-500 hover:text-neutral-900 transition"
          >
            <ChevronLeft className="w-4 h-4 mr-0.5" /> Back to Local Marketplace
          </Link>
        </div>

        {/* Stepper Progress */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200 shadow-sm mb-8">
          <div className="flex items-center justify-between relative">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 w-full bg-neutral-100 -z-0" />
            <div
              className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-amber-500 transition-all duration-300 -z-0"
              style={{
                width: `${((currentStep - 1) / (WIZARD_STEPS.length - 1)) * 100}%`,
              }}
            />

            {WIZARD_STEPS.map((step) => {
              const isDone = currentStep > step.step;
              const isCurrent = currentStep === step.step;

              return (
                <div
                  key={step.step}
                  className="flex flex-col items-center relative z-10"
                >
                  <button
                    type="button"
                    disabled={step.step > currentStep}
                    onClick={() => {
                      if (step.step < currentStep) setCurrentStep(step.step);
                    }}
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm transition-all duration-200 ${
                      isDone
                        ? "bg-emerald-500 text-white shadow-sm"
                        : isCurrent
                        ? "bg-amber-500 text-neutral-950 ring-4 ring-amber-100 shadow"
                        : "bg-neutral-100 text-neutral-400"
                    }`}
                  >
                    {isDone ? <Check className="w-4 h-4" /> : step.step}
                  </button>
                  <span
                    className={`hidden sm:block text-xs mt-1.5 font-medium ${
                      isCurrent
                        ? "text-neutral-900 font-bold"
                        : isDone
                        ? "text-neutral-600"
                        : "text-neutral-400"
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step Container */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-neutral-200 shadow-sm">
          {/* ================= STEP 1: CATEGORY ================= */}
          {currentStep === 1 && (
            <div>
              <div className="mb-6">
                <h2 className="text-xl font-bold text-neutral-900 mb-1">
                  Choose a Category for Your Ad
                </h2>
                <p className="text-sm text-neutral-500">
                  Select the main category that best describes your product or service.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 mb-8">
                {MARKETPLACE_CATEGORIES.map((cat) => {
                  const IconComp = iconMap[cat.iconName] || Tag;
                  const isSelected = selectedCategory?.id === cat.id;

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        setSelectedSubcategory("");
                      }}
                      className={`flex flex-col items-center text-center p-4 rounded-2xl border transition-all duration-200 ${
                        isSelected
                          ? "border-amber-500 bg-amber-50/70 shadow-sm ring-2 ring-amber-400/20"
                          : "border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50/60"
                      }`}
                    >
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center mb-2.5 transition ${
                          isSelected
                            ? "bg-amber-500 text-neutral-950"
                            : "bg-neutral-100 text-neutral-700"
                        }`}
                      >
                        <IconComp className="w-6 h-6" />
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-neutral-900 line-clamp-1">
                        {cat.name}
                      </span>
                      <span className="text-[11px] text-neutral-400 mt-0.5">
                        {cat.subcategories.length} subcategories
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Subcategories picker if category selected */}
              {selectedCategory && (
                <div className="bg-neutral-50 rounded-2xl p-5 border border-neutral-200 mb-8 animate-in fade-in duration-200">
                  <h3 className="text-sm font-bold text-neutral-900 mb-3">
                    Subcategory under &quot;{selectedCategory.name}&quot; (optional)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedCategory.subcategories.map((sub) => {
                      const isSubSelected = selectedSubcategory === sub;
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() =>
                            setSelectedSubcategory(isSubSelected ? "" : sub)
                          }
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                            isSubSelected
                              ? "bg-amber-500 text-neutral-950 shadow-sm"
                              : "bg-white text-neutral-700 border border-neutral-200 hover:border-neutral-300"
                          }`}
                        >
                          {sub}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  type="button"
                  disabled={!canProceedStep1}
                  onClick={() => setCurrentStep(2)}
                  className="bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold px-6 py-2.5 rounded-xl shadow-sm"
                >
                  Continue to Details <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}

          {/* ================= STEP 2: DETAILS ================= */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-neutral-900 mb-1">
                  Ad Title & Pricing
                </h2>
                <p className="text-sm text-neutral-500">
                  Category: <span className="font-semibold text-neutral-800">{selectedCategory?.name}</span>
                  {selectedSubcategory && (
                    <span> → {selectedSubcategory}</span>
                  )}
                </p>
              </div>

              {/* Title */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label htmlFor="ad-title" className="font-bold text-neutral-800 text-sm">
                    Ad Title <span className="text-red-500">*</span>
                  </Label>
                  <span className="text-xs text-neutral-400">
                    {title.length}/100
                  </span>
                </div>
                <Input
                  id="ad-title"
                  placeholder="e.g. Toyota Vitz 2018 Clean Condition, iPhone 15 Pro Max 256GB"
                  value={title}
                  maxLength={100}
                  onChange={(e) => setTitle(e.target.value)}
                  className="text-base rounded-xl py-2.5"
                />
                <p className="text-xs text-neutral-500 mt-1">
                  Mention the brand, model, key features, and specs for maximum views.
                </p>
              </div>

              {/* Condition */}
              <div>
                <Label className="font-bold text-neutral-800 text-sm mb-2 block">
                  Condition
                </Label>
                <div className="flex flex-wrap gap-2">
                  {CLASSIFIED_CONDITIONS.map((cond) => {
                    const isSelected = condition === cond;
                    return (
                      <button
                        key={cond}
                        type="button"
                        onClick={() => setCondition(cond)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                          isSelected
                            ? "bg-neutral-900 text-white shadow-sm"
                            : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                        }`}
                      >
                        {cond}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price & Negotiable */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="ad-price" className="font-bold text-neutral-800 text-sm mb-1.5 block">
                    Price (ETB) <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-neutral-400">
                      ETB
                    </span>
                    <Input
                      id="ad-price"
                      type="text"
                      placeholder="e.g. 85,000"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="pl-14 text-base font-bold rounded-xl py-2.5"
                    />
                  </div>
                </div>

                <div className="flex items-center sm:pt-6">
                  <label className="flex items-center gap-3 cursor-pointer p-3 bg-neutral-50 hover:bg-neutral-100/80 rounded-xl border border-neutral-200 w-full transition">
                    <input
                      type="checkbox"
                      checked={isNegotiable}
                      onChange={(e) => setIsNegotiable(e.target.checked)}
                      className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400"
                    />
                    <div>
                      <span className="text-sm font-bold text-neutral-800 block">
                        Price is Negotiable
                      </span>
                      <span className="text-xs text-neutral-500">
                        Allow buyers to make counter-offers
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Brand (Optional) */}
              <div>
                <Label htmlFor="ad-brand" className="font-bold text-neutral-800 text-sm mb-1.5 block">
                  Brand / Manufacturer (Optional)
                </Label>
                <Input
                  id="ad-brand"
                  placeholder="e.g. Samsung, Apple, Toyota, Sony, Zara"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="rounded-xl py-2.5"
                />
              </div>

              {/* Description */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label htmlFor="ad-desc" className="font-bold text-neutral-800 text-sm">
                    Description <span className="text-red-500">*</span>
                  </Label>
                  <span className="text-xs text-neutral-400">
                    {description.length}/4000
                  </span>
                </div>
                <textarea
                  id="ad-desc"
                  rows={5}
                  placeholder="Describe your item in detail: condition, how long it was used, reason for selling, included accessories, warranty, or delivery options..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-2xl border border-neutral-200 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>

              <div className="flex justify-between pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCurrentStep(1)}
                  className="rounded-xl font-semibold"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" /> Back
                </Button>
                <Button
                  type="button"
                  disabled={!canProceedStep2}
                  onClick={() => setCurrentStep(3)}
                  className="bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold px-6 py-2.5 rounded-xl shadow-sm"
                >
                  Upload Photos <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}

          {/* ================= STEP 3: PHOTOS ================= */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-neutral-900 mb-1">
                  Add Photos of Your Item
                </h2>
                <p className="text-sm text-neutral-500">
                  Ads with clear, real photos get up to 5x more views and inquiries. First photo will be the cover image.
                </p>
              </div>

              {/* Upload Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition ${
                  uploadingImages
                    ? "border-neutral-300 bg-neutral-50 cursor-wait"
                    : "border-amber-300 bg-amber-50/40 hover:bg-amber-50/80 hover:border-amber-400"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={uploadingImages}
                />
                <div className="w-14 h-14 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  {uploadingImages ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <Upload className="w-6 h-6" />
                  )}
                </div>
                <h4 className="font-bold text-neutral-900 text-base mb-1">
                  {uploadingImages ? "Compressing & Uploading..." : "Click or Drag Photos Here"}
                </h4>
                <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                  Supports JPG, PNG, WebP (up to 8 photos). Images are automatically compressed client-side.
                </p>
              </div>

              {uploadError && (
                <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Photo Preview Grid */}
              {images.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-neutral-700">
                      Uploaded Photos ({images.length}/8)
                    </span>
                    <span className="text-xs text-neutral-400">
                      Tip: Click &quot;Make Cover&quot; to change thumbnail
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {images.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        className="relative group rounded-2xl overflow-hidden border border-neutral-200 aspect-square bg-neutral-100"
                      >
                        <Image
                          src={imgUrl}
                          alt={`Upload ${idx + 1}`}
                          fill
                          className="object-cover"
                        />
                        {idx === 0 && (
                          <span className="absolute top-2 left-2 bg-amber-500 text-neutral-950 text-[10px] font-black px-2 py-0.5 rounded-md shadow-sm">
                            Cover
                          </span>
                        )}

                        <div className="absolute inset-0 bg-neutral-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2">
                          {idx !== 0 && (
                            <button
                              type="button"
                              onClick={() => handleMakePrimary(idx)}
                              className="px-2 py-1 bg-white text-neutral-900 text-[11px] font-bold rounded-lg shadow hover:bg-neutral-100 transition"
                            >
                              Make Cover
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="p-1.5 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-between pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCurrentStep(2)}
                  className="rounded-xl font-semibold"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" /> Back
                </Button>
                <Button
                  type="button"
                  disabled={!canProceedStep3 || uploadingImages}
                  onClick={() => setCurrentStep(4)}
                  className="bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold px-6 py-2.5 rounded-xl shadow-sm"
                >
                  Set Location & Contact <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}

          {/* ================= STEP 4: LOCATION & CONTACT ================= */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-neutral-900 mb-1">
                  Location & Contact Details
                </h2>
                <p className="text-sm text-neutral-500">
                  Help nearby buyers find you easily and contact you directly.
                </p>
              </div>

              {/* Region */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="ad-region" className="font-bold text-neutral-800 text-sm mb-1.5 block">
                    Region <span className="text-red-500">*</span>
                  </Label>
                  <select
                    id="ad-region"
                    value={region}
                    onChange={(e) => {
                      setRegion(e.target.value);
                      setDistrict("");
                    }}
                    className="w-full rounded-xl border border-neutral-200 bg-white p-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  >
                    {ETHIOPIA_REGIONS.map((r) => (
                      <option key={r.name} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Subcity / District */}
                <div>
                  <Label htmlFor="ad-district" className="font-bold text-neutral-800 text-sm mb-1.5 block">
                    City / Subcity / Area
                  </Label>
                  {currentRegionDistricts.length > 0 ? (
                    <select
                      id="ad-district"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full rounded-xl border border-neutral-200 bg-white p-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                    >
                      <option value="">Select district / area...</option>
                      {currentRegionDistricts.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      id="ad-district"
                      placeholder="e.g. City or neighborhood"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="rounded-xl py-2.5"
                    />
                  )}
                </div>
              </div>

              {/* Seller Name */}
              <div>
                <Label htmlFor="ad-seller-name" className="font-bold text-neutral-800 text-sm mb-1.5 block">
                  Your Display Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="ad-seller-name"
                  placeholder="e.g. Abebe Kebede"
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  className="rounded-xl py-2.5"
                />
              </div>

              {/* Phone Number */}
              <div>
                <Label htmlFor="ad-phone" className="font-bold text-neutral-800 text-sm mb-1.5 block">
                  Contact Phone Number <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-neutral-400">
                    🇪🇹 +251
                  </span>
                  <Input
                    id="ad-phone"
                    placeholder="912 345 678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="pl-20 text-base font-bold rounded-xl py-2.5"
                  />
                </div>
                <p className="text-xs text-neutral-500 mt-1">
                  Buyers will call or reach you via this phone number.
                </p>
              </div>

              <div className="flex justify-between pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCurrentStep(3)}
                  className="rounded-xl font-semibold"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" /> Back
                </Button>
                <Button
                  type="button"
                  disabled={!canProceedStep4}
                  onClick={() => setCurrentStep(5)}
                  className="bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold px-6 py-2.5 rounded-xl shadow-sm"
                >
                  Preview & Publish <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}

          {/* ================= STEP 5: REVIEW & PUBLISH ================= */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-neutral-900 mb-1">
                  Preview Your Classified Ad
                </h2>
                <p className="text-sm text-neutral-500">
                  Review how your ad will appear to buyers across Ethiopia before publishing.
                </p>
              </div>

              {/* Live Preview Card */}
              <div className="bg-neutral-50 rounded-3xl p-5 sm:p-6 border border-neutral-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  {/* Image Carousel / Hero */}
                  <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-neutral-200 border border-neutral-300/60">
                    {images[0] ? (
                      <Image
                        src={images[0]}
                        alt={title}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-neutral-400">
                        No photo
                      </div>
                    )}
                    <span className="absolute top-3 left-3 bg-neutral-900/80 backdrop-blur-md text-white text-xs font-bold px-2.5 py-1 rounded-lg">
                      {condition}
                    </span>
                    <span className="absolute bottom-3 right-3 bg-neutral-900/80 backdrop-blur-md text-white text-xs font-medium px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" /> {images.length} photos
                    </span>
                  </div>

                  {/* Details Card */}
                  <div className="space-y-3">
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                      {selectedCategory?.name}
                      {selectedSubcategory && ` • ${selectedSubcategory}`}
                    </span>
                    <h3 className="text-xl font-black text-neutral-900 leading-snug">
                      {title}
                    </h3>
                    <div className="text-2xl font-black text-emerald-600">
                      {price} ETB
                      {isNegotiable && (
                        <span className="text-xs text-neutral-500 font-normal ml-2">
                          (Negotiable)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-neutral-600 pt-1">
                      <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                      <span>
                        {district ? `${district}, ` : ""}
                        {region}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-neutral-600">
                      <Phone className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                      <span>{phone}</span>
                    </div>

                    <p className="text-xs text-neutral-600 line-clamp-3 pt-2 border-t border-neutral-200/60">
                      {description}
                    </p>

                    <div className="pt-2 flex items-center gap-2 text-xs text-neutral-500">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Posted by <strong className="text-neutral-800">{sellerName}</strong></span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Safety & Selling Tips */}
              <div className="bg-amber-50/70 rounded-2xl p-4 border border-amber-200/60 flex items-start gap-3">
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-neutral-700 leading-relaxed">
                  <strong>Jiji-style Fast Selling Tips:</strong> Keep your phone nearby to respond to calls and messages quickly. Meet buyers in busy public places for transactions, and verify payment before handing over items.
                </div>
              </div>

              {submitError && (
                <div className="p-4 bg-red-50 text-red-700 text-sm rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="flex justify-between pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCurrentStep(4)}
                  className="rounded-xl font-semibold"
                  disabled={isSubmitting}
                >
                  <ChevronLeft className="w-4 h-4 mr-1" /> Back
                </Button>
                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-8 py-3 rounded-xl shadow-md text-base"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Publishing...
                    </>
                  ) : (
                    <>
                      Publish Ad Now <ArrowRight className="w-4 h-4 ml-1.5" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
