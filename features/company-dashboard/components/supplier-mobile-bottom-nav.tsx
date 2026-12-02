"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  FileText,
  Globe2,
  Home,
  Inbox,
  LayoutDashboard,
  Menu,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Tag,
  UserCircle,
  X,
} from "lucide-react";
import { CompanySwitcher } from "@/components/company-switcher";
import { DashboardProfileMenu } from "@/components/dashboard-profile-menu";
import { SHOW_DASHBOARD_GUIDE_EVENT } from "@/lib/dashboard-guide";
import { SELLER_INBOX_SUMMARY_EVENT, type SellerInboxSummary } from "@/lib/seller-inbox-events";

export interface CompanyOption {
  id: string;
  displayName: string;
  legalName: string;
  businessTrack: string;
  verificationStatus: string;
}

interface SupplierMobileBottomNavProps {
  basePath: string; // e.g. "/mydashboard/seller"
  activeCompanyId: string;
  companies: CompanyOption[];
  trackName: string; // e.g. "Seller"
}

/**
 * Seller workspace navigation on phones and tablets (< lg).
 * The bar keeps sellers inside their workspace: Overview, Listings, Post,
 * Inbox and More. Everything else (company switcher, packages, profile,
 * verification, leaving the workspace) lives in the More drawer.
 */
export function SupplierMobileBottomNav({
  basePath,
  activeCompanyId,
  companies,
  trackName,
}: SupplierMobileBottomNavProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [inboxCount, setInboxCount] = useState(0);
  // Client-side pathname, not a server-computed prop — a shared layout only
  // re-renders on a full navigation/refresh, not on every sibling page click,
  // so a server-derived "active" value would go stale after the first click.
  const activePathname = usePathname() || "";

  // Close the drawer whenever the page changes.
  const [prevPathname, setPrevPathname] = useState(activePathname);
  if (prevPathname !== activePathname) {
    setPrevPathname(activePathname);
    setDrawerOpen(false);
  }

  useEffect(() => {
    const handleOpen = () => setDrawerOpen(true);
    // The page guide starts from the account menu inside this drawer; close
    // the drawer so the guide can spotlight the page behind it.
    const handleGuide = () => setDrawerOpen(false);
    const handleSummary = (event: Event) => {
      const detail = (event as CustomEvent<SellerInboxSummary>).detail;
      if (detail) setInboxCount((detail.unreadMessages ?? 0) + (detail.newRequests ?? 0));
    };
    window.addEventListener("open-supplier-mobile-drawer", handleOpen);
    window.addEventListener(SHOW_DASHBOARD_GUIDE_EVENT, handleGuide);
    window.addEventListener(SELLER_INBOX_SUMMARY_EVENT, handleSummary);
    return () => {
      window.removeEventListener("open-supplier-mobile-drawer", handleOpen);
      window.removeEventListener(SHOW_DASHBOARD_GUIDE_EVENT, handleGuide);
      window.removeEventListener(SELLER_INBOX_SUMMARY_EVENT, handleSummary);
    };
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [drawerOpen]);

  const companyQuery = `?companyId=${activeCompanyId}`;
  const href = (path: string) => `${basePath}${path}${companyQuery}`;
  const close = () => setDrawerOpen(false);

  const isOverviewActive = activePathname === basePath || activePathname === `${basePath}/`;
  const isListingsActive = activePathname.includes("/listings");
  const isPostProductActive = activePathname.includes("/post-product");
  const isInboxActive = activePathname.includes("/leads-inbox");
  const isMoreActive =
    drawerOpen ||
    ["/my-requests", "/packages", "/company-profile", "/documents", "/verification-status"].some((path) =>
      activePathname.includes(path)
    );

  const activeCompany = companies.find((company) => company.id === activeCompanyId);
  const inboxBadge = inboxCount > 99 ? "99+" : String(inboxCount);

  return (
    <>
      {/* ── Fixed bottom bar (phones/tablets) ── */}
      <nav
        aria-label="Seller workspace navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_24px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-white/10 dark:bg-[#101827]/95 lg:hidden"
      >
        <div className="mx-auto flex h-16 max-w-xl items-stretch justify-around px-1">
          <TabLink href={href("")} label="Overview" icon={LayoutDashboard} active={isOverviewActive} />
          <TabLink href={href("/listings")} label="Listings" icon={Package} active={isListingsActive} />

          {/* Post: the primary action, raised above the bar */}
          <Link
            href={href("/post-product")}
            aria-label="Post a new product"
            aria-current={isPostProductActive ? "page" : undefined}
            className="group flex flex-1 flex-col items-center justify-end pb-1.5 outline-none"
          >
            <span
              className={`-mt-6 flex h-[52px] w-[52px] items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/30 ring-4 ring-white transition-transform duration-150 group-active:scale-95 group-focus-visible:ring-emerald-300 dark:ring-[#101827] ${
                isPostProductActive ? "scale-105" : ""
              }`}
            >
              <Plus className="h-6 w-6 stroke-[2.5]" aria-hidden />
            </span>
            <span className="mt-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">Post</span>
          </Link>

          <TabLink
            href={href("/leads-inbox")}
            label="Inbox"
            icon={Inbox}
            active={isInboxActive}
            badge={inboxCount > 0 ? inboxBadge : null}
            ariaLabel={inboxCount > 0 ? `Inbox, ${inboxCount} new` : "Inbox"}
          />

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
            className="group flex flex-1 flex-col items-center justify-center gap-0.5 outline-none"
          >
            <TabIcon icon={Menu} active={isMoreActive} />
            <TabLabel active={isMoreActive}>More</TabLabel>
          </button>
        </div>
      </nav>

      {/* ── More drawer ── */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Seller workspace menu">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px] animate-in fade-in duration-200" onClick={close} />

          <div className="relative flex h-full w-[min(88%,22rem)] flex-col bg-white shadow-2xl animate-in slide-in-from-left duration-200 dark:bg-[#111927]">
            {/* Header: who/what workspace */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] dark:border-white/10">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-extrabold text-white">
                  {(activeCompany?.displayName || "S").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {activeCompany?.displayName ?? "Supplier workspace"}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{trackName} workspace</p>
                </div>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close menu"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
              {companies.length > 1 && (
                <DrawerSection title="Company">
                  <div className="px-1">
                    <CompanySwitcher companies={companies} activeCompanyId={activeCompanyId} basePath={basePath} />
                  </div>
                </DrawerSection>
              )}

              <DrawerSection title="Selling">
                <DrawerLink href={href("")} icon={LayoutDashboard} active={isOverviewActive} onClick={close}>
                  Overview
                </DrawerLink>
                <DrawerLink href={href("/post-product")} icon={Plus} active={isPostProductActive} onClick={close}>
                  Post a product
                </DrawerLink>
                <DrawerLink href={href("/listings")} icon={Package} active={isListingsActive} onClick={close}>
                  My listings
                </DrawerLink>
                <DrawerLink href={href("/leads-inbox")} icon={Inbox} active={isInboxActive} onClick={close}>
                  Leads inbox
                </DrawerLink>
                <DrawerLink
                  href={href("/my-requests")}
                  icon={ShoppingCart}
                  active={activePathname.includes("/my-requests")}
                  onClick={close}
                >
                  My requests
                </DrawerLink>
                <DrawerLink
                  href={href("/packages")}
                  icon={Tag}
                  active={activePathname.includes("/packages")}
                  onClick={close}
                >
                  Packages
                </DrawerLink>
              </DrawerSection>

              <DrawerSection title="Company & verification">
                <DrawerLink
                  href={href("/company-profile")}
                  icon={Building2}
                  active={activePathname.includes("/company-profile")}
                  onClick={close}
                >
                  Storefront profile
                </DrawerLink>
                <DrawerLink
                  href={href("/documents")}
                  icon={FileText}
                  active={activePathname.includes("/documents")}
                  onClick={close}
                >
                  Verification documents
                </DrawerLink>
                <DrawerLink
                  href={href("/verification-status")}
                  icon={ShieldCheck}
                  active={activePathname.includes("/verification-status")}
                  onClick={close}
                >
                  Verification status
                </DrawerLink>
              </DrawerSection>

              <DrawerSection title="Marketplace">
                <DrawerLink href="/" icon={Home} onClick={close}>
                  Marketplace home
                </DrawerLink>
                <DrawerLink href="/marketplace/b2b/products?audience=SELLER" icon={Globe2} onClick={close}>
                  International B2B marketplace
                </DrawerLink>
              </DrawerSection>
            </div>

            <div className="space-y-2 border-t border-slate-100 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-white/10">
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/mydashboard"
                  onClick={close}
                  className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
                >
                  <UserCircle className="h-4 w-4" /> My account
                </Link>
                <Link
                  href="/"
                  onClick={close}
                  className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Main site
                </Link>
              </div>
              <DashboardProfileMenu triggerClassName="w-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

type IconType = typeof Package;

function TabIcon({ icon: Icon, active, badge = null }: { icon: IconType; active: boolean; badge?: string | null }) {
  return (
    <span
      className={`relative flex h-8 w-12 items-center justify-center rounded-full transition-colors ${
        active ? "bg-emerald-50 dark:bg-emerald-500/15" : ""
      }`}
    >
      <Icon
        className={`h-5 w-5 transition-colors ${
          active
            ? "stroke-[2.3] text-emerald-700 dark:text-emerald-400"
            : "text-slate-500 group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-slate-200"
        }`}
        aria-hidden
      />
      {badge && (
        <span className="absolute -top-0.5 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white dark:ring-[#101827]">
          {badge}
        </span>
      )}
    </span>
  );
}

function TabLabel({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <span
      className={`text-[10px] tracking-tight transition-colors ${
        active ? "font-bold text-emerald-700 dark:text-emerald-400" : "font-medium text-slate-500 dark:text-slate-400"
      }`}
    >
      {children}
    </span>
  );
}

function TabLink({
  href,
  label,
  icon,
  active,
  badge = null,
  ariaLabel,
}: {
  href: string;
  label: string;
  icon: IconType;
  active: boolean;
  badge?: string | null;
  ariaLabel?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      aria-current={active ? "page" : undefined}
      className="group flex flex-1 flex-col items-center justify-center gap-0.5 outline-none select-none active:opacity-80"
    >
      <TabIcon icon={icon} active={active} badge={badge} />
      <TabLabel active={active}>{label}</TabLabel>
    </Link>
  );
}

function DrawerSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
        {title}
      </p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function DrawerLink({
  href,
  icon: Icon,
  children,
  active = false,
  onClick,
}: {
  href: string;
  icon: IconType;
  children: ReactNode;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-11 items-center gap-3 rounded-xl px-2.5 text-sm transition-colors ${
        active
          ? "bg-emerald-50 font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
          : "font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
      }`}
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
          active
            ? "bg-white text-emerald-700 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-300"
            : "bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400"
        }`}
      >
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" aria-hidden />
    </Link>
  );
}
