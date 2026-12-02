"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  ExternalLink,
  Flag,
  Film,
  Home,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Megaphone,
  Package,
  PhoneCall,
  Plane,
  RefreshCw,
  ShieldCheck,
  Tag,
  Users,
  WalletCards,
  X,
  type LucideIcon,
} from "lucide-react";

import { DashboardProfileMenu } from "@/components/dashboard-profile-menu";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

interface AdminSidebarProps {
  onClose?: () => void;
  className?: string;
}

type BadgeKey = "products" | "packages" | "deskInquiries" | "reports";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Active on this exact path only (otherwise also on its sub-pages). */
  exact?: boolean;
  badge?: BadgeKey;
  children?: Array<{ href: string; label: string }>;
};

/**
 * Admin navigation. Every entry opens a working page; groups follow the
 * team's workflows (marketplace moderation, packages and money, content,
 * people).
 */
const NAV: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Overview",
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true }],
  },
  {
    title: "Marketplace",
    items: [
      { href: "/dashboard/products", label: "Products", icon: Package, badge: "products" },
      { href: "/dashboard/suppliers", label: "Suppliers & Companies", icon: Building2 },
      { href: "/dashboard/company-verifications", label: "Verifications", icon: ShieldCheck },
      { href: "/dashboard/demands", label: "Buyer Demands", icon: Megaphone },
      { href: "/dashboard/leads", label: "Leads", icon: PhoneCall, badge: "deskInquiries" },
      { href: "/dashboard/reports", label: "Listing Reports", icon: Flag, badge: "reports" },
    ],
  },
  {
    title: "Packages & payments",
    items: [
      { href: "/dashboard/package-manager", label: "Package Manager", icon: Package, badge: "packages" },
      { href: "/dashboard/payments", label: "Payments", icon: WalletCards },
      { href: "/dashboard/service-packages", label: "Service Packages", icon: Tag },
      { href: "/dashboard/packages", label: "Package Subscriptions", icon: Tag, exact: true },
      { href: "/dashboard/supplier-access", label: "Supplier Access", icon: KeyRound },
    ],
  },
  {
    title: "Content & programs",
    items: [
      { href: "/dashboard/promotions", label: "Promotions & Ads", icon: Film },
      { href: "/dashboard/aviation", label: "Aviation & Aircraft", icon: Plane },
      { href: "/dashboard/tower-investors", label: "Tower Investors", icon: Landmark },
    ],
  },
  {
    title: "People",
    items: [
      {
        href: "/dashboard/users",
        label: "Users",
        icon: Users,
        children: [{ href: "/dashboard/users/roles", label: "Roles" }],
      },
    ],
  },
];

const isActive = (pathname: string, item: { href: string; exact?: boolean }) =>
  item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

export function AdminSidebar({ onClose, className }: AdminSidebarProps) {
  const pathname = usePathname();
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [refreshTimeRemaining, setRefreshTimeRemaining] = useState<number>(0);
  const [badges, setBadges] = useState<Record<BadgeKey, number>>({ products: 0, packages: 0, deskInquiries: 0, reports: 0 });
  const known = useRef<Record<BadgeKey, number> | null>(null);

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
        if (!res.ok || cancelled) return;
        const data = await res.json();
        // Pending-only: the badges must never reflect approved/rejected totals.
        const next = {
          products: data.pending?.total ?? 0,
          packages: data.packages ?? 0,
          deskInquiries: data.deskInquiries ?? 0,
          reports: data.reports ?? 0,
        };
        const prev = known.current;
        if (prev && next.products > prev.products) {
          toast({
            title: "New product awaiting approval",
            description: `${next.products} product listing${next.products === 1 ? "" : "s"} now pending review.`,
          });
        }
        if (prev && next.packages > prev.packages) {
          toast({ title: "New package awaiting approval", description: `${next.packages} package requests now pending review.` });
        }
        if (prev && next.deskInquiries > prev.deskInquiries) {
          toast({ title: "New trade desk inquiry", description: `${next.deskInquiries} inquir${next.deskInquiries === 1 ? "y has" : "ies have"} no supplier and need a reply.` });
        }
        if (prev && next.reports > prev.reports) {
          toast({ title: "New listing report", description: `${next.reports} open report${next.reports === 1 ? "" : "s"} to review.` });
        }
        known.current = next;
        setBadges(next);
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
    <aside className={cn("flex h-full w-full flex-col bg-[#f8faf9] px-4 py-4 dark:bg-[#0f172a]", className)}>
      {/* ── Header ── */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-200/80 pb-4 dark:border-slate-800">
        <Link href="/dashboard" onClick={onClose} className="flex items-center gap-2.5 transition-opacity hover:opacity-85">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0b4627] text-xs font-black text-white shadow-xs">
            TE
          </div>
          <div>
            <p className="text-base font-black leading-none tracking-tight text-slate-900 dark:text-white">TradeEthiopia</p>
            <p className="mt-0.5 text-[10.5px] font-semibold text-[#0b4627] dark:text-emerald-400">Admin Portal</p>
          </div>
        </Link>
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

      {/* ── Scrollable navigation ── */}
      <nav aria-label="Admin" className="flex-1 select-none space-y-5 overflow-y-auto py-4 pr-0.5">
        {NAV.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {group.title}
            </p>
            {group.items.map((item) => {
              const active = isActive(pathname, item);
              const count = item.badge ? badges[item.badge] : 0;
              return (
                <div key={item.href} className="space-y-1">
                  <SideItem
                    href={item.href}
                    icon={<item.icon className="h-4 w-4" />}
                    label={item.label}
                    active={item.children ? pathname === item.href : active}
                    onClick={onClose}
                    trailing={
                      count > 0 ? (
                        <span
                          title={`${count} awaiting approval`}
                          aria-label={`${count} awaiting approval`}
                          className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white shadow-2xs"
                        >
                          {count > 99 ? "99+" : count}
                        </span>
                      ) : undefined
                    }
                  />
                  {item.children && active && (
                    <div className="ml-5 space-y-1 border-l-2 border-[#0b4627]/40 pl-3">
                      {item.children.map((child) => (
                        <SideItem
                          key={child.href}
                          href={child.href}
                          label={child.label}
                          active={pathname === child.href}
                          compact
                          onClick={onClose}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}

        {/* ── AliExpress connection (powers the Global Market catalog) ── */}
        <div className="space-y-1.5">
          <p className="px-3 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            AliExpress connection
          </p>
          <div className="space-y-1.5 px-1">
            <Link
              href="/api/ae/authorize"
              target="_blank"
              rel="noreferrer"
              className="group flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-[#0b4627]/40 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800/80"
            >
              <span className="flex min-w-0 items-center gap-2">
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#0b4627] dark:text-emerald-400" />
                <span className="truncate text-[11.5px]">Authorize</span>
              </span>
              <TokenBadge hours={timeRemaining} />
            </Link>
            <Link
              href="/api/ae/refresh-access-token?from=dashboard"
              className="group flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-emerald-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800/80"
            >
              <span className="flex min-w-0 items-center gap-2">
                <RefreshCw className="h-3.5 w-3.5 shrink-0 text-emerald-600 transition-transform duration-500 group-hover:rotate-180" />
                <span className="truncate text-[11.5px]">Refresh token</span>
              </span>
              <TokenBadge hours={refreshTimeRemaining} />
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Account ── */}
      <div className="shrink-0 space-y-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
        <DashboardProfileMenu />
        <Link
          href="/"
          onClick={onClose}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-white/5"
        >
          <Home className="h-3.5 w-3.5 text-slate-500" />
          Back to website
        </Link>
      </div>
    </aside>
  );
}

function TokenBadge({ hours }: { hours: number }) {
  return hours > 0 ? (
    <span className="shrink-0 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400">
      {hours.toFixed(1)}h left
    </span>
  ) : (
    <span className="shrink-0 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
      Expired
    </span>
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
  href: string;
  compact?: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex w-full items-center justify-between rounded-xl transition-all duration-150",
        compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2.5 text-sm",
        active
          ? "bg-[#0b4627] font-semibold text-white shadow-xs"
          : "font-medium text-slate-700 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white",
      )}
    >
      <span className="flex items-center gap-2.5 truncate">
        {icon ? <span className={cn(active ? "text-white" : "text-slate-500 dark:text-slate-400")}>{icon}</span> : null}
        <span className="truncate">{label}</span>
      </span>
      {trailing}
    </Link>
  );
}
