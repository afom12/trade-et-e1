"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Clipboard, ExternalLink, MapPin, MessageCircle, Plane, ShieldCheck } from "lucide-react";
import { buildTelegramRequest, TELEGRAM_COMMUNITY_URL, WHATSAPP_CONTACT_NUMBER, hubIntents, hubNeeds, type HubConfig } from "./hub-config";

const stepLabels = ["Location", "Category", "Intent", "Confirm"] as const;

export function BusinessHubRouting({ hub }: { hub: HubConfig }) {
  const [step, setStep] = useState(0);
  const [city, setCity] = useState("");
  const [otherCity, setOtherCity] = useState("");
  const [category, setCategory] = useState("");
  const [otherCategory, setOtherCategory] = useState("");
  const [intent, setIntent] = useState("");
  const [acceptedSafety, setAcceptedSafety] = useState(false);
  const [copied, setCopied] = useState(false);
  const resolvedCity = city === "Other" ? otherCity.trim() : city;
  const resolvedCategory = category.startsWith("Other ") ? otherCategory.trim() : category;
  const selections = [resolvedCity, resolvedCategory, intent];
  const telegramRequest = buildTelegramRequest({ country: hub.name, city: resolvedCity, category: resolvedCategory, intent });
  const whatsappUrl = `https://wa.me/${WHATSAPP_CONTACT_NUMBER}?text=${encodeURIComponent(telegramRequest)}`;

  const copyRequest = async () => {
    await navigator.clipboard.writeText(telegramRequest);
    setCopied(true);
  };

  return (
    <main className="min-h-screen bg-slate-50 pb-10">
      <section className="relative isolate overflow-hidden bg-[#081b3a] text-white">
        <Image src={hub.image} alt="" fill priority className="-z-20 object-cover opacity-45" sizes="100vw" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#071a38] via-[#071a38]/85 to-[#071a38]/45" />
        <div className="mx-auto max-w-5xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-white/80 transition hover:text-white">
            <ArrowLeft className="size-3.5" aria-hidden="true" /> Business Hubs
          </Link>
          <p className="mt-7 text-xs font-medium uppercase tracking-[0.18em] text-blue-200">{hub.code} / Ethiopia trade corridor</p>
          <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">{hub.name} ↔ Ethiopia Business Hub</h1>
          <p className="mt-2 text-sm text-slate-200">Trade • Travel • Ship • Source • Connect</p>
        </div>
      </section>

      <section aria-labelledby="routing-heading" className="mx-auto -mt-3 max-w-3xl px-4 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-6 grid grid-cols-4 gap-1.5" aria-label={`Step ${step + 1} of 4`}>
            {stepLabels.map((label, index) => (
              <div key={label} className="min-w-0">
                <div className={`h-1 rounded-full ${index <= step ? "bg-blue-600" : "bg-slate-200"}`} />
                <p className={`mt-1.5 truncate text-[10px] sm:text-xs ${index === step ? "text-blue-700" : "text-slate-400"}`}>{label}</p>
              </div>
            ))}
          </div>

          <h2 id="routing-heading" className="text-lg font-medium text-slate-950">
            {step === 0 && "Where are you connecting from?"}
            {step === 1 && "What do you need?"}
            {step === 2 && "What is your intent?"}
            {step === 3 && "Confirm your selections"}
          </h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            {step === 3 ? "Copy your prepared request, join the community, and paste it in the matching country topic." : "Choose one option to continue."}
          </p>

          {step === 0 && (
            <>
              <OptionGrid options={hub.cities} value={city} onChange={setCity} icon={<MapPin className="size-4" />} />
              {city === "Other" && <OtherDetails label="Enter your city or location" value={otherCity} onChange={setOtherCity} />}
            </>
          )}
          {step === 1 && (
            <div className="mt-5 space-y-5">
              {hubNeeds.map((group) => (
                <fieldset key={group.label}>
                  <legend className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">{group.label}</legend>
                  <OptionGrid options={group.options} value={category} onChange={setCategory} />
                  {category.startsWith("Other ") && (group.options as readonly string[]).includes(category) && (
                    <OtherDetails label={`Describe the ${group.label.toLowerCase()} you need`} value={otherCategory} onChange={setOtherCategory} />
                  )}
                </fieldset>
              ))}
            </div>
          )}
          {step === 2 && <OptionGrid options={hubIntents} value={intent} onChange={setIntent} />}
          {step === 3 && (
            <div className="mt-5 space-y-4">
              <dl className="overflow-hidden rounded-xl border border-slate-200 text-sm">
                {[["Country", hub.name], ["Location", resolvedCity], ["Category", resolvedCategory], ["Intent", intent]].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[90px_1fr] gap-3 border-b border-slate-100 px-3.5 py-3 last:border-0">
                    <dt className="text-slate-500">{label}</dt><dd className="font-medium text-slate-900">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-medium text-slate-700">Prepared community post</p>
                  <button type="button" onClick={copyRequest} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-blue-700 transition hover:border-blue-300 hover:bg-blue-50">
                    {copied ? <Check className="size-3.5" /> : <Clipboard className="size-3.5" />}
                    {copied ? "Copied" : "Copy request"}
                  </button>
                </div>
                <pre className="mt-3 whitespace-pre-wrap font-sans text-[11px] leading-5 text-slate-600">{telegramRequest}</pre>
              </div>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-5 text-amber-950">
                <input type="checkbox" checked={acceptedSafety} onChange={(event) => setAcceptedSafety(event.target.checked)} className="mt-1 size-4 accent-blue-600" />
                <span>I will use this community only for lawful, permitted activity and follow applicable customs, airline, import/export, and community rules.</span>
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                <a href={TELEGRAM_COMMUNITY_URL} target="_blank" rel="noopener noreferrer" aria-disabled={!acceptedSafety} onClick={(event) => { if (!acceptedSafety) event.preventDefault(); }} className={`group/action inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-center text-xs font-medium shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 ${acceptedSafety ? "border-sky-200 bg-sky-50 text-sky-700 hover:-translate-y-0.5 hover:border-sky-300 hover:bg-sky-100 hover:shadow" : "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 shadow-none"}`}>
                  <span className={`grid size-6 place-items-center rounded-full ${acceptedSafety ? "bg-[#229ED9] text-white" : "bg-slate-300 text-white"}`}><MessageCircle className="size-3.5" /></span>
                  Join our Community <ExternalLink className="size-3 text-current/60 transition-transform group-hover/action:translate-x-0.5" />
                </a>
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-disabled={!acceptedSafety} onClick={(event) => { if (!acceptedSafety) event.preventDefault(); }} className={`group/action inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-center text-xs font-medium shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 ${acceptedSafety ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-100 hover:shadow" : "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 shadow-none"}`}>
                  <span className={`grid size-6 place-items-center rounded-full ${acceptedSafety ? "bg-[#25D366] text-white" : "bg-slate-300 text-white"}`}><MessageCircle className="size-3.5" /></span>
                  Support Post <ExternalLink className="size-3 text-current/60 transition-transform group-hover/action:translate-x-0.5" />
                </a>
              </div>
              <p className="flex items-start gap-2 text-[11px] leading-4 text-slate-500">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0" /> Join the Telegram community and paste the copied request, or send the prepared request directly to the TradeEthiopia WhatsApp contact. Never accept unknown sealed packages or publish private information.
              </p>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setStep((value) => Math.max(0, value - 1))} disabled={step === 0} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm text-slate-600 hover:bg-slate-100 disabled:invisible"><ArrowLeft className="size-4" /> Back</button>
            {step < 3 && <button type="button" onClick={() => setStep((value) => Math.min(3, value + 1))} disabled={!selections[step]} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300">Continue <ArrowRight className="size-4" /></button>}
          </div>
        </div>
      </section>

      <section aria-labelledby="sector-hubs-heading" className="mx-auto mt-4 max-w-3xl px-4 sm:px-6">
        <h2 id="sector-hubs-heading" className="text-xs font-medium uppercase tracking-wide text-slate-500">Sector hubs</h2>
        <Link
          href={`/aviation/listings?country=${encodeURIComponent(hub.slug)}`}
          className="group mt-2 flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-300 hover:bg-blue-50/40"
        >
          <span className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><Plane className="size-4" aria-hidden="true" /></span>
            <span>
              <span className="block text-sm font-medium text-slate-900">Aviation &amp; Aircraft</span>
              <span className="block text-xs text-slate-500">Aircraft sales, leasing, ACMI, charter and parts in {hub.name}</span>
            </span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-blue-700 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}

function OptionGrid({ options, value, onChange, icon }: { options: readonly string[]; value: string; onChange: (value: string) => void; icon?: ReactNode }) {
  return <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">{options.map((option) => {
    const selected = option === value;
    return <button key={option} type="button" aria-pressed={selected} onClick={() => onChange(option)} className={`flex min-h-11 items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition sm:text-sm ${selected ? "border-blue-600 bg-blue-50 text-blue-900" : "border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-slate-50"}`}><span className="flex items-center gap-2">{icon}{option}</span>{selected && <Check className="size-4 shrink-0 text-blue-700" />}</button>;
  })}</div>;
}

function OtherDetails({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="mt-3 block text-xs font-medium text-slate-700">
      {label}
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={3} maxLength={200} required className="mt-1.5 w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="Please provide the relevant details" />
    </label>
  );
}
