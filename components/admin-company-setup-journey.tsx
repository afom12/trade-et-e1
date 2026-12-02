"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BadgeCheck,
  Building2,
  Check,
  CheckCircle2,
  Circle,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Lock,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { AdminCompanyOwnerAssignment } from "@/components/admin-company-owner-assignment";
import {
  CompanyProfileEditor,
  type EditableCompany,
} from "@/features/company-dashboard/components/company-profile-editor";
import { useToast } from "@/hooks/use-toast";
import {
  isEditorStep,
  type CompanyReadiness,
  type EditorStepId,
  type ReadinessStepId,
} from "@/lib/company-readiness";

export type SetupPostingAccess = {
  marketplace: string;
  label: string;
  canPost: boolean;
  used: number;
  maxListings: number;
  remaining: number;
  /** Pre-formatted on the server so server and client render the same text. */
  expiresOn: string | null;
  trial: { status: "ACTIVE" | "ENDED"; endsOn: string } | null;
};

type Props = {
  company: EditableCompany & {
    businessTrack: string;
    status: string;
    isTrustBadge: boolean;
    locked: boolean;
  };
  readiness: CompanyReadiness;
  owners: Array<{ name: string | null; email: string }>;
  products: { approved: number; pending: number };
  posting: SetupPostingAccess[];
  initialStep: ReadinessStepId;
};

const STEP_META: Record<ReadinessStepId, { icon: LucideIcon; description: string }> = {
  brand: {
    icon: Sparkles,
    description: "The company name, one-line tagline and About story buyers read first.",
  },
  media: {
    icon: ImageIcon,
    description: "Logo, hero banner and a facility photo. The logo also shows on the homepage supplier strip.",
  },
  operations: {
    icon: Building2,
    description: "Year established, team size, opening hours and the reasons to buy from this company.",
  },
  export: {
    icon: Truck,
    description: "Markets served, export capabilities, shipping and payment terms buyers filter on.",
  },
  credibility: {
    icon: Award,
    description: "Certifications the company holds and its news updates.",
  },
  contact: {
    icon: MapPin,
    description: "Where leads and buyer calls land: phone, email, city and address.",
  },
  owner: {
    icon: UserRound,
    description: "Give the company its own login so it can manage the profile later. Optional while your team manages it.",
  },
  products: {
    icon: Package,
    description: "Post products for the company. Packages and the free trial decide how many it can list.",
  },
  verification: {
    icon: ShieldCheck,
    description: "Only verified companies appear in public supplier lists.",
  },
};

const STATUS_LABEL: Record<string, string> = {
  VERIFIED: "Verified",
  PENDING_VERIFICATION: "Pending verification",
  DRAFT: "Draft",
  REJECTED: "Rejected",
  SUSPENDED: "Locked",
};

function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "CO"
  );
}

export function AdminCompanySetupJourney({ company, readiness, owners, products, posting, initialStep }: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [stepId, setStepId] = useState<ReadinessStepId>(initialStep);
  // The editor stays mounted across steps so unsaved edits survive a detour to
  // the owner or products step; it shows the last editor section visited.
  const [editorSection, setEditorSection] = useState<EditorStepId>(
    isEditorStep(initialStep) ? initialStep : "brand",
  );
  const [verifying, setVerifying] = useState(false);

  const steps = readiness.steps;
  const index = steps.findIndex((step) => step.id === stepId);
  const step = steps[index] ?? steps[0];
  const meta = STEP_META[step.id];
  const nextStep = steps[index + 1];
  const prevStep = steps[index - 1];
  const requiredLeft = readiness.missingRequired.length;
  const canPostSomewhere = posting.some((p) => p.canPost && p.remaining > 0);

  const goTo = (id: ReadinessStepId) => {
    setStepId(id);
    if (isEditorStep(id)) setEditorSection(id);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("step", id);
      window.history.replaceState(null, "", url);
    }
  };

  const markVerified = async () => {
    setVerifying(true);
    try {
      const res = await fetch(`/api/admin/companies/${company.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "VERIFIED" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not verify this company.");
      toast({ title: "Company verified", description: `${company.displayName} is now verified.` });
      router.refresh();
    } catch (error) {
      toast({
        title: "Could not verify",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setVerifying(false);
    }
  };

  const location = [company.city, company.countryCode].filter(Boolean).join(", ");
  const trackLabel = company.businessTrack === "local_ecommerce" ? "Local marketplace" : "International B2B";

  return (
    <div className="space-y-5 p-4 md:p-8">
      <Link
        href="/dashboard/suppliers"
        className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to suppliers
      </Link>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b4627] via-[#0e5832] to-[#08321c] p-6 text-white shadow-lg sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#b8f249]/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 right-40 h-40 w-40 rounded-full border border-white/10" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white text-lg font-black text-[#0b4627] shadow-md ring-4 ring-white/10">
              {company.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin-entered external URL
                <img src={company.logoUrl} alt="" className="h-full w-full object-contain p-1.5" />
              ) : (
                initialsOf(company.displayName)
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#b8f249]">Company setup</p>
              <h1 className="mt-1 truncate text-2xl font-black tracking-tight sm:text-[28px]">{company.displayName}</h1>
              <p className="mt-0.5 text-xs text-white/70">
                {trackLabel}
                {location ? ` · ${location}` : ""}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-bold">
                  {company.status === "VERIFIED" ? <BadgeCheck className="h-3 w-3 text-[#b8f249]" /> : <Circle className="h-3 w-3" />}
                  {STATUS_LABEL[company.status] ?? company.status}
                </span>
                {company.isTrustBadge && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-1 text-[10.5px] font-bold text-amber-200">
                    <Star className="h-3 w-3 fill-amber-300 stroke-none" /> Featured
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${
                    readiness.publicReady ? "bg-[#b8f249] text-[#0b2a18]" : "bg-amber-400/20 text-amber-100"
                  }`}
                >
                  {readiness.publicReady
                    ? "Complete · shown first"
                    : company.status === "VERIFIED"
                      ? "Listed · profile incomplete"
                      : "Not listed yet"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <ProgressRing percent={readiness.percent} />
            <div className="flex flex-col gap-2">
              <p className="text-sm font-bold">
                {readiness.publicReady
                  ? "Profile complete"
                  : `${requiredLeft} required ${requiredLeft === 1 ? "item" : "items"} left`}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm" variant="secondary" className="h-8 bg-white text-[#0b4627] hover:bg-white/90">
                  <Link href={`/company/${company.id}`} target="_blank">
                    <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> Public profile
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline" className="h-8 border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white">
                  <Link href={`/dashboard/packages?companyId=${company.id}`}>
                    <Package className="mr-1.5 h-3.5 w-3.5" /> Packages
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Go-live status ── */}
      {readiness.publicReady ? (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm dark:border-emerald-900 dark:bg-emerald-950/30">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <p className="text-slate-700 dark:text-slate-200">
            <span className="font-extrabold text-slate-900 dark:text-white">Complete.</span> This company is shown first
            in the homepage Verified Suppliers strip and featured supplier lists, with its logo and tagline. Keep going
            to make the profile even stronger.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm dark:border-amber-900 dark:bg-amber-950/30">
          <p className="flex items-center gap-2 font-extrabold text-amber-900 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4" />
            {company.status === "VERIFIED" ? "Listed, but after complete profiles" : "Not listed for buyers yet"}
          </p>
          <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
            {company.status === "VERIFIED"
              ? "Verified companies with incomplete profiles appear after complete ones, with initials instead of a logo. Finish these to show this company first:"
              : "Only verified companies appear in public supplier lists. Finish these:"}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {readiness.steps.flatMap((s) =>
              s.items
                .filter((item) => item.required && !item.done)
                .map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => goTo(s.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-900 transition hover:border-amber-500 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
                  >
                    {item.label}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )),
            )}
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[290px_minmax(0,1fr)] lg:items-start">
        {/* ── Stepper ── */}
        <nav aria-label="Setup steps" className="rounded-2xl border border-slate-200 bg-white p-2 shadow-2xs dark:border-white/10 dark:bg-[#0f172a] lg:sticky lg:top-4">
          <ol className="space-y-0.5">
            {steps.map((s, i) => {
              const Icon = STEP_META[s.id].icon;
              const active = s.id === step.id;
              const doneCount = s.items.filter((item) => item.done).length;
              const requiredOpen = s.items.some((item) => item.required && !item.done);
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => goTo(s.id)}
                    aria-current={active ? "step" : undefined}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      active ? "bg-[#0b4627] text-white shadow-sm" : "hover:bg-slate-50 dark:hover:bg-white/5"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                        s.done
                          ? active
                            ? "bg-[#b8f249] text-[#0b2a18]"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"
                          : active
                            ? "bg-white/15 text-white"
                            : "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300"
                      }`}
                    >
                      {s.done ? <Check className="h-4 w-4 stroke-[3]" /> : i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`flex items-center gap-1.5 text-[13px] font-bold ${active ? "text-white" : "text-slate-800 dark:text-slate-100"}`}>
                        <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-[#b8f249]" : "text-slate-400"}`} />
                        <span className="truncate">{s.title}</span>
                      </span>
                      <span className={`mt-0.5 block text-[11px] ${active ? "text-white/70" : "text-slate-500"}`}>
                        {doneCount} of {s.items.length} done
                      </span>
                    </span>
                    {requiredOpen && (
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9.5px] font-black uppercase tracking-wide ${
                          active ? "bg-amber-300 text-amber-950" : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        }`}
                      >
                        Required
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* ── Active step ── */}
        <div className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#0f172a] sm:p-6">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-[#0b4627] dark:bg-emerald-950/40 dark:text-emerald-400">
                <meta.icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Step {index + 1} of {steps.length}
                </p>
                <h2 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">{step.title}</h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{meta.description}</p>
              </div>
            </div>
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {step.items.map((item) => (
                <li
                  key={item.key}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    item.done
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                      : item.required
                        ? "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                        : "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400"
                  }`}
                >
                  {item.done ? <CheckCircle2 className="h-3 w-3" /> : <Circle className="h-3 w-3" />}
                  {item.label}
                  {item.required && !item.done ? " · required" : ""}
                </li>
              ))}
            </ul>
          </div>

          <div className={isEditorStep(step.id) ? "" : "hidden"}>
            <CompanyProfileEditor adminMode company={company} embeddedSection={editorSection} />
          </div>

          {step.id === "owner" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#0f172a]">
                <h3 className="text-sm font-black text-slate-900 dark:text-white">Current owners</h3>
                {owners.length === 0 ? (
                  <p className="mt-1 text-xs text-slate-500">
                    No one can sign in for this company yet. Your team can keep managing it from here.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100 dark:divide-white/10">
                    {owners.map((owner) => (
                      <li key={owner.email} className="flex items-center gap-3 py-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {initialsOf(owner.name || owner.email)}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-slate-900 dark:text-white">
                            {owner.name || owner.email}
                          </span>
                          <span className="block truncate text-[11px] text-slate-500">{owner.email}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <AdminCompanyOwnerAssignment companyId={company.id} onAssigned={() => router.refresh()} />
            </div>
          )}

          {step.id === "products" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <StatTile label="Approved & live" value={products.approved} tone="emerald" />
                <StatTile label="Waiting for review" value={products.pending} tone="amber" />
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#0f172a]">
                <h3 className="text-sm font-black text-slate-900 dark:text-white">Posting allowance</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  The same package and free-trial rules the company has when it posts itself.
                </p>
                <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                  {posting.map((p) => (
                    <PostingCard key={p.marketplace} access={p} />
                  ))}
                </ul>
              </div>

              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#0f172a] sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {canPostSomewhere
                    ? "Products you post go to moderation first and count against the allowance above."
                    : "No posts are left on this company's marketplaces. Assign a package to post for it."}
                </p>
                {canPostSomewhere ? (
                  <Button asChild size="sm" className="bg-[#0b4627] hover:bg-[#08351d]">
                    <Link href={`/dashboard/suppliers/${company.id}/products/new`}>
                      <Plus className="mr-1.5 h-4 w-4" /> Post a product
                    </Link>
                  </Button>
                ) : (
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/dashboard/packages?companyId=${company.id}`}>
                      <Package className="mr-1.5 h-4 w-4" /> Assign a package
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          )}

          {step.id === "verification" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#0f172a]">
              {company.status === "VERIFIED" ? (
                <p className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                  <BadgeCheck className="h-5 w-5" /> This company is verified.
                </p>
              ) : company.locked ? (
                <p className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  This seller is locked. Unlock it from the suppliers list before changing its verification.
                </p>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Status: <strong>{STATUS_LABEL[company.status] ?? company.status}</strong>. Verify only after your team
                    has checked the company&apos;s business documents.
                  </p>
                  <Button size="sm" onClick={() => void markVerified()} disabled={verifying} className="bg-[#0b4627] hover:bg-[#08351d]">
                    {verifying ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-1.5 h-4 w-4" />}
                    Mark as verified
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* ── Step navigation ── */}
          <div className="flex items-center justify-between gap-3">
            {prevStep ? (
              <Button type="button" variant="outline" size="sm" onClick={() => goTo(prevStep.id)}>
                <ArrowLeft className="mr-1.5 h-4 w-4" /> {prevStep.title}
              </Button>
            ) : (
              <span />
            )}
            {nextStep && (
              <Button type="button" size="sm" onClick={() => goTo(nextStep.id)} className="bg-[#0b4627] hover:bg-[#08351d]">
                Next: {nextStep.title} <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            )}
          </div>
          {isEditorStep(step.id) && (
            <p className="text-center text-[11px] text-slate-400">
              Save with “Save &amp; Publish” before leaving — the checklist updates after saving.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function ProgressRing({ percent }: { percent: number }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative h-[88px] w-[88px] shrink-0">
      <svg viewBox="0 0 88 88" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="44" cy="44" r={radius} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="8" />
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          stroke="#b8f249"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-black leading-none">{percent}%</span>
        <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-white/60">complete</span>
      </span>
    </div>
  );
}

function StatTile({ label, value, tone }: { label: string; value: number; tone: "emerald" | "amber" }) {
  return (
    <div
      className={`rounded-2xl border p-4 ${
        tone === "emerald"
          ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30"
          : "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30"
      }`}
    >
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-black text-slate-900 dark:text-white">{value}</p>
    </div>
  );
}

function PostingCard({ access }: { access: SetupPostingAccess }) {
  const open = access.canPost && access.remaining > 0;
  const onTrial = access.trial?.status === "ACTIVE" && access.canPost;
  let detail: string;
  if (onTrial) {
    detail = `Free trial · ${access.remaining} of ${access.maxListings} posts left · ends ${access.trial!.endsOn}`;
  } else if (access.canPost) {
    detail = `Package · ${access.remaining} of ${access.maxListings} posts left${access.expiresOn ? ` · until ${access.expiresOn}` : ""}`;
  } else if (access.trial?.status === "ENDED") {
    detail = `Free trial ended ${access.trial.endsOn}. A package is needed.`;
  } else {
    detail = "No package. Assign one to post here.";
  }

  return (
    <li
      className={`rounded-xl border p-3 ${
        open
          ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20"
          : "border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-white/[0.03]"
      }`}
    >
      <p className="flex items-center justify-between gap-2 text-xs font-black text-slate-900 dark:text-white">
        {access.label}
        <span
          className={`rounded-full px-2 py-0.5 text-[9.5px] font-black uppercase tracking-wide ${
            open
              ? "bg-emerald-600 text-white"
              : "bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300"
          }`}
        >
          {open ? (onTrial ? "Trial" : "Open") : "Closed"}
        </span>
      </p>
      <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">{detail}</p>
    </li>
  );
}
