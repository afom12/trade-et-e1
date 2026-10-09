"use client";

import { useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, FileText, Info, Loader2, Paperclip, Plane, X } from "lucide-react";

import {
  AVIATION_BUDGET_RANGES,
  AVIATION_COUNTRIES,
  AVIATION_DEAL_TYPES,
  AVIATION_HONEYPOT_FIELD,
  AVIATION_REQUEST_TYPES,
  AVIATION_SUCCESS_MESSAGE,
  AVIATION_UPLOAD_LIMITS,
  type AviationRequestTypeValue,
} from "@/features/aviation/aviation-config";
import { aviationSubmissionSchema, validateAviationFileList } from "@/lib/validation/aviation";

type FieldName =
  | "requestType"
  | "nameCompany"
  | "country"
  | "email"
  | "phone"
  | "aircraftOrService"
  | "dealType"
  | "budgetRange"
  | "requiredDate"
  | "message";

type FormValues = Record<FieldName, string>;

const inputClass =
  "mt-1.5 w-full rounded-xl border bg-white px-3.5 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1565C0] focus:ring-2 focus:ring-blue-100 sm:text-sm";

export function AviationEnquiryForm({
  initialType,
  listing,
}: {
  initialType: AviationRequestTypeValue;
  listing: { id: string; title: string } | null;
}) {
  const [values, setValues] = useState<FormValues>({
    requestType: initialType,
    nameCompany: "",
    country: "",
    email: "",
    phone: "",
    aircraftOrService: listing ? listing.title : "",
    dealType: "",
    budgetRange: "",
    requiredDate: "",
    message: "",
  });
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Partial<Record<FieldName | "documents", string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);

  const update = (field: FieldName) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const addFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = "";
    const next = [...files, ...picked];
    const error = validateAviationFileList(next);
    setErrors((current) => ({ ...current, documents: error ?? undefined }));
    if (!error) setFiles(next);
  };

  const removeFile = (index: number) => {
    setFiles((current) => current.filter((_, position) => position !== index));
    setErrors((current) => ({ ...current, documents: undefined }));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const parsed = aviationSubmissionSchema.safeParse({ ...values, listingId: listing?.id });
    if (!parsed.success) {
      const fieldErrors: Partial<Record<FieldName, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as FieldName;
        fieldErrors[field] ??= issue.message;
      }
      setErrors(fieldErrors);
      const firstField = Object.keys(fieldErrors)[0];
      if (firstField) document.getElementById(`aviation-${firstField}`)?.focus();
      return;
    }

    const body = new FormData();
    for (const [key, value] of Object.entries(values)) body.append(key, value);
    if (listing) body.append("listingId", listing.id);
    body.append(AVIATION_HONEYPOT_FIELD, honeypotRef.current?.value ?? "");
    for (const file of files) body.append("documents", file);

    setSubmitting(true);
    try {
      const response = await fetch("/api/aviation/enquiries", { method: "POST", body });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setFormError(result?.error ?? "We could not submit your request. Please try again.");
        return;
      }
      setSubmissionId(result?.submissionId ?? "");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setFormError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submissionId !== null) {
    return (
      <div role="status" className="rounded-[18px] border border-emerald-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <CheckCircle2 className="mx-auto size-10 text-emerald-600" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-bold text-[#0c244b]">Submission received</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">{AVIATION_SUCCESS_MESSAGE}</p>
        {submissionId && <p className="mt-3 text-xs text-slate-400">Reference: {submissionId}</p>}
        <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Link href="/aviation/listings" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#1565C0] px-5 text-sm font-semibold text-white hover:bg-[#0d47a1]">
            Browse listings
          </Link>
          <Link href="/aviation" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-[#0c244b] hover:border-[#1565C0]">
            Back to Aviation hub
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5 rounded-[18px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      {listing && (
        <p className="flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-sm text-[#0c244b]">
          <Plane className="mt-0.5 size-4 shrink-0 text-[#1565C0]" aria-hidden="true" />
          <span>
            Enquiring about: <strong>{listing.title}</strong>
          </span>
        </p>
      )}

      <fieldset>
        <legend className="text-sm font-semibold text-slate-800">
          Request type <Required />
        </legend>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" id="aviation-requestType">
          {AVIATION_REQUEST_TYPES.map((type) => {
            const checked = values.requestType === type.value;
            return (
              <label
                key={type.value}
                className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 text-sm font-medium transition ${
                  checked ? "border-[#1565C0] bg-blue-50 text-[#0c244b]" : "border-slate-200 text-slate-700 hover:border-[#1565C0]/50"
                }`}
              >
                <input
                  type="radio"
                  name="requestType"
                  value={type.value}
                  checked={checked}
                  onChange={update("requestType")}
                  className="size-4 accent-[#1565C0]"
                />
                {type.label}
              </label>
            );
          })}
        </div>
        <FieldError message={errors.requestType} />
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="nameCompany" label="Name and company" required error={errors.nameCompany}>
          <input id="aviation-nameCompany" required aria-invalid={Boolean(errors.nameCompany)} value={values.nameCompany} onChange={update("nameCompany")} autoComplete="organization" maxLength={200} placeholder="e.g. Abebe Kebede, Horizon Air Services" className={fieldClass(errors.nameCompany)} />
        </Field>
        <Field id="country" label="Country" required error={errors.country}>
          <input id="aviation-country" required aria-invalid={Boolean(errors.country)} list="aviation-country-options" value={values.country} onChange={update("country")} autoComplete="country-name" maxLength={100} placeholder="e.g. Ethiopia" className={fieldClass(errors.country)} />
          <datalist id="aviation-country-options">
            {AVIATION_COUNTRIES.map((country) => <option key={country.name} value={country.name} />)}
          </datalist>
        </Field>
        <Field id="email" label="Email" required error={errors.email}>
          <input id="aviation-email" required aria-invalid={Boolean(errors.email)} type="email" inputMode="email" value={values.email} onChange={update("email")} autoComplete="email" maxLength={254} placeholder="you@company.com" className={fieldClass(errors.email)} />
        </Field>
        <Field id="phone" label="Telephone" required error={errors.phone}>
          <input id="aviation-phone" required aria-invalid={Boolean(errors.phone)} type="tel" inputMode="tel" value={values.phone} onChange={update("phone")} autoComplete="tel" maxLength={20} placeholder="+251 9xx xxx xxx" className={fieldClass(errors.phone)} />
        </Field>
      </div>

      <Field id="aircraftOrService" label="Aircraft or service required" required error={errors.aircraftOrService}>
        <input id="aviation-aircraftOrService" required aria-invalid={Boolean(errors.aircraftOrService)} value={values.aircraftOrService} onChange={update("aircraftOrService")} maxLength={300} placeholder="e.g. Boeing 737-800 for wet lease, 6 months" className={fieldClass(errors.aircraftOrService)} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="dealType" label="Deal type" required error={errors.dealType}>
          <select id="aviation-dealType" required aria-invalid={Boolean(errors.dealType)} value={values.dealType} onChange={update("dealType")} className={fieldClass(errors.dealType)}>
            <option value="">Select…</option>
            {AVIATION_DEAL_TYPES.map((deal) => <option key={deal} value={deal}>{deal}</option>)}
          </select>
        </Field>
        <Field id="budgetRange" label="Budget range" error={errors.budgetRange}>
          <select id="aviation-budgetRange" value={values.budgetRange} onChange={update("budgetRange")} className={fieldClass(errors.budgetRange)}>
            <option value="">Select…</option>
            {AVIATION_BUDGET_RANGES.map((range) => <option key={range} value={range}>{range}</option>)}
          </select>
        </Field>
        <Field id="requiredDate" label="Required date" error={errors.requiredDate}>
          <input id="aviation-requiredDate" type="date" value={values.requiredDate} onChange={update("requiredDate")} className={fieldClass(errors.requiredDate)} />
        </Field>
      </div>

      <Field id="message" label="Message" error={errors.message}>
        <textarea id="aviation-message" value={values.message} onChange={update("message")} rows={5} maxLength={5000} placeholder="Specifications, routes, timing, or questions for our team" className={`${fieldClass(errors.message)} resize-y`} />
      </Field>

      <div>
        <p className="text-sm font-semibold text-slate-800">Documents</p>
        <p className="mt-0.5 text-xs text-slate-500">PDF, JPG or PNG only · max 10 MB per file · up to {AVIATION_UPLOAD_LIMITS.maxFiles} files</p>
        <input
          ref={fileInputRef}
          id="aviation-documents"
          type="file"
          multiple
          accept={AVIATION_UPLOAD_LIMITS.accept}
          onChange={addFiles}
          className="sr-only"
          aria-describedby="aviation-documents-hint"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={files.length >= AVIATION_UPLOAD_LIMITS.maxFiles}
          className="mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 text-sm font-medium text-[#1565C0] transition hover:border-[#1565C0] hover:bg-blue-50 disabled:cursor-not-allowed disabled:text-slate-400 sm:w-auto"
        >
          <Paperclip className="size-4" aria-hidden="true" /> Add documents
        </button>
        <span id="aviation-documents-hint" className="sr-only">PDF, JPG or PNG, up to 10 MB each, maximum five files.</span>
        {files.length > 0 && (
          <ul className="mt-2 space-y-1.5">
            {files.map((file, index) => (
              <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">
                <span className="flex min-w-0 items-center gap-2">
                  <FileText className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="truncate">{file.name}</span>
                  <span className="shrink-0 text-xs text-slate-400">{(file.size / (1024 * 1024)).toFixed(1)} MB</span>
                </span>
                <button type="button" onClick={() => removeFile(index)} aria-label={`Remove ${file.name}`} className="grid size-11 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-200">
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <FieldError message={errors.documents} />
      </div>

      {/* Spam trap: hidden from people and assistive tech, attractive to bots. */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label>
          Website
          <input ref={honeypotRef} type="text" name={AVIATION_HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <p className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[13px] leading-5 text-slate-600">
        <Info className="mt-0.5 size-4 shrink-0 text-[#1565C0]" aria-hidden="true" />
        Sent to a TradeEthiopia administrator for review. Not published automatically. No online payment.
      </p>

      {formError && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1565C0] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0d47a1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565C0] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
      >
        {submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        {submitting ? "Submitting…" : "Submit for review"}
      </button>
    </form>
  );
}

function fieldClass(error?: string) {
  return `${inputClass} ${error ? "border-rose-400" : "border-slate-300"}`;
}

function Required() {
  return <span className="text-rose-600" aria-hidden="true">*</span>;
}

function Field({ id, label, required, error, children }: { id: string; label: string; required?: boolean; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={`aviation-${id}`} className="text-sm font-semibold text-slate-800">
        {label} {required && <Required />}
      </label>
      {children}
      <FieldError message={error} />
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-rose-600">{message}</p>;
}
