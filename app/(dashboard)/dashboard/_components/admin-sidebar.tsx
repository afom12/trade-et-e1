"use client";

import { ReactNode, useState, useEffect, useRef } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Building2,
  ChevronDown,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Users,
  Tag,
  PhoneCall,
  X,
  ExternalLink,
  Globe2,
  RefreshCw,
  Megaphone,
  Headphones,
  Home,
  Film,
} from "lucide-react";

import { DashboardProfileMenu } from "@/components/dashboard-profile-menu";
import { ModeToggle } from "@/components/mode-toggle";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

interface AdminSidebarProps {
  onClose?: () => void;
  className?: string;
}

export function AdminSidebar({ onClose, className }: AdminSidebarProps) {
  const pathname = usePathname();
  const usersMenuOpen = pathname.startsWith("/dashboard/users");
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [refreshTimeRemaining, setRefreshTimeRemaining] = useState<number>(0);
  const [pendingProducts, setPendingProducts] = useState<number>(0);
  const knownPendingCount = useRef<number | null>(null);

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

  useEffect(() => {
    let cancelled = false;
    async function getPendingCounts() {
      try {
        const res = await fetch("/api/admin/pending-counts");
        if (res.ok && !cancelled) {
          const data = await res.json();
          // Pending-only: the badge must never reflect approved/rejected totals.
          const count = data.pending?.total ?? 0;
          if (knownPendingCount.current !== null && count > knownPendingCount.current) {
            toast({
              title: "New product awaiting approval",
              description: `${count} product listing${count === 1 ? "" : "s"} now pending review.`,
            });
          }
          knownPendingCount.current = count;
          setPendingProducts(count);
        }
      } catch (e) {
        console.error("Failed to fetch pending counts", e);
      }
    }
    getPendingCounts();
    const interval = setInterval(getPendingCounts, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <aside
      className={cn(
        "flex h-full w-full flex-col bg-[#f8faf9] px-4 py-4 dark:bg-[#0f172a]",
        className
      )}
    >
      {/* ── Header ── */}
      <div className="flex shrink-0 items-center justify-between pb-4 border-b border-slate-200/80 dark:border-slate-800">
        <Link
          href="/"
          onClick={onClose}
          className="flex items-center gap-2.5 hover:opacity-85 transition-opacity"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0b4627] text-xs font-black text-white shadow-xs shrink-0">
            TE
          </div>
          <div>
            <p className="text-base font-black tracking-tight text-slate-900 dark:text-white leading-none">
              TradeEthiopia
            </p>
            <p className="text-[10.5px] font-semibold text-[#0b4627] dark:text-emerald-400 mt-0.5">
              Admin Portal
            </p>
          </div>
        </Link>
        <div className="flex items-center gap-1.5">
          <ModeToggle />
          {onClose && (
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* ── Scrollable Navigation Body ── */}
      <div className="flex-1 overflow-y-auto py-4 space-y-5 pr-0.5 select-none scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
        {/* Section 1: Overview */}
        <div className="space-y-1">
          <p className="px-3 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Overview
          </p>
          <SideItem
            href="/dashboard"
            icon={<LayoutDashboard className="h-4 w-4" />}
            label="Dashboard"
            active={pathname === "/dashboard"}
            onClick={onClose}
          />
          <SideItem
            href="/dashboard/promotions"
            icon={<Film className="h-4 w-4 text-[#0d7a45] dark:text-emerald-400" />}
            label="Promotions & Ads Manager"
            active={
              pathname === "/dashboard/promotions" ||
              pathname.startsWith("/dashboard/promotions")
            }
            onClick={onClose}
          />
          <SideItem
            href="/marketplace/b2b"
            icon={<Globe2 className="h-4 w-4" />}
            label="International B2B Marketplace"
            active={false}
            onClick={onClose}
          />
          <SideItem
            href="/dashboard/leads"
            icon={<PhoneCall className="h-4 w-4" />}
            label="Leads"
            active={pathname === "/dashboard/leads"}
            onClick={onClose}
          />
          <SideItem
            href="/dashboard?tab=flash-sales"
            icon={<Tag className="h-4 w-4" />}
            label="Flash Sales"
            active={
              pathname === "/dashboard" &&
              typeof window !== "undefined" &&
              window.location.search.includes("tab=flash-sales")
            }
            onClick={onClose}
          />
        </div>

        {/* Section 2: Management */}
        <div className="space-y-1">
          <p className="px-3 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Management
          </p>
          <SideItem
            href="/dashboard/users"
            icon={<Users className="h-4 w-4" />}
            label="Users"
            trailing={
              <ChevronDown
                className={`h-4 w-4 transition-transform ${usersMenuOpen ? "rotate-180" : ""
                  }`}
              />
            }
            active={
              pathname === "/dashboard/users" ||
              pathname.startsWith("/dashboard/users/")
            }
            onClick={onClose}
          />
          {usersMenuOpen ? (
            <div className="ml-5 border-l-2 border-[#0b4627]/40 pl-3 space-y-1">
              <SideItem
                href="/dashboard/users/roles"
                label="Roles"
                active={pathname === "/dashboard/users/roles"}
                compact
                onClick={onClose}
              />
            </div>
          ) : null}
          <SideItem
            href="/dashboard/company-verifications"
            icon={<ShieldCheck className="h-4 w-4" />}
            label="Verifications"
            active={pathname === "/dashboard/company-verifications"}
            onClick={onClose}
          />
          <SideItem
            href="/dashboard/products"
            icon={<Package className="h-4 w-4" />}
            label="Products"
            trailing={
              pendingProducts > 0 ? (
                <span
                  title={`${pendingProducts} product${pendingProducts === 1 ? "" : "s"} awaiting approval`}
                  aria-label={`${pendingProducts} product${pendingProducts === 1 ? "" : "s"} awaiting approval`}
                  className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white shadow-2xs"
                >
                  {pendingProducts > 99 ? "99+" : pendingProducts}
                </span>
              ) : undefined
            }
            active={
              pathname === "/dashboard/products" ||
              pathname.startsWith("/dashboard/products")
            }
            onClick={onClose}
          />
          <SideItem
            href="/dashboard/service-packages"
            icon={<Tag className="h-4 w-4" />}
            label="Packages"
            active={pathname === "/dashboard/service-packages"}
            onClick={onClose}
          />
          <SideItem
            href="/dashboard/packages"
            icon={<Tag className="h-4 w-4" />}
            label="Subscriptions"
            active={pathname === "/dashboard/packages"}
            onClick={onClose}
          />
          <SideItem
            href="/dashboard/suppliers"
            icon={<Building2 className="h-4 w-4" />}
            label="Suppliers & Companies"
            active={
              pathname === "/dashboard/suppliers" ||
              pathname.startsWith("/dashboard/suppliers/")
            }
            onClick={onClose}
          />
          <SideItem
            href="/dashboard/supplier-access"
            icon={<ShieldCheck className="h-4 w-4" />}
            label="Supplier Access"
            active={pathname === "/dashboard/supplier-access"}
            onClick={onClose}
          />
          <SideItem
            href="/dashboard/demands"
            icon={<Megaphone className="h-4 w-4" />}
            label="Buyer Demands"
            active={pathname === "/dashboard/demands"}
            onClick={onClose}
          />
          <SideItem
            href="/dashboard?tab=customers"
            icon={<Users className="h-4 w-4" />}
            label="Customers"
            active={
              pathname === "/dashboard" &&
              typeof window !== "undefined" &&
              window.location.search.includes("tab=customers")
            }
            onClick={onClose}
          />
          <SideItem
            href="/dashboard?tab=orders"
            icon={<ShoppingCart className="h-4 w-4" />}
            label="Orders"
            active={
              pathname === "/dashboard" &&
              typeof window !== "undefined" &&
              window.location.search.includes("tab=orders")
            }
            onClick={onClose}
          />
          <SideItem
            href="/dashboard?tab=reports"
            icon={<BarChart3 className="h-4 w-4" />}
            label="Analytics"
            active={
              pathname === "/dashboard" &&
              typeof window !== "undefined" &&
              window.location.search.includes("tab=reports")
            }
            onClick={onClose}
          />
        </div>

        {/* Section 3: Integrations & System */}
        <div className="space-y-2">
          <p className="px-3 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Integrations & System
          </p>

          <SideItem
            href="/dashboard?tab=settings"
            icon={<Settings className="h-4 w-4" />}
            label="Settings"
            active={
              pathname === "/dashboard" &&
              typeof window !== "undefined" &&
              window.location.search.includes("tab=settings")
            }
            onClick={onClose}
          />

          {/* AliExpress Token Status Cards */}
          <div className="space-y-1.5 pt-1 px-1">
            <Link
              href="/api/ae/authorize"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 bg-white text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-[#0b4627]/40 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800/80 transition-all group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <ExternalLink className="h-3.5 w-3.5 text-[#0b4627] dark:text-emerald-400 shrink-0" />
                <span className="truncate text-[11.5px]">AE Authorize</span>
              </div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md dark:bg-emerald-500/20 dark:text-emerald-400 shrink-0">
                {timeRemaining > 0 ? `${timeRemaining.toFixed(1)}h` : "Expired"}
              </span>
            </Link>

            <Link
              href="/api/ae/refresh-access-token?from=dashboard"
              className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 bg-white text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800/80 transition-all group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <RefreshCw className="h-3.5 w-3.5 text-emerald-600 shrink-0 group-hover:rotate-180 transition-transform duration-500" />
                <span className="truncate text-[11.5px]">AE Refresh</span>
              </div>
              <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md dark:bg-amber-500/20 dark:text-amber-400 shrink-0">
                {refreshTimeRemaining > 0
                  ? `${refreshTimeRemaining.toFixed(1)}h`
                  : "Expired"}
              </span>
            </Link>
          </div>
        </div>

        {/* Need Help Banner Card */}
        <div className="relative overflow-hidden rounded-2xl bg-[#0b4627] p-4 text-white shadow-sm mt-3">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <p className="text-sm font-bold leading-tight">Need help?</p>
              <p className="text-[11px] text-emerald-100/90 leading-tight">We&apos;re here to assist you</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white shrink-0">
              <Headphones className="h-5 w-5 text-emerald-200" />
            </div>
          </div>
          <a
            href="mailto:support@tradeethiopia.com"
            className="mt-3 block rounded-xl bg-white px-3 py-1.5 text-center text-xs font-bold text-[#0b4627] shadow-2xs hover:bg-emerald-50 transition-colors"
          >
            Contact Support
          </a>
        </div>
      </div>

      {/* ── Fixed Pinned Profile Menu Footer ── */}
      <div className="shrink-0 pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
        <DashboardProfileMenu />
        <Link
          href="/"
          onClick={onClose}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:bg-slate-100 hover:border-slate-300 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-white/5"
        >
          <Home className="h-3.5 w-3.5 text-slate-500" />
          Back to Home
        </Link>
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
  onClick,
}: {
  icon?: ReactNode;
  label: string;
  active?: boolean;
  trailing?: ReactNode;
  href?: string;
  compact?: boolean;
  onClick?: () => void;
}) {
  const className = `flex w-full items-center justify-between rounded-xl ${compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2.5 text-sm"
    } transition-all duration-150 ${active
      ? "bg-[#0b4627] text-white font-semibold shadow-xs dark:bg-[#0b4627] dark:text-white"
      : "text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-200/60 hover:text-slate-900 dark:hover:bg-slate-800/80 dark:hover:text-white"
    }`;

  const content = (
    <>
      <span className="flex items-center gap-2.5 truncate">
        {icon ? <span className={cn(active ? "text-white" : "text-slate-500 dark:text-slate-400")}>{icon}</span> : null}
        <span className="truncate">{label}</span>
      </span>
      {trailing}
    </>
  );

  if (href) {
    return (
      <Link className={className} href={href} onClick={onClick}>
        {content}
      </Link>
    );
  }

  return (
    <button className={className} onClick={onClick}>
      {content}
    </button>
  );
}
