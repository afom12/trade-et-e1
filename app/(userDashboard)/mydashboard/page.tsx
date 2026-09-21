import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Globe2,
  Layers,
  Lock,
  ShoppingCart,
  ShieldCheck,
  Star,
  Store,
  Tag,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import type { ReactNode } from "react";

import { auth } from "@/lib/auth";
import {
  resolveSingleDashboardDestination,
  shouldShowRoleSelector,
} from "@/lib/dashboard-destination";
import prisma from "@/lib/prisma";
import { isAdminUser } from "@/lib/require-admin";
import RoleSelector from "@/features/onboarding/components/role-selector";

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

  // Role and company access are independent; resolve them together so the
  // post-login server redirect does not wait on two sequential database trips.
  const [userRoles, memberships] = await Promise.all([
    prisma.userRole.findMany({
      where: {
        userId: session.user.id,
      },
      include: {
        role: {
          select: {
            code: true,
          },
        },
      },
    }),
    prisma.companyMember.findMany({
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
    }),
  ]);

  const roles = userRoles.map((ur) => ur.role.code);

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
  const hasBuyerWorkspace = roles.includes("BUYER");
  const hasAdminWorkspace = isAdminUser(
    session.user as { id: string; role?: string | null },
  );
  const hasCompanyWorkspace = routableCompanies.length > 0;
  const hasAnyWorkspace =
    hasBuyerWorkspace || hasCompanyWorkspace || hasAdminWorkspace;
  const singleWorkspaceDestination = resolveSingleDashboardDestination({
    hasBuyerWorkspace,
    hasAdminWorkspace,
    companyDestinations: routableCompanies.flatMap((company) => {
      const href = trackConfig[company.businessTrack].href;
      return href ? [`${href}?companyId=${company.id}`] : [];
    }),
  });

  /* ── no roles assigned yet ────────────────── */
  if (
    shouldShowRoleSelector({
      assignedRoleCount: roles.length,
      companyCount: companies.length,
      hasAdminWorkspace,
    })
  ) {
    // No PageShell here on purpose: this is a full-screen decision step
    // (buyer vs. company), not a page with its own nav chrome.
    return <RoleSelector />;
  }

  /* ── buyer role redirection ────────────────── */
  if (singleWorkspaceDestination) {
    redirect(singleWorkspaceDestination);
  }

  /* ── single company auto-redirection ───────── */
  /* ── supplier role / no companies ──────────── */
  if (companies.length === 0 && !hasAnyWorkspace) {
    return (
      <div className="relative flex min-h-[calc(100vh-60px)] w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#f2fbf7] via-[#f8fafc] to-[#e6f7f0] px-4 py-8 dark:from-[#06140e] dark:via-[#09111e] dark:to-[#051712] sm:px-6 lg:px-8">
        
        {/* ── Background Vector Art & Pattern Overlays ── */}
        
        {/* Top-Right Dot Grid */}
        <div 
          className="pointer-events-none absolute right-4 top-4 h-48 w-48 opacity-25 dark:opacity-10 sm:right-12 sm:top-8 sm:h-64 sm:w-64"
          style={{
            backgroundImage: `radial-gradient(#94a3b8 1.5px, transparent 1.5px)`,
            backgroundSize: "16px 16px",
          }}
        />

        {/* Top-Left Soft Emerald Gradient Blob */}
        <div className="pointer-events-none absolute -left-20 -top-20 h-96 w-96 rounded-full bg-gradient-to-br from-[#a7f3d0]/40 to-[#6ee7b7]/20 blur-3xl dark:from-[#064e3b]/30 dark:to-[#047857]/20" />

        {/* Bottom-Right Soft Cyan/Green Gradient Blob */}
        <div className="pointer-events-none absolute -bottom-20 -right-20 h-96 w-96 rounded-full bg-gradient-to-tl from-[#6ee7b7]/30 to-[#34d399]/20 blur-3xl dark:from-[#064e3b]/30 dark:to-[#022c22]/20" />

        {/* Bottom-Left Organic Leaf Vector Overlay */}
        <div className="pointer-events-none absolute bottom-0 left-0 h-64 w-64 opacity-20 dark:opacity-10 sm:h-96 sm:w-96">
          <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
            <path d="M-50 450 C 50 300, 100 150, -50 50 C 150 100, 300 250, -50 450 Z" fill="url(#leaf-grad-track1)" />
            <path d="M-100 400 C 10 250, 150 200, 50 50 C 200 150, 250 300, -100 400 Z" fill="url(#leaf-grad-track2)" />
            <defs>
              <linearGradient id="leaf-grad-track1" x1="0" y1="0" x2="300" y2="450" gradientUnits="userSpaceOnUse">
                <stop stopColor="#10b981" stopOpacity="0.8" />
                <stop offset="1" stopColor="#059669" stopOpacity="0.2" />
              </linearGradient>
              <linearGradient id="leaf-grad-track2" x1="0" y1="0" x2="250" y2="400" gradientUnits="userSpaceOnUse">
                <stop stopColor="#34d399" stopOpacity="0.6" />
                <stop offset="1" stopColor="#10b981" stopOpacity="0.1" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* ── Main Container ── */}
        <div className="relative z-10 w-full max-w-5xl">
          
          {/* ── Header Section ── */}
          <div className="mb-6 text-center sm:mb-8">
            
            {/* Top Icon */}
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e6f4ea] text-[#059669] shadow-sm dark:bg-emerald-950/60 dark:text-emerald-400">
              <Store className="h-7 w-7" />
            </div>

            {/* Sub-badge */}
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#059669] dark:text-emerald-400">
              Supplier Onboarding
            </p>

            {/* Heading */}
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0c1a30] dark:text-white sm:text-4xl lg:text-5xl">
              Choose Your Business Track
            </h1>

            {/* Subtitle */}
            <p className="mx-auto mt-2 max-w-md text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
              Set up your TradeEthiopia seller account. Select one of the tracks below to register your company and list products.
            </p>
          </div>

          {/* ── Cards Grid ── */}
          <div className="grid gap-6 md:grid-cols-2">

            {/* ── TRACK 1: LOCAL ECOMMERCE ── */}
            <Link
              href="/onboarding/local-ecommerce"
              className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border-2 border-[#d1fae5] bg-white p-6 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-[#10b981] hover:shadow-emerald-500/15 dark:border-emerald-950 dark:bg-[#0a1813] sm:p-8"
            >
              {/* Background Watermark Illustration (Store + Cart + Boxes) */}
              <div className="pointer-events-none absolute -right-6 top-8 h-64 w-64 opacity-25 transition-opacity duration-300 group-hover:opacity-40">
                <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
                  <circle cx="120" cy="80" r="60" stroke="#10b981" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
                  <rect x="75" y="70" width="70" height="50" rx="4" fill="#a7f3d0" opacity="0.6" stroke="#10b981" strokeWidth="1.5" />
                  <path d="M70 70 L110 40 L150 70 Z" fill="#34d399" opacity="0.8" />
                  <rect x="95" y="90" width="30" height="30" fill="#059669" opacity="0.7" />
                  <circle cx="140" cy="110" r="8" fill="#10b981" />
                </svg>
              </div>

              <div>
                {/* Main Icon */}
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e6f4ea] text-[#059669] dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Store className="h-6 w-6" />
                </div>

                {/* Title & Subtitle */}
                <h2 className="mt-4 text-2xl font-black tracking-tight text-[#0c1a30] transition-colors group-hover:text-[#059669] dark:text-white dark:group-hover:text-emerald-400">
                  Local Ecommerce
                </h2>
                <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
                  Sell retail products, handle local orders, and grow your local consumer base inside Ethiopia.
                </p>

                {/* Checkmark List */}
                <ul className="mt-5 space-y-2.5">
                  <li className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 sm:text-sm">
                    <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#059669] text-white">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                    Sell to retail consumers across Ethiopia
                  </li>
                  <li className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 sm:text-sm">
                    <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#059669] text-white">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                    Local currency & Birr payment rails
                  </li>
                  <li className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 sm:text-sm">
                    <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#059669] text-white">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                    Fast last-mile local delivery support
                  </li>
                </ul>
              </div>

              {/* CTA Button */}
              <div className="mt-8">
                <div className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#059669] to-[#10b981] py-3.5 px-6 text-sm font-extrabold text-white shadow-md shadow-emerald-600/25 transition-all duration-300 group-hover:shadow-lg group-hover:shadow-emerald-600/35 group-hover:brightness-105">
                  <span>Start Local Setup</span>
                  <ArrowRight className="h-4 w-4 stroke-[2.5] transition-transform duration-300 group-hover:translate-x-1" />
                </div>
              </div>
            </Link>

            {/* ── TRACK 2: INTERNATIONAL B2B ── */}
            <Link
              href="/onboarding/international-b2b"
              className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border-2 border-[#ffedd5] bg-white p-6 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-[#f97316] hover:shadow-orange-500/15 dark:border-amber-950 dark:bg-[#1a120b] sm:p-8"
            >
              {/* Background Watermark Illustration (Globe + Flight Path + Containers) */}
              <div className="pointer-events-none absolute -right-6 top-8 h-64 w-64 opacity-25 transition-opacity duration-300 group-hover:opacity-40">
                <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
                  <circle cx="120" cy="80" r="60" stroke="#f97316" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
                  <ellipse cx="120" cy="80" rx="60" ry="24" stroke="#f97316" strokeWidth="1" opacity="0.5" />
                  <path d="M50 100 Q 100 40, 150 70" stroke="#f97316" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.7" />
                  <path d="M145 65 L155 70 L148 78 L146 72 Z" fill="#f97316" />
                  <rect x="100" y="110" width="50" height="20" rx="2" fill="#fed7aa" opacity="0.8" stroke="#f97316" strokeWidth="1" />
                  <rect x="110" y="90" width="45" height="20" rx="2" fill="#fdba74" opacity="0.9" stroke="#f97316" strokeWidth="1" />
                </svg>
              </div>

              <div>
                {/* Main Icon */}
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ffedd5] text-[#f97316] dark:bg-amber-950/60 dark:text-amber-400">
                  <Globe2 className="h-6 w-6" />
                </div>

                {/* Title & Subtitle */}
                <h2 className="mt-4 text-2xl font-black tracking-tight text-[#0c1a30] transition-colors group-hover:text-[#f97316] dark:text-white dark:group-hover:text-amber-400">
                  International B2B
                </h2>
                <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
                  Export products globally, handle large bulk supply contracts, and participate in international procurement.
                </p>

                {/* Checkmark List */}
                <ul className="mt-5 space-y-2.5">
                  <li className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 sm:text-sm">
                    <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#ea580c] text-white">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                    Global B2B wholesale marketplace
                  </li>
                  <li className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 sm:text-sm">
                    <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#ea580c] text-white">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                    Verified international buyers & RFQs
                  </li>
                  <li className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 sm:text-sm">
                    <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#ea580c] text-white">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                    Export documentation & trade support
                  </li>
                </ul>
              </div>

              {/* CTA Button */}
              <div className="mt-8">
                <div className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] py-3.5 px-6 text-sm font-extrabold text-white shadow-md shadow-orange-600/25 transition-all duration-300 group-hover:shadow-lg group-hover:shadow-orange-600/35 group-hover:brightness-105">
                  <span>Start B2B Setup</span>
                  <ArrowRight className="h-4 w-4 stroke-[2.5] transition-transform duration-300 group-hover:translate-x-1" />
                </div>
              </div>
            </Link>

          </div>

          {/* ── Bottom Trust / Stats Bar ── */}
          <div className="mt-8 rounded-2xl border border-slate-200/80 bg-white/70 py-4 px-4 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0c1820]/70 sm:py-5 sm:px-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-2">
              
              {/* Stat 1 */}
              <div className="flex items-center justify-center gap-3 sm:border-r sm:border-slate-200 sm:dark:border-slate-800 sm:pr-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-[#059669] dark:bg-emerald-950 dark:text-emerald-400">
                  <Users className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-black text-[#0c1a30] dark:text-white sm:text-sm">50,000+</p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">registered users</p>
                </div>
              </div>

              {/* Stat 2 */}
              <div className="flex items-center justify-center gap-3 sm:border-r sm:border-slate-200 sm:dark:border-slate-800 sm:pr-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-[#d97706] dark:bg-amber-950 dark:text-amber-400">
                  <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-black text-[#0c1a30] dark:text-white sm:text-sm">Trusted</p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">B2B platform</p>
                </div>
              </div>

              {/* Stat 3 */}
              <div className="flex items-center justify-center gap-3 sm:border-r sm:border-slate-200 sm:dark:border-slate-800 sm:pr-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-[#0d9488] dark:bg-teal-950 dark:text-teal-400">
                  <Lock className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-black text-[#0c1a30] dark:text-white sm:text-sm">Secure</p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">escrow payments</p>
                </div>
              </div>

              {/* Stat 4 */}
              <div className="flex items-center justify-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-green-100 text-[#16a34a] dark:bg-green-950 dark:text-green-400">
                  <Zap className="h-4 w-4 fill-green-500 text-green-500" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-black text-[#0c1a30] dark:text-white sm:text-sm">Free</p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">to get started</p>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    );
  }

  /* ── single routable company → auto‑redirect ─ */
  /* ── no routable companies ─────────────────── */
  if (routableCompanies.length === 0 && !hasBuyerWorkspace && !hasAdminWorkspace) {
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

          {/* Classifieds My Ads Card */}
          <Link
            href="/mydashboard/my-ads"
            className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-amber-50/50 p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-lg hover:shadow-amber-100/50 dark:border-white/10 dark:from-[#101827] dark:to-[#0d1523]"
          >
            <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-amber-500/5 to-orange-500/5 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100" />
            <div className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 opacity-0 transition-all duration-300 group-hover:opacity-100 dark:bg-white/5">
              <ArrowRight className="h-4 w-4 text-slate-400 transition-transform duration-300 group-hover:translate-x-0.5 dark:text-slate-500" />
            </div>
            <div className="relative">
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-600 transition-transform duration-300 group-hover:scale-110 dark:bg-amber-500/15 dark:text-amber-400">
                <Tag className="h-5 w-5" />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-amber-600 dark:text-amber-400">
                Classifieds
              </p>
              <p className="mt-1 text-lg font-bold text-[#0f172a] dark:text-white">
                My Classified Ads
              </p>
              <p className="mt-1 text-xs text-[#64748b] dark:text-slate-400">
                Manage personal marketplace ads, track views, and reply to buyer calls.
              </p>
              <div className="mt-5 flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400">
                Manage Ads
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </div>
            </div>
          </Link>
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
