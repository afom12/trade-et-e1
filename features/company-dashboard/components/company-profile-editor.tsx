"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, Pencil, Save, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export interface EditableCompany {
  id: string;
  legalName: string;
  displayName: string;
  registrationNo: string | null;
  tinNumber: string | null;
  region: string | null;
  city: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  verificationStatus: string;
}

type FormState = {
  displayName: string;
  legalName: string;
  registrationNo: string;
  tinNumber: string;
  phone: string;
  email: string;
  website: string;
  region: string;
  city: string;
  addressLine1: string;
  addressLine2: string;
};

function toForm(c: EditableCompany): FormState {
  return {
    displayName: c.displayName ?? "",
    legalName: c.legalName ?? "",
    registrationNo: c.registrationNo ?? "",
    tinNumber: c.tinNumber ?? "",
    phone: c.phone ?? "",
    email: c.email ?? "",
    website: c.website ?? "",
    region: c.region ?? "",
    city: c.city ?? "",
    addressLine1: c.addressLine1 ?? "",
    addressLine2: c.addressLine2 ?? "",
  };
}

export function CompanyProfileEditor({ company }: { company: EditableCompany }) {
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormState>(() => toForm(company));

  // Identity details are what the reviewer checked against the documents, so
  // they can't change once the company has been approved.
  const identityLocked = company.verificationStatus === "APPROVED";

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleCancel = () => {
    setForm(toForm(company));
    setEditing(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: Record<string, string> = { companyId: company.id, ...form };
      if (identityLocked) {
        delete payload.legalName;
        delete payload.registrationNo;
        delete payload.tinNumber;
      }

      const res = await fetch("/api/company/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        toast({
          title: "Couldn't save your changes",
          description: data.error || "Please try again.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Profile updated",
        description: "Your company details have been saved.",
      });
      setEditing(false);
      // Re-render the server component above with the new values.
      router.refresh();
    } catch (err) {
      console.error("Failed to update company profile:", err);
      toast({
        title: "Couldn't save your changes",
        description: "Please check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="text-sm font-semibold text-[#0f172a] dark:text-white">Company details</p>
          <p className="text-xs text-[#64748b] dark:text-slate-400">
            Keep your contact details current — buyers reach you on the phone and email below.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
        >
          <Pencil className="h-3.5 w-3.5" /> Edit Profile
        </button>
      </Card>
    );
  }

  return (
    <Card className="space-y-5 p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-[#0f172a] dark:text-white">Edit company details</p>
          <p className="text-xs text-[#64748b] dark:text-slate-400">
            Changes appear on your public profile and on the leads buyers send you.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCancel}
          disabled={saving}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-400"
          aria-label="Cancel editing"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* ── Contact — always editable ── */}
      <section className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#94a3b8]">Contact</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Display Name" required>
            <Input value={form.displayName} onChange={set("displayName")} />
          </Field>
          <Field label="Phone" required hint="Buyers call you on this number.">
            <Input value={form.phone} onChange={set("phone")} placeholder="+2519xxxxxxxx" />
          </Field>
          <Field label="Email" hint="Lead notifications are sent here.">
            <Input value={form.email} onChange={set("email")} placeholder="company@example.com" />
          </Field>
          <Field label="Website">
            <Input value={form.website} onChange={set("website")} placeholder="https://example.com" />
          </Field>
        </div>
      </section>

      {/* ── Address — always editable ── */}
      <section className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#94a3b8]">Address</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Region">
            <Input value={form.region} onChange={set("region")} />
          </Field>
          <Field label="City">
            <Input value={form.city} onChange={set("city")} />
          </Field>
          <Field label="Address Line 1">
            <Input value={form.addressLine1} onChange={set("addressLine1")} />
          </Field>
          <Field label="Address Line 2">
            <Input value={form.addressLine2} onChange={set("addressLine2")} />
          </Field>
        </div>
      </section>

      {/* ── Legal identity — locks after approval ── */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#94a3b8]">Legal Identity</p>
          {identityLocked && <Lock className="h-3 w-3 text-slate-400" />}
        </div>

        {identityLocked ? (
          <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[11px] text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Your company is verified, so the legal name, registration number and TIN are locked —
              these are what our team checked against your documents. Contact support if they need
              to change.
            </span>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Legal Name" required>
              <Input value={form.legalName} onChange={set("legalName")} />
            </Field>
            <Field label="Registration Number">
              <Input value={form.registrationNo} onChange={set("registrationNo")} />
            </Field>
            <Field label="TIN Number">
              <Input value={form.tinNumber} onChange={set("tinNumber")} />
            </Field>
          </div>
        )}
      </section>

      <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/10">
        <button
          type="button"
          onClick={handleCancel}
          disabled={saving}
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          {saving ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </Card>
  );
}

function Field({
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
      <Label className="text-xs font-semibold text-[#374151] dark:text-slate-200">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </Label>
      {children}
      {hint && <p className="text-[11px] text-[#94a3b8] dark:text-slate-500">{hint}</p>}
    </div>
  );
}
