"use client";

import type { ReactNode } from "react";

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
        <SideItem icon={<Package className="h-4 w-4" />} label="Products" trailing={<ChevronDown className="h-4 w-4" />} />
        <SideItem icon={<Tag className="h-4 w-4" />} label="Flash Sales" />
        <SideItem icon={<Users className="h-4 w-4" />} label="Customers" />
        <SideItem icon={<ShoppingCart className="h-4 w-4" />} label="Order List" />
        <SideItem icon={<BarChart3 className="h-4 w-4" />} label="Report" />
        <SideItem icon={<Settings className="h-4 w-4" />} label="Settings" />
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
