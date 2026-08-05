"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Building2, Check, ChevronsUpDown, Globe2, Store } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type CompanyItem = {
  id: string;
  displayName: string;
  legalName: string;
  businessTrack: string;
  verificationStatus: string;
};

type CompanySwitcherProps = {
  companies: CompanyItem[];
  activeCompanyId: string;
  /** Base path for this dashboard, e.g. "/mydashboard/seller" */
  basePath: string;
};

export function CompanySwitcher({
  companies,
  activeCompanyId,
  basePath,
}: CompanySwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const activeCompany = companies.find((c) => c.id === activeCompanyId);

  function handleSwitch(companyId: string) {
    if (companyId === activeCompanyId) return;

    // Determine the current sub-path relative to the base
    // e.g. if basePath="/mydashboard/seller" and pathname="/mydashboard/seller/company-profile"
    // then subPath="/company-profile"
    const subPath = pathname.startsWith(basePath)
      ? pathname.slice(basePath.length)
      : "";

    // Rebuild the URL with the new companyId
    const params = new URLSearchParams(searchParams.toString());
    params.set("companyId", companyId);

    router.push(`${basePath}${subPath}?${params.toString()}`);
    router.refresh();
  }

  if (companies.length <= 1) {
    // Only one company — show a static badge, no dropdown
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-[#e5e7eb] bg-white px-3 py-2.5 dark:border-white/10 dark:bg-white/5">
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300">
          <TrackIcon track={activeCompany?.businessTrack} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {activeCompany?.displayName ?? "Company"}
          </p>
          <p className="truncate text-[10px] text-[#6b7280] dark:text-slate-400">
            {activeCompany?.legalName}
          </p>
        </div>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="group flex w-full items-center gap-2.5 rounded-xl border border-[#e5e7eb] bg-white px-3 py-2.5 text-left transition-all hover:border-[#2563eb]/40 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 dark:border-white/10 dark:bg-white/5 dark:hover:border-blue-400/30 dark:focus:ring-blue-500/20">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300">
            <TrackIcon track={activeCompany?.businessTrack} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {activeCompany?.displayName ?? "Select Company"}
            </p>
            <p className="truncate text-[10px] text-[#6b7280] dark:text-slate-400">
              {activeCompany?.legalName}
            </p>
          </div>
          <ChevronsUpDown className="h-4 w-4 flex-shrink-0 text-[#9ca3af] transition-transform group-data-[state=open]:rotate-180 dark:text-slate-500" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        side="bottom"
        sideOffset={6}
        className="w-[var(--radix-dropdown-menu-trigger-width)] min-w-[220px] rounded-xl border-[#e5e7eb] bg-white/95 p-1.5 shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-[#111927]/95"
      >
        <DropdownMenuLabel className="px-2 pb-1.5 pt-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#9ca3af] dark:text-slate-500">
            Switch Company
          </p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-[#f1f3f5] dark:bg-white/5" />

        {companies.map((company) => {
          const isActive = company.id === activeCompanyId;
          return (
            <DropdownMenuItem
              key={company.id}
              onSelect={() => handleSwitch(company.id)}
              className={`my-0.5 flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2.5 transition-all ${
                isActive
                  ? "bg-[#eff6ff] text-[#1d4ed8] dark:bg-blue-500/10 dark:text-blue-300"
                  : "text-[#374151] hover:bg-[#f9fafb] dark:text-slate-200 dark:hover:bg-white/5"
              }`}
            >
              <div
                className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${
                  isActive
                    ? "bg-[#2563eb] text-white dark:bg-blue-600"
                    : "bg-[#f3f4f6] text-[#6b7280] dark:bg-white/10 dark:text-slate-400"
                }`}
              >
                <TrackIcon track={company.businessTrack} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {company.displayName}
                </p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span className="truncate text-[10px] opacity-70">
                    {company.legalName}
                  </span>
                  <VerificationDot status={company.verificationStatus} />
                </div>
              </div>
              {isActive && (
                <Check className="h-4 w-4 flex-shrink-0 text-[#2563eb] dark:text-blue-400" />
              )}
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator className="bg-[#f1f3f5] dark:bg-white/5" />
        <DropdownMenuItem
          onSelect={() => {
            router.push("/mydashboard");
          }}
          className="my-0.5 flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[#6b7280] hover:bg-[#f9fafb] dark:text-slate-400 dark:hover:bg-white/5"
        >
          <Building2 className="h-3.5 w-3.5" />
          <span className="text-xs font-medium">View All Companies</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ── sub helpers ─────────────────────────────── */

function TrackIcon({ track }: { track?: string }) {
  if (track === "local_ecommerce") return <Store className="h-4 w-4" />;
  if (track === "international_b2b") return <Globe2 className="h-4 w-4" />;
  return <Building2 className="h-4 w-4" />;
}

function VerificationDot({ status }: { status: string }) {
  let color = "bg-slate-300 dark:bg-slate-600";
  let title = "Not submitted";

  if (status === "APPROVED") {
    color = "bg-emerald-500";
    title = "Verified";
  } else if (status === "IN_REVIEW") {
    color = "bg-sky-500";
    title = "In review";
  } else if (status === "REJECTED") {
    color = "bg-rose-500";
    title = "Rejected";
  } else if (status === "ESCALATED") {
    color = "bg-amber-500";
    title = "Escalated";
  }

  return (
    <span className={`inline-block h-1.5 w-1.5 flex-shrink-0 rounded-full ${color}`} title={title} />
  );
}
