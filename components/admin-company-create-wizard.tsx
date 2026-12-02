"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  Globe2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Store,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { WORLD_COUNTRIES } from "@/lib/countries";

type Track = "international_b2b" | "local_ecommerce";
type Status = "VERIFIED" | "PENDING_VERIFICATION" | "DRAFT";

const STEPS = [
  { id: "company", title: "Company", hint: "Name and marketplace" },
  { id: "contact", title: "Location & contact", hint: "Where buyers reach it" },
  { id: "review", title: "Review & create", hint: "Check and create" },
] as const;

const TRACKS: Array<{ id: Track; title: string; text: string; icon: LucideIcon }> = [
  {
    id: "international_b2b",
    title: "International B2B",
    text: "Exporters and wholesalers selling to buyers abroad, Africa and the global market.",
    icon: Globe2,
  },
  {
    id: "local_ecommerce",
    title: "Local marketplace",
    text: "Shops and wholesalers selling to buyers inside Ethiopia.",
    icon: Store,
  },
];

const STATUSES: Array<{ id: Status; title: string; text: string }> = [
  { id: "VERIFIED", title: "Verified", text: "Your team has checked this company." },
  { id: "PENDING_VERIFICATION", title: "Pending verification", text: "Documents still to be checked." },
  { id: "DRAFT", title: "Draft", text: "Still being prepared." },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AdminCompanyCreateWizard() {
  const router = useRouter();
  const { toast } = useToast();
  const [stepIndex, setStepIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    displayName: "",
    legalName: "",
    businessTrack: "international_b2b" as Track,
    countryCode: "ET",
    city: "",
    region: "",
    phone: "",
    email: "",
    status: "VERIFIED" as Status,
  });

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const stepErrors: string[][] = [
    [
      ...(form.displayName.trim().length < 2 ? ["Enter the company name (at least 2 characters)."] : []),
    ],
    [
      ...(!form.city.trim() ? ["Enter the city."] : []),
      ...(!form.phone.trim() && !form.email.trim() ? ["Enter a phone number or an email."] : []),
      ...(form.email.trim() && !EMAIL_RE.test(form.email.trim()) ? ["The email address doesn't look right."] : []),
    ],
    [],
  ];
  const [showErrors, setShowErrors] = useState(false);
  const errors = stepErrors[stepIndex];

  const next = () => {
    if (errors.length) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    setStepIndex((i) => Math.min(i + 1, STEPS.length - 1));
  };

  const create = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: form.displayName.trim(),
          legalName: form.legalName.trim() || undefined,
          businessTrack: form.businessTrack,
          countryCode: form.countryCode,
          city: form.city.trim() || undefined,
          region: form.region.trim() || undefined,
          phone: form.phone.trim() || undefined,
          email: form.email.trim() || undefined,
          status: form.status,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.company?.id) throw new Error(data.error || "Could not create the company.");
      toast({ title: "Company created", description: "Now let's build its profile." });
      router.push(`/dashboard/suppliers/${data.company.id}?step=brand`);
    } catch (error) {
      toast({
        title: "Could not create the company",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
      setSubmitting(false);
    }
  };

  const countryName = WORLD_COUNTRIES.find((c) => c.code === form.countryCode)?.name ?? form.countryCode;
  const initials =
    form.displayName
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "CO";

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-4 md:p-8">
      <Link
        href="/dashboard/suppliers"
        className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to suppliers
      </Link>

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b4627] via-[#0e5832] to-[#08321c] p-6 text-white shadow-lg sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#b8f249]/10" />
        <p className="relative text-[10px] font-bold uppercase tracking-[0.18em] text-[#b8f249]">New company</p>
        <h1 className="relative mt-1 text-2xl font-black tracking-tight sm:text-[28px]">Set up a company for a supplier</h1>
        <p className="relative mt-1 max-w-xl text-sm text-white/70">
          Create the company in three short steps. Next you&apos;ll add its logo, story and products, and it goes live
          for buyers once the required parts are filled.
        </p>

        <ol className="relative mt-6 grid gap-2 sm:grid-cols-3">
          {STEPS.map((s, i) => {
            const done = i < stepIndex;
            const active = i === stepIndex;
            return (
              <li
                key={s.id}
                className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 transition ${
                  active ? "bg-white text-[#0b4627]" : "bg-white/10 text-white"
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                    done ? "bg-[#b8f249] text-[#0b2a18]" : active ? "bg-[#0b4627] text-white" : "bg-white/15"
                  }`}
                >
                  {done ? <Check className="h-4 w-4 stroke-[3]" /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-bold">{s.title}</span>
                  <span className={`block text-[11px] ${active ? "text-slate-500" : "text-white/60"}`}>{s.hint}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#0f172a] sm:p-6">
          {stepIndex === 0 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Company name" required hint="The name buyers see.">
                  <Input value={form.displayName} onChange={set("displayName")} placeholder="e.g. Abyssinia Coffee Exporters" autoFocus />
                </FormField>
                <FormField label="Legal name" hint="As on the trade licence. Uses the company name if empty.">
                  <Input value={form.legalName} onChange={set("legalName")} placeholder="e.g. Abyssinia Coffee Exporters PLC" />
                </FormField>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-200">Marketplace</Label>
                <div className="grid gap-3 sm:grid-cols-2">
                  {TRACKS.map((track) => {
                    const selected = form.businessTrack === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, businessTrack: track.id }))}
                        aria-pressed={selected}
                        className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition ${
                          selected
                            ? "border-[#0b4627] bg-emerald-50/70 dark:bg-emerald-950/30"
                            : "border-slate-200 hover:border-slate-300 dark:border-white/10"
                        }`}
                      >
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            selected ? "bg-[#0b4627] text-white" : "bg-slate-100 text-slate-500 dark:bg-white/10"
                          }`}
                        >
                          <track.icon className="h-5 w-5" />
                        </span>
                        <span>
                          <span className="block text-sm font-black text-slate-900 dark:text-white">{track.title}</span>
                          <span className="mt-0.5 block text-[11.5px] leading-relaxed text-slate-500">{track.text}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <FormField label="Business country" hint="Decides the marketplaces and payment methods the company gets.">
                <select
                  value={form.countryCode}
                  onChange={set("countryCode")}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {WORLD_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
          )}

          {stepIndex === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="City" required hint="Shown on the profile and supplier cards.">
                <Input value={form.city} onChange={set("city")} placeholder="Addis Ababa" autoFocus />
              </FormField>
              <FormField label="Region">
                <Input value={form.region} onChange={set("region")} placeholder="Oromia" />
              </FormField>
              <FormField label="Phone / WhatsApp" hint="Phone or email is required.">
                <Input value={form.phone} onChange={set("phone")} placeholder="+251 911 000 000" />
              </FormField>
              <FormField label="Business email" hint="New lead notifications go here.">
                <Input type="email" value={form.email} onChange={set("email")} placeholder="sales@company.com" />
              </FormField>
            </div>
          )}

          {stepIndex === 2 && (
            <div className="space-y-5">
              <dl className="grid gap-3 sm:grid-cols-2">
                <ReviewRow label="Company name" value={form.displayName} />
                <ReviewRow label="Legal name" value={form.legalName || form.displayName} />
                <ReviewRow label="Marketplace" value={TRACKS.find((t) => t.id === form.businessTrack)?.title ?? ""} />
                <ReviewRow label="Country" value={countryName} />
                <ReviewRow label="City / region" value={[form.city, form.region].filter(Boolean).join(", ")} />
                <ReviewRow label="Contact" value={[form.phone, form.email].filter(Boolean).join(" · ")} />
              </dl>

              <div className="space-y-2">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-200">Verification status</Label>
                <div className="grid gap-2 sm:grid-cols-3">
                  {STATUSES.map((s) => {
                    const selected = form.status === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setForm((prev) => ({ ...prev, status: s.id }))}
                        className={`rounded-xl border-2 p-3 text-left transition ${
                          selected
                            ? "border-[#0b4627] bg-emerald-50/70 dark:bg-emerald-950/30"
                            : "border-slate-200 hover:border-slate-300 dark:border-white/10"
                        }`}
                      >
                        <span className="block text-xs font-black text-slate-900 dark:text-white">{s.title}</span>
                        <span className="mt-0.5 block text-[11px] text-slate-500">{s.text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {showErrors && errors.length > 0 && (
            <ul className="mt-5 space-y-1 rounded-xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-white/10">
            {stepIndex > 0 ? (
              <Button type="button" variant="outline" size="sm" onClick={() => setStepIndex((i) => i - 1)} disabled={submitting}>
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
              </Button>
            ) : (
              <span />
            )}
            {stepIndex < STEPS.length - 1 ? (
              <Button type="button" size="sm" onClick={next} className="bg-[#0b4627] hover:bg-[#08351d]">
                Continue <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={() => void create()} disabled={submitting} className="bg-[#0b4627] hover:bg-[#08351d]">
                {submitting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Building2 className="mr-1.5 h-4 w-4" />}
                {submitting ? "Creating…" : "Create & build profile"}
              </Button>
            )}
          </div>
        </div>

        {/* ── Live card preview ── */}
        <aside className="space-y-2 lg:sticky lg:top-4">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Supplier card preview</p>
          <div className="rounded-[18px] border border-[#edf0ee] bg-white p-4 shadow-[0_10px_24px_-14px_rgba(17,24,28,0.25)] dark:border-white/10 dark:bg-[#0f172a]">
            <div className="flex items-start justify-between gap-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#eef7f2] to-[#d6ecdf] text-[14px] font-bold text-[#124b30]">
                {initials}
              </span>
              {form.status === "VERIFIED" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f5ee] px-2 py-1 text-[10px] font-semibold text-[#1b7a4e]">
                  <BadgeCheck className="h-3 w-3" /> Verified
                </span>
              )}
            </div>
            <p className="mt-3 truncate text-[13.5px] font-semibold text-[#141d18] dark:text-white">
              {form.displayName.trim() || "Company name"}
            </p>
            <p className="mt-0.5 text-[11.5px] text-[#6b7570]">
              {TRACKS.find((t) => t.id === form.businessTrack)?.title}
            </p>
            <div className="mt-3 space-y-1 border-t border-[#eef1ef] pt-2.5 text-[11px] text-[#8e9893]">
              <p className="flex items-center gap-1">
                <MapPin className="h-3 w-3" /> {[form.city.trim() || "City", form.countryCode].join(", ")}
              </p>
              {form.phone.trim() && (
                <p className="flex items-center gap-1">
                  <Phone className="h-3 w-3" /> {form.phone}
                </p>
              )}
              {form.email.trim() && (
                <p className="flex items-center gap-1 truncate">
                  <Mail className="h-3 w-3" /> {form.email}
                </p>
              )}
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-500">
            Buyers see this card once the company has a logo, tagline, About text and an approved product.
          </p>
        </aside>
      </div>
    </div>
  );
}

function FormField({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-bold text-slate-700 dark:text-slate-200">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </Label>
      {children}
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-white/[0.03]">
      <dt className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">{label}</dt>
      <dd className="mt-0.5 truncate text-sm font-semibold text-slate-900 dark:text-white">{value || "—"}</dd>
    </div>
  );
}
