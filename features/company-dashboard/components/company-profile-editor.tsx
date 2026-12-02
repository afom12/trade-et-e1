"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Loader2,
  Lock,
  MapPin,
  Save,
  Sparkles,
  Truck,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { WORLD_COUNTRIES } from "@/lib/countries";
import { isEthiopiaCountry } from "@/lib/seller-country-markets";
import {
  parseCompanyUpdates,
  parseExportMarkets,
  parseLabelledEntries,
  parseLines,
} from "@/lib/company-profile";

/**
 * Company storefront editor.
 *
 * This is the single place a company controls its public profile at
 * /company/[id]. Every field the storefront renders is editable here, and the
 * storefront shows nothing the company has not entered — so an empty field
 * here means an omitted section there, which the completeness meter surfaces.
 */

export interface EditableCompany {
  id: string;
  legalName: string;
  displayName: string;
  registrationNo: string | null;
  tinNumber: string | null;
  countryCode?: string;
  region: string | null;
  city: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  tagline: string | null;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  aboutImageUrl: string | null;
  yearEstablished: number | null;
  employeeCount: string | null;
  facilitiesCount: number | null;
  operatingHours: string | null;
  onTimeDeliveryRate: number | null;
  exportMarkets: string | null;
  exportCapabilities: string | null;
  companyUpdates: string | null;
  certifications: string | null;
  whyBuyReasons: string | null;
  shippingTerms: string | null;
  packagingDetails: string | null;
  oemCapability: string | null;
  paymentTerms: string | null;
  verificationStatus: string;
}

type FormState = {
  legalName: string;
  registrationNo: string;
  tinNumber: string;
  displayName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  bannerUrl: string;
  aboutImageUrl: string;
  yearEstablished: string;
  employeeCount: string;
  facilitiesCount: string;
  operatingHours: string;
  onTimeDeliveryRate: string;
  exportMarkets: string;
  exportCapabilities: string;
  companyUpdates: string;
  certifications: string;
  whyBuyReasons: string;
  shippingTerms: string;
  packagingDetails: string;
  oemCapability: string;
  paymentTerms: string;
  phone: string;
  email: string;
  website: string;
  countryCode: string;
  region: string;
  city: string;
  addressLine1: string;
  addressLine2: string;
};

const SECTIONS = [
  { id: "brand", label: "About & Identity", icon: Sparkles },
  { id: "media", label: "Storefront Media", icon: ImageIcon },
  { id: "operations", label: "Company Facts", icon: Building2 },
  { id: "export", label: "Export & Logistics", icon: Truck },
  { id: "credibility", label: "Certifications & Updates", icon: Award },
  { id: "contact", label: "Contact & Address", icon: MapPin },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

/** Fields that must be filled for the storefront to look complete to a buyer. */
const COMPLETENESS_FIELDS: Array<keyof FormState> = [
  "displayName",
  "tagline",
  "description",
  "logoUrl",
  "bannerUrl",
  "aboutImageUrl",
  "yearEstablished",
  "employeeCount",
  "exportMarkets",
  "exportCapabilities",
  "certifications",
  "whyBuyReasons",
  "shippingTerms",
  "paymentTerms",
  "operatingHours",
  "phone",
  "email",
  "city",
  "addressLine1",
];

function toForm(c: EditableCompany): FormState {
  return {
    legalName: c.legalName ?? "",
    registrationNo: c.registrationNo ?? "",
    tinNumber: c.tinNumber ?? "",
    displayName: c.displayName ?? "",
    tagline: c.tagline ?? "",
    description: c.description ?? "",
    logoUrl: c.logoUrl ?? "",
    bannerUrl: c.bannerUrl ?? "",
    aboutImageUrl: c.aboutImageUrl ?? "",
    yearEstablished: c.yearEstablished != null ? String(c.yearEstablished) : "",
    employeeCount: c.employeeCount ?? "",
    facilitiesCount: c.facilitiesCount != null ? String(c.facilitiesCount) : "",
    operatingHours: c.operatingHours ?? "",
    onTimeDeliveryRate: c.onTimeDeliveryRate != null ? String(c.onTimeDeliveryRate) : "",
    exportMarkets: c.exportMarkets ?? "",
    exportCapabilities: c.exportCapabilities ?? "",
    companyUpdates: c.companyUpdates ?? "",
    certifications: c.certifications ?? "",
    whyBuyReasons: c.whyBuyReasons ?? "",
    shippingTerms: c.shippingTerms ?? "",
    packagingDetails: c.packagingDetails ?? "",
    oemCapability: c.oemCapability ?? "",
    paymentTerms: c.paymentTerms ?? "",
    phone: c.phone ?? "",
    email: c.email ?? "",
    website: c.website ?? "",
    countryCode: (c.countryCode ?? "ET").toUpperCase(),
    region: c.region ?? "",
    city: c.city ?? "",
    addressLine1: c.addressLine1 ?? "",
    addressLine2: c.addressLine2 ?? "",
  };
}

export type CompanyProfileSectionId = SectionId;

export function CompanyProfileEditor({
  company,
  adminMode = false,
  embeddedSection,
}: {
  company: EditableCompany;
  adminMode?: boolean;
  /**
   * Renders only this section, without the editor's own header and section
   * nav, for hosts that provide their own navigation (the admin setup journey).
   */
  embeddedSection?: SectionId;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [ownSection, setSection] = useState<SectionId>("brand");
  const section = embeddedSection ?? ownSection;
  const [initial, setInitial] = useState<FormState>(() => toForm(company));
  const [form, setForm] = useState<FormState>(() => toForm(company));

  const identityLocked = !adminMode && company.verificationStatus === "APPROVED";

  const set =
    (key: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const isDirty = useMemo(
    () => (Object.keys(form) as Array<keyof FormState>).some((key) => form[key] !== initial[key]),
    [form, initial]
  );

  const completeness = useMemo(() => {
    const filled = COMPLETENESS_FIELDS.filter((key) => form[key].trim().length > 0);
    return {
      percent: Math.round((filled.length / COMPLETENESS_FIELDS.length) * 100),
      filled: filled.length,
      total: COMPLETENESS_FIELDS.length,
      missing: COMPLETENESS_FIELDS.filter((key) => form[key].trim().length === 0),
    };
  }, [form]);

  const handleReset = () => setForm(initial);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        companyId: company.id,
        displayName: form.displayName.trim(),
        tagline: form.tagline,
        description: form.description,
        logoUrl: form.logoUrl,
        bannerUrl: form.bannerUrl,
        aboutImageUrl: form.aboutImageUrl,
        employeeCount: form.employeeCount,
        operatingHours: form.operatingHours,
        exportMarkets: form.exportMarkets,
        exportCapabilities: form.exportCapabilities,
        companyUpdates: form.companyUpdates,
        certifications: form.certifications,
        whyBuyReasons: form.whyBuyReasons,
        shippingTerms: form.shippingTerms,
        packagingDetails: form.packagingDetails,
        oemCapability: form.oemCapability,
        paymentTerms: form.paymentTerms,
        phone: form.phone,
        email: form.email,
        website: form.website,
        region: form.region,
        city: form.city,
        addressLine1: form.addressLine1,
        addressLine2: form.addressLine2,
      };

      // Numeric fields are omitted rather than sent as 0 when left blank, so an
      // empty box doesn't publish "Est. 0" on the storefront.
      const numeric: Array<[keyof FormState, string]> = [
        ["yearEstablished", "yearEstablished"],
        ["facilitiesCount", "facilitiesCount"],
        ["onTimeDeliveryRate", "onTimeDeliveryRate"],
      ];
      for (const [key, field] of numeric) {
        const raw = form[key].trim();
        if (raw !== "" && Number.isFinite(Number(raw))) payload[field] = Number(raw);
      }

      if (!identityLocked && form.countryCode !== initial.countryCode) {
        payload.countryCode = form.countryCode;
      }

      if (!identityLocked) {
        payload.legalName = form.legalName.trim();
        payload.registrationNo = form.registrationNo;
        payload.tinNumber = form.tinNumber;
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
        title: "Storefront updated",
        description: "Your public company profile now shows these details.",
      });
      setInitial(form);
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

  return (
    <div className="space-y-4">
      {/* ── Header: status, completeness, live link ── */}
      {!embeddedSection && (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#0f172a] sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
              {form.logoUrl ? (
                <img src={form.logoUrl} alt="" className="h-full w-full object-contain p-1.5" />
              ) : (
                <Building2 className="h-6 w-6" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black tracking-tight text-slate-900 dark:text-white sm:text-lg">
                Company Storefront Editor
              </h2>
              <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                {adminMode
                  ? "You are editing this supplier profile with administrator authorization; no supplier impersonation is used."
                  : "Everything buyers see on your public profile is controlled from here."}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:shrink-0">
            {/* Completeness meter */}
            <div className="min-w-[190px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Profile Strength
                </span>
                <span
                  className={`text-xs font-black ${
                    completeness.percent >= 80
                      ? "text-emerald-600"
                      : completeness.percent >= 50
                        ? "text-amber-600"
                        : "text-rose-600"
                  }`}
                >
                  {completeness.percent}%
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    completeness.percent >= 80
                      ? "bg-emerald-500"
                      : completeness.percent >= 50
                        ? "bg-amber-500"
                        : "bg-rose-500"
                  }`}
                  style={{ width: `${completeness.percent}%` }}
                />
              </div>
              <p className="mt-1 text-[10px] font-medium text-slate-400">
                {completeness.filled} of {completeness.total} storefront fields filled
              </p>
            </div>

            <a
              href={`/company/${company.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ExternalLink className="h-3.5 w-3.5" /> View Live Profile
            </a>
          </div>
        </div>

        {completeness.missing.length > 0 && (
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
            <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
            <span>
              Sections you leave empty are hidden from your public profile — buyers never see placeholder
              text. Still empty: {completeness.missing.slice(0, 5).map(humanizeField).join(", ")}
              {completeness.missing.length > 5 ? ` +${completeness.missing.length - 5} more` : ""}.
            </span>
          </p>
        )}
      </div>
      )}

      <div className={`grid gap-4 lg:items-start ${embeddedSection ? "" : "lg:grid-cols-[220px_1fr]"}`}>
        {/* ── Section nav ── */}
        {!embeddedSection && (
        <nav className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-2xs dark:border-white/10 dark:bg-[#0f172a] lg:sticky lg:top-4 lg:flex-col lg:overflow-visible">
          {SECTIONS.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition lg:w-full ${
                  active
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5"
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>
        )}

        {/* ── Active section ── */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#0f172a] sm:p-6">
          {section === "brand" && (
            <SectionBody
              title="About, Brand & Identity"
              description="Your name, headline, and story — the first thing a buyer reads at the top of your profile."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Public Display Name"
                  required
                  hint="Shown as the profile heading and in marketplace search results."
                >
                  <Input value={form.displayName} onChange={set("displayName")} placeholder="e.g. Abyssinia Coffee Exporters" />
                </Field>

                <Field
                  label="Legal Registered Name"
                  locked={identityLocked}
                  hint={
                    identityLocked
                      ? "Locked because your identity is verified. Contact support to change it."
                      : "Must match your trade licence exactly."
                  }
                >
                  <Input value={form.legalName} onChange={set("legalName")} disabled={identityLocked} />
                </Field>
              </div>

              <Field label="Tagline / Headline" hint="One line under your company name on the profile header.">
                <Input
                  value={form.tagline}
                  onChange={set("tagline")}
                  placeholder="e.g. Certified organic Arabica coffee producer and exporter since 2012"
                />
              </Field>

              <Field
                label="About Us — Company Description"
                hint="The 'About' block on your profile. Cover your background, facilities, and quality standards."
              >
                <TextArea
                  value={form.description}
                  onChange={set("description")}
                  rows={6}
                  placeholder="Tell buyers who you are, what you produce, the capacity of your facilities, and the standards you work to..."
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Business Registration No."
                  locked={identityLocked}
                  hint="Shown on your profile only once verified."
                >
                  <Input value={form.registrationNo} onChange={set("registrationNo")} disabled={identityLocked} />
                </Field>
                <Field label="TIN Number" locked={identityLocked} hint="Used for verification. Never shown publicly.">
                  <Input value={form.tinNumber} onChange={set("tinNumber")} disabled={identityLocked} />
                </Field>
              </div>
            </SectionBody>
          )}

          {section === "media" && (
            <SectionBody
              title="Storefront Media"
              description="Paste a public image URL for each. Previews update as you type — a broken preview means buyers will see a broken image too."
            >
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                <MediaField
                  label="Company Logo"
                  hint="Square works best. Appears in the profile header and search results."
                  value={form.logoUrl}
                  onChange={set("logoUrl")}
                  previewClass="h-24 w-24 object-contain p-2"
                />
                <MediaField
                  label="Hero Banner"
                  hint="Wide image behind your profile header. Skipped entirely if empty."
                  value={form.bannerUrl}
                  onChange={set("bannerUrl")}
                  previewClass="h-24 w-full object-cover"
                />
                <MediaField
                  label="About / Facility Photo"
                  hint="Sits beside your About Us text."
                  value={form.aboutImageUrl}
                  onChange={set("aboutImageUrl")}
                  previewClass="h-24 w-full object-cover"
                />
              </div>
            </SectionBody>
          )}

          {section === "operations" && (
            <SectionBody
              title="Company Facts"
              description="The highlight tiles and Quick Facts panel on your profile. Leave a field blank and its tile disappears rather than showing a guess."
            >
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <Field label="Year Established" hint="Shown as 'Est. YYYY' in your header.">
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={1800}
                    max={new Date().getFullYear()}
                    value={form.yearEstablished}
                    onChange={set("yearEstablished")}
                    placeholder="2012"
                  />
                </Field>

                <Field label="Team Size" hint="Free text, e.g. '50 - 200 employees'.">
                  <Input value={form.employeeCount} onChange={set("employeeCount")} placeholder="50 - 200 employees" />
                </Field>

                <Field label="Production Facilities" hint="Number of factories, farms, or warehouses you operate.">
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={form.facilitiesCount}
                    onChange={set("facilitiesCount")}
                    placeholder="3"
                  />
                </Field>

                <Field label="On-time Shipment Rate (%)" hint="Your own record. Only publish a figure you can defend.">
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100}
                    value={form.onTimeDeliveryRate}
                    onChange={set("onTimeDeliveryRate")}
                    placeholder="98"
                  />
                </Field>

                <Field label="Operating Hours" hint="Shown on your Contact & Trade Desk tab." className="sm:col-span-2">
                  <Input
                    value={form.operatingHours}
                    onChange={set("operatingHours")}
                    placeholder="Monday - Saturday, 8:00 AM - 6:00 PM EAT"
                  />
                </Field>
              </div>

              <DerivedNote>
                Your product count, buyer rating, response rate, and average reply time are measured
                automatically from your real listings, reviews, and lead inbox — they can&apos;t be typed in.
              </DerivedNote>

              <Field
                label="Why Buy From Us"
                hint="One reason per line. Appears as the checklist card in your profile sidebar."
              >
                <TextArea
                  value={form.whyBuyReasons}
                  onChange={set("whyBuyReasons")}
                  rows={5}
                  placeholder={"Direct from our own farms — no middlemen\nSamples shipped within 48 hours\nFull export documentation handled in-house"}
                />
                <ChipPreview items={parseLines(form.whyBuyReasons)} emptyLabel="No selling points yet" />
              </Field>
            </SectionBody>
          )}

          {section === "export" && (
            <SectionBody
              title="Export & Logistics"
              description="Powers your Export Markets breakdown and the Export Capability tab. Buyers filter suppliers on exactly this information."
            >
              <Field
                label="Export Markets"
                hint="Comma separated. Use Country:Share% to show a breakdown bar, or just list countries."
              >
                <Input
                  value={form.exportMarkets}
                  onChange={set("exportMarkets")}
                  placeholder="United States:24%, Germany:18%, China:10%"
                />
                <ChipPreview
                  items={parseExportMarkets(form.exportMarkets).map((m) =>
                    m.share ? `${m.name} — ${m.share}` : m.name
                  )}
                  emptyLabel="No export markets listed"
                />
              </Field>

              <Field label="Export Capabilities" hint="One per line. Rendered as a ticked checklist on your profile.">
                <TextArea
                  value={form.exportCapabilities}
                  onChange={set("exportCapabilities")}
                  rows={5}
                  placeholder={"FOB, CIF and EXW terms\nAir and sea freight\nCustoms clearance handled in-house\nPrivate label & OEM"}
                />
                <ChipPreview items={parseLines(form.exportCapabilities)} emptyLabel="No capabilities listed" />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Shipping & Logistics Terms" hint="Incoterms you trade on, ports and routes you use.">
                  <TextArea
                    value={form.shippingTerms}
                    onChange={set("shippingTerms")}
                    rows={4}
                    placeholder="FOB, CIF, EXW and CFR via Djibouti Port and Bole Cargo Terminal."
                  />
                </Field>

                <Field label="Packaging & Warehousing" hint="Pack sizes, materials, and storage conditions.">
                  <TextArea
                    value={form.packagingDetails}
                    onChange={set("packagingDetails")}
                    rows={4}
                    placeholder="60kg jute bags, vacuum-sealed bulk bags, buyer-specified packaging, temperature-controlled storage."
                  />
                </Field>

                <Field label="OEM & Private Label" hint="What you can customise for a buyer's own brand.">
                  <TextArea
                    value={form.oemCapability}
                    onChange={set("oemCapability")}
                    rows={4}
                    placeholder="Custom branding, white-label packaging, and export-grade processing to buyer specification."
                  />
                </Field>

                <Field label="Payment Terms" hint="How you accept payment on export orders.">
                  <TextArea
                    value={form.paymentTerms}
                    onChange={set("paymentTerms")}
                    rows={4}
                    placeholder="Letter of Credit (L/C), Wire Transfer (T/T), 30% advance and balance against documents."
                  />
                </Field>
              </div>
            </SectionBody>
          )}

          {section === "credibility" && (
            <SectionBody
              title="Certifications & Updates"
              description="Your quality credentials and company news feed."
            >
              <Field
                label="Certifications You Hold"
                hint="One per line, as Certification name|Issuing body. Shown as supplier-declared — buyers are told these are not audited by TradeEthiopia."
              >
                <TextArea
                  value={form.certifications}
                  onChange={set("certifications")}
                  rows={5}
                  placeholder={"ISO 22000:2018|SGS Ethiopia\nOrganic (EU/NOP)|Control Union\nHACCP|Bureau Veritas"}
                />
                <ChipPreview
                  items={parseLabelledEntries(form.certifications).map((c) =>
                    c.detail ? `${c.label} — ${c.detail}` : c.label
                  )}
                  emptyLabel="No certifications declared"
                />
              </Field>

              <DerivedNote icon={Lock}>
                Documents you upload for verification appear separately under “Verified by TradeEthiopia”
                once an admin approves them. That badge can&apos;t be self-declared.
              </DerivedNote>

              <Field
                label="Company Updates"
                hint="One per line, as YYYY-MM-DD|Your announcement. Appears as the news feed on your profile."
              >
                <TextArea
                  value={form.companyUpdates}
                  onChange={set("companyUpdates")}
                  rows={5}
                  placeholder={"2026-07-20|New harvest lot now available for sampling.\n2026-06-02|Warehouse capacity expanded to 4,000 tonnes."}
                />
                <div className="mt-2 space-y-1.5">
                  {parseCompanyUpdates(form.companyUpdates).length === 0 ? (
                    <p className="text-[11px] text-slate-400">No updates published</p>
                  ) : (
                    parseCompanyUpdates(form.companyUpdates).map((update, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 dark:border-white/5 dark:bg-white/[0.03]"
                      >
                        {update.date && (
                          <span className="text-[10px] font-bold text-slate-400">{update.date}</span>
                        )}
                        <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                          {update.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </Field>
            </SectionBody>
          )}

          {section === "contact" && (
            <SectionBody
              title="Contact & Address"
              description="Where your leads and buyer calls land. Full details are revealed to buyers holding a membership package."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Phone / WhatsApp" required hint="Buyers call this number and RFQ alerts reference it.">
                  <Input value={form.phone} onChange={set("phone")} placeholder="+251 911 000 000" />
                </Field>

                <Field label="Corporate Email" hint="Every new lead notification is sent here.">
                  <Input type="email" value={form.email} onChange={set("email")} placeholder="sales@company.com" />
                </Field>

                <Field label="Website" className="sm:col-span-2" hint="Linked from your Contact tab.">
                  <Input value={form.website} onChange={set("website")} placeholder="https://company.com" />
                </Field>

                <Field
                  label="Business Country"
                  required
                  locked={identityLocked}
                  className="sm:col-span-2"
                  hint={
                    identityLocked
                      ? "Locked because your identity is verified. Contact support to change it."
                      : "Where your business is registered. Ethiopia: every marketplace, with Chapa, card or bank transfer. Elsewhere: Africa B2B, Global Market and International B2B, paid by card."
                  }
                >
                  <select
                    aria-label="Business Country"
                    value={form.countryCode}
                    onChange={(e) => setForm((prev) => ({ ...prev, countryCode: e.target.value }))}
                    disabled={identityLocked}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {!WORLD_COUNTRIES.some((c) => c.code === form.countryCode) && (
                      <option value={form.countryCode}>{form.countryCode}</option>
                    )}
                    {WORLD_COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.name}</option>
                    ))}
                  </select>
                  {isEthiopiaCountry(initial.countryCode) && !isEthiopiaCountry(form.countryCode) && (
                    <p role="note" className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                      Outside Ethiopia you can no longer buy Local Shop or Local B2B packages, and you pay by card only.
                      This is refused while you still hold a local package or have an open Chapa or bank-transfer payment.
                    </p>
                  )}
                </Field>

                <Field label="City / Subcity" hint="Shown in your profile header and search filters.">
                  <Input value={form.city} onChange={set("city")} placeholder="Addis Ababa" />
                </Field>

                <Field label="Region / Province">
                  <Input value={form.region} onChange={set("region")} placeholder="Oromia" />
                </Field>

                <Field label="Address Line 1" hint="Factory, warehouse, or head office address.">
                  <Input value={form.addressLine1} onChange={set("addressLine1")} placeholder="Akaki Kality Industrial Zone, Block 4" />
                </Field>

                <Field label="Address Line 2">
                  <Input value={form.addressLine2} onChange={set("addressLine2")} placeholder="P.O. Box 1234" />
                </Field>
              </div>
            </SectionBody>
          )}
        </div>
      </div>

      {/* ── Sticky save bar ── */}
      <div className="sticky bottom-0 z-20 -mx-1 rounded-2xl border border-slate-200 bg-white/95 p-3.5 shadow-lg backdrop-blur dark:border-white/10 dark:bg-[#0f172a]/95 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-xs font-semibold">
            {isDirty ? (
              <>
                <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-amber-500" />
                <span className="text-amber-700 dark:text-amber-400">You have unsaved changes</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span className="text-slate-500 dark:text-slate-400">Your public profile is up to date</span>
              </>
            )}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={saving || !isDirty}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 sm:flex-initial"
            >
              Discard changes
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !isDirty}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50 sm:flex-initial"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              {saving ? "Publishing…" : "Save & Publish"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── sub-components ─────────────────────────── */

function SectionBody({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-5">
      <div className="border-b border-slate-100 pb-4 dark:border-white/10">
        <h3 className="text-sm font-black text-slate-900 dark:text-white">{title}</h3>
        <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
      {children}
    </div>
  );
}

function Field({
  label,
  required,
  locked,
  hint,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  locked?: boolean;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <Label className="text-xs font-bold text-slate-700 dark:text-slate-200">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
        {locked && (
          <span className="ml-1 inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-white/10 dark:text-slate-400">
            <Lock className="h-2.5 w-2.5" /> Verified
          </span>
        )}
      </Label>
      {children}
      {hint && <p className="text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">{hint}</p>}
    </div>
  );
}

function TextArea(props: React.ComponentProps<"textarea">) {
  return (
    <textarea
      {...props}
      className="w-full rounded-xl border border-slate-200 bg-transparent p-3 text-xs font-medium leading-relaxed text-slate-900 placeholder-slate-400 transition focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:text-white"
    />
  );
}

function MediaField({
  label,
  hint,
  value,
  onChange,
  previewClass,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  previewClass: string;
}) {
  return (
    <Field label={label} hint={hint}>
      <Input value={value} onChange={onChange} placeholder="https://…" />
      <div className="mt-2 flex items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-white/[0.03]">
        {value.trim() ? (
          <img src={value} alt={`${label} preview`} className={previewClass} />
        ) : (
          <div className="flex h-24 w-full flex-col items-center justify-center gap-1 text-slate-300 dark:text-slate-600">
            <ImageIcon className="h-5 w-5" />
            <span className="text-[10px] font-semibold">Not set — hidden on profile</span>
          </div>
        )}
      </div>
    </Field>
  );
}

function ChipPreview({ items, emptyLabel }: { items: string[]; emptyLabel: string }) {
  if (items.length === 0) {
    return <p className="mt-2 text-[11px] text-slate-400">{emptyLabel}</p>;
  }
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {items.map((item, idx) => (
        <span
          key={`${item}-${idx}`}
          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
        >
          <CheckCircle2 className="h-2.5 w-2.5" />
          {item}
        </span>
      ))}
    </div>
  );
}

function DerivedNote({
  icon: Icon = Globe,
  children,
}: {
  icon?: typeof Globe;
  children: React.ReactNode;
}) {
  return (
    <p className="flex items-start gap-2 rounded-xl border border-sky-100 bg-sky-50 px-3.5 py-2.5 text-[11px] font-medium leading-relaxed text-sky-800 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-300">
      <Icon className="mt-px h-3.5 w-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/* ── helpers ─────────────────────────────────── */

const FIELD_LABELS: Partial<Record<keyof FormState, string>> = {
  displayName: "display name",
  tagline: "tagline",
  description: "about us",
  logoUrl: "logo",
  bannerUrl: "banner",
  aboutImageUrl: "facility photo",
  yearEstablished: "year established",
  employeeCount: "team size",
  exportMarkets: "export markets",
  exportCapabilities: "export capabilities",
  certifications: "certifications",
  whyBuyReasons: "why buy from us",
  shippingTerms: "shipping terms",
  paymentTerms: "payment terms",
  operatingHours: "operating hours",
  phone: "phone",
  email: "email",
  city: "city",
  addressLine1: "address",
};

function humanizeField(key: keyof FormState) {
  return FIELD_LABELS[key] ?? String(key);
}
