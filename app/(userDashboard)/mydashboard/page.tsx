import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowRight, Building2, Globe2, Store } from "lucide-react";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

type Track = "local_ecommerce" | "international_b2b" | "global";

type ManagedCompany = {
  id: string;
  displayName: string;
  legalName: string;
  businessTrack: Track;
};

const trackConfig: Record<
  Track,
  {
    label: string;
    href: string | null;
  }
> = {
  local_ecommerce: {
    label: "Local Ecommerce",
    href: "/mydashboard/local",
  },
  international_b2b: {
    label: "International B2B",
    href: "/mydashboard/international-b2b",
  },
  global: {
    label: "Global",
    href: null,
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
  }));

  const routableCompanies = companies.filter((company) => trackConfig[company.businessTrack].href !== null);

  if (companies.length === 0) {
    return (
      <main className="min-h-screen bg-[#eceef2] p-4 text-[#1f2937] dark:bg-[#0b0f19] dark:text-slate-100 sm:p-8">
        <div className="mx-auto w-full max-w-3xl rounded-3xl border border-[#e5e7eb] bg-white p-8 shadow-sm dark:border-white/10 dark:bg-[#101827]">
          <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e7f0ff] text-[#1d4ed8] dark:bg-blue-500/20 dark:text-blue-300">
            <Store className="h-7 w-7" />
          </div>

          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">
            Seller Access Required
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[#0f172a] dark:text-white">
            Create a Company to Access Your Dashboard
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#4b5563] dark:text-slate-300">
            You do not have a company profile yet. To continue, go to the home page and use the{" "}
            <span className="font-semibold text-[#0f172a] dark:text-white">Become a Seller</span> menu in the header to start onboarding.
          </p>

          <div className="mt-6 rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-sm font-semibold text-[#0f172a] dark:text-white">Next steps</p>
            <ul className="mt-2 space-y-2 text-sm text-[#4b5563] dark:text-slate-300">
              <li>1. Return to the home page.</li>
              <li>2. Go to Become a Seller.</li>
              <li>3. Choose Local Ecommerce or International B2B and complete onboarding.</li>
            </ul>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f5a95] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0d4e80] dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Return to Home
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (companies.length === 1 && routableCompanies.length === 1) {
    const company = routableCompanies[0];
    const href = trackConfig[company.businessTrack].href;

    redirect(`${href}?companyId=${company.id}`);
  }

  if (routableCompanies.length === 0) {
    return (
      <main className="min-h-screen bg-[#eceef2] p-4 text-[#1f2937] dark:bg-[#0b0f19] dark:text-slate-100 sm:p-8">
        <div className="mx-auto w-full max-w-3xl rounded-3xl border border-[#e5e7eb] bg-white p-8 shadow-sm dark:border-white/10 dark:bg-[#101827]">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">
            Dashboard Availability
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[#0f172a] dark:text-white">No Available Dashboard Track</h1>
          <p className="mt-3 text-sm leading-6 text-[#4b5563] dark:text-slate-300">
            Your current companies are not linked to a dashboard in this module. Return home to continue from the main navigation.
          </p>
          <div className="mt-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f5a95] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0d4e80] dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Return to Home
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#eceef2] p-4 text-[#1f2937] dark:bg-[#0b0f19] dark:text-slate-100 sm:p-8">
      <div className="mx-auto w-full max-w-4xl rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#101827]">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">
            My Companies
          </p>
          <h1 className="mt-2 text-2xl font-bold">Choose Company to Manage</h1>
          <p className="mt-2 text-sm text-[#4b5563] dark:text-slate-300">
            You have multiple companies. Select one to open the correct dashboard.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {companies.map((company) => {
            const config = trackConfig[company.businessTrack];
            const href = config.href ? `${config.href}?companyId=${company.id}` : null;

            if (!href) {
              return (
                <div
                  key={company.id}
                  className="rounded-2xl border border-dashed border-[#d1d5db] bg-[#f9fafb] p-5 dark:border-white/20 dark:bg-white/5"
                >
                  <div className="mb-3 flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-[#0f5a95] dark:text-blue-300" />
                    <p className="text-sm font-semibold">{config.label}</p>
                  </div>
                  <p className="text-base font-bold">{company.displayName}</p>
                  <p className="mt-1 text-sm text-[#6b7280] dark:text-slate-400">{company.legalName}</p>
                  <p className="mt-3 text-xs font-medium text-[#6b7280] dark:text-slate-400">
                    This track is managed outside this dashboard module.
                  </p>
                </div>
              );
            }

            return (
              <Link
                key={company.id}
                href={href}
                className="rounded-2xl border border-[#e5e7eb] bg-[#f9fafb] p-5 transition-colors hover:border-[#2563eb] hover:bg-[#eff6ff] dark:border-white/10 dark:bg-white/5 dark:hover:border-blue-400 dark:hover:bg-blue-500/10"
              >
                <div className="mb-3 flex items-center gap-2">
                  {company.businessTrack === "local_ecommerce" ? (
                    <Store className="h-4 w-4 text-[#0f5a95] dark:text-blue-300" />
                  ) : (
                    <Globe2 className="h-4 w-4 text-[#0f5a95] dark:text-blue-300" />
                  )}
                  <p className="text-sm font-semibold">{config.label}</p>
                </div>
                <p className="text-base font-bold">{company.displayName}</p>
                <p className="mt-1 text-sm text-[#6b7280] dark:text-slate-400">{company.legalName}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}
