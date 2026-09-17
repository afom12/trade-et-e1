"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  FileText,
  Globe2,
  Home,
  Inbox,
  LayoutDashboard,
  Package,
  PenLine,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Tag,
  UserCircle,
  X,
  ArrowLeft,
} from "lucide-react";
import { CompanySwitcher } from "@/components/company-switcher";
import { DashboardProfileMenu } from "@/components/dashboard-profile-menu";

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
  trackName: string; // e.g. "International B2B" or "Local E-commerce"
}

export function SupplierMobileBottomNav({
  basePath,
  activeCompanyId,
  companies,
  trackName,
}: SupplierMobileBottomNavProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Client-side pathname, not a server-computed prop — a shared layout only
  // re-renders on a full navigation/refresh, not on every sibling page click,
  // so a server-derived "active" value would go stale after the first click.
  const activePathname = usePathname();

  useEffect(() => {
    const handleOpen = () => setDrawerOpen(true);
    window.addEventListener("open-supplier-mobile-drawer", handleOpen);
    return () => window.removeEventListener("open-supplier-mobile-drawer", handleOpen);
  }, []);

  const companyQuery = `?companyId=${activeCompanyId}`;

  const overviewHref = `${basePath}${companyQuery}`;
  const listingsHref = `${basePath}/listings${companyQuery}`;
  const postProductHref = `${basePath}/post-product${companyQuery}`;
  const inboxHref = `${basePath}/leads-inbox${companyQuery}`;

  const isHomeActive = activePathname === "/";
  const isOverviewActive = activePathname === basePath || activePathname === `${basePath}/`;
  const isListingsActive = activePathname.includes("/listings");
  const isPostProductActive = activePathname.includes("/post-product");
  const isInboxActive = activePathname.includes("/leads-inbox");
  const isAccountActive =
    activePathname === "/mydashboard" ||
    activePathname === "/mydashboard/" ||
    activePathname.startsWith("/mydashboard/profile");

  return (
    <>
      {/* ── Fixed Mobile Bottom Navigation Bar (Visible on mobile < 1024px) ── */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-slate-200/80 bg-white/95 px-2 backdrop-blur-xl dark:border-white/10 dark:bg-[#101827]/95 lg:hidden"
      >
        {/* Tab 1: Marketplace Home */}
        <Link
          href="/"
          onClick={() => setDrawerOpen(false)}
          className={`flex flex-1 flex-col items-center justify-center py-1 transition-colors ${
            isHomeActive
              ? "text-emerald-600 dark:text-emerald-400 font-extrabold"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
          aria-label="Marketplace Home"
        >
          <Home className="h-5 w-5" />
          <span className="mt-0.5 text-[10px] font-bold">Home</span>
        </Link>

        {/* Tab 2: Listings */}
        <Link
          href={listingsHref}
          onClick={() => setDrawerOpen(false)}
          className={`flex flex-1 flex-col items-center justify-center py-1 transition-colors ${
            isListingsActive
              ? "text-emerald-600 dark:text-emerald-400 font-extrabold"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
          aria-label="My Listings"
        >
          <Package className="h-5 w-5" />
          <span className="mt-0.5 text-[10px] font-bold">Listings</span>
        </Link>

        {/* Tab 3: Post Product (Central Highlighted CTA) */}
        <Link
          href={postProductHref}
          onClick={() => setDrawerOpen(false)}
          className="group relative flex flex-col items-center justify-center"
          aria-label="Post New Product"
        >
          <div
            className={`-mt-5 flex h-12 w-12 items-center justify-center rounded-full border-4 border-white bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg transition-transform active:scale-95 dark:border-[#101827] ${
              isPostProductActive ? "ring-2 ring-emerald-400 ring-offset-2 dark:ring-offset-[#101827]" : ""
            }`}
          >
            <Plus className="h-6 w-6 stroke-[2.5]" />
          </div>
          <span className="mt-0.5 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
            Post
          </span>
        </Link>

        {/* Tab 4: Leads Inbox */}
        <Link
          href={inboxHref}
          onClick={() => setDrawerOpen(false)}
          className={`flex flex-1 flex-col items-center justify-center py-1 transition-colors ${
            isInboxActive
              ? "text-emerald-600 dark:text-emerald-400 font-extrabold"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
          aria-label="Leads Inbox"
        >
          <Inbox className="h-5 w-5" />
          <span className="mt-0.5 text-[10px] font-bold">Inbox</span>
        </Link>

        {/* Tab 5: User Account Dashboard */}
        <Link
          href="/mydashboard"
          onClick={() => setDrawerOpen(false)}
          className={`flex flex-1 flex-col items-center justify-center py-1 transition-colors ${
            isAccountActive
              ? "text-emerald-600 dark:text-emerald-400 font-extrabold"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
          aria-label="My Account Dashboard"
        >
          <UserCircle className="h-5 w-5" />
          <span className="mt-0.5 text-[10px] font-bold">Accounts</span>
        </Link>
      </nav>

      {/* ── Slide-Over Mobile Sidebar Drawer ── */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setDrawerOpen(false)}
          />

          {/* Drawer Content */}
          <div className="relative flex w-[85%] max-w-xs flex-col bg-white p-5 shadow-2xl transition-transform dark:bg-[#111927]">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-white/10">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-emerald-100 p-2 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <ShoppingCart className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {trackName}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-400">Supplier Workspace</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Navigation Body */}
            <div className="mt-4 flex-1 space-y-6 overflow-y-auto pr-1">
              {/* Company Switcher */}
              <div>
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-slate-400">
                  Switch Active Company
                </p>
                <CompanySwitcher
                  companies={companies}
                  activeCompanyId={activeCompanyId}
                  basePath={basePath}
                />
              </div>

              {/* Menu Section 1 */}
              <div>
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-slate-400">
                  Main Overview
                </p>
                <div className="space-y-1">
                  <DrawerLink
                    href={`${basePath}${companyQuery}`}
                    icon={<LayoutDashboard className="h-4 w-4" />}
                    active={isOverviewActive}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Dashboard Home
                  </DrawerLink>
                </div>
              </div>

              {/* Menu Section 2 */}
              <div>
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-slate-400">
                  Trade &amp; Listings
                </p>
                <div className="space-y-1">
                  <DrawerLink
                    href={`${basePath}/post-product${companyQuery}`}
                    icon={<PenLine className="h-4 w-4" />}
                    active={isPostProductActive}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Post New Product
                  </DrawerLink>
                  <DrawerLink
                    href={`${basePath}/listings${companyQuery}`}
                    icon={<Package className="h-4 w-4" />}
                    active={isListingsActive}
                    onClick={() => setDrawerOpen(false)}
                  >
                    My Listings
                  </DrawerLink>
                  <DrawerLink
                    href={`${basePath}/leads-inbox${companyQuery}`}
                    icon={<Inbox className="h-4 w-4" />}
                    active={isInboxActive}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Leads Inbox
                  </DrawerLink>
                  <DrawerLink
                    href={`${basePath}/my-requests${companyQuery}`}
                    icon={<ShoppingCart className="h-4 w-4" />}
                    active={activePathname.includes("/my-requests")}
                    onClick={() => setDrawerOpen(false)}
                  >
                    My Requests
                  </DrawerLink>
                  <DrawerLink
                    href={`${basePath}/packages${companyQuery}`}
                    icon={<Tag className="h-4 w-4" />}
                    active={activePathname.includes("/packages")}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Service Packages
                  </DrawerLink>
                </div>
              </div>

              <div>
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-slate-400">
                  Explore Marketplace
                </p>
                <div className="space-y-1">
                  <DrawerLink
                    href="/"
                    icon={<Home className="h-4 w-4" />}
                    active={activePathname === "/"}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Main Marketplace Home
                  </DrawerLink>
                  <DrawerLink
                    href="/marketplace/b2b/products?audience=SELLER"
                    icon={<Globe2 className="h-4 w-4" />}
                    onClick={() => setDrawerOpen(false)}
                  >
                    International B2B Marketplace
                  </DrawerLink>
                </div>
              </div>

              {/* Menu Section 3 */}
              <div>
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-slate-400">
                  Company &amp; Verification
                </p>
                <div className="space-y-1">
                  <DrawerLink
                    href={`${basePath}/company-profile${companyQuery}`}
                    icon={<Building2 className="h-4 w-4" />}
                    active={activePathname.includes("/company-profile")}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Company Storefront Profile
                  </DrawerLink>
                  <DrawerLink
                    href={`${basePath}/documents${companyQuery}`}
                    icon={<FileText className="h-4 w-4" />}
                    active={activePathname.includes("/documents")}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Verification Documents
                  </DrawerLink>
                  <DrawerLink
                    href={`${basePath}/verification-status${companyQuery}`}
                    icon={<ShieldCheck className="h-4 w-4" />}
                    active={activePathname.includes("/verification-status")}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Verification Status
                  </DrawerLink>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="mt-auto border-t border-slate-100 pt-4 space-y-2 dark:border-white/10">
              <Link
                href="/mydashboard"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
              >
                <UserCircle className="h-4 w-4" /> Go to Account Dashboard
              </Link>
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Main Site
              </Link>
              <DashboardProfileMenu triggerClassName="w-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function DrawerLink({
  href,
  icon,
  children,
  active = false,
  onClick,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
        active
          ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
          : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
      }`}
    >
      {icon}
      <span>{children}</span>
    </Link>
  );
}
