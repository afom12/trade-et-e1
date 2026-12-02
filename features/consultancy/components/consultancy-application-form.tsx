"use client";

import { useState, useEffect } from "react";
import {
  User,
  Building2,
  Phone,
  Mail,
  MapPin,
  FileText,
  Send,
  CheckCircle2,
  Loader2,
  Clock,
  AlertCircle,
  Briefcase,
  ChevronDown,
  Layers,
  Calendar,
  DollarSign,
  HelpCircle,
} from "lucide-react";
import {
  APPLICANT_TYPES,
  CONSULTANCY_SERVICES,
  NEED_DESCRIPTIONS,
  INVESTMENT_SIZES,
  TIMELINES,
  PREFERRED_MODES,
} from "@/lib/validation/consultancy";

export function ConsultancyApplicationForm() {
  // ── Form state ──
  const [fullName, setFullName] = useState("");
  const [companyOrg, setCompanyOrg] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [countryCity, setCountryCity] = useState("");
  const [applicantType, setApplicantType] = useState("");
  const [serviceInterested, setServiceInterested] = useState("");
  const [needDescription, setNeedDescription] = useState("");
  const [businessDetails, setBusinessDetails] = useState("");
  const [investmentSize, setInvestmentSize] = useState("");
  const [timeline, setTimeline] = useState("");
  const [preferredMode, setPreferredMode] = useState<string>("Online (Virtual)");
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);

  useEffect(() => {
    const handleSelect = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        setServiceInterested(customEvent.detail);
      }
    };
    window.addEventListener("select-consultancy-service", handleSelect);
    return () => window.removeEventListener("select-consultancy-service", handleSelect);
  }, []);

  // ── Submission state ──
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/consultancy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          companyOrg: companyOrg || undefined,
          phone,
          email,
          countryCity,
          applicantType,
          serviceInterested,
          needDescription,
          businessDetails,
          investmentSize: investmentSize || undefined,
          timeline: timeline || undefined,
          preferredMode: preferredMode || undefined,
          disclaimerAccepted,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to submit application.");
      }

      setSuccess(true);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unexpected error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Success state ──
  if (success) {
    return (
      <section id="consultancy-form" className="py-16 sm:py-20 lg:py-24 bg-[#fafbfc] dark:bg-slate-950">
        <div className="mx-auto max-w-xl px-4 sm:px-6">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/40 p-6 sm:p-10 text-center shadow-lg space-y-4">
            <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-950/40 text-[#1a6b3c] dark:text-emerald-400 rounded-2xl flex items-center justify-center mx-auto border border-emerald-200/60">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-[#0c244b] dark:text-white">
              Application Received
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Thank you for contacting TradeEthiopia Consultancy. We have
              received your consultation request. An advisor will review your
              details and reach out within 24 business hours.
            </p>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-500 border border-slate-100 dark:border-slate-800">
              Confirmation sent to <strong className="text-[#0c244b] dark:text-white">{email}</strong>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Prevents iOS Safari from auto-zooming on focus by using 16px (text-base) on mobile
  const inputBase =
    "w-full h-11 sm:h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 px-3.5 sm:px-4 text-base sm:text-sm text-[#0c244b] dark:text-white placeholder-slate-400 transition-all focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-[#0c244b] dark:focus:border-[#d4a520] focus:ring-2 focus:ring-[#0c244b]/10 dark:focus:ring-[#d4a520]/20";

  const labelBase =
    "block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5";

  const selectBase =
    "w-full h-11 sm:h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 px-3.5 sm:px-4 pr-10 text-base sm:text-sm text-[#0c244b] dark:text-white transition-all focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-[#0c244b] dark:focus:border-[#d4a520] focus:ring-2 focus:ring-[#0c244b]/10 dark:focus:ring-[#d4a520]/20 appearance-none cursor-pointer";

  return (
    <section id="consultancy-form" className="py-14 sm:py-20 lg:py-24 bg-[#fafbfc] dark:bg-slate-950">
      <div className="mx-auto max-w-[860px] px-4 sm:px-6 lg:px-8">
        {/* Section header: clean, uncluttered, easy to read on mobile */}
        <div className="text-center space-y-2 mb-8 sm:mb-12">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0c244b]/5 dark:bg-white/10 text-[11px] font-bold text-[#0c244b] dark:text-[#d4a520] uppercase tracking-wider">
            <Send className="w-3 h-3 text-[#d4a520]" />
            Request a Consultation
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#0c244b] dark:text-white tracking-tight">
            Tell Us What You Want to Achieve
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto font-normal leading-relaxed">
            Fill in the quick form below. Our consultants will evaluate your project and schedule your intake session.
          </p>
        </div>

        {/* Form card: compact, clear card borders & padding tailored for mobile */}
        <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-4 sm:p-8 lg:p-10">
          <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
            {/* Error message */}
            {error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/40 text-xs sm:text-sm text-red-700 dark:text-red-400">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* ── Section 1: Contact Information ── */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="w-6 h-6 rounded-lg bg-[#0c244b]/5 dark:bg-white/10 text-[#0c244b] dark:text-[#d4a520] flex items-center justify-center text-xs font-bold">
                  1
                </div>
                <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#0c244b] dark:text-white">
                  Contact Information
                </h3>
              </div>

              {/* Full Name & Company */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label htmlFor="cform-fullName" className={labelBase}>
                    <span className="inline-flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#0c244b] dark:text-[#d4a520]" />
                      Full Name *
                    </span>
                  </label>
                  <input
                    id="cform-fullName"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Abebe Bikila"
                    autoComplete="name"
                    className={inputBase}
                  />
                </div>

                <div>
                  <label htmlFor="cform-company" className={labelBase}>
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      Company / Organization
                    </span>
                  </label>
                  <input
                    id="cform-company"
                    value={companyOrg}
                    onChange={(e) => setCompanyOrg(e.target.value)}
                    placeholder="e.g. Blue Nile Trading PLC (optional)"
                    autoComplete="organization"
                    className={inputBase}
                  />
                </div>
              </div>

              {/* Phone & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label htmlFor="cform-phone" className={labelBase}>
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#0c244b] dark:text-[#d4a520]" />
                      Phone / WhatsApp *
                    </span>
                  </label>
                  <input
                    id="cform-phone"
                    required
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+251 90 000 0000"
                    autoComplete="tel"
                    className={inputBase}
                  />
                </div>

                <div>
                  <label htmlFor="cform-email" className={labelBase}>
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#0c244b] dark:text-[#d4a520]" />
                      Email Address *
                    </span>
                  </label>
                  <input
                    id="cform-email"
                    required
                    type="email"
                    inputMode="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    autoComplete="email"
                    className={inputBase}
                  />
                </div>
              </div>

              {/* Country / City */}
              <div>
                <label htmlFor="cform-countryCity" className={labelBase}>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#0c244b] dark:text-[#d4a520]" />
                    Country & City *
                  </span>
                </label>
                <input
                  id="cform-countryCity"
                  required
                  value={countryCity}
                  onChange={(e) => setCountryCity(e.target.value)}
                  placeholder="e.g. Addis Ababa, Ethiopia or Dubai, UAE"
                  className={inputBase}
                />
              </div>
            </div>

            {/* ── Section 2: What You Need ── */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="w-6 h-6 rounded-lg bg-[#0c244b]/5 dark:bg-white/10 text-[#0c244b] dark:text-[#d4a520] flex items-center justify-center text-xs font-bold">
                  2
                </div>
                <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#0c244b] dark:text-white">
                  Your Consultancy Requirements
                </h3>
              </div>

              {/* Applicant Type & Service in 2 columns on desktop, 1 on mobile */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                {/* Applicant Type (Clean Native Select: Mobile-friendly bottom picker) */}
                <div>
                  <label htmlFor="cform-applicantType" className={labelBase}>
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-[#0c244b] dark:text-[#d4a520]" />
                      I am applying as: *
                    </span>
                  </label>
                  <div className="relative">
                    <select
                      id="cform-applicantType"
                      required
                      value={applicantType}
                      onChange={(e) => setApplicantType(e.target.value)}
                      className={selectBase}
                    >
                      <option value="">-- Select who you are --</option>
                      {APPLICANT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Service interested in */}
                <div>
                  <label htmlFor="cform-service" className={labelBase}>
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#0c244b] dark:text-[#d4a520]" />
                      Service or Package: *
                    </span>
                  </label>
                  <div className="relative">
                    <select
                      id="cform-service"
                      required
                      value={serviceInterested}
                      onChange={(e) => setServiceInterested(e.target.value)}
                      className={selectBase}
                    >
                      <option value="">-- Select a package or service --</option>
                      {CONSULTANCY_SERVICES.map((service) => (
                        <option key={service} value={service}>
                          {service}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Need description (Clean Native Select) */}
              <div>
                <label htmlFor="cform-need" className={labelBase}>
                  <span className="inline-flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5 text-[#0c244b] dark:text-[#d4a520]" />
                    What best describes your primary need? *
                  </span>
                </label>
                <div className="relative">
                  <select
                    id="cform-need"
                    required
                    value={needDescription}
                    onChange={(e) => setNeedDescription(e.target.value)}
                    className={selectBase}
                  >
                    <option value="">-- Select your primary goal or challenge --</option>
                    {NEED_DESCRIPTIONS.map((need) => (
                      <option key={need} value={need}>
                        {need}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Business details textarea */}
              <div>
                <label htmlFor="cform-details" className={labelBase}>
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#0c244b] dark:text-[#d4a520]" />
                    Business Details & Objectives *
                  </span>
                </label>
                <textarea
                  id="cform-details"
                  required
                  minLength={10}
                  maxLength={5000}
                  rows={3}
                  value={businessDetails}
                  onChange={(e) => setBusinessDetails(e.target.value)}
                  placeholder="Describe your current business stage, challenges, or goals (minimum 10 characters)..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 px-3.5 sm:px-4 py-3 text-base sm:text-sm text-[#0c244b] dark:text-white placeholder-slate-400 transition-all focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-[#0c244b] dark:focus:border-[#d4a520] focus:ring-2 focus:ring-[#0c244b]/10 dark:focus:ring-[#d4a520]/20 resize-y"
                />
              </div>
            </div>

            {/* ── Section 3: Scope & Preferences ── */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="w-6 h-6 rounded-lg bg-[#0c244b]/5 dark:bg-white/10 text-[#0c244b] dark:text-[#d4a520] flex items-center justify-center text-xs font-bold">
                  3
                </div>
                <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#0c244b] dark:text-white">
                  Timeline & Preferences
                </h3>
              </div>

              {/* Investment size + Timeline */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label htmlFor="cform-investment" className={labelBase}>
                    <span className="inline-flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                      Estimated Investment Size
                    </span>
                  </label>
                  <div className="relative">
                    <select
                      id="cform-investment"
                      value={investmentSize}
                      onChange={(e) => setInvestmentSize(e.target.value)}
                      className={selectBase}
                    >
                      <option value="">-- Select budget range (optional) --</option>
                      {INVESTMENT_SIZES.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label htmlFor="cform-timeline" className={labelBase}>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      How soon do you need support?
                    </span>
                  </label>
                  <div className="relative">
                    <select
                      id="cform-timeline"
                      value={timeline}
                      onChange={(e) => setTimeline(e.target.value)}
                      className={selectBase}
                    >
                      <option value="">-- Select urgency (optional) --</option>
                      {TIMELINES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Preferred mode: Segmented compact control */}
              <div>
                <label className={labelBase}>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    Preferred Consultation Mode
                  </span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {PREFERRED_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPreferredMode(mode)}
                      className={`h-10 sm:h-11 px-3 rounded-xl border text-xs font-semibold transition-all flex items-center justify-center text-center cursor-pointer ${
                        preferredMode === mode
                          ? "border-[#0c244b] dark:border-[#d4a520] bg-[#0c244b] dark:bg-[#d4a520] text-white dark:text-slate-950 shadow-xs"
                          : "border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Compact Document info note (doesn't waste mobile vertical space) */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed flex items-start gap-2">
                <FileText className="w-3.5 h-3.5 text-[#0c244b] dark:text-[#d4a520] shrink-0 mt-0.5" />
                <span>
                  <strong>Have pitch decks or business plans?</strong> You can attach documents directly via email to{" "}
                  <a
                    href="mailto:consultancy@tradethiopia.com"
                    className="text-[#0c244b] dark:text-[#d4a520] font-bold underline"
                  >
                    consultancy@tradethiopia.com
                  </a>{" "}
                  or share them during your intake consultation.
                </span>
              </div>
            </div>

            {/* ── Terms & Submit ── */}
            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3">
                <input
                  id="cform-disclaimer"
                  type="checkbox"
                  checked={disclaimerAccepted}
                  onChange={(e) => setDisclaimerAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-[#0c244b] focus:ring-[#0c244b]/20 cursor-pointer shrink-0"
                  required
                />
                <label
                  htmlFor="cform-disclaimer"
                  className="text-xs text-slate-500 dark:text-slate-400 leading-snug cursor-pointer select-none"
                >
                  I understand this application initiates an assessment call and that final scope, quotation and terms are confirmed after diagnostic.
                </label>
              </div>

              {/* Realistic Tactile Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="group w-full h-12 sm:h-13 rounded-xl bg-gradient-to-b from-[#183d78] via-[#0c244b] to-[#081a38] text-white font-bold text-sm border-t border-white/20 shadow-[0_4px_14px_rgba(12,36,75,0.28)] hover:shadow-[0_6px_18px_rgba(12,36,75,0.38)] hover:-translate-y-0.5 active:translate-y-0.5 disabled:opacity-50 disabled:pointer-events-none transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting Request...</span>
                  </>
                ) : (
                  <>
                    <span>Submit Consultation Request</span>
                    <Send className="w-4 h-4 text-[#d4a520] group-hover:translate-x-0.5 transition-transform" />
                  </>
                )}
              </button>

              {/* Platform guarantees footer */}
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-1 text-[11px] text-slate-400 dark:text-slate-500 text-center font-normal">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-[#1a6b3c]" /> 100% Confidential (NDAs signed)
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-[#1a6b3c]" /> Response within 24 business hours
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-[#1a6b3c]" /> Transparent hourly or package pricing
                </span>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
