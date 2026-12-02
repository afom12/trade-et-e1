"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, Loader2, LockKeyhole } from "lucide-react";
import { towerInvestmentCapacities, towerInvestmentCategories, towerPartnershipPreferences } from "@/lib/validation/tower-investment";

const fieldClass = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#c8a45d] focus:ring-4 focus:ring-[#c8a45d]/10";

export function TowerEnquiryForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = event.currentTarget;
    const data: Record<string, FormDataEntryValue | boolean> = Object.fromEntries(new FormData(form));
    data.consentAccepted = data.consentAccepted === "on";
    try {
      const response = await fetch("/api/investment-opportunities/tradethiopia-tower/enquiries", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Submission failed.");
      setReference(result.reference); form.reset();
    } catch (cause) { setError((cause as Error).message); } finally { setBusy(false); }
  }

  if (reference) return (
    <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-8 text-center">
      <CheckCircle2 className="mx-auto size-12 text-emerald-600" />
      <h3 className="mt-4 text-xl font-semibold text-[#071a35]">Expression of interest received</h3>
      <p className="mt-2 text-sm text-slate-600">Management will review your enquiry. Reference: <strong>{reference}</strong></p>
      <button onClick={() => setReference("")} className="mt-5 text-sm font-semibold text-emerald-700">Submit another enquiry</button>
    </div>
  );

  return (
    <form onSubmit={submit} className="grid gap-5" noValidate>
      <input name="website" tabIndex={-1} autoComplete="off" className="absolute -left-[9999px]" aria-hidden />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" name="fullName" required /> <Field label="Work email" name="email" type="email" required />
        <Field label="Phone / WhatsApp" name="phone" /> <Field label="Country" name="country" required />
        <Field label="Organization" name="organization" required /> <Field label="Job title" name="jobTitle" />
        <Select label="Investment category" name="investmentCategory" options={towerInvestmentCategories} />
        <Select label="Partnership preference" name="partnershipPreference" options={towerPartnershipPreferences} />
      </div>
      <Select label="Indicative investment capacity" name="investmentCapacity" options={towerInvestmentCapacities} />
      <label className="text-sm font-medium text-[#071a35]">How would you like to participate?
        <textarea name="message" required minLength={10} maxLength={3000} rows={5} className={fieldClass} placeholder="Tell us about your strategic interest, relevant experience, and preferred next step." />
      </label>
      <label className="flex items-start gap-3 text-xs leading-5 text-slate-600">
        <input name="consentAccepted" required type="checkbox" className="mt-1 size-4 accent-[#a77d2e]" />
        I consent to TradeEthiopia securely processing my information to evaluate and respond to this expression of interest. I understand this is not an offer, commitment, or investment agreement.
      </label>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="flex items-center justify-center gap-2 rounded-xl bg-[#c8a45d] px-6 py-3.5 font-semibold text-[#071a35] transition hover:bg-[#d9bb7d] disabled:opacity-60">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />} Submit confidential enquiry
      </button>
      <p className="flex items-center justify-center gap-2 text-xs text-slate-500"><LockKeyhole className="size-3.5" /> Securely stored and accessible only to authorized management.</p>
    </form>
  );
}

function Field({ label, name, type = "text", required = false }: { label: string; name: string; type?: string; required?: boolean }) {
  return <label className="text-sm font-medium text-[#071a35]">{label}<input className={fieldClass} name={name} type={type} required={required} maxLength={254} /></label>;
}
function Select({ label, name, options }: { label: string; name: string; options: readonly string[] }) {
  return <label className="text-sm font-medium text-[#071a35]">{label}<select className={fieldClass} name={name} required defaultValue=""><option value="" disabled>Select an option</option>{options.map((option) => <option key={option}>{option}</option>)}</select></label>;
}
