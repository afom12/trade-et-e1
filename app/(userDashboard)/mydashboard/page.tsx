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
  ShoppingCart,
  ShieldCheck,
  Store,
  XCircle,
} from "lucide-react";
import type { ReactNode } from "react";

import { auth } from "@/lib/auth";
import { unclaimedOnboardingResumePath } from "@/lib/payments/chapa";
import prisma from "@/lib/prisma";
import { isAdminUser } from "@/lib/require-admin";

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
    href: "/mydashboard/seller",
    color: "text-blue-600 dark:text-blue-400",
    iconBg: "bg-blue-100 dark:bg-blue-500/15",
    iconColor: "text-blue-600 dark:text-blue-400",
    gradient: "from-blue-500/5 to-indigo-500/5 dark:from-blue-500/[0.07] dark:to-indigo-500/[0.07]",
    hoverBorder: "hover:border-blue-300 dark:hover:border-blue-500/40",
    hoverBg: "hover:shadow-blue-100/50 dark:hover:shadow-blue-500/5",
  },
  international_b2b: {
    label: "International B2B",
    href: "/mydashboard/seller",
    color: "text-emerald-600 dark:text-emerald-400",
    iconBg: "bg-emerald-100 dark:bg-emerald-500/15",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    gradient: "from-emerald-500/5 to-teal-500/5 dark:from-emerald-500/[0.07] dark:to-teal-500/[0.07]",
    hoverBorder: "hover:border-emerald-300 dark:hover:border-emerald-500/40",
    hoverBg: "hover:shadow-emerald-100/50 dark:hover:shadow-emerald-500/5",
  },
  global: {
    label: "Global",
    // The seller workspace serves every active company, whatever its track.
    href: "/mydashboard/seller",
    color: "text-violet-600 dark:text-violet-400",
    iconBg: "bg-violet-100 dark:bg-violet-500/15",
    iconColor: "text-violet-600 dark:text-violet-400",
    gradient: "from-violet-500/5 to-purple-500/5 dark:from-violet-500/[0.07] dark:to-purple-500/[0.07]",
    hoverBorder: "hover:border-violet-300 dark:hover:border-violet-500/40",
    hoverBg: "hover:shadow-violet-100/50 dark:hover:shadow-violet-500/5",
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
  // Every account can buy; selling is unlocked by the Sell journey.
  const hasBuyerWorkspace = true;
  const hasAdminWorkspace = isAdminUser(
    session.user as { id: string; role?: string | null },
  );

  /* ── no seller company yet ─────────────────── */
  if (companies.length === 0) {
    // Paid for seller packages but business details are unfinished: finish them.
    const resumePath = await unclaimedOnboardingResumePath(session.user.id).catch(() => null);
    if (resumePath) redirect(resumePath);
    if (!hasAdminWorkspace) redirect("/mydashboard/buyer");
  }

  /* ── one seller company → its dashboard ────── */
  // Sellers open their seller dashboard; the buyer side stays one tap away.
  if (!hasAdminWorkspace && routableCompanies.length === 1) {
    const [company] = routableCompanies;
    redirect(`${trackConfig[company.businessTrack].href}?companyId=${company.id}`);
  }

  /* ── no routable companies ─────────────────── */
  if (routableCompanies.length === 0 && companies.length > 0 && !hasAdminWorkspace) {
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
            Your Workspaces
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#64748b] dark:text-slate-400">
            Select the dashboard you want to open and manage.
          </p>
        </div>

        {/* Company Grid */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {hasBuyerWorkspace && (
            <Link
              href="/mydashboard/buyer"
              className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-emerald-50/50 p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-100/50 dark:border-white/10 dark:from-[#101827] dark:to-[#0d1523]"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-emerald-500/5 to-teal-500/5 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100" />
              <div className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 opacity-0 transition-all duration-300 group-hover:opacity-100 dark:bg-white/5">
                <ArrowRight className="h-4 w-4 text-slate-400 transition-transform duration-300 group-hover:translate-x-0.5 dark:text-slate-500" />
              </div>
              <div className="relative">
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 transition-transform duration-300 group-hover:scale-110 dark:bg-emerald-500/15 dark:text-emerald-400">
                  <ShoppingCart className="h-5 w-5" />
                </div>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-600 dark:text-emerald-400">
                  Buyer
                </p>
                <p className="mt-1 text-lg font-bold text-[#0f172a] dark:text-white">
                  Buyer Dashboard
                </p>
                <p className="mt-1 text-xs text-[#64748b] dark:text-slate-400">
                  Manage requests, saved products, suppliers, and purchases.
                </p>
                <div className="mt-5 flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  Open Dashboard
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          )}

          {/* The "My Classified Ads" card is hidden for now; /mydashboard/my-ads still works. */}
          {hasAdminWorkspace && (
            <Link
              href="/dashboard"
              className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-violet-50/50 p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-lg hover:shadow-violet-100/50 dark:border-white/10 dark:from-[#101827] dark:to-[#0d1523]"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-violet-500/5 to-indigo-500/5 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100" />
              <div className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 opacity-0 transition-all duration-300 group-hover:opacity-100 dark:bg-white/5">
                <ArrowRight className="h-4 w-4 text-slate-400 transition-transform duration-300 group-hover:translate-x-0.5 dark:text-slate-500" />
              </div>
              <div className="relative">
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-600 transition-transform duration-300 group-hover:scale-110 dark:bg-violet-500/15 dark:text-violet-400">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-violet-600 dark:text-violet-400">
                  Administrator
                </p>
                <p className="mt-1 text-lg font-bold text-[#0f172a] dark:text-white">
                  Admin Dashboard
                </p>
                <p className="mt-1 text-xs text-[#64748b] dark:text-slate-400">
                  Manage platform operations, users, verification, and analytics.
                </p>
                <div className="mt-5 flex items-center gap-2 text-xs font-bold text-violet-600 dark:text-violet-400">
                  Open Dashboard
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          )}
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
                      Seller · {config.label}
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
                      Seller · {config.label}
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
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#f0fdf4] via-[#f8fafc] to-[#eff6ff] text-[#1f2937] dark:bg-gradient-to-br dark:from-[#071210] dark:via-[#0b1120] dark:to-[#07101e] dark:text-slate-100">
      {/* Top bar */}
      <header className="relative z-10 border-b border-slate-200/60 bg-white/60 px-5 py-3.5 backdrop-blur-xl dark:border-white/5 dark:bg-[#0b1120]/60">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 transition-opacity hover:opacity-80">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/20">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-sm font-extrabold tracking-tight text-[#0f172a] dark:text-white">
                Trade<span className="text-emerald-600 dark:text-emerald-400">Ethiopia</span>
              </span>
              <span className="block text-[9px] font-bold uppercase tracking-[0.15em] text-[#94a3b8] dark:text-slate-500">
                Account Setup
              </span>
            </div>
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:border-slate-300 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
          >
            Back to Home
          </Link>
        </div>
      </header>

      <div className="relative">{children}</div>
    </main>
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
