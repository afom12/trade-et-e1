"use client";

import { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import type { Marketplace } from "@/lib/new-pkgcontroller/policy";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Globe2,
  ImagePlus,
  Loader2,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import {
  B2B_CATEGORIES,
  CURRENCIES,
  LOCAL_CATEGORIES,
  PAYMENT_TERMS,
  QUALITY_GRADES,
} from "@/lib/listing-options";
import { compressImage } from "@/lib/image-compressor";
import { MAX_PRODUCT_IMAGE_BYTES, PRODUCT_IMAGE_MIME_TYPES, uploadProductImage } from "@/lib/product-image-upload";
import { notifySellerPackagesChanged } from "@/lib/seller-packages-events";

/* ── Constants ── */

const STEPS = [
  { id: 1, label: "Product Details", icon: Package },
  { id: 2, label: "Pricing & Logistics", icon: Globe2 },
  { id: 3, label: "Images & Contact", icon: ImagePlus },
  { id: 4, label: "Review & Submit", icon: CheckCircle2 },
] as const;

// Option sets live in lib/listing-options so the My Listings editor stays in sync.
const CATEGORIES = B2B_CATEGORIES;

type ListingKind = "b2b" | "local";

interface PostProductWizardProps {
  kind?: ListingKind;
  companyId: string;
  companyName: string;
  defaultPhone: string;
  defaultEmail: string;
  returnTo?: string;
  /** Marketplace named in the copy, e.g. "Africa Regional"; defaults to the track's marketplace. */
  marketplaceLabel?: string;
  /**
   * The marketplace whose package allowance this post uses. B2B posts default
   * to International B2B; local posts are Local B2B wholesale unless LOCAL_SHOP
   * (a Local Market retail ad).
   */
  marketplace?: Marketplace;
}

interface ProductForm {
  productName: string;
  description: string;
  quality: string;
  categoryId: number;
  categoryName: string;
  price: string;
  currency: string;
  quantity: string;
  paymentTerm: string;
  destination: string;
  location: string;
  region: string;
  imageUrl: string;
  imageUrls: string[];
  contact: string;
  email: string;
}

export function PostProductWizard({
  kind = "b2b",
  companyId,
  companyName,
  defaultPhone,
  defaultEmail,
  returnTo,
  marketplaceLabel,
  marketplace,
}: PostProductWizardProps) {
  const router = useRouter();
  const isLocal = kind === "local";
  // Local Market retail ads use the local form; quantity is optional there.
  const isRetail = isLocal && marketplace === "LOCAL_SHOP";
  const postMarketplace: Marketplace = marketplace ?? (isLocal ? "LOCAL_B2B" : "INTERNATIONAL_B2B");
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  /** The API publishes posts straight away when the package grants marketplace visibility. */
  const [published, setPublished] = useState(false);
  const marketplaceName = marketplaceLabel
    ? `${marketplaceLabel} marketplace`
    : isLocal ? "Local B2B marketplace" : "International B2B marketplace";
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadInProgress = useRef(false);

  const [form, setForm] = useState<ProductForm>({
    productName: "",
    description: "",
    quality: "Standard",
    categoryId: 1,
    categoryName: isLocal ? LOCAL_CATEGORIES[0] : "Coffee",
    price: "",
    currency: "USD",
    quantity: "",
    paymentTerm: "LC (Letter of Credit)",
    destination: "Djibouti Port",
    location: "Addis Ababa, Ethiopia",
    region: "Addis Ababa",
    imageUrl: "",
    imageUrls: [],
    contact: defaultPhone,
    email: defaultEmail,
  });

  const [errors, setErrors] = useState<Partial<Record<keyof ProductForm, string>>>({});

  const updateField = useCallback(<K extends keyof ProductForm>(key: K, value: ProductForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }, []);

  /* ── Validation ── */
  const validateStep = (step: number): boolean => {
    const newErrors: Partial<Record<keyof ProductForm, string>> = {};

    if (step === 1) {
      if (!form.productName.trim()) newErrors.productName = "Product name is required";
      if (form.productName.trim().length > 0 && form.productName.trim().length < 3) newErrors.productName = "At least 3 characters";
    }

    if (step === 2) {
      if (!isRetail && !form.quantity.trim()) newErrors.quantity = "Quantity is required (e.g., 1 container, 100 MT)";
    }

    if (step === 3) {
      if (!form.contact.trim()) newErrors.contact = "Contact phone number is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const goNext = () => {
    if (uploadInProgress.current) return;
    if (validateStep(currentStep) && currentStep < 4) {
      setCurrentStep((s) => s + 1);
    }
  };

  const goBack = () => {
    if (currentStep > 1) setCurrentStep((s) => s - 1);
  };

  /* ── Image Upload ── */
  const handleImageUpload = useCallback(async (files: File[]) => {
    if (uploadInProgress.current) return;
    const maxImages = isLocal ? 8 : 1;
    const remainingSlots = maxImages - form.imageUrls.length;
    const validFiles = files
      .filter((file) => (PRODUCT_IMAGE_MIME_TYPES as readonly string[]).includes(file.type) && file.size > 0 && file.size <= MAX_PRODUCT_IMAGE_BYTES)
      .slice(0, remainingSlots);
    if (validFiles.length === 0) {
      toast({ title: "No images selected", description: "Use JPEG, PNG, or WebP files up to 10MB each.", variant: "destructive" });
      return;
    }
    uploadInProgress.current = true;
    setUploading(true);
    const uploadedUrls: string[] = [];
    try {
      for (const file of validFiles) {
        const optimizedFile = await compressImage(file);
        uploadedUrls.push(await uploadProductImage(optimizedFile));
      }
      toast({ title: `${uploadedUrls.length} image${uploadedUrls.length === 1 ? "" : "s"} uploaded`, description: "The first photo is your catalog cover." });
    } catch (error) {
      toast({ title: "Upload failed", description: error instanceof Error ? error.message : "Please try again", variant: "destructive" });
    } finally {
      if (uploadedUrls.length) {
        setForm(prev => {
          const imageUrls = [...prev.imageUrls, ...uploadedUrls].slice(0, maxImages);
          return { ...prev, imageUrls, imageUrl: imageUrls[0] || "" };
        });
      }
      uploadInProgress.current = false;
      setUploading(false);
    }
  }, [isLocal, form.imageUrls.length]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const files = Array.from(e.dataTransfer.files);
      if (files.length) handleImageUpload(files);
    },
    [handleImageUpload]
  );

  /* ── Submit ── */
  const handleSubmit = async () => {
    if (!validateStep(3)) {
      setCurrentStep(3);
      return;
    }

    setSubmitting(true);
    try {
      const res = isLocal
        ? await fetch("/api/company/local-products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              companyId,
              marketplace: postMarketplace,
              title: form.productName.trim(),
              description: form.description.trim() || null,
              category: form.categoryName,
              price: form.price ? `${form.price} ${form.currency}` : "",
              moq: form.quantity.trim() || null,
              region: form.region.trim() || null,
              city: form.location.trim() || null,
              image: form.imageUrl || null,
              images: form.imageUrls,
              contact: form.contact.trim(),
              email: form.email.trim() || null,
            }),
          })
        : await fetch("/api/company/b2b-products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              companyId,
              marketplace: postMarketplace,
              productName: form.productName.trim(),
              description: form.description.trim() || null,
              quality: form.quality,
              categoryId: form.categoryId,
              price: form.price ? `${form.price} ${form.currency}` : "",
              quantity: form.quantity.trim(),
              paymentTerm: form.paymentTerm,
              destination: form.destination.trim(),
              location: form.location.trim(),
              image: form.imageUrl || null,
              contact: form.contact.trim(),
              email: form.email.trim() || null,
            }),
          });

      const data = await res.json();

      if (res.ok) {
        const isLive = data.product?.status === "APPROVED";
        setPublished(isLive);
        setSubmitted(true);
        notifySellerPackagesChanged();
        toast(
          isLive
            ? { title: "Product published!", description: `Your listing is now live on the ${marketplaceName}.` }
            : { title: "Product submitted!", description: "Your listing is now pending review." },
        );
      } else {
        toast({
          title: "Couldn't create listing",
          description: data.error || "Something went wrong",
          variant: "destructive",
        });
      }
    } catch {
      toast({ title: "Network error", description: "Please check your connection and try again", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Success State ── */
  if (submitted) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
        <div className="relative mb-6">
          <div className="absolute -inset-4 animate-pulse rounded-full bg-emerald-400/20 blur-xl" />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-2xl shadow-emerald-500/30">
            <CheckCircle2 className="h-10 w-10" />
          </div>
        </div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[#0f172a] dark:text-white">
          {published ? "Product Published!" : "Product Submitted!"}
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#64748b] dark:text-slate-400">
          Your product <span className="font-semibold text-[#0f172a] dark:text-white">&ldquo;{form.productName}&rdquo;</span>{" "}
          {published
            ? `is now live on the ${marketplaceName}.`
            : `has been submitted for review. Our team will review it and publish it to the ${marketplaceName} shortly.`}
        </p>
        <div className="mt-8 flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => {
              setSubmitted(false);
              setCurrentStep(1);
              setForm({
                productName: "",
                description: "",
                quality: "Standard",
                categoryId: 1,
                categoryName: isLocal ? LOCAL_CATEGORIES[0] : "Coffee",
                price: "",
                currency: "USD",
                quantity: "",
                paymentTerm: "LC (Letter of Credit)",
                destination: "Djibouti Port",
                location: "Addis Ababa, Ethiopia",
                region: "Addis Ababa",
                imageUrl: "",
                imageUrls: [],
                contact: defaultPhone,
                email: defaultEmail,
              });
            }}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            Post Another
          </Button>
          <Button
            onClick={() =>
              router.push(
                returnTo ??
                  `/mydashboard/seller/listings?marketplace=${postMarketplace}&companyId=${companyId}`,
              )
            }
            className="gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700"
          >
            <Package className="h-4 w-4" />
            {returnTo ? "Back to supplier" : "View Listings"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-gradient-to-br from-[#f8fafb] via-white to-[#f0fdf4] dark:from-[#0b1120] dark:via-[#101827] dark:to-[#071210] max-sm:rounded-none max-sm:bg-none">
      {/* ── Header ── */}
      <header className="border-b border-slate-200/80 px-1 pb-3 pt-1 dark:border-white/10 sm:px-5 sm:py-4 md:px-8">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-600 dark:text-emerald-400 sm:text-xs">
              New Product Listing
            </p>
            <h1 className="mt-0.5 text-base font-extrabold tracking-tight text-[#0f172a] dark:text-white sm:text-xl">
              {marketplaceLabel ? `Post to ${marketplaceLabel}` : isLocal ? "Post to Local Wholesale Marketplace" : "Post to B2B Marketplace"}
            </h1>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.back()}
            className="shrink-0 gap-1.5 text-xs"
          >
            <X className="h-3.5 w-3.5" />
            Cancel
          </Button>
        </div>
      </header>

      {/* ── Step Progress ── */}
      {/* Phones: "Step 2 of 4 · Pricing & Logistics" with a segmented bar. */}
      <div className="px-1 pt-3 sm:hidden" aria-live="polite">
        <p className="flex items-baseline justify-between gap-2 text-xs">
          <span className="font-bold text-[#0f172a] dark:text-white">{STEPS[currentStep - 1].label}</span>
          <span className="shrink-0 font-medium text-slate-500 dark:text-slate-400">
            Step {currentStep} of {STEPS.length}
          </span>
        </p>
        <div className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden>
          {STEPS.map((step) => (
            <span
              key={step.id}
              className={`h-1.5 rounded-full transition-colors duration-300 ${
                currentStep >= step.id ? "bg-emerald-500" : "bg-slate-200 dark:bg-white/10"
              }`}
            />
          ))}
        </div>
      </div>
      <div className="hidden border-b border-slate-100 px-5 py-4 dark:border-white/5 sm:block md:px-8">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          {STEPS.map((step, idx) => {
            const isCompleted = currentStep > step.id;
            const isCurrent = currentStep === step.id;
            const StepIcon = step.icon;
            return (
              <div key={step.id} className="flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    if (isCompleted) setCurrentStep(step.id);
                  }}
                  className={`flex items-center gap-2 transition-all duration-300 ${
                    isCompleted ? "cursor-pointer" : isCurrent ? "" : "opacity-40"
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${
                      isCompleted
                        ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/20"
                        : isCurrent
                          ? "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25 ring-4 ring-emerald-100 dark:ring-emerald-900/30"
                          : "bg-slate-100 text-slate-400 dark:bg-white/5 dark:text-slate-500"
                    }`}
                  >
                    {isCompleted ? <Check className="h-3.5 w-3.5" /> : <StepIcon className="h-3.5 w-3.5" />}
                  </div>
                  <span
                    className={`hidden text-xs font-semibold sm:block ${
                      isCurrent
                        ? "text-[#0f172a] dark:text-white"
                        : isCompleted
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-[#94a3b8] dark:text-slate-500"
                    }`}
                  >
                    {step.label}
                  </span>
                </button>
                {idx < STEPS.length - 1 && (
                  <div
                    className={`mx-2 hidden h-px w-8 sm:block lg:w-12 ${
                      currentStep > step.id
                        ? "bg-emerald-400 dark:bg-emerald-600"
                        : "bg-slate-200 dark:bg-white/10"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Step Content ── */}
      <div className="mx-auto max-w-3xl pt-4 sm:px-5 sm:py-6 md:px-8 md:py-8">
        <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.04] sm:p-5 md:p-7">
          {currentStep === 1 && (
            <StepProductDetails form={form} errors={errors} updateField={updateField} isLocal={isLocal} marketplaceName={marketplaceName} />
          )}
          {currentStep === 2 && (
            <StepPricingLogistics form={form} errors={errors} updateField={updateField} isLocal={isLocal} isRetail={isRetail} />
          )}
          {currentStep === 3 && (
            <StepImagesContact
              form={form}
              errors={errors}
              updateField={updateField}
              uploading={uploading}
              fileInputRef={fileInputRef}
              handleImageUpload={handleImageUpload}
              handleDrop={handleDrop}
              isLocal={isLocal}
            />
          )}
          {currentStep === 4 && (
            <StepReview form={form} companyName={companyName} isLocal={isLocal} marketplaceName={marketplaceName} />
          )}
        </div>

        {/* ── Navigation Buttons ──
            Phones: pinned just above the bottom tab bar so Continue is always in reach.
            Sticky offsets count from inside the scroll area's bottom padding
            (5rem, which clears the 4rem bar), so -1rem sits flush on the bar. */}
        <div className="mt-5 flex items-center justify-between gap-3 max-sm:sticky max-sm:-bottom-4 max-sm:z-20 max-sm:-mx-3 max-sm:mt-4 max-sm:border-t max-sm:border-slate-200/80 max-sm:bg-white/95 max-sm:px-3 max-sm:py-3 max-sm:backdrop-blur-md dark:max-sm:border-white/10 dark:max-sm:bg-[#101827]/95">
          <Button
            variant="outline"
            onClick={goBack}
            disabled={currentStep === 1}
            className="gap-1.5 max-sm:h-11"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Button>

          {currentStep < 4 ? (
            <Button
              onClick={goNext}
              disabled={uploading}
              className="gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700 max-sm:h-11 max-sm:flex-1"
            >
              Continue
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className="gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-500/25 hover:from-emerald-700 hover:to-teal-700 max-sm:h-11 max-sm:flex-1"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Submit Product
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════ */
/*                   STEP COMPONENTS                  */
/* ══════════════════════════════════════════════════ */

function StepProductDetails({
  form,
  errors,
  updateField,
  isLocal,
  marketplaceName,
}: {
  form: ProductForm;
  errors: Partial<Record<keyof ProductForm, string>>;
  updateField: <K extends keyof ProductForm>(key: K, value: ProductForm[K]) => void;
  isLocal: boolean;
  marketplaceName: string;
}) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-[#0f172a] dark:text-white">Product Details</h2>
        <p className="mt-0.5 text-xs text-[#64748b] dark:text-slate-400">
          {isLocal
            ? "Tell us about the product you want to list on the local wholesale marketplace."
            : `Tell us about the product you want to list on the ${marketplaceName}.`}
        </p>
      </div>

      <div className="space-y-4">
        {/* Product Name */}
        <FieldGroup label="Product Name" required error={errors.productName}>
          <Input
            id="post-product-name"
            placeholder={isLocal ? "e.g., Bulk Teff Grain - 50KG Sacks" : "e.g., Ethiopian Yirgacheffe Coffee – Grade 1 Washed"}
            value={form.productName}
            onChange={(e) => updateField("productName", e.target.value)}
            className={errors.productName ? "border-red-300 focus:border-red-400" : ""}
          />
        </FieldGroup>

        {/* Description */}
        <FieldGroup label="Description" hint="Optional. Describe quality, origin, certifications, packaging, etc.">
          <textarea
            id="post-product-description"
            rows={4}
            placeholder="Describe your product in detail — include origin region, processing method, certifications, packaging type, and any special qualities that make your product stand out to buyers..."
            value={form.description}
            onChange={(e) => updateField("description", e.target.value)}
            className="flex w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
        </FieldGroup>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Quality Grade (B2B only) */}
          {!isLocal && (
            <FieldGroup label="Quality Grade">
              <SelectDropdown
                id="post-product-quality"
                value={form.quality}
                options={QUALITY_GRADES}
                onChange={(val) => updateField("quality", val)}
              />
            </FieldGroup>
          )}

          {/* Category */}
          <FieldGroup label="Product Category">
            <SelectDropdown
              id="post-product-category"
              value={form.categoryName}
              options={isLocal ? LOCAL_CATEGORIES : CATEGORIES.map((c) => c.name)}
              onChange={(val) => {
                updateField("categoryName", val);
                if (!isLocal) {
                  const cat = CATEGORIES.find((c) => c.name === val);
                  if (cat) updateField("categoryId", cat.id);
                }
              }}
            />
          </FieldGroup>
        </div>
      </div>
    </div>
  );
}

function StepPricingLogistics({
  form,
  errors,
  updateField,
  isLocal,
  isRetail,
}: {
  form: ProductForm;
  errors: Partial<Record<keyof ProductForm, string>>;
  updateField: <K extends keyof ProductForm>(key: K, value: ProductForm[K]) => void;
  isLocal: boolean;
  /** Local Market retail ad: quantity is optional. */
  isRetail: boolean;
}) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-[#0f172a] dark:text-white">Pricing & Logistics</h2>
        <p className="mt-0.5 text-xs text-[#64748b] dark:text-slate-400">
          {isLocal
            ? "Set your pricing and supply capacity for domestic wholesale buyers."
            : "Set your pricing, supply capacity, and trade terms for international buyers."}
        </p>
      </div>

      <div className="space-y-4">
        {/* Price + Currency */}
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldGroup label="Price" hint="Leave empty for 'Price on Request'">
            <div className="flex gap-2">
              <Input
                id="post-product-price"
                placeholder="e.g., 5,200"
                value={form.price}
                onChange={(e) => updateField("price", e.target.value)}
                className="flex-1"
              />
              <SelectDropdown
                id="post-product-currency"
                value={form.currency}
                options={isLocal ? ["ETB"] : CURRENCIES}
                onChange={(val) => updateField("currency", val)}
                className="w-24"
              />
            </div>
          </FieldGroup>

          {/* Quantity / MOQ */}
          <FieldGroup
            label={isRetail ? "Quantity Available" : isLocal ? "MOQ (Minimum Order Quantity)" : "Supply Quantity"}
            required={!isRetail}
            error={errors.quantity}
          >
            <Input
              id="post-product-quantity"
              placeholder={isRetail ? "e.g., 1 piece, 5 in stock (optional)" : isLocal ? "e.g., 10 quintals, 50 cartons" : "e.g., 1 container, 100 MT, 500 bags"}
              value={form.quantity}
              onChange={(e) => updateField("quantity", e.target.value)}
              className={errors.quantity ? "border-red-300 focus:border-red-400" : ""}
            />
          </FieldGroup>
        </div>

        {!isLocal && (
          <>
            {/* Payment Terms */}
            <FieldGroup label="Payment Terms">
              <SelectDropdown
                id="post-product-payment"
                value={form.paymentTerm}
                options={PAYMENT_TERMS}
                onChange={(val) => updateField("paymentTerm", val)}
              />
            </FieldGroup>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* Destination */}
              <FieldGroup label="Destination Port / City" hint="Where you typically ship to">
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="post-product-destination"
                    placeholder="e.g., Djibouti Port, Dubai, Rotterdam"
                    value={form.destination}
                    onChange={(e) => updateField("destination", e.target.value)}
                    className="pl-9"
                  />
                </div>
              </FieldGroup>

              {/* Origin Location */}
              <FieldGroup label="Origin Location">
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="post-product-location"
                    placeholder="e.g., Addis Ababa, Ethiopia"
                    value={form.location}
                    onChange={(e) => updateField("location", e.target.value)}
                    className="pl-9"
                  />
                </div>
              </FieldGroup>
            </div>
          </>
        )}

        {isLocal && (
          <div className="grid gap-4 sm:grid-cols-2">
            {/* City */}
            <FieldGroup label="City">
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  id="post-product-city"
                  placeholder="e.g., Addis Ababa"
                  value={form.location}
                  onChange={(e) => updateField("location", e.target.value)}
                  className="pl-9"
                />
              </div>
            </FieldGroup>

            {/* Region */}
            <FieldGroup label="Region">
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  id="post-product-region"
                  placeholder="e.g., Addis Ababa, Oromia, Amhara"
                  value={form.region}
                  onChange={(e) => updateField("region", e.target.value)}
                  className="pl-9"
                />
              </div>
            </FieldGroup>
          </div>
        )}
      </div>
    </div>
  );
}

function StepImagesContact({
  form,
  errors,
  updateField,
  uploading,
  fileInputRef,
  handleImageUpload,
  handleDrop,
  isLocal,
}: {
  form: ProductForm;
  errors: Partial<Record<keyof ProductForm, string>>;
  updateField: <K extends keyof ProductForm>(key: K, value: ProductForm[K]) => void;
  uploading: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  handleImageUpload: (files: File[]) => Promise<void>;
  handleDrop: (e: React.DragEvent) => void;
  isLocal: boolean;
}) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-[#0f172a] dark:text-white">Images & Contact</h2>
        <p className="mt-0.5 text-xs text-[#64748b] dark:text-slate-400">
          {isLocal
            ? "Add up to 8 product angles and your direct contact information."
            : "Add a product image and your contact information for buyer inquiries."}
        </p>
      </div>

      <div className="space-y-4">
        {/* Image Upload */}
        <div onDrop={handleDrop} onDragOver={(event) => event.preventDefault()} aria-label="Product image uploads">
        <FieldGroup label={isLocal ? "Product Images" : "Product Image"} hint={isLocal ? "Upload the front, back, sides, packaging, and detail angles" : "Upload a high-quality photo of your product"}>
          {form.imageUrls.length > 0 ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {form.imageUrls.map((url, index) => (
                  <div key={url} className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-white/10">
                    <Image src={url} alt={`Product angle ${index + 1}`} fill className="object-cover" unoptimized />
                    {index === 0 && (
                      <span className="absolute left-2 top-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-bold text-white">Cover</span>
                    )}
                    <button
                      type="button"
                      disabled={uploading}
                      aria-label={`Remove product angle ${index + 1}`}
                      onClick={() => {
                        const nextImages = form.imageUrls.filter((_, imageIndex) => imageIndex !== index);
                        updateField("imageUrls", nextImages);
                        updateField("imageUrl", nextImages[0] || "");
                      }}
                      className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/75 text-white hover:bg-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              {form.imageUrls.length < (isLocal ? 8 : 1) && (
                <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="gap-2">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                  {isLocal ? `Add more angles (${form.imageUrls.length}/8)` : "Replace image"}
                </Button>
              )}
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 py-10 transition-all hover:border-emerald-300 hover:bg-emerald-50/30 dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-emerald-800 dark:hover:bg-emerald-950/10"
            >
              {uploading ? (
                <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
              ) : (
                <>
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 transition-transform group-hover:scale-110 dark:bg-emerald-500/15 dark:text-emerald-400">
                    <ImagePlus className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-semibold text-[#0f172a] dark:text-white">
                    {isLocal ? "Drop product angles here or click to browse" : "Drop an image here or click to browse"}
                  </p>
                  <p className="mt-1 text-xs text-[#94a3b8] dark:text-slate-500">
                    JPEG, PNG, WebP — max 10MB
                  </p>
                </>
              )}
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept={PRODUCT_IMAGE_MIME_TYPES.join(",")}
            disabled={uploading}
            multiple={isLocal}
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              if (files.length) handleImageUpload(files);
              e.target.value = "";
            }}
          />
        </FieldGroup>
        </div>

        {/* Contact Info */}
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldGroup label="Contact Phone" required error={errors.contact}>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                id="post-product-phone"
                placeholder="+2519xxxxxxxx"
                value={form.contact}
                onChange={(e) => updateField("contact", e.target.value)}
                className={`pl-9 ${errors.contact ? "border-red-300 focus:border-red-400" : ""}`}
              />
            </div>
          </FieldGroup>

          <FieldGroup label="Contact Email" hint="Optional">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                id="post-product-email"
                placeholder="supplier@company.com"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                className="pl-9"
              />
            </div>
          </FieldGroup>
        </div>
      </div>
    </div>
  );
}

function StepReview({ form, companyName, isLocal, marketplaceName }: { form: ProductForm; companyName: string; isLocal: boolean; marketplaceName: string }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-[#0f172a] dark:text-white">Review Your Product</h2>
        <p className="mt-0.5 text-xs text-[#64748b] dark:text-slate-400">
          Here&apos;s a preview of how your product will appear on the marketplace. Review and submit when ready.
        </p>
      </div>

      {/* Preview Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#101827]">
        {/* Image */}
        {form.imageUrl ? (
          <div className="relative h-48 w-full sm:h-56">
            <Image src={form.imageUrl} alt={form.productName} fill className="object-cover" unoptimized />
          </div>
        ) : (
          <div className="flex h-48 items-center justify-center bg-gradient-to-br from-slate-100 to-slate-50 dark:from-white/5 dark:to-white/[0.02] sm:h-56">
            <Package className="h-12 w-12 text-slate-300 dark:text-slate-600" />
          </div>
        )}

        <div className="p-5">
          {/* Category + Quality Badge */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
              {form.categoryName}
            </span>
            {!isLocal && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-white/5 dark:text-slate-400">
                {form.quality}
              </span>
            )}
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
              NEW
            </span>
          </div>

          {/* Title */}
          <h3 className="mt-2.5 text-lg font-bold text-[#0f172a] dark:text-white">
            {form.productName || "Untitled Product"}
          </h3>

          {/* Description */}
          {form.description && (
            <p className="mt-1.5 line-clamp-2 text-xs text-[#64748b] dark:text-slate-400">
              {form.description}
            </p>
          )}

          {/* Details Grid */}
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 dark:border-white/5">
            <DetailItem label="Price" value={form.price ? `${form.price} ${form.currency}` : "Price on Request"} />
            <DetailItem label={isLocal ? "MOQ" : "Quantity"} value={form.quantity || "—"} />
            {isLocal ? (
              <>
                <DetailItem label="City" value={form.location || "—"} />
                <DetailItem label="Region" value={form.region || "—"} />
              </>
            ) : (
              <>
                <DetailItem label="Payment" value={form.paymentTerm} />
                <DetailItem label="Destination" value={form.destination || "—"} />
                <DetailItem label="Origin" value={form.location} />
              </>
            )}
            <DetailItem label="Supplier" value={companyName} />
          </div>

          {/* Contact */}
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4 dark:border-white/5">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#64748b] dark:text-slate-400">
              <Phone className="h-3 w-3" /> {form.contact || "—"}
            </span>
            {form.email && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#64748b] dark:text-slate-400">
                <Mail className="h-3 w-3" /> {form.email}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Status Note */}
      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-800/30 dark:bg-emerald-950/10">
        <Sparkles className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
        <div>
          <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            Your listing goes live when you submit
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-700/80 dark:text-emerald-400/70">
            Your package includes {marketplaceName} visibility, so buyers see it right away. Our team may still remove listings that break the marketplace rules.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════ */
/*                  SHARED UI HELPERS                 */
/* ══════════════════════════════════════════════════ */

function FieldGroup({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-[#374151] dark:text-slate-200">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </Label>
      {children}
      {error && <p className="text-[11px] font-medium text-red-500">{error}</p>}
      {hint && !error && <p className="text-[11px] text-[#94a3b8] dark:text-slate-500">{hint}</p>}
    </div>
  );
}

function SelectDropdown({
  id,
  value,
  options,
  onChange,
  className = "",
}: {
  id: string;
  value: string;
  options: readonly string[];
  onChange: (val: string) => void;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex h-9 w-full appearance-none items-center rounded-md border border-input bg-background px-3 py-1 pr-8 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-medium text-[#94a3b8] dark:text-slate-500">{label}</p>
      <p className="mt-0.5 truncate text-xs font-semibold text-[#0f172a] dark:text-white">{value}</p>
    </div>
  );
}
