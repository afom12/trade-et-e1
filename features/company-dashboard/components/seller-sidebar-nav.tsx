"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  FileText,
  Inbox,
  LayoutDashboard,
  Package,
  PenLine,
  ShieldCheck,
  ShoppingCart,
  Tag,
  type LucideIcon,
} from "lucide-react";

type NavItem = {
  href: string;
  icon: LucideIcon;
  label: string;
  /** Anchor id for the guided tour to spotlight this item. */
  tour?: string;
};

const PIPELINE_ITEMS: NavItem[] = [
  { href: "/mydashboard/seller", icon: LayoutDashboard, label: "Overview" },
];

const TRADE_ITEMS: NavItem[] = [
  { href: "/mydashboard/seller/post-product", icon: PenLine, label: "Post Product", tour: "seller-post-product" },
  { href: "/mydashboard/seller/listings", icon: Package, label: "My Listings", tour: "seller-listings" },
  { href: "/mydashboard/seller/leads-inbox", icon: Inbox, label: "Leads Inbox", tour: "seller-leads-inbox" },
  { href: "/mydashboard/seller/my-requests", icon: ShoppingCart, label: "My Requests" },
  { href: "/mydashboard/seller/packages", icon: Tag, label: "Packages", tour: "seller-packages" },
];

const COMPANY_ITEMS: NavItem[] = [
  { href: "/mydashboard/seller/company-profile", icon: Building2, label: "Company Profile", tour: "seller-company-profile" },
  { href: "/mydashboard/seller/documents", icon: FileText, label: "Verification Documents", tour: "seller-documents" },
  { href: "/mydashboard/seller/verification-status", icon: ShieldCheck, label: "Verification Status", tour: "seller-verification" },
];

/**
 * Sidebar nav for the seller dashboard. A client component specifically so
 * `usePathname()` drives the active-link highlight — the server layout that
 * wraps this only re-renders on a full navigation/refresh (e.g. switching
 * companies, which explicitly calls router.refresh()), not on every sibling
 * page click, so a server-computed "active" prop goes stale after the first
 * click. usePathname() updates immediately on every client-side navigation.
 */
export function SellerSidebarNav({ companyQuery }: { companyQuery: string }) {
  const pathname = usePathname();

  return (
    <>
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">Pipeline</p>
      <div className="space-y-1">
        {PIPELINE_ITEMS.map((item) => (
          <SideLink key={item.href} item={item} active={pathname === item.href} companyQuery={companyQuery} />
        ))}
      </div>

      <p className="mb-3 mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">Trade (B2B)</p>
      <div className="space-y-1">
        {TRADE_ITEMS.map((item) => (
          <SideLink key={item.href} item={item} active={pathname === item.href} companyQuery={companyQuery} />
        ))}
      </div>

      <p className="mb-3 mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">Company</p>
      <div className="space-y-1">
        {COMPANY_ITEMS.map((item) => (
          <SideLink key={item.href} item={item} active={pathname === item.href} companyQuery={companyQuery} />
        ))}
      </div>
    </>
  );
}

function SideLink({ item, active, companyQuery }: { item: NavItem; active: boolean; companyQuery: string }) {
  const Icon = item.icon;
  return (
    <Link
      href={`${item.href}${companyQuery}`}
      data-tour={item.tour}
      className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
        active
          ? "bg-[#4f46e5]/10 text-[#4f46e5] dark:bg-indigo-500/15 dark:text-indigo-300"
          : "text-[#4b5563] hover:bg-[#f3f4f6] dark:text-slate-300 dark:hover:bg-white/10"
      }`}
    >
      <Icon className="h-4 w-4" />
      {item.label}
    </Link>
  );
}
