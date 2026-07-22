"use client";

import { ReactNode, useState, useEffect } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ChevronDown,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Users,
  Tag,
} from "lucide-react";

import { DashboardProfileMenu } from "@/components/dashboard-profile-menu";

export function AdminSidebar() {
  const pathname = usePathname();
  const usersMenuOpen = pathname.startsWith("/dashboard/users");
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [refreshTimeRemaining, setRefreshTimeRemaining] = useState<number>(0);

  useEffect(() => {
    async function getStatus() {
      try {
        const res = await fetch("/api/ae/token-status");
        if (res.ok) {
          const data = await res.json();
          setTimeRemaining(data.timeRemaining || 0);
          setRefreshTimeRemaining(data.refreshTimeRemaining || 0);
        }
      } catch (e) {
        console.error("Failed to fetch token status", e);
      }
    }
    getStatus();
  }, []);

  const callbackUrl = typeof window !== "undefined" 
    ? `${window.location.origin}/api/ae/callback` 
    : "https://tradethiopia.com/api/ae/callback";

  return (
    <aside className="flex h-full flex-col border-b border-slate-300/70 bg-[#f8f8fa] p-5 md:border-b-0 md:border-r dark:border-white/10 dark:bg-[#111827]">
      <Link href="/" className="mb-8 flex items-center gap-2 hover:opacity-80 transition-opacity">
        <div className="rounded-lg bg-violet-600 px-2 py-1 text-xs font-bold text-white">TE</div>
        <p className="text-2xl font-bold tracking-tight text-violet-700 dark:text-violet-300">Home</p>
      </Link>

      <nav className="space-y-1">
        <SideItem href="/dashboard" icon={<LayoutDashboard className="h-4 w-4" />} label="Dashboard" active={pathname === "/dashboard"} />
        <SideItem
          href="/dashboard/users"
          icon={<Users className="h-4 w-4" />}
          label="Users"
          trailing={<ChevronDown className={`h-4 w-4 transition-transform ${usersMenuOpen ? "rotate-180" : ""}`} />}
          active={pathname === "/dashboard/users" || pathname.startsWith("/dashboard/users/")}
        />
        {usersMenuOpen ? (
          <div className="ml-5 border-l border-slate-300/70 pl-3 dark:border-white/10">
            <SideItem href="/dashboard/users/roles" label="Roles" active={pathname === "/dashboard/users/roles"} compact />
          </div>
        ) : null}
        <SideItem
          href="/dashboard/company-verifications"
          icon={<ShieldCheck className="h-4 w-4" />}
          label="Company Verification"
          active={pathname === "/dashboard/company-verifications"}
        />
        <SideItem
          href="/dashboard?tab=products"
          icon={<Package className="h-4 w-4" />}
          label="Products"
          active={pathname === "/dashboard" && typeof window !== "undefined" && window.location.search.includes("tab=products")}
        />
        <SideItem
          href="/dashboard?tab=flash-sales"
          icon={<Tag className="h-4 w-4" />}
          label="Flash Sales"
          active={pathname === "/dashboard" && typeof window !== "undefined" && window.location.search.includes("tab=flash-sales")}
        />
        <SideItem
          href="/dashboard?tab=customers"
          icon={<Users className="h-4 w-4" />}
          label="Customers"
          active={pathname === "/dashboard" && typeof window !== "undefined" && window.location.search.includes("tab=customers")}
        />
        <SideItem
          href="/dashboard?tab=orders"
          icon={<ShoppingCart className="h-4 w-4" />}
          label="Order List"
          active={pathname === "/dashboard" && typeof window !== "undefined" && window.location.search.includes("tab=orders")}
        />
        <SideItem
          href="/dashboard?tab=reports"
          icon={<BarChart3 className="h-4 w-4" />}
          label="Report"
          active={pathname === "/dashboard" && typeof window !== "undefined" && window.location.search.includes("tab=reports")}
        />
        <SideItem
          href="/dashboard?tab=settings"
          icon={<Settings className="h-4 w-4" />}
          label="Settings"
          active={pathname === "/dashboard" && typeof window !== "undefined" && window.location.search.includes("tab=settings")}
        />

        <div className="pt-4 border-t border-slate-300/70 dark:border-white/10 mt-4 space-y-1">
          <li className="list-none">
            <a
              href={`https://api-sg.aliexpress.com/oauth/authorize?response_type=code&force_auth=true&redirect_uri=${encodeURIComponent(callbackUrl)}&client_id=${process.env.NEXT_PUBLIC_ALIEXPRESS_APP_KEY || '503202'}`}
              className="flex items-center p-2 text-base font-normal text-gray-900 rounded-lg transition duration-75 hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-white group"
            >
              <svg
                aria-hidden="true"
                className="flex-shrink-0 w-6 h-6 text-gray-400 transition duration-75 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white"
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z"></path>
              </svg>
              <span className="ml-3">
                AE Authorize{' '}
                <span className="text-red-500">
                  {timeRemaining.toFixed(2)} hrs
                </span>
              </span>
            </a>
          </li>
          <li className="list-none">
            <a
              href="/api/ae/refresh-access-token?from=dashboard"
              className="flex items-center p-2 text-base font-normal text-gray-900 rounded-lg transition duration-75 hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-white group"
            >
              <svg
                aria-hidden="true"
                className="flex-shrink-0 w-6 h-6 text-gray-400 transition duration-75 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white"
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-2 0c0 .993-.241 1.929-.668 2.754l-1.524-1.525a3.997 3.997 0 00.078-2.183l1.562-1.562C15.802 8.249 16 9.1 16 10zm-5.165 3.913l1.58 1.58A5.98 5.98 0 0110 16a5.976 5.976 0 01-2.516-.552l1.562-1.562a4.006 4.006 0 001.789.027zm-4.677-2.796a4.002 4.002 0 01-.041-2.08l-.08.08-1.53-1.533A5.98 5.98 0 004 10c0 .954.223 1.856.619 2.657l1.54-1.54zm1.088-6.45A5.974 5.974 0 0110 4c.954 0 1.856.223 2.657.619l-1.54 1.54a4.002 4.002 0 00-2.346.033L7.246 4.668zM12 10a2 2 0 11-4 0 2 2 0 014 0z"
                  clipRule="evenodd"
                ></path>
              </svg>
              <span className="ml-3">
                AE Refresh{' '}
                <span className="text-red-500">
                  {refreshTimeRemaining.toFixed(2)} hrs
                </span>
              </span>
            </a>
          </li>
        </div>
      </nav>

      <div className="mt-auto pt-6">
        <DashboardProfileMenu />
      </div>
    </aside>
  );
}

function SideItem({
  icon,
  label,
  active = false,
  trailing,
  href,
  compact = false,
}: {
  icon?: ReactNode;
  label: string;
  active?: boolean;
  trailing?: ReactNode;
  href?: string;
  compact?: boolean;
}) {
  const className = `flex w-full items-center justify-between rounded-xl ${compact ? "px-2.5 py-2 text-xs" : "px-3 py-2.5 text-sm"} transition-colors ${
    active
      ? "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
      : "text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/10"
  }`;

  const content = (
    <>
      <span className="flex items-center gap-2">
        {icon ? icon : null}
        {label}
      </span>
      {trailing}
    </>
  );

  if (href) {
    return (
      <Link className={className} href={href}>
        {content}
      </Link>
    );
  }

  return <button className={className}>{content}</button>;
}
