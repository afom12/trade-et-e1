"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { authClient } from "@/lib/auth-client";
import {
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  MoonStar,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Store,
  Sun,
  Users,
  X,
  Heart,
  Earth,
  ArrowLeft,
} from "lucide-react";
import { PostDemandModal } from "@/features/demands/components/post-demand-modal";
import { BecomeSellerModal } from "@/features/buyer-dashboard/components/become-seller-modal";
import { isEstablishedSellerAccount } from "@/lib/seller-account-status";

export function MobileBottomNav() {
  const pathname = usePathname() || "";
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { data: session } = authClient.useSession();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [postDemandOpen, setPostDemandOpen] = useState(false);
  const [becomeSellerOpen, setBecomeSellerOpen] = useState(false);

  const currentTheme = theme === "system" ? "light" : theme;
  const userDisplayName = session?.user.name?.trim() || session?.user.email || "Buyer Account";

  const userId = session?.user?.id;
  const userRole = (session?.user as { role?: string } | undefined)?.role;
  // A seller role is enough on its own; the status API covers sellers whose
  // workspace exists without the role. Derived, so no effect updates state.
  const [sellerStatus, setSellerStatus] = useState<{ userId: string; isSeller: boolean } | null>(null);
  const hasSellerAccount =
    isEstablishedSellerAccount(null, userRole) || (sellerStatus !== null && sellerStatus.userId === userId && sellerStatus.isSeller);

  useEffect(() => {
    if (!userId) return;
    let ignore = false;
    fetch("/api/user/seller-status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && data) {
          setSellerStatus({ userId, isSeller: isEstablishedSellerAccount(data, userRole) });
        }
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, [userId, userRole]);

  const isOverviewActive = pathname === "/mydashboard/buyer" || pathname === "/mydashboard/buyer/";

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
        className="fixed inset-x-0 bottom-0 z-40 flex h-[calc(4rem+env(safe-area-inset-bottom))] items-center justify-around border-t border-slate-200/80 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/10 dark:bg-[#070c18]/95 lg:hidden"
      >
        {/* Tab 1: Overview */}
        <Link
          href="/mydashboard/buyer"
          onClick={() => setDrawerOpen(false)}
          className={`flex flex-1 flex-col items-center justify-center py-1 transition-colors ${
            isOverviewActive
              ? "text-teal-600 dark:text-teal-400 font-extrabold"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <LayoutDashboard className="h-5 w-5" />
          <span className="mt-0.5 text-[10px] font-bold">Overview</span>
        </Link>

        {/* Tab 2: Sourcing Inquiries */}
        <Link
          href="/mydashboard/buyer"
          onClick={() => setDrawerOpen(false)}
          className="flex flex-1 flex-col items-center justify-center py-1 text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <FileText className="h-5 w-5" />
          <span className="mt-0.5 text-[10px] font-bold">Inquiries</span>
        </Link>

        {/* Tab 3: Post Action (Central Highlighted CTA)
            Sellers go straight to the product form; everyone else enters the
            seller track (same modal as the public "Sell Hub" tab), since
            posting a product requires a supplier account. */}
        {hasSellerAccount ? (
          <Link
            href="/mydashboard/seller/post-product"
            onClick={() => setDrawerOpen(false)}
            className="group relative flex flex-col items-center justify-center"
          >
            <div className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full border-4 border-white bg-gradient-to-r from-emerald-600 to-[#0c244b] text-white shadow-lg transition-transform active:scale-95 dark:border-[#070c18]">
              <Plus className="h-6 w-6 stroke-[2.5]" />
            </div>
            <span className="mt-0.5 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
              Post
            </span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              setBecomeSellerOpen(true);
            }}
            aria-label="Post a product: become a supplier on TradeEthiopia"
            className="group relative flex flex-col items-center justify-center"
          >
            <div
              className={`-mt-5 flex h-12 w-12 items-center justify-center rounded-full border-4 border-white bg-gradient-to-r from-emerald-600 to-[#0c244b] text-white shadow-lg transition-transform active:scale-95 dark:border-[#070c18] ${
                becomeSellerOpen ? "ring-2 ring-emerald-400 ring-offset-2 dark:ring-offset-[#070c18]" : ""
              }`}
            >
              <Plus className="h-6 w-6 stroke-[2.5]" />
            </div>
            <span className="mt-0.5 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
              Post
            </span>
          </button>
        )}

        {/* Tab 4: Messages */}
        <Link
          href="/messages"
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
              ? "text-teal-600 dark:text-teal-400 font-extrabold"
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
          <div className="relative flex h-full w-[min(85%,20rem)] flex-col overflow-hidden bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl transition-transform dark:bg-[#0c1425]">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-white/10">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-teal-100 p-2 text-teal-700 dark:bg-teal-950/60 dark:text-teal-400">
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
              {!hasSellerAccount && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setPostDemandOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-500 active:scale-98"
                >
                  <Plus className="h-4 w-4" /> Post Sourcing Request
                </button>
              )}

              {hasSellerAccount ? (
                <Link
                  href="/mydashboard/seller"
                  onClick={() => setDrawerOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-[#0e773d] py-2.5 text-xs font-extrabold text-white hover:bg-[#0b6332] shadow-2xs transition"
                >
                  <Store className="h-4 w-4 text-emerald-200" /> Go to Seller Dashboard
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setBecomeSellerOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-gradient-to-r from-emerald-50 to-teal-50 py-2.5 text-xs font-extrabold text-emerald-800 hover:from-emerald-100 hover:to-teal-100 dark:bg-emerald-950/40 dark:text-emerald-300 shadow-2xs transition"
                >
                  <Store className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> Become a Seller / Supplier
                </button>
              )}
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
                    icon={<LayoutDashboard className="h-4 w-4 text-teal-600 dark:text-teal-400" />}
                    active={isOverviewActive}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Dashboard Overview
                  </DrawerLink>
                  <DrawerLink
                    href="/mydashboard/buyer"
                    icon={<FileText className="h-4 w-4 text-teal-600 dark:text-teal-400" />}
                    onClick={() => setDrawerOpen(false)}
                  >
                    My Sourcing Inquiries
                  </DrawerLink>
                  <DrawerLink
                    href="/mydashboard/buyer"
                    icon={<Heart className="h-4 w-4 text-rose-500" />}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Saved Products &amp; Wishlist
                  </DrawerLink>
                  <DrawerLink
                    href="/mydashboard/buyer"
                    icon={<ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Verified Exporters Directory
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
                    href="/marketplace/b2b/products"
                    icon={<Globe className="h-4 w-4 text-teal-600" />}
                    onClick={() => setDrawerOpen(false)}
                  >
                    International B2B Marketplace
                  </DrawerLink>
                  <DrawerLink
                    href="/global/products"
                    icon={<Globe className="h-4 w-4 text-teal-600" />}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Global B2B Marketplace
                  </DrawerLink>
                  <DrawerLink
                    href="/marketplace/local/products"
                    icon={<Store className="h-4 w-4 text-blue-600" />}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Local Marketplace
                  </DrawerLink>
                  <DrawerLink
                    href="/marketplace/africa/products"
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
          ? "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 font-bold"
          : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
      }`}
    >
      {icon}
      <span>{children}</span>
    </Link>
  );
}
