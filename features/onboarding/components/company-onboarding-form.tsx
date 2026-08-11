"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { compressImage } from "@/lib/image-compressor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  companyIdentitySchema,
  companyLocationContactSchema,
  companyVerificationPreferencesSchema,
  type CompanyOnboardingInput,
  businessTrackSchema,
} from "@/lib/validation/company-onboarding";
import type { z } from "zod";
import type { ReactNode } from "react";
import {
  Plus,
  Building2,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Loader2,
} from "lucide-react";

type BusinessTrack = z.infer<typeof businessTrackSchema>;

type StepKey = "identity" | "location" | "verification";

type FormState = CompanyOnboardingInput;

const initialFormState = (track: BusinessTrack): FormState => ({
  businessTrack: track,
  legalName: "",
  displayName: "",
  registrationNo: "",
  tinNumber: "",
  countryCode: "ET",
  region: "",
  city: "",
  addressLine1: "",
  addressLine2: "",
  phone: "",
  email: "",
  website: "",
  submitForVerification: true,
  applyTrustBadge: false,
});

const steps: { key: StepKey; title: string; description: string; icon: ReactNode }[] = [
  {
    key: "identity",
    title: "Company Identity",
    description: "Core legal and registration details from the company schema.",
    icon: <Building2 className="h-4 w-4" />,
  },
  {
    key: "location",
    title: "Location & Contact",
    description: "Business location and communication details.",
    icon: <MapPin className="h-4 w-4" />,
  },
  {
    key: "verification",
    title: "Verification",
    description: "Submission and trust badge preferences.",
    icon: <ShieldCheck className="h-4 w-4" />,
  },
];

export function CompanyOnboardingForm({
  track,
  title,
  redirectTo = "/mydashboard",
}: {
  track: BusinessTrack;
  title: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [draftCompanyId, setDraftCompanyId] = useState<string | null>(null);
  const storedDocumentKeys = useRef(new Set<string>());
  const [form, setForm] = useState<FormState>(() => initialFormState(track));
  const [documents, setDocuments] = useState<{
    businessLicense: File | null;
    tinCertificate: File | null;
    supportingDocuments: Array<File | null>;
  }>({
    businessLicense: null,
    tinCertificate: null,
    supportingDocuments: [null],
  });

  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [checkingExisting, setCheckingExisting] = useState(true);

  useEffect(() => {
    if (sessionPending) return;

    if (!session?.user) {
      setCheckingExisting(false);
      return;
    }

    fetch("/api/user/seller-status")
      .then((res) => res.json())
      .then((data) => {
        // Selecting the SUPPLIER account role is what brings a new user here;
        // only an existing active company membership means onboarding is done.
        if (data.hasCompany) {
          router.replace(data.redirectUrl || "/mydashboard/seller/post-product");
        } else {
          setCheckingExisting(false);
        }
      })
      .catch(() => setCheckingExisting(false));
  }, [session, sessionPending, router]);

  const activeStep = steps[stepIndex];

  const progress = useMemo(() => ((stepIndex + 1) / steps.length) * 100, [stepIndex]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const validateStep = (key: StepKey) => {
    setError(null);

    if (key === "identity") {
      const result = companyIdentitySchema.safeParse(form);
      if (!result.success) {
        setError(result.error.issues[0]?.message ?? "Please complete all required company identity fields.");
        return false;
      }
      return true;
    }

    if (key === "location") {
      const result = companyLocationContactSchema.safeParse(form);
      if (!result.success) {
        setError(result.error.issues[0]?.message ?? "Please complete all location and contact fields.");
        return false;
      }
      return true;
    }

    const result = companyVerificationPreferencesSchema.safeParse(form);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Please review verification preferences.");
      return false;
    }

    if (form.submitForVerification) {
      if (!documents.businessLicense) {
        setError("Business license upload is required before submitting for verification.");
        return false;
      }
      if (!documents.tinCertificate) {
        setError("TIN certificate upload is required before submitting for verification.");
        return false;
      }
    }

    return true;
  };

  const goNext = () => {
    if (!validateStep(activeStep.key)) return;
    setStepIndex((prev) => Math.min(prev + 1, steps.length - 1));
  };

  const goBack = () => {
    setError(null);
    setStepIndex((prev) => Math.max(prev - 1, 0));
  };

  const storeDocument = async (
    companyId: string,
    file: File,
    type: "TRADE_LICENSE" | "TIN_CERTIFICATE" | "OTHER",
  ) => {
    const documentKey = `${type}:${file.name}:${file.size}:${file.lastModified}`;
    if (storedDocumentKeys.current.has(documentKey)) return;

    const fileToUpload = file.type.startsWith("image/") ? await compressImage(file) : file;
    const uploadBody = new FormData();
    uploadBody.append("file", fileToUpload);
    uploadBody.append("purpose", "document");

    const uploadResponse = await fetch("/api/upload", {
      method: "POST",
      body: uploadBody,
    });
    const uploadPayload = (await uploadResponse.json().catch(() => null)) as
      | { error?: string; url?: string }
      | null;
    if (!uploadResponse.ok || !uploadPayload?.url) {
      throw new Error(uploadPayload?.error ?? `Unable to upload ${file.name}.`);
    }

    const documentResponse = await fetch("/api/company/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyId,
        type,
        fileUrl: uploadPayload.url,
        originalFileName: file.name,
        mimeType: file.type,
      }),
    });
    const documentPayload = (await documentResponse.json().catch(() => null)) as
      | { error?: string }
      | null;
    if (!documentResponse.ok) {
      throw new Error(documentPayload?.error ?? `Unable to record ${file.name}.`);
    }
    storedDocumentKeys.current.add(documentKey);
  };

  const handleSubmit = async () => {
    if (!validateStep(activeStep.key)) return;
    setLoading(true);
    setError(null);
    setSuccess(null);
    let companyId = draftCompanyId;

    try {
      if (!companyId) {
        const response = await fetch("/api/onboarding/company", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        });

        const payload = (await response.json()) as { error?: string; companyId?: string };
        if (!response.ok) {
          setError(payload.error ?? "Unable to create company profile.");
          return;
        }
        if (!payload.companyId) {
          throw new Error("Company was created without a workspace identifier.");
        }
        companyId = payload.companyId;
        setDraftCompanyId(companyId);
      }

      const files: Array<{
        file: File;
        type: "TRADE_LICENSE" | "TIN_CERTIFICATE" | "OTHER";
      }> = [];
      if (documents.businessLicense) {
        files.push({ file: documents.businessLicense, type: "TRADE_LICENSE" });
      }
      if (documents.tinCertificate) {
        files.push({ file: documents.tinCertificate, type: "TIN_CERTIFICATE" });
      }
      for (const file of documents.supportingDocuments) {
        if (file) files.push({ file, type: "OTHER" });
      }

      for (const item of files) {
        await storeDocument(companyId, item.file, item.type);
      }

      if (form.submitForVerification) {
        const submitResponse = await fetch("/api/company/documents", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ companyId, action: "submit" }),
        });
        const submitPayload = (await submitResponse.json().catch(() => null)) as
          | { error?: string }
          | null;
        if (!submitResponse.ok) {
          throw new Error(
            submitPayload?.error ??
              "Your company was saved as a draft, but verification could not be submitted.",
          );
        }
      }

      setSuccess(
        form.submitForVerification
          ? "Company and documents submitted for verification. Opening your workspace..."
          : "Company draft saved. Opening your workspace...",
      );
      const safeRedirect =
        redirectTo.startsWith("/") && !redirectTo.startsWith("//")
          ? redirectTo
          : "/mydashboard";
      router.replace(safeRedirect);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? `${companyId ? "Your company draft is safe. " : ""}${err.message}`
          : "Unexpected error creating company profile.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (sessionPending || checkingExisting) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-6 text-center bg-white dark:bg-[#10141f] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Verifying seller status...</p>
      </div>
    );
  }

  return (
    <div
      id="onboarding-form"
      className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-3xl border border-[#e5e7eb]/80 bg-white shadow-xl dark:border-white/10 dark:bg-[#10141f]/95"
    >
      {/* Form Header */}
      <div className="border-b border-[#e5e7eb] bg-gradient-to-r from-[#f8fafb] to-white px-6 py-6 dark:border-white/10 dark:from-[#10141f] dark:to-[#151a27] sm:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#16a34a]">
          Seller Onboarding
        </p>
        <h2 className="mt-2 text-xl font-bold text-[#111827] dark:text-white sm:text-2xl">
          {title}
        </h2>
        <p className="mt-1 text-sm text-[#6b7280] dark:text-slate-400">
          {activeStep.description}
        </p>
      </div>

      <div className="px-6 py-6 sm:px-8">
        {/* Step Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.key} className="flex flex-1 items-center">
                <button
                  type="button"
                  onClick={() => {
                    if (index < stepIndex) setStepIndex(index);
                  }}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-300 sm:px-4 sm:text-sm ${
                    stepIndex === index
                      ? "bg-[#16a34a]/10 text-[#16a34a] ring-1 ring-[#16a34a]/20 dark:bg-green-500/15 dark:text-green-400 dark:ring-green-500/30"
                      : index < stepIndex
                        ? "text-[#16a34a] dark:text-green-400 cursor-pointer hover:bg-[#16a34a]/5"
                        : "text-[#9ca3af] dark:text-slate-500"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${
                      stepIndex === index
                        ? "bg-[#16a34a] text-white shadow-md shadow-green-500/25"
                        : index < stepIndex
                          ? "bg-[#16a34a] text-white"
                          : "bg-[#e5e7eb] text-[#9ca3af] dark:bg-white/10 dark:text-slate-500"
                    }`}
                  >
                    {index < stepIndex ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span className="hidden sm:inline">{step.title}</span>
                </button>
                {index < steps.length - 1 && (
                  <div
                    className={`mx-1 h-0.5 flex-1 rounded-full transition-colors duration-300 sm:mx-2 ${
                      index < stepIndex
                        ? "bg-[#16a34a]"
                        : "bg-[#e5e7eb] dark:bg-white/10"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Progress bar */}
          <div className="mt-5 flex items-center justify-between text-xs font-medium text-[#9ca3af] dark:text-slate-500">
            <span>Step {stepIndex + 1} of {steps.length}</span>
            <span>{Math.round(progress)}% complete</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#f0f0f0] dark:bg-white/5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#16a34a] to-[#22c55e] transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Step Content */}
        {activeStep.key === "identity" ? (
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Legal Name *" id="legalName">
              <Input
                id="legalName"
                placeholder="e.g. Acme Trading PLC"
                value={form.legalName}
                onChange={(e) => setField("legalName", e.target.value)}
                className="rounded-xl border-[#e5e7eb] bg-[#f9fafb] transition-all duration-200 focus:border-[#16a34a] focus:bg-white focus:ring-[#16a34a]/20 dark:border-white/10 dark:bg-white/5 dark:focus:border-green-500 dark:focus:bg-white/10"
              />
            </Field>
            <Field label="Display Name *" id="displayName">
              <Input
                id="displayName"
                placeholder="e.g. Acme Trading"
                value={form.displayName}
                onChange={(e) => setField("displayName", e.target.value)}
                className="rounded-xl border-[#e5e7eb] bg-[#f9fafb] transition-all duration-200 focus:border-[#16a34a] focus:bg-white focus:ring-[#16a34a]/20 dark:border-white/10 dark:bg-white/5 dark:focus:border-green-500 dark:focus:bg-white/10"
              />
            </Field>
            <Field label="Registration Number" id="registrationNo">
              <Input
                id="registrationNo"
                placeholder="Optional"
                value={form.registrationNo ?? ""}
                onChange={(e) => setField("registrationNo", e.target.value)}
                className="rounded-xl border-[#e5e7eb] bg-[#f9fafb] transition-all duration-200 focus:border-[#16a34a] focus:bg-white focus:ring-[#16a34a]/20 dark:border-white/10 dark:bg-white/5 dark:focus:border-green-500 dark:focus:bg-white/10"
              />
            </Field>
            <Field label="TIN Number" id="tinNumber">
              <Input
                id="tinNumber"
                placeholder="Optional"
                value={form.tinNumber ?? ""}
                onChange={(e) => setField("tinNumber", e.target.value)}
                className="rounded-xl border-[#e5e7eb] bg-[#f9fafb] transition-all duration-200 focus:border-[#16a34a] focus:bg-white focus:ring-[#16a34a]/20 dark:border-white/10 dark:bg-white/5 dark:focus:border-green-500 dark:focus:bg-white/10"
              />
            </Field>
            <Field label="Country Code *" id="countryCode">
              <Input
                id="countryCode"
                value={form.countryCode}
                maxLength={2}
                placeholder="ET"
                onChange={(e) => setField("countryCode", e.target.value.toUpperCase())}
                className="rounded-xl border-[#e5e7eb] bg-[#f9fafb] transition-all duration-200 focus:border-[#16a34a] focus:bg-white focus:ring-[#16a34a]/20 dark:border-white/10 dark:bg-white/5 dark:focus:border-green-500 dark:focus:bg-white/10"
              />
            </Field>
          </div>
        ) : null}

        {activeStep.key === "location" ? (
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Region *" id="region">
              <Input
                id="region"
                placeholder="e.g. Addis Ababa"
                value={form.region ?? ""}
                onChange={(e) => setField("region", e.target.value)}
                className="rounded-xl border-[#e5e7eb] bg-[#f9fafb] transition-all duration-200 focus:border-[#16a34a] focus:bg-white focus:ring-[#16a34a]/20 dark:border-white/10 dark:bg-white/5 dark:focus:border-green-500 dark:focus:bg-white/10"
              />
            </Field>
            <Field label="City *" id="city">
              <Input
                id="city"
                placeholder="e.g. Addis Ababa"
                value={form.city ?? ""}
                onChange={(e) => setField("city", e.target.value)}
                className="rounded-xl border-[#e5e7eb] bg-[#f9fafb] transition-all duration-200 focus:border-[#16a34a] focus:bg-white focus:ring-[#16a34a]/20 dark:border-white/10 dark:bg-white/5 dark:focus:border-green-500 dark:focus:bg-white/10"
              />
            </Field>
            <Field label="Address Line 1 *" id="addressLine1">
              <Input
                id="addressLine1"
                placeholder="Street address"
                value={form.addressLine1 ?? ""}
                onChange={(e) => setField("addressLine1", e.target.value)}
                className="rounded-xl border-[#e5e7eb] bg-[#f9fafb] transition-all duration-200 focus:border-[#16a34a] focus:bg-white focus:ring-[#16a34a]/20 dark:border-white/10 dark:bg-white/5 dark:focus:border-green-500 dark:focus:bg-white/10"
              />
            </Field>
            <Field label="Address Line 2" id="addressLine2">
              <Input
                id="addressLine2"
                placeholder="Suite, floor, etc. (optional)"
                value={form.addressLine2 ?? ""}
                onChange={(e) => setField("addressLine2", e.target.value)}
                className="rounded-xl border-[#e5e7eb] bg-[#f9fafb] transition-all duration-200 focus:border-[#16a34a] focus:bg-white focus:ring-[#16a34a]/20 dark:border-white/10 dark:bg-white/5 dark:focus:border-green-500 dark:focus:bg-white/10"
              />
            </Field>
            <Field label="Phone *" id="phone">
              <Input
                id="phone"
                placeholder="+251 9XX XXX XXX"
                value={form.phone ?? ""}
                onChange={(e) => setField("phone", e.target.value)}
                className="rounded-xl border-[#e5e7eb] bg-[#f9fafb] transition-all duration-200 focus:border-[#16a34a] focus:bg-white focus:ring-[#16a34a]/20 dark:border-white/10 dark:bg-white/5 dark:focus:border-green-500 dark:focus:bg-white/10"
              />
            </Field>
            <Field label="Email *" id="email">
              <Input
                id="email"
                type="email"
                placeholder="company@example.com"
                value={form.email ?? ""}
                onChange={(e) => setField("email", e.target.value)}
                className="rounded-xl border-[#e5e7eb] bg-[#f9fafb] transition-all duration-200 focus:border-[#16a34a] focus:bg-white focus:ring-[#16a34a]/20 dark:border-white/10 dark:bg-white/5 dark:focus:border-green-500 dark:focus:bg-white/10"
              />
            </Field>
            <Field label="Website" id="website" className="md:col-span-2">
              <Input
                id="website"
                placeholder="https://example.com"
                value={form.website ?? ""}
                onChange={(e) => setField("website", e.target.value)}
                className="rounded-xl border-[#e5e7eb] bg-[#f9fafb] transition-all duration-200 focus:border-[#16a34a] focus:bg-white focus:ring-[#16a34a]/20 dark:border-white/10 dark:bg-white/5 dark:focus:border-green-500 dark:focus:bg-white/10"
              />
            </Field>
          </div>
        ) : null}

        {activeStep.key === "verification" ? (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#e5e7eb] bg-[#f9fafb]/50 p-5 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="mb-4 flex items-center gap-2 text-sm font-bold text-[#111827] dark:text-white">
                <ShieldCheck className="h-4 w-4 text-[#16a34a]" />
                Verification Documents
              </p>
              <div className="grid gap-5 md:grid-cols-2">
                <FileField
                  id="businessLicense"
                  label="Business License"
                  helperText="Accepted: PDF, JPG, PNG. Required if submitting for verification."
                  onChange={(files) =>
                    setDocuments((prev) => ({
                      ...prev,
                      businessLicense: files?.[0] ?? null,
                    }))
                  }
                />
                <FileField
                  id="tinCertificate"
                  label="TIN Certificate"
                  helperText="Accepted: PDF, JPG, PNG. Required if submitting for verification."
                  onChange={(files) =>
                    setDocuments((prev) => ({
                      ...prev,
                      tinCertificate: files?.[0] ?? null,
                    }))
                  }
                />
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between">
                  <Label className="text-sm">Other Supporting Documents</Label>
                  {documents.supportingDocuments.length < 3 ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setDocuments((prev) => ({
                          ...prev,
                          supportingDocuments: [...prev.supportingDocuments, null],
                        }))
                      }
                      className="h-8 rounded-lg border-[#16a34a]/30 px-3 text-[#16a34a] hover:bg-[#16a34a]/5 dark:border-green-500/30 dark:text-green-400"
                    >
                      <Plus className="mr-1 h-4 w-4" />
                      Add file
                    </Button>
                  ) : null}
                </div>
                <div className="space-y-3">
                  {documents.supportingDocuments.map((_, index) => (
                    <FileField
                      key={`supporting-doc-${index}`}
                      id={`supportingDocument-${index + 1}`}
                      label={`Supporting Document ${index + 1}`}
                      helperText={index === 0 ? "Upload up to 3 optional supporting files." : undefined}
                      onChange={(files) =>
                        setDocuments((prev) => ({
                          ...prev,
                          supportingDocuments: prev.supportingDocuments.map((existing, fileIndex) =>
                            fileIndex === index ? files?.[0] ?? null : existing
                          ),
                        }))
                      }
                    />
                  ))}
                </div>
              </div>

              <div className="mt-5 rounded-xl bg-[#f0fdf4] p-4 dark:bg-green-500/5">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#16a34a] dark:text-green-400">
                  Selected Files
                </p>
                <div className="space-y-1">
                  <FileSummary
                    label="Business License"
                    value={documents.businessLicense?.name ?? "Not selected"}
                  />
                  <FileSummary
                    label="TIN Certificate"
                    value={documents.tinCertificate?.name ?? "Not selected"}
                  />
                  <FileSummary
                    label="Supporting Docs"
                    value={
                      documents.supportingDocuments.some(Boolean)
                        ? documents.supportingDocuments
                            .filter((file): file is File => Boolean(file))
                            .map((file) => file.name)
                            .join(", ")
                        : "Not selected"
                    }
                  />
                </div>
                <p className="mt-2 text-[11px] text-[#6b7280] dark:text-slate-500">
                  Files are currently captured in the form only and are not persisted to the database yet.
                </p>
              </div>
            </div>

            <label className="group flex cursor-pointer items-start gap-4 rounded-2xl border border-[#e5e7eb] bg-white p-5 transition-all duration-200 hover:border-[#16a34a]/30 hover:shadow-sm dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-green-500/30">
              <input
                type="checkbox"
                checked={form.submitForVerification}
                onChange={(e) => setField("submitForVerification", e.target.checked)}
                className="mt-0.5 h-5 w-5 rounded border-[#d1d5db] text-[#16a34a] accent-[#16a34a] focus:ring-[#16a34a] dark:border-white/20"
              />
              <div>
                <p className="text-sm font-bold text-[#111827] dark:text-white">Submit for verification now</p>
                <p className="mt-0.5 text-xs text-[#6b7280] dark:text-slate-400">
                  If enabled, your profile enters review after creation.
                </p>
              </div>
            </label>

            <label className="group flex cursor-pointer items-start gap-4 rounded-2xl border border-[#e5e7eb] bg-white p-5 transition-all duration-200 hover:border-[#16a34a]/30 hover:shadow-sm dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-green-500/30">
              <input
                type="checkbox"
                checked={form.applyTrustBadge}
                onChange={(e) => setField("applyTrustBadge", e.target.checked)}
                className="mt-0.5 h-5 w-5 rounded border-[#d1d5db] text-[#16a34a] accent-[#16a34a] focus:ring-[#16a34a] dark:border-white/20"
              />
              <div>
                <p className="text-sm font-bold text-[#111827] dark:text-white">Apply for trust badge</p>
                <p className="mt-0.5 text-xs text-[#6b7280] dark:text-slate-400">
                  Marks your profile as trust-badge requested for downstream review.
                </p>
              </div>
            </label>
          </div>
        ) : null}

        {/* Alerts */}
        {error ? (
          <Alert variant="destructive" className="mt-6 rounded-xl">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        {success ? (
          <Alert className="mt-6 rounded-xl border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-300">
            <AlertDescription className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              {success}
            </AlertDescription>
          </Alert>
        ) : null}

        {/* Navigation Buttons */}
        <div className="mt-8 flex items-center justify-between border-t border-[#e5e7eb] pt-6 dark:border-white/10">
          <Button
            type="button"
            variant="outline"
            onClick={goBack}
            disabled={stepIndex === 0 || loading}
            className="rounded-xl border-[#e5e7eb] px-5 transition-all duration-200 hover:bg-[#f9fafb] dark:border-white/10 dark:hover:bg-white/5"
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            Back
          </Button>
          {stepIndex < steps.length - 1 ? (
            <Button
              type="button"
              onClick={goNext}
              disabled={loading}
              className="rounded-xl bg-[#16a34a] px-6 font-semibold text-white shadow-md shadow-green-500/20 transition-all duration-200 hover:bg-[#15803d] hover:shadow-lg hover:shadow-green-500/25 active:scale-[0.98]"
            >
              Continue
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="rounded-xl bg-[#16a34a] px-6 font-semibold text-white shadow-md shadow-green-500/20 transition-all duration-200 hover:bg-[#15803d] hover:shadow-lg hover:shadow-green-500/25 active:scale-[0.98]"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Company...
                </>
              ) : (
                "Create Company"
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function FileField({
  id,
  label,
  helperText,
  multiple = false,
  onChange,
}: {
  id: string;
  label: string;
  helperText?: string;
  multiple?: boolean;
  onChange: (files: FileList | null) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm font-semibold text-[#374151] dark:text-slate-300">
        {label}
      </Label>
      <Input
        id={id}
        type="file"
        multiple={multiple}
        onChange={(e) => onChange(e.target.files)}
        className="cursor-pointer rounded-xl border-[#e5e7eb] bg-[#f9fafb] file:rounded-lg file:border-0 file:bg-[#16a34a]/10 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[#16a34a] hover:file:bg-[#16a34a]/15 dark:border-white/10 dark:bg-white/5 dark:file:bg-green-500/15 dark:file:text-green-400"
      />
      {helperText ? (
        <p className="text-xs text-[#9ca3af] dark:text-slate-500">{helperText}</p>
      ) : null}
    </div>
  );
}

function FileSummary({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-xs text-[#4b5563] dark:text-slate-400">
      <span className="font-semibold">{label}:</span> {value}
    </p>
  );
}

function Field({
  id,
  label,
  children,
  className,
}: {
  id: string;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-2 ${className ?? ""}`}>
      <Label htmlFor={id} className="text-sm font-semibold text-[#374151] dark:text-slate-300">
        {label}
      </Label>
      {children}
    </div>
  );
}
