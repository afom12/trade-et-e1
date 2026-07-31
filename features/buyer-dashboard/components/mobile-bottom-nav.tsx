"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { authClient } from "@/lib/auth-client";
import {
  Building2,
  FileText,
  Globe,
  Home,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  MoonStar,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  Sun,
  Tag,
  Users,
  X,
  Heart,
  Earth,
  ArrowLeft,
  Search,
  LockKeyhole,
} from "lucide-react";
import { PostDemandModal } from "@/features/demands/components/post-demand-modal";
import { BecomeSellerModal } from "@/features/buyer-dashboard/components/become-seller-modal";

export function MobileBottomNav() {
  const pathname = usePathname() || "";
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { data: session } = authClient.useSession();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [postDemandOpen, setPostDemandOpen] = useState(false);
  const [becomeSellerOpen, setBecomeSellerOpen] = useState(false);
  const [canPostBuyingRequests, setCanPostBuyingRequests] = useState(false);

  useEffect(() => {
    if (!session?.user?.id) return;
    fetch("/api/buyer/access", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        const tracks: Array<{ track: string; status: string; canPostRequests: boolean }> =
          data.access?.tracks ?? [];
        setCanPostBuyingRequests(
          tracks.some(
            (item) =>
              item.track === "INTERNATIONAL_B2B" &&
              item.status === "ACTIVE" &&
              item.canPostRequests
          )
        );
      })
      .catch(() => setCanPostBuyingRequests(false));
  }, [session?.user?.id]);

  const currentTheme = theme === "system" ? "light" : theme;
  const userDisplayName = session?.user.name?.trim() || session?.user.email || "Buyer Account";
  const userEmail = session?.user.email || "";

  const isOverviewActive = pathname === "/mydashboard/buyer" || pathname === "/mydashboard/buyer/";
  const isPackagesActive = pathname.startsWith("/packages");

  const handleSignOut = async () => {
    setDrawerOpen(false);
    await authClient.signOut();
    router.push("/sign-in");
    router.refresh();
  };

  return (
    <>
      {/* ── Fixed Mobile Bottom Navigation Bar (Visible on mobile < 1024px, lg:hidden) ── */}
      <nav
        aria-label="Buyer Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-slate-200/80 bg-white/95 px-2 backdrop-blur-xl dark:border-white/10 dark:bg-[#070c18]/95 lg:hidden"
      >
        {/* Tab 1: Overview */}
        <Link
          href="/mydashboard/buyer"
          onClick={() => setDrawerOpen(false)}
          className={`flex flex-1 flex-col items-center justify-center py-1 transition-colors ${
            isOverviewActive
              ? "text-blue-600 dark:text-blue-400 font-extrabold"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <LayoutDashboard className="h-5 w-5" />
          <span className="mt-0.5 text-[10px] font-bold">Overview</span>
        </Link>

        {/* Tab 2: My Demands */}
        <Link
          href="/mydashboard/buyer#my-requests"
          onClick={() => setDrawerOpen(false)}
          className="flex flex-1 flex-col items-center justify-center py-1 text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <FileText className="h-5 w-5" />
          <span className="mt-0.5 text-[10px] font-bold">Demands</span>
        </Link>

        {/* Tab 3: Post Demand (Central Highlighted Gradient CTA) */}
        <button
          type="button"
          onClick={() => {
            setDrawerOpen(false);
            setPostDemandOpen(true);
          }}
          className="group relative flex flex-col items-center justify-center"
        >
          <div
            className={`-mt-5 flex h-12 w-12 items-center justify-center rounded-full border-4 border-white bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg transition-transform active:scale-95 dark:border-[#070c18] ${
              postDemandOpen ? "ring-2 ring-blue-400 ring-offset-2 dark:ring-offset-[#070c18]" : ""
            }`}
          >
            <Plus className="h-6 w-6 stroke-[2.5]" />
          </div>
          <span className="mt-0.5 text-[10px] font-extrabold text-blue-600 dark:text-blue-400">
            Post
          </span>
        </button>

        {/* Tab 4: Messages */}
        <Link
          href="/mydashboard/buyer#my-requests"
          onClick={() => setDrawerOpen(false)}
          className="flex flex-1 flex-col items-center justify-center py-1 text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <MessageSquare className="h-5 w-5" />
          <span className="mt-0.5 text-[10px] font-bold">Messages</span>
        </Link>

        {/* Tab 5: More Options (Sidebar Drawer Trigger) */}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className={`flex flex-1 flex-col items-center justify-center py-1 transition-colors ${
            drawerOpen
              ? "text-blue-600 dark:text-blue-400 font-extrabold"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <Menu className="h-5 w-5" />
          <span className="mt-0.5 text-[10px] font-bold">More</span>
        </button>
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
          <div className="relative flex w-[85%] max-w-xs flex-col bg-white p-5 shadow-2xl transition-transform dark:bg-[#0c1425]">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-white/10">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-blue-100 p-2 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Buyer Workspace
                  </p>
                  <p className="text-[10px] font-semibold text-slate-400">{userDisplayName}</p>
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

            {/* Quick CTAs */}
            <div className="mt-4 grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  if (canPostBuyingRequests) setPostDemandOpen(true);
                  else router.push("/packages?audience=BUYER&track=INTERNATIONAL_B2B");
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-500 active:scale-98"
              >
                {canPostBuyingRequests ? (
                  <Plus className="h-4 w-4" />
                ) : (
                  <LockKeyhole className="h-4 w-4" />
                )}
                {canPostBuyingRequests ? "Post Buying Request" : "Unlock Buying Requests"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setBecomeSellerOpen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <Users className="h-4 w-4" /> Become a Verified Supplier
              </button>
            </div>

            {/* Navigation Body */}
            <div className="mt-4 flex-1 space-y-5 overflow-y-auto pr-1">
              {/* Group 1: Buyer Workspace */}
              <div>
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-slate-400">
                  Buyer Workspace
                </p>
                <div className="space-y-1">
                  <DrawerLink
                    href="/mydashboard/buyer"
                    icon={<LayoutDashboard className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
                    active={isOverviewActive}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Dashboard Overview
                  </DrawerLink>
                  <DrawerLink
                    href="/mydashboard/buyer#my-requests"
                    icon={<FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />}
                    onClick={() => setDrawerOpen(false)}
                  >
                    My Buying Requests
                  </DrawerLink>
                  <DrawerLink
                    href="/mydashboard/buyer#saved-products"
                    icon={<Heart className="h-4 w-4 text-rose-500" />}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Saved Products &amp; Items
                  </DrawerLink>
                  <DrawerLink
                    href="/mydashboard/buyer#verified-suppliers"
                    icon={<ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Verified Suppliers Directory
                  </DrawerLink>
                  <DrawerLink
                    href="/packages?audience=BUYER"
                    icon={<Tag className="h-4 w-4 text-amber-500" />}
                    active={isPackagesActive}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Buyer Packages &amp; Membership
                  </DrawerLink>
                </div>
              </div>

              {/* Group 2: Explore Marketplaces */}
              <div>
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-slate-400">
                  Explore Marketplaces
                </p>
                <div className="space-y-1">
                  <DrawerLink
                    href="/marketplace/b2b?audience=BUYER"
                    icon={<Globe className="h-4 w-4 text-emerald-600" />}
                    onClick={() => setDrawerOpen(false)}
                  >
                    International B2B Marketplace
                  </DrawerLink>
                  <DrawerLink
                    href="/global"
                    icon={<Globe className="h-4 w-4 text-emerald-600" />}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Global B2B Marketplace
                  </DrawerLink>
                  <DrawerLink
                    href="/marketplace/local"
                    icon={<Store className="h-4 w-4 text-blue-600" />}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Local Marketplace
                  </DrawerLink>
                  <DrawerLink
                    href="/marketplace/africa"
                    icon={<Earth className="h-4 w-4 text-amber-600" />}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Africa Marketplace
                  </DrawerLink>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="mt-auto border-t border-slate-100 pt-4 space-y-2 dark:border-slate-800">
              {/* Back to Home */}
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Main Site
              </Link>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={() => setTheme(currentTheme === "dark" ? "light" : "dark")}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:text-slate-300"
              >
                <span className="flex items-center gap-2">
                  {currentTheme === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <MoonStar className="h-4 w-4 text-slate-600" />}
                  {currentTheme === "dark" ? "Light Mode" : "Dark Mode"}
                </span>
              </button>

              {/* Sign Out */}
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post buying request modal */}
      <PostDemandModal
        isOpen={postDemandOpen}
        onClose={() => setPostDemandOpen(false)}
        defaultTrack="international_b2b"
      />

      {/* Become a Supplier Modal */}
      <BecomeSellerModal
        isOpen={becomeSellerOpen}
        onClose={() => setBecomeSellerOpen(false)}
      />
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
          ? "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400"
          : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
      }`}
    >
      {icon}
      <span>{children}</span>
    </Link>
  );
}
