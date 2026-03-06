import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Globe2,
  Layers,
  ShieldCheck,
  Store,
  XCircle,
} from "lucide-react";
import type { ReactNode } from "react";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

type Track = "local_ecommerce" | "international_b2b" | "global";

type ManagedCompany = {
  id: string;
  displayName: string;
  legalName: string;
  businessTrack: Track;
  verificationStatus: string;
  membersCount: number;
  documentsCount: number;
};

const trackConfig: Record<
  Track,
  {
    label: string;
    href: string | null;
    color: string;
    iconBg: string;
    iconColor: string;
    gradient: string;
    hoverBorder: string;
    hoverBg: string;
  }
> = {
  local_ecommerce: {
    label: "Local Ecommerce",
    href: "/mydashboard/local",
    color: "text-blue-600 dark:text-blue-400",
    iconBg: "bg-blue-100 dark:bg-blue-500/15",
    iconColor: "text-blue-600 dark:text-blue-400",
    gradient: "from-blue-500/5 to-indigo-500/5 dark:from-blue-500/[0.07] dark:to-indigo-500/[0.07]",
    hoverBorder: "hover:border-blue-300 dark:hover:border-blue-500/40",
    hoverBg: "hover:shadow-blue-100/50 dark:hover:shadow-blue-500/5",
  },
  international_b2b: {
    label: "International B2B",
    href: "/mydashboard/international-b2b",
    color: "text-emerald-600 dark:text-emerald-400",
    iconBg: "bg-emerald-100 dark:bg-emerald-500/15",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    gradient: "from-emerald-500/5 to-teal-500/5 dark:from-emerald-500/[0.07] dark:to-teal-500/[0.07]",
    hoverBorder: "hover:border-emerald-300 dark:hover:border-emerald-500/40",
    hoverBg: "hover:shadow-emerald-100/50 dark:hover:shadow-emerald-500/5",
  },
  global: {
    label: "Global",
    href: null,
    color: "text-violet-600 dark:text-violet-400",
    iconBg: "bg-violet-100 dark:bg-violet-500/15",
    iconColor: "text-violet-600 dark:text-violet-400",
    gradient: "from-violet-500/5 to-purple-500/5 dark:from-violet-500/[0.07] dark:to-purple-500/[0.07]",
    hoverBorder: "",
    hoverBg: "",
  },
};

export default async function MyDashboardIndexPage() {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const memberships = await prisma.companyMember.findMany({
    where: {
      userId: session.user.id,
      status: "ACTIVE",
    },
    select: {
      company: {
        select: {
          id: true,
          displayName: true,
          legalName: true,
          businessTrack: true,
          verification: {
            select: {
              status: true,
            },
          },
          _count: {
            select: {
              members: true,
              documents: true,
            },
          },
        },
      },
    },
    orderBy: {
      company: {
        createdAt: "desc",
      },
    },
  });

  const companies: ManagedCompany[] = memberships.map((membership) => ({
    id: membership.company.id,
    displayName: membership.company.displayName,
    legalName: membership.company.legalName,
    businessTrack: membership.company.businessTrack as Track,
    verificationStatus: membership.company.verification?.status ?? "NOT_SUBMITTED",
    membersCount: membership.company._count.members,
    documentsCount: membership.company._count.documents,
  }));

  const routableCompanies = companies.filter(
    (company) => trackConfig[company.businessTrack].href !== null
  );

  const userName = session.user.name?.split(" ")[0] ?? "there";

  /* ── no companies ──────────────────────────── */
  if (companies.length === 0) {
    return (
      <PageShell>
        <div className="mx-auto flex w-full max-w-lg flex-col items-center text-center">
          {/* animated gradient ring */}
          <div className="relative mb-8">
            <div className="absolute -inset-3 animate-[spin_8s_linear_infinite] rounded-full bg-[conic-gradient(from_0deg,#3b82f6,#8b5cf6,#ec4899,#3b82f6)] opacity-20 blur-xl" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-white/10 dark:bg-[#101827]">
              <Store className="h-9 w-9 text-blue-600 dark:text-blue-400" />
            </div>
          </div>

          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
            Get Started
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0f172a] dark:text-white">
            Create Your First Company
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#64748b] dark:text-slate-400">
            You don&apos;t have a company yet. Head to the home page and use{" "}
            <span className="font-semibold text-[#0f172a] dark:text-white">
              Become a Seller
            </span>{" "}
            to start onboarding.
          </p>

          <div className="mt-8 w-full rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-5 text-left dark:border-white/10 dark:from-white/[0.03] dark:to-transparent">
            <p className="mb-3 text-sm font-bold text-[#0f172a] dark:text-white">
              How it works
            </p>
            <div className="space-y-3">
              <StepRow number={1} text="Return to the home page" />
              <StepRow number={2} text="Click Become a Seller in the header" />
              <StepRow number={3} text="Choose Local Ecommerce or International B2B" />
            </div>
          </div>

          <Link
            href="/"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition-all hover:shadow-xl hover:shadow-blue-500/30 dark:from-blue-500 dark:to-indigo-500"
          >
            Go to Home
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </PageShell>
    );
  }

  /* ── single routable company → auto‑redirect ─ */
  if (companies.length === 1 && routableCompanies.length === 1) {
    const company = routableCompanies[0];
    const href = trackConfig[company.businessTrack].href;
    redirect(`${href}?companyId=${company.id}`);
  }

  /* ── no routable companies ─────────────────── */
  if (routableCompanies.length === 0) {
    return (
      <PageShell>
        <div className="mx-auto flex w-full max-w-lg flex-col items-center text-center">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
            <Layers className="h-8 w-8" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-600 dark:text-amber-400">
            No Dashboard Available
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0f172a] dark:text-white">
            Track Not Supported Yet
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#64748b] dark:text-slate-400">
            Your companies aren&apos;t linked to a dashboard module yet. Return
            home to continue from the main navigation.
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition-all hover:shadow-xl hover:shadow-blue-500/30 dark:from-blue-500 dark:to-indigo-500"
          >
            Return to Home
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </PageShell>
    );
  }

  /* ── company selector ──────────────────────── */
  return (
    <PageShell>
      <div className="mx-auto w-full max-w-5xl">
        {/* Header */}
        <div className="mb-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20">
            <Building2 className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-blue-600 dark:text-blue-400">
            Welcome back, {userName}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#0f172a] dark:text-white sm:text-4xl">
            Your Companies
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#64748b] dark:text-slate-400">
            Select a company to open its dashboard and manage operations.
          </p>
        </div>

        {/* Company Grid */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {companies.map((company) => {
            const config = trackConfig[company.businessTrack];
            const href = config.href
              ? `${config.href}?companyId=${company.id}`
              : null;

            if (!href) {
              return (
                <div
                  key={company.id}
                  className="group relative overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-gradient-to-br from-slate-50 to-white p-6 dark:border-white/15 dark:from-white/[0.03] dark:to-transparent"
                >
                  {/* Decorative blur */}
                  <div className={`absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br ${config.gradient} blur-2xl`} />

                  <div className="relative">
                    <div className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl ${config.iconBg}`}>
                      <Building2 className={`h-5 w-5 ${config.iconColor}`} />
                    </div>

                    <p className={`text-[10px] font-bold uppercase tracking-[0.15em] ${config.color}`}>
                      {config.label}
                    </p>
                    <p className="mt-1 text-lg font-bold text-[#0f172a] dark:text-white">
                      {company.displayName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#94a3b8] dark:text-slate-500">
                      {company.legalName}
                    </p>

                    <VerificationBadge status={company.verificationStatus} />

                    <div className="mt-4 flex items-center gap-3 text-[10px] font-semibold text-[#94a3b8] dark:text-slate-500">
                      <span>{company.membersCount} members</span>
                      <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                      <span>{company.documentsCount} docs</span>
                    </div>

                    <p className="mt-4 text-xs font-medium text-[#94a3b8] dark:text-slate-500">
                      Dashboard coming soon
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <Link
                key={company.id}
                href={href}
                className={`group relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50/50 p-6 shadow-sm transition-all duration-300 ${config.hoverBorder} ${config.hoverBg} hover:shadow-lg hover:-translate-y-0.5 dark:border-white/10 dark:from-[#101827] dark:to-[#0d1523]`}
              >
                {/* Decorative gradient blur */}
                <div className={`absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br ${config.gradient} opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100`} />

                {/* Arrow indicator */}
                <div className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 opacity-0 transition-all duration-300 group-hover:opacity-100 dark:bg-white/5">
                  <ArrowRight className="h-4 w-4 text-slate-400 transition-transform duration-300 group-hover:translate-x-0.5 dark:text-slate-500" />
                </div>

                <div className="relative">
                  <div className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl ${config.iconBg} transition-transform duration-300 group-hover:scale-110`}>
                    {company.businessTrack === "local_ecommerce" ? (
                      <Store className={`h-5 w-5 ${config.iconColor}`} />
                    ) : (
                      <Globe2 className={`h-5 w-5 ${config.iconColor}`} />
                    )}
                  </div>

                  <p className={`text-[10px] font-bold uppercase tracking-[0.15em] ${config.color}`}>
                    {config.label}
                  </p>
                  <p className="mt-1 text-lg font-bold text-[#0f172a] dark:text-white">
                    {company.displayName}
                  </p>
                  <p className="mt-0.5 text-xs text-[#94a3b8] dark:text-slate-500">
                    {company.legalName}
                  </p>

                  <VerificationBadge status={company.verificationStatus} />

                  <div className="mt-4 flex items-center gap-3 text-[10px] font-semibold text-[#94a3b8] dark:text-slate-500">
                    <span>{company.membersCount} members</span>
                    <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                    <span>{company.documentsCount} docs</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Footer hint */}
        <p className="mt-10 text-center text-xs text-[#94a3b8] dark:text-slate-500">
          Need another company?{" "}
          <Link href="/" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
            Go to Become a Seller
          </Link>{" "}
          to register.
        </p>
      </div>
    </PageShell>
  );
}

/* ─────────────────────────────────────────────── */
/* Sub‑components                                  */
/* ─────────────────────────────────────────────── */

function PageShell({ children }: { children: ReactNode }) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f8fafc] text-[#1f2937] dark:bg-[#070c18] dark:text-slate-100">
      {/* Ambient background blobs */}
      <div className="pointer-events-none absolute -left-40 top-0 h-[600px] w-[600px] rounded-full bg-blue-400/[0.04] blur-3xl dark:bg-blue-500/[0.06]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-[500px] w-[500px] rounded-full bg-violet-400/[0.04] blur-3xl dark:bg-violet-500/[0.06]" />

      {/* Top bar */}
      <header className="border-b border-slate-200/80 bg-white/60 px-6 py-4 backdrop-blur-xl dark:border-white/5 dark:bg-[#0b1120]/60">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 transition-opacity hover:opacity-80">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow shadow-blue-500/20">
              <Building2 className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-[#0f172a] dark:text-white">
              TradeEthiopia
            </span>
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
          >
            Home
          </Link>
        </div>
      </header>

      <div className="relative mx-auto px-5 py-14 sm:px-8 sm:py-20">
        {children}
      </div>
    </main>
  );
}

function StepRow({ number, text }: { number: number; text: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
        {number}
      </span>
      <span className="text-sm text-[#475569] dark:text-slate-300">{text}</span>
    </div>
  );
}

function VerificationBadge({ status }: { status: string }) {
  const config = verificationBadgeConfig(status);

  return (
    <div className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${config.className}`}>
      {config.icon}
      {config.label}
    </div>
  );
}

function verificationBadgeConfig(status: string) {
  if (status === "APPROVED") {
    return {
      label: "Verified",
      className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
      icon: <CheckCircle2 className="h-3 w-3" />,
    };
  }
  if (status === "IN_REVIEW") {
    return {
      label: "In Review",
      className: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400",
      icon: <Clock className="h-3 w-3" />,
    };
  }
  if (status === "REJECTED") {
    return {
      label: "Rejected",
      className: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400",
      icon: <XCircle className="h-3 w-3" />,
    };
  }
  if (status === "ESCALATED") {
    return {
      label: "Under Review",
      className: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
      icon: <ShieldCheck className="h-3 w-3" />,
    };
  }
  return {
    label: "Not Submitted",
    className: "bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400",
    icon: <Clock className="h-3 w-3" />,
  };
}
