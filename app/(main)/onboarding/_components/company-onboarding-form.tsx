"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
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

const steps: { key: StepKey; title: string; description: string }[] = [
  {
    key: "identity",
    title: "Company Identity",
    description: "Core legal and registration details from the company schema.",
  },
  {
    key: "location",
    title: "Location & Contact",
    description: "Business location and communication details.",
  },
  {
    key: "verification",
    title: "Verification Preferences",
    description: "Submission and trust badge preferences.",
  },
];

export function CompanyOnboardingForm({
  track,
  title,
}: {
  track: BusinessTrack;
  title: string;
}) {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() => initialFormState(track));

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

  const handleSubmit = async () => {
    if (!validateStep(activeStep.key)) return;
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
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

      setSuccess("Company profile created successfully.");
      setTimeout(() => {
        router.push("/");
      }, 800);
    } catch {
      setError("Unexpected error creating company profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl rounded-3xl border border-[#e5e7eb] bg-white/95 p-6 shadow-xl dark:border-white/10 dark:bg-[#10141f]/95">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">
          Seller Onboarding
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#111827] dark:text-white">{title}</h1>
        <p className="mt-1 text-sm text-[#4b5563] dark:text-slate-300">{activeStep.description}</p>
      </div>

      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#6b7280] dark:text-slate-400">
          <span>Step {stepIndex + 1} of {steps.length}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-2 rounded-full bg-[#eef2f7] dark:bg-white/10">
          <div className="h-2 rounded-full bg-[#3b82f6] transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {steps.map((step, index) => (
          <span
            key={step.key}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              stepIndex === index
                ? "bg-[#dbeafe] text-[#1d4ed8] dark:bg-blue-500/20 dark:text-blue-300"
                : "bg-[#f3f4f6] text-[#6b7280] dark:bg-white/10 dark:text-slate-400"
            }`}
          >
            {step.title}
          </span>
        ))}
      </div>

      {activeStep.key === "identity" ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Legal Name *" id="legalName">
            <Input id="legalName" value={form.legalName} onChange={(e) => setField("legalName", e.target.value)} />
          </Field>
          <Field label="Display Name *" id="displayName">
            <Input id="displayName" value={form.displayName} onChange={(e) => setField("displayName", e.target.value)} />
          </Field>
          <Field label="Registration Number" id="registrationNo">
            <Input id="registrationNo" value={form.registrationNo ?? ""} onChange={(e) => setField("registrationNo", e.target.value)} />
          </Field>
          <Field label="TIN Number" id="tinNumber">
            <Input id="tinNumber" value={form.tinNumber ?? ""} onChange={(e) => setField("tinNumber", e.target.value)} />
          </Field>
          <Field label="Country Code *" id="countryCode">
            <Input
              id="countryCode"
              value={form.countryCode}
              maxLength={2}
              onChange={(e) => setField("countryCode", e.target.value.toUpperCase())}
            />
          </Field>
        </div>
      ) : null}

      {activeStep.key === "location" ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Region *" id="region">
            <Input id="region" value={form.region ?? ""} onChange={(e) => setField("region", e.target.value)} />
          </Field>
          <Field label="City *" id="city">
            <Input id="city" value={form.city ?? ""} onChange={(e) => setField("city", e.target.value)} />
          </Field>
          <Field label="Address Line 1 *" id="addressLine1">
            <Input id="addressLine1" value={form.addressLine1 ?? ""} onChange={(e) => setField("addressLine1", e.target.value)} />
          </Field>
          <Field label="Address Line 2" id="addressLine2">
            <Input id="addressLine2" value={form.addressLine2 ?? ""} onChange={(e) => setField("addressLine2", e.target.value)} />
          </Field>
          <Field label="Phone *" id="phone">
            <Input id="phone" value={form.phone ?? ""} onChange={(e) => setField("phone", e.target.value)} />
          </Field>
          <Field label="Email *" id="email">
            <Input id="email" type="email" value={form.email ?? ""} onChange={(e) => setField("email", e.target.value)} />
          </Field>
          <Field label="Website" id="website">
            <Input id="website" placeholder="https://example.com" value={form.website ?? ""} onChange={(e) => setField("website", e.target.value)} />
          </Field>
        </div>
      ) : null}

      {activeStep.key === "verification" ? (
        <div className="space-y-4">
          <label className="flex items-start gap-3 rounded-xl border border-[#e5e7eb] p-4 dark:border-white/10">
            <input
              type="checkbox"
              checked={form.submitForVerification}
              onChange={(e) => setField("submitForVerification", e.target.checked)}
              className="mt-1 h-4 w-4"
            />
            <div>
              <p className="text-sm font-semibold text-[#111827] dark:text-white">Submit for verification now</p>
              <p className="text-xs text-[#6b7280] dark:text-slate-400">
                If enabled, your profile enters review after creation (`PENDING_VERIFICATION`).
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-[#e5e7eb] p-4 dark:border-white/10">
            <input
              type="checkbox"
              checked={form.applyTrustBadge}
              onChange={(e) => setField("applyTrustBadge", e.target.checked)}
              className="mt-1 h-4 w-4"
            />
            <div>
              <p className="text-sm font-semibold text-[#111827] dark:text-white">Apply for trust badge</p>
              <p className="text-xs text-[#6b7280] dark:text-slate-400">
                Marks your profile as trust-badge requested for downstream review.
              </p>
            </div>
          </label>
        </div>
      ) : null}

      {error ? (
        <Alert variant="destructive" className="mt-5">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {success ? (
        <Alert className="mt-5 border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-300">
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      ) : null}

      <div className="mt-6 flex items-center justify-between">
        <Button type="button" variant="outline" onClick={goBack} disabled={stepIndex === 0 || loading}>
          Back
        </Button>
        {stepIndex < steps.length - 1 ? (
          <Button type="button" onClick={goNext} disabled={loading}>
            Continue
          </Button>
        ) : (
          <Button type="button" onClick={handleSubmit} disabled={loading}>
            {loading ? "Creating Company..." : "Create Company"}
          </Button>
        )}
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
