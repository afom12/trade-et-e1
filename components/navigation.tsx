"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { MarketplaceSwitcher } from "@/features/marketplaces/components/marketplace-switcher";
import { GLOBAL_TOP_CATEGORIES, globalCategoryHref } from "@/features/marketplaces/data/global-categories";
import {
  LOCAL_MARKETPLACE_CATEGORIES,
  B2B_MARKETPLACE_CATEGORIES,
  getCategoryHref,
} from "@/features/marketplaces/data/marketplace-categories";
import {
  X,
  Menu,
  ChevronDown,
  FileWarning,
  Handshake,
  LayoutDashboard,
  LogOut,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Store,
  User,
  Phone,
  HelpCircle,
  Globe,
  Earth,
  Briefcase,
  GraduationCap,
  Package,
  Plane,
  Compass,
  Coffee,
  Tv,
  Bell,
  MessageCircle,
  Heart,
  UserCheck,
  FileText,
  MapPin,
  Building2,
  Sparkles,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getCartItemCount, parseStoredCart } from "@/lib/cart-storage";

/* ─── Secondary nav items (ecosystem links) ─── */
const ecosystemLinks = [
  { icon: Store, label: "Local Marketplace", href: "/marketplace/local" },
  { icon: Earth, label: "Africa Marketplace", href: "/marketplace/africa" },
  { icon: Globe, label: "Global Marketplace", href: "/global" },
  { icon: Handshake, label: "B2B Trade", href: "/marketplace/b2b" },
  { icon: Package, label: "Import Export", href: "/import-export" },
  { icon: GraduationCap, label: "Tesbinn Training", href: "https://tesbinn.com", external: true },
  { icon: Briefcase, label: "Enisra Jobs", href: "https://enisra.com", external: true },
  { icon: Plane, label: "Expo", href: "/expo" },
  { icon: Compass, label: "ShebaLandTour", href: "/shebalandtour" },
  { icon: Coffee, label: "BunaTale Coffee", href: "/bunatale" },
  { icon: Tv, label: "TradEx TV Media", href: "https://tradextv.com", external: true },
];

const sellerTracks = [
  {
    key: "local_ecommerce",
    title: "Local Ecommerce",
    href: "/onboarding/local-ecommerce",
    icon: Store,
    description: "Sell to Ethiopia-first buyers with local delivery and payment rails.",
    items: ["Store setup in Ethiopia", "Local payments", "Last-mile delivery", "Regional promotions"],
  },
  {
    key: "local_b2b",
    title: "Local B2B Wholesale",
    href: "/onboarding/local-b2b",
    icon: Building2,
    description: "Sell wholesale to Ethiopian businesses, factories, and institutions.",
    items: ["Local wholesale RFQs", "Verified local buyers", "Tax invoicing", "Bulk pricing"],
  },
  {
    key: "international_b2b",
    title: "International B2B",
    href: "/onboarding/international-b2b",
    icon: Handshake,
    description: "Run wholesale workflows for trade leads, RFQs, and verified buyers.",
    items: ["Wholesale RFQs", "Verified buyers", "Export documentation", "Trade assurance"],
  },
] as const;

type AccountPackagePlan = {
  status: "ACTIVE" | "PENDING";
  endDate: string;
  requestsRemaining: number;
  package: {
    name: string;
    audience: "SELLER" | "BUYER";
    track: "INTERNATIONAL_B2B" | "LOCAL_B2B";
  };
  company: { displayName: string } | null;
};

function AccountPackagePromo() {
  const [plan, setPlan] = useState<AccountPackagePlan | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let ignore = false;
    fetch("/api/packages/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore) setPlan(data?.plan ?? null);
      })
      .catch(() => {
        if (!ignore) setPlan(null);
      })
      .finally(() => {
        if (!ignore) setLoaded(true);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const hasPlan = Boolean(plan);
  const statusLabel = plan?.status === "PENDING" ? "Pending approval" : "Active package";
  const title = plan?.package.name ?? "Free account";
  const detail = plan
    ? plan.company?.displayName ??
      (plan.package.audience === "BUYER" ? "Buyer sourcing access" : "Seller package")
    : "Start free, then unlock more visibility, leads, and supplier access.";
  const href = hasPlan ? "/packages" : "/packages";

  return (
    <Link
      href={href}
      className="mx-1 block rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-left transition hover:border-amber-300 hover:bg-amber-50"
    >
      <div className="flex items-start gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white">
          {hasPlan ? <Package className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-1.5">
            <span className="truncate text-xs font-black text-slate-900">
              {loaded ? title : "Checking package..."}
            </span>
            <span className="shrink-0 rounded-full bg-white px-1.5 py-0.5 text-[9px] font-black uppercase text-amber-700">
              {hasPlan ? statusLabel : "Free"}
            </span>
          </div>
          <p className="line-clamp-2 text-[11px] font-medium leading-4 text-slate-600">
            {detail}
          </p>
          <p className="mt-2 text-[11px] font-black text-amber-700">
            {hasPlan ? "View packages / upgrade" : "Buy a package"}
          </p>
        </div>
      </div>
    </Link>
  );
}

/* ─── Global Marketplace secondary nav (in-marketplace section links) ─── */
const globalMarketplaceLinks = [
  { label: "Products", href: "/global/products" },
  { label: "Services", href: "/global/products" },
  { label: "Companies", href: "/global#verified-companies" },
  { label: "Deals", href: "/global#global-deals" },
  { label: "Trade Leads", href: "/global/products" },
  { label: "B2B Trade", href: "/b2b" },
  { label: "Import/Export", href: "/import-export" },
  { label: "Countries", href: "/global#shop-by-region" },
  { label: "Industries", href: "/global/products" },
];

/* ─── Africa Marketplace secondary nav (in-marketplace section links) ─── */
const africaMarketplaceLinks = [
  { label: "Products", href: "/marketplace/africa/products" },
  { label: "Companies", href: "/marketplace/africa" },
  { label: "Deals", href: "/marketplace/africa" },
  { label: "B2B Trade", href: "/b2b" },
  { label: "Import/Export", href: "/import-export" },
  { label: "Countries", href: "/marketplace/africa" },
];

export function Navigation() {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const [activeMega, setActiveMega] = useState<"seller" | "service" | null>(null);
  const [mobileMegaModal, setMobileMegaModal] = useState<"seller" | "service" | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLocation, setSearchLocation] = useState("All Locations");
  const [mainCategoriesDropdownOpen, setMainCategoriesDropdownOpen] = useState(false);
  const [globalCategoriesDropdownOpen, setGlobalCategoriesDropdownOpen] = useState(false);
  const [cartItemCount, setCartItemCount] = useState(0);

  useEffect(() => {
    const syncCartItemCount = () => {
      setCartItemCount(getCartItemCount(parseStoredCart(window.localStorage.getItem("cart"))));
    };

    syncCartItemCount();
    window.addEventListener("cartUpdated", syncCartItemCount);
    window.addEventListener("storage", syncCartItemCount);

    return () => {
      window.removeEventListener("cartUpdated", syncCartItemCount);
      window.removeEventListener("storage", syncCartItemCount);
    };
  }, []);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const isLocal = pathname?.startsWith("/marketplace/local");
    const isAfrica = pathname?.startsWith("/marketplace/africa");
    if (isLocal) {
      router.push(`/marketplace/local/products?q=${encodeURIComponent(searchQuery.trim())}&location=${encodeURIComponent(searchLocation)}`);
    } else {
      if (!searchQuery.trim()) return;
      const target = isAfrica ? "/marketplace/africa" : "/global/products";
      router.push(`${target}?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const isLocalMarketplace = pathname?.startsWith("/marketplace/local");
  const isAfricaMarketplace = pathname?.startsWith("/marketplace/africa");
  const isB2BMarketplace = pathname?.startsWith("/marketplace/b2b") || pathname?.startsWith("/b2b");
  const showMobileNavSearch = !(pathname?.startsWith("/marketplace") || pathname?.startsWith("/global") || pathname?.startsWith("/china"));

  const userDisplayName = session?.user.name?.trim() || session?.user.email || "User";
  const isAdmin = (session?.user as { role?: string | null } | undefined)?.role?.toLowerCase() === "admin";
  const avatarText = userDisplayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "U";

  const handleSignOut = async () => {
    setLoading(true);
    await authClient.signOut();
    setLoading(false);
    router.refresh();
  };

  const scrollToB2BSection = (id: string, e: React.MouseEvent) => {
    if (pathname === "/marketplace/b2b") {
      e.preventDefault();
      const el = document.getElementById(id);
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - 110;
        window.scrollTo({ top, behavior: "smooth" });
      }
    }
  };

  if (isB2BMarketplace) {
    return (
      <>
        <header className="fixed top-0 inset-x-0 z-50 bg-white border-b border-slate-200/80 shadow-2xs">
          <div className="mx-auto w-full max-w-[1600px]">

            {/* --- TOP BAR (Row 1 for Mobile & Desktop) --- */}
            <div className="flex h-[60px] md:h-[64px] items-center justify-between gap-3 px-3 sm:px-6">

              {/* Left: Hamburger Menu + Logo */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="p-1 rounded-lg text-slate-700 hover:bg-slate-100 md:hidden"
                  aria-label="Open mobile menu"
                >
                  <Menu className="h-6 w-6" />
                </button>

                <Link href="/" className="flex items-center gap-2 flex-shrink-0">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-800 text-white font-black shadow-2xs">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div className="block">
                    <span className="text-base sm:text-lg font-extrabold text-[#0c244b] tracking-tight leading-none">
                      Trade<span className="text-emerald-700">Ethiopia</span>
                    </span>
                    <p className="text-[8px] sm:text-[8.5px] text-slate-500 leading-none mt-0.5 font-medium">
                      Gateway to Global Digital Trade
                    </p>
                  </div>
                </Link>

                {/* B2B Marketplace Switcher Pill (Desktop) */}
                <div className="hidden md:block border-l border-slate-200 pl-4">
                  <MarketplaceSwitcher />
                </div>
              </div>

              {/* Center Search Input Bar (Desktop) */}
              <div className="hidden lg:flex flex-1 max-w-xl items-center gap-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const inputEl = e.currentTarget.querySelector("input");
                    if (inputEl && inputEl.value.trim()) {
                      router.push(`/marketplace/b2b?q=${encodeURIComponent(inputEl.value.trim())}`);
                    }
                  }}
                  className="relative flex-1 flex items-center"
                >
                  <input
                    type="text"
                    placeholder="Search products, suppliers, companies, RFQs..."
                    className="w-full h-10 pl-4 pr-12 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#0d9488] transition"
                  />
                  <button
                    type="submit"
                    className="absolute right-1 top-1 h-8 w-10 bg-[#0d9488] hover:bg-[#0f766e] text-white rounded-lg flex items-center justify-center transition shadow-2xs"
                    aria-label="Search"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </form>

                {/* Highly Attractive Service Packages CTA Button Beside Search Bar */}
                <Link
                  href="/packages"
                  className="shrink-0 group relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-extrabold shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-0.5 border border-amber-400/30"
                >
                  <ShieldCheck className="w-4 h-4 text-amber-100 group-hover:scale-110 transition-transform" />
                  <span className="tracking-wide">Packages</span>
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
                  </span>
                </Link>
              </div>

              {/* Right: Bell & Bag Badges (Matching Screenshot) */}
              <div className="flex items-center gap-2 sm:gap-3 text-xs">

                {/* Notification Bell with red badge 3 */}
                <button
                  type="button"
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 transition"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-extrabold text-white">
                    3
                  </span>
                </button>

                {/* Shopping Bag */}
                <Link
                  href="/cart"
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 transition"
                  aria-label="Cart"
                >
                  <ShoppingBag className="h-5 w-5" />
                  {cartItemCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-600 px-1 text-[9px] font-extrabold text-white">
                      {cartItemCount}
                    </span>
                  )}
                </Link>

                <div className="hidden h-4 w-px bg-slate-200 sm:block" />

                {/* User/Auth */}
                {session ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#0d9488] to-[#0c244b] text-xs font-bold text-white transition hover:opacity-90 shadow-2xs"
                        aria-label="Open profile menu"
                      >
                        {avatarText}
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-72 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl"
                    >
                      <div className="flex items-center gap-3 rounded-xl px-2 py-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#0d9488] to-[#0c244b] text-xs font-bold text-white">
                          {avatarText}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-gray-900">
                            {userDisplayName}
                          </p>
                          <p className="truncate text-xs text-gray-500">
                            {session.user.email}
                          </p>
                        </div>
                      </div>
                      <AccountPackagePromo />
                      <DropdownMenuSeparator className="mx-1 my-2" />
                      {isAdmin && (
                        <>
                          <DropdownMenuItem
                            onClick={() => router.push("/dashboard/products")}
                            className="cursor-pointer rounded-lg px-3 py-2 text-sm font-bold text-[#0d9488]"
                          >
                            <LayoutDashboard className="h-4 w-4 text-[#0d9488]" />
                            B2B Products & Moderation
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => router.push("/dashboard")}
                            className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                          >
                            <LayoutDashboard className="h-4 w-4" />
                            Admin Dashboard
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="mx-1 my-2" />
                        </>
                      )}
                      <DropdownMenuItem
                        onClick={() => router.push("/mydashboard")}
                        className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        My Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="mx-1 my-2" />
                      <DropdownMenuItem
                        onClick={handleSignOut}
                        disabled={loading || isPending}
                        className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                      >
                        <LogOut className="h-4 w-4" />
                        {loading ? "Signing out..." : "Sign Out"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <Link
                    href="/sign-in"
                    className="hidden lg:flex items-center gap-1.5 rounded-xl border border-[#0d9488]/30 bg-[#0d9488]/10 px-4 py-2 text-sm font-semibold text-[#0d9488] hover:bg-[#0d9488]/20 transition-colors"
                  >
                    <User className="h-4 w-4" />
                    Login
                  </Link>
                )}
              </div>

            </div>

            {/* --- MOBILE SUB-BAR (Row 2 for Mobile Screens Only - Exact match to user screenshot) --- */}
            <div className="flex md:hidden items-center gap-2 px-3 pb-2.5 pt-1 border-t border-slate-100">
              {/* Left Pill: Marketplace Switcher */}
              <div className="shrink-0">
                <MarketplaceSwitcher />
              </div>

              {/* Right Search Input Bar with Dark Navy Rounded Search Button */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const inputEl = e.currentTarget.querySelector("input");
                  if (inputEl && inputEl.value.trim()) {
                    router.push(`/marketplace/b2b/products?q=${encodeURIComponent(inputEl.value.trim())}`);
                  }
                }}
                className="flex-1 flex items-center rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs"
              >
                <input
                  type="text"
                  placeholder="Search products, compa..."
                  className="w-full py-1.5 px-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 bg-[#0c244b] text-white flex items-center justify-center shrink-0 hover:bg-emerald-700 transition"
                  aria-label="Search"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>

            {/* --- SECONDARY NAVIGATION BAR (Row 2) --- */}
            <div className="hidden md:flex h-10 items-center justify-between border-t border-slate-100 px-4 sm:px-6">
              <nav className="flex items-center gap-5 text-xs font-medium text-slate-600">
                <Link
                  href="/marketplace/b2b/products"
                  className="flex items-center gap-1.5 hover:text-[#0d9488] transition py-1"
                >
                  <Package className="w-3.5 h-3.5 text-[#0d9488]" />
                  <span>Products</span>
                </Link>
                <Link
                  href="/marketplace/b2b/suppliers"
                  className="flex items-center gap-1.5 hover:text-[#0d9488] transition py-1"
                >
                  <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                  <span>Suppliers</span>
                </Link>
                <Link
                  href="/marketplace/b2b#latest-rfq"
                  onClick={(e) => scrollToB2BSection("latest-rfq", e)}
                  className="flex items-center gap-1.5 hover:text-[#0d9488] transition py-1"
                >
                  <FileText className="w-3.5 h-3.5 text-purple-600" />
                  <span>RFQs</span>
                </Link>
                <Link
                  href="/marketplace/b2b#b2b-services"
                  onClick={(e) => scrollToB2BSection("b2b-services", e)}
                  className="flex items-center gap-1.5 hover:text-[#0d9488] transition py-1"
                >
                  <Briefcase className="w-3.5 h-3.5 text-amber-600" />
                  <span>B2B Services</span>
                </Link>
                <Link
                  href="/marketplace/b2b#b2b-services"
                  onClick={(e) => scrollToB2BSection("b2b-services", e)}
                  className="flex items-center gap-1.5 hover:text-[#0d9488] transition py-1"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Trade Assurance</span>
                </Link>
                <Link href="/import-export" className="flex items-center gap-1.5 hover:text-[#0d9488] transition py-1">
                  <Plane className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Import/Export</span>
                </Link>
                <Link
                  href="/marketplace/b2b#resources"
                  onClick={(e) => scrollToB2BSection("resources", e)}
                  className="flex items-center gap-1.5 hover:text-[#0d9488] transition py-1"
                >
                  <Compass className="w-3.5 h-3.5 text-teal-600" />
                  <span>Resources</span>
                </Link>
              </nav>

              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                <span>Ship to</span>
                <span className="text-sm">🇺🇸</span>
                <span className="font-bold text-slate-800">EN</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </div>
            </div>

          </div>
        </header>

        {/* Mobile Drawer Overlay for B2B Marketplace */}
        <div
          className={`fixed inset-0 top-0 z-[60] transition-all duration-200 lg:hidden ${mobileMenuOpen ? "pointer-events-auto bg-black/45 opacity-100" : "pointer-events-none bg-black/0 opacity-0"
            }`}
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className={`absolute left-0 top-0 h-full w-[85%] max-w-sm overflow-y-auto bg-white p-5 shadow-2xl transition-transform duration-250 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
              }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <Link href="/marketplace/b2b" className="flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0d9488] text-white font-black">
                  <Globe className="h-4 w-4" />
                </div>
                <div className="block">
                  <span className="text-base font-extrabold text-[#0c244b]">
                    Trade<span className="text-[#0d9488]">Ethiopia</span>
                  </span>
                  <p className="text-[8px] text-slate-500 font-medium">B2B Trade Platform</p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                  B2B Navigation
                </p>
                <div className="space-y-1">
                  {[
                    { label: "Products Catalog", href: "/marketplace/b2b/products", icon: Package, color: "text-[#0d9488]" },
                    { label: "Verified Suppliers", href: "/marketplace/b2b/suppliers", icon: UserCheck, color: "text-blue-600" },
                    { label: "Buying RFQs", href: "/marketplace/b2b#latest-rfq", icon: FileText, color: "text-purple-600" },
                    { label: "B2B Services", href: "/marketplace/b2b#b2b-services", icon: Briefcase, color: "text-teal-600" },
                    { label: "Trade Assurance", href: "/marketplace/b2b#b2b-services", icon: ShieldAlert, color: "text-emerald-600" },
                    { label: "Import & Export", href: "/import-export", icon: Plane, color: "text-indigo-600" },
                  ].map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <item.icon className={`h-4 w-4 ${item.color}`} />
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                  Switch Marketplace
                </p>
                <div className="space-y-1">
                  {ecosystemLinks.map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      target={link.external ? "_blank" : undefined}
                      rel={link.external ? "noopener noreferrer" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold hover:bg-slate-50 ${link.href === "/marketplace/b2b" ? "text-[#0d9488] bg-teal-50" : "text-slate-700"
                        }`}
                    >
                      <link.icon className="h-4 w-4 text-[#0d9488]" />
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </>
    );
  }

  if (isLocalMarketplace) {
    return (
      <>
        <nav className="fixed top-0 inset-x-0 z-50 bg-white border-b border-gray-100 shadow-sm transition-colors">
          <div className="mx-auto w-full max-w-[1600px]">
            {/* --- TOP BAR --- */}
            <div className="flex h-[62px] items-center justify-between gap-4 px-4 sm:px-6">

              {/* Left Logo and Switcher */}
              <div className="flex items-center gap-6">
                {/* Mobile hamburger */}
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-gray-700 lg:hidden"
                  aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                >
                  {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </button>

                {/* Logo */}
                <Link href="/" className="flex items-center gap-2 flex-shrink-0">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1a6b3c] text-white">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div className="block">
                    <span className="text-lg sm:text-xl font-extrabold text-[#0c244b] tracking-tight">
                      Trade<span className="text-[#1a6b3c]">Ethiopia</span>
                    </span>
                    <p className="text-[8px] sm:text-[9px] text-[#1a6b3c] leading-none -mt-0.5 font-semibold">
                      Gateway to Ethiopia&apos;s Digital Trade
                    </p>
                  </div>
                </Link>

                {/* Scope Switcher dropdown (Desktop only) */}
                <div className="hidden lg:block">
                  <MarketplaceSwitcher />
                </div>
              </div>

              {/* Center Search Bar (Desktop) */}
              <div className="hidden flex-1 max-w-xl lg:flex items-center">
                {isLocalMarketplace ? (
                  <form onSubmit={handleSearchSubmit} className="flex w-full items-center rounded-xl border border-gray-200 bg-white overflow-hidden focus-within:border-[#1a6b3c] focus-within:ring-1 focus-within:ring-[#1a6b3c] shadow-sm transition">
                    <div className="flex-1 flex items-center gap-2 px-3.5">
                      <Search className="h-4 w-4 text-gray-400 shrink-0" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search products, categories..."
                        className="w-full py-2.5 text-xs font-semibold text-gray-700 placeholder:text-gray-400 outline-none bg-transparent"
                      />
                    </div>
                    <div className="w-px h-6 bg-gray-200" />
                    <div className="flex items-center gap-1.5 px-3 select-none cursor-pointer relative shrink-0">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      <select
                        value={searchLocation}
                        onChange={(e) => setSearchLocation(e.target.value)}
                        className="text-xs font-black text-gray-700 outline-none bg-transparent appearance-none pr-5 cursor-pointer py-1.5"
                      >
                        <option value="All Locations">All Locations</option>
                        <option value="Bole">Bole</option>
                        <option value="CMC">CMC</option>
                        <option value="Summit">Summit</option>
                        <option value="Lebu">Lebu</option>
                        <option value="Megenagna">Megenagna</option>
                        <option value="Piassa">Piassa</option>
                        <option value="Adama">Adama</option>
                        <option value="Hawassa">Hawassa</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-gray-400 pointer-events-none absolute right-2" />
                    </div>
                    <button
                      type="submit"
                      className="flex items-center justify-center bg-[#1a6b3c] px-5 py-2.5 text-white transition hover:bg-[#15572f] shrink-0 font-bold text-xs cursor-pointer"
                    >
                      Search
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleSearchSubmit} className="flex w-full rounded-xl border border-gray-200 overflow-hidden focus-within:border-[#1a6b3c] focus-within:ring-1 focus-within:ring-[#1a6b3c] shadow-sm transition">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search products, categories, companies..."
                      className="flex-1 px-4 py-2.5 text-sm text-gray-700 placeholder:text-gray-400 outline-none"
                    />
                    <button
                      type="submit"
                      className="flex items-center justify-center bg-[#1a6b3c] px-6 py-2.5 text-white transition hover:bg-[#15572f]"
                    >
                      <Search className="h-4.5 w-4.5" />
                    </button>
                  </form>
                )}
              </div>

              {/* Right Side Links & Icons */}
              <div className="flex items-center gap-2 sm:gap-4">
                <Link
                  href="/onboarding/local-ecommerce"
                  className="hidden lg:inline-flex text-xs font-semibold text-gray-600 hover:text-[#1a6b3c] transition-colors"
                >
                  Sell on TradeEthiopia
                </Link>

                <div className="hidden h-4 w-px bg-gray-200 lg:block" />

                {/* Notifications */}
                <button
                  type="button"
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white leading-none">
                    3
                  </span>
                </button>

                {/* Wishlist */}
                <Link
                  href="/wishlist"
                  className="relative hidden sm:flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 transition-colors hover:bg-gray-50"
                  aria-label="Wishlist"
                >
                  <Heart className="h-5 w-5" />
                </Link>

                {/* Cart */}
                <Link
                  href="/cart"
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                  aria-label="Cart"
                >
                  <ShoppingBag className="h-5 w-5" />
                  {cartItemCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#16a34a] px-1 text-[9px] font-bold text-white leading-none">
                      {cartItemCount}
                    </span>
                  )}
                </Link>

                {/* User/Auth */}
                {session ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#1a6b3c] to-[#0c244b] text-xs font-bold text-white transition hover:opacity-90 shadow-sm"
                        aria-label="Open profile menu"
                      >
                        {avatarText}
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-72 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl"
                    >
                      <div className="flex items-center gap-3 rounded-xl px-2 py-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#1a6b3c] to-[#0c244b] text-xs font-bold text-white">
                          {avatarText}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-gray-900">
                            {userDisplayName}
                          </p>
                          <p className="truncate text-xs text-gray-500">
                            {session.user.email}
                          </p>
                        </div>
                      </div>
                      <AccountPackagePromo />
                      <DropdownMenuSeparator className="mx-1 my-2" />
                      {isAdmin && (
                        <>
                          <DropdownMenuItem
                            onClick={() => router.push("/dashboard/products")}
                            className="cursor-pointer rounded-lg px-3 py-2 text-sm font-bold text-[#1a6b3c]"
                          >
                            <LayoutDashboard className="h-4 w-4 text-[#1a6b3c]" />
                            B2B Products & Moderation
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => router.push("/dashboard")}
                            className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                          >
                            <LayoutDashboard className="h-4 w-4" />
                            Admin Dashboard
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="mx-1 my-2" />
                        </>
                      )}
                      <DropdownMenuItem
                        onClick={() => router.push("/mydashboard")}
                        className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        My Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="mx-1 my-2" />
                      <DropdownMenuItem
                        onClick={handleSignOut}
                        disabled={loading || isPending}
                        className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                      >
                        <LogOut className="h-4 w-4" />
                        {loading ? "Signing out..." : "Sign Out"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <>
                    {!isLocalMarketplace && (
                      <Link
                        href="/admin/login"
                        className="hidden sm:flex items-center gap-1.5 rounded-xl border border-[#1a6b3c]/30 bg-[#1a6b3c]/10 px-3.5 py-1.5 text-xs font-black text-[#1a6b3c] hover:bg-[#1a6b3c]/20 transition-all"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5" />
                        Admin Portal
                      </Link>
                    )}
                    <Link
                      href="/sign-in"
                      className="hidden lg:flex items-center gap-1.5 rounded-xl border border-[#1a6b3c]/30 bg-[#1a6b3c]/10 px-4 py-2 text-sm font-semibold text-[#1a6b3c] hover:bg-[#1a6b3c]/20 transition-colors"
                    >
                      <User className="h-4 w-4" />
                      Login
                    </Link>
                  </>
                )}
              </div>

            </div>

            {/* --- Mobile Search Bar & Switcher --- */}
            <div className="flex gap-2.5 px-4 pb-3 lg:hidden items-center">
              <div className="flex-1 flex items-center rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm">
                <Search className="h-4 w-4 text-gray-400 ml-3.5 flex-shrink-0" />
                <input
                  type="text"
                  placeholder="Search products, services, companies..."
                  className="flex-1 px-3 py-2 text-xs text-gray-700 placeholder:text-gray-400 outline-none"
                />
              </div>
              <button
                type="button"
                className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#1a6b3c] text-white hover:bg-[#15572f] shadow-sm transition active:scale-95"
                aria-label="Filter options"
              >
                <svg className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
              </button>
            </div>
            {/* --- SECONDARY NAVIGATION BAR (Desktop Links) --- */}
            <div className="relative hidden border-t border-gray-100 lg:block">
              <div className="flex h-11 items-center justify-between px-4 sm:px-6">
                <div className="flex items-center gap-1.5">
                  {[
                    { label: "Products", href: "/marketplace/local/products" },
                    { label: "Services", href: "#explore-services" },
                    { label: "Local B2B", href: "/marketplace/local/wholesale" },
                    { label: "Deals", href: "#promo-cards" },
                    { label: "New Arrivals", href: "#featured-products" },
                    { label: "Made in Ethiopia", href: "#why-buy-local" },
                  ].map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-all"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </nav>

        {/* Spacer for fixed nav */}
        <div className="h-[118px] lg:h-[106px]" />

        {/* Mobile Drawer */}
        <div
          className={`fixed inset-0 top-0 z-[60] transition-all duration-200 lg:hidden ${mobileMenuOpen ? "pointer-events-auto bg-black/45 opacity-100" : "pointer-events-none bg-black/0 opacity-0"
            }`}
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className={`absolute left-0 top-0 h-full w-[85%] max-w-sm overflow-y-auto bg-white p-5 shadow-2xl transition-transform duration-250 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
              }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <Link href="/" className="flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1a6b3c] text-white">
                  <Globe className="h-4 w-4" />
                </div>
                <span className="text-lg font-extrabold text-[#0c244b]">
                  Trade<span className="text-[#1a6b3c]">Ethiopia</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                  Marketplaces
                </p>
                <div className="space-y-1">
                  {ecosystemLinks.map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      target={link.external ? "_blank" : undefined}
                      rel={link.external ? "noopener noreferrer" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-gray-50 ${link.href === "/marketplace/local" ? "text-[#1a6b3c] bg-[#1a6b3c]/5" : "text-gray-700"
                        }`}
                    >
                      <link.icon className="h-4 w-4 text-[#1a6b3c]" />
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                  Navigation
                </p>
                <div className="space-y-1">
                  {[
                    { label: "Products", href: "/marketplace/local/products" },
                    { label: "Services", href: "#explore-services" },
                    { label: "Local B2B", href: "/marketplace/local/wholesale" },
                    { label: "Deals", href: "#promo-cards" },
                    { label: "New Arrivals", href: "#featured-products" },
                    { label: "Made in Ethiopia", href: "#why-buy-local" },
                  ].map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </>
    );
  }

  if (isAfricaMarketplace) {
    return (
      <>
        <nav className="fixed top-0 inset-x-0 z-50 bg-white border-b border-gray-100 shadow-sm transition-colors">
          <div className="mx-auto w-full max-w-[1600px]">
            {/* --- TOP BAR --- */}
            <div className="flex h-[62px] items-center justify-between gap-3 px-4 sm:px-6">

              {/* Left Logo and Switcher */}
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-gray-700 lg:hidden"
                  aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                >
                  {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </button>

                <Link href="/" className="flex items-center gap-2 flex-shrink-0">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1a6b3c] text-white">
                    <Earth className="h-5 w-5" />
                  </div>
                  <div className="block">
                    <span className="text-lg sm:text-xl font-extrabold text-[#0c244b] tracking-tight">
                      Trade<span className="text-[#1a6b3c]">Ethiopia</span>
                    </span>
                    <p className="text-[8px] sm:text-[9px] text-gray-400 leading-none -mt-0.5">
                      Gateway to Africa&apos;s Digital Trade
                    </p>
                  </div>
                </Link>

                <div className="hidden lg:block">
                  <MarketplaceSwitcher />
                </div>
              </div>

              {/* Center Search Bar (Desktop) */}
              <div className="hidden flex-1 max-w-xl lg:flex items-center">
                <form onSubmit={handleSearchSubmit} className="flex w-full rounded-xl border border-gray-200 overflow-hidden focus-within:border-[#1a6b3c] focus-within:ring-1 focus-within:ring-[#1a6b3c] shadow-sm transition">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products, companies, services..."
                    className="flex-1 px-4 py-2.5 text-sm text-gray-700 placeholder:text-gray-400 outline-none"
                  />
                  <button
                    type="submit"
                    className="flex items-center justify-center bg-[#1a6b3c] px-6 py-2.5 text-white transition hover:bg-[#15572f]"
                  >
                    <Search className="h-4.5 w-4.5" />
                  </button>
                </form>
              </div>

              {/* Right Side Links & Icons */}
              <div className="flex items-center gap-1 sm:gap-2.5">
                <Link
                  href="/onboarding/international-b2b"
                  className="hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-bold text-[#1a6b3c] hover:text-[#15572f] transition-colors"
                >
                  <Handshake className="h-3.5 w-3.5" />
                  Sell on TradeEthiopia
                </Link>

                <div className="hidden h-4 w-px bg-gray-200 lg:block" />

                <button
                  type="button"
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white leading-none">
                    3
                  </span>
                </button>

                <Link
                  href="/wishlist"
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 transition-colors hover:bg-gray-50"
                  aria-label="Wishlist"
                >
                  <Heart className="h-5 w-5" />
                </Link>

                <Link
                  href="/cart"
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                  aria-label="Cart"
                >
                  <ShoppingBag className="h-5 w-5" />
                  {cartItemCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#16a34a] px-1 text-[9px] font-bold text-white leading-none">
                      {cartItemCount}
                    </span>
                  )}
                </Link>

                {session ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#1a6b3c] to-[#0c244b] text-xs font-bold text-white transition hover:opacity-90 shadow-sm"
                        aria-label="Open profile menu"
                      >
                        {avatarText}
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-72 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl"
                    >
                      <div className="flex items-center gap-3 rounded-xl px-2 py-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#1a6b3c] to-[#0c244b] text-xs font-bold text-white">
                          {avatarText}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-gray-900">
                            {userDisplayName}
                          </p>
                          <p className="truncate text-xs text-gray-500">
                            {session.user.email}
                          </p>
                        </div>
                      </div>
                      <AccountPackagePromo />
                      <DropdownMenuSeparator className="mx-1 my-2" />
                      {isAdmin && (
                        <>
                          <DropdownMenuItem
                            onClick={() => router.push("/dashboard")}
                            className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                          >
                            <LayoutDashboard className="h-4 w-4" />
                            Admin Dashboard
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="mx-1 my-2" />
                        </>
                      )}
                      <DropdownMenuItem
                        onClick={() => router.push("/mydashboard")}
                        className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        My Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="mx-1 my-2" />
                      <DropdownMenuItem
                        onClick={handleSignOut}
                        disabled={loading || isPending}
                        className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                      >
                        <LogOut className="h-4 w-4" />
                        {loading ? "Signing out..." : "Sign Out"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <Link
                    href="/sign-in"
                    className="hidden lg:flex items-center gap-1.5 rounded-xl border border-[#1a6b3c]/30 bg-[#1a6b3c]/10 px-4 py-2 text-sm font-semibold text-[#1a6b3c] hover:bg-[#1a6b3c]/20 transition-colors"
                  >
                    <User className="h-4 w-4" />
                    Login
                  </Link>
                )}
              </div>

            </div>

            {/* Mobile Switcher (search bar is provided by the Africa marketplace page itself) */}

            {/* --- SECONDARY NAVIGATION BAR (Desktop) --- */}
            <div className="relative hidden border-t border-gray-100 lg:block">
              <div className="flex h-11 items-center gap-2 px-4 sm:px-6 overflow-x-auto">
                <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-hide">
                  {africaMarketplaceLinks.map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      className="rounded-md px-2.5 py-1.5 text-[11px] font-semibold text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-all whitespace-nowrap"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </nav>

        {/* Spacer for fixed nav */}
        <div className="h-[62px] lg:h-[106px]" />

        {/* Mobile Drawer */}
        <div
          className={`fixed inset-0 top-0 z-[60] transition-all duration-200 lg:hidden ${mobileMenuOpen ? "pointer-events-auto bg-black/45 opacity-100" : "pointer-events-none bg-black/0 opacity-0"
            }`}
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className={`absolute left-0 top-0 h-full w-[85%] max-w-sm overflow-y-auto bg-white p-5 shadow-2xl transition-transform duration-250 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
              }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <Link href="/" className="flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1a6b3c] text-white">
                  <Earth className="h-4 w-4" />
                </div>
                <span className="text-lg font-extrabold text-[#0c244b]">
                  Trade<span className="text-[#1a6b3c]">Ethiopia</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                  Africa Marketplace
                </p>
                <div className="space-y-1">
                  {africaMarketplaceLinks.map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                  Other Marketplaces
                </p>
                <div className="space-y-1">
                  {ecosystemLinks
                    .filter((link) => link.href !== "/marketplace/africa")
                    .slice(0, 3)
                    .map((link) => (
                      <Link
                        key={link.label}
                        href={link.href}
                        target={link.external ? "_blank" : undefined}
                        rel={link.external ? "noopener noreferrer" : undefined}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                      >
                        <link.icon className="h-4 w-4 text-[#1a6b3c]" />
                        {link.label}
                      </Link>
                    ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </>
    );
  }

  const isGlobalMarketplace = pathname?.startsWith("/global");

  if (isGlobalMarketplace) {
    return (
      <>
        <nav className="fixed top-0 inset-x-0 z-50 bg-white border-b border-gray-100 shadow-sm transition-colors">
          <div className="mx-auto w-full max-w-[1600px]">
            {/* --- TOP BAR --- */}
            <div className="flex h-[62px] items-center justify-between gap-3 px-4 sm:px-6">

              {/* Left Logo and Switcher */}
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-gray-700 lg:hidden"
                  aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                >
                  {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </button>

                <Link href="/" className="flex items-center gap-2 flex-shrink-0">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1a6b3c] text-white">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div className="block">
                    <span className="text-lg sm:text-xl font-extrabold text-[#0c244b] tracking-tight">
                      Trade<span className="text-[#1a6b3c]">Ethiopia</span>
                    </span>
                    <p className="text-[8px] sm:text-[9px] text-gray-400 leading-none -mt-0.5">
                      Gateway to Global Digital Trade
                    </p>
                  </div>
                </Link>

                <div className="hidden lg:block">
                  <MarketplaceSwitcher />
                </div>
              </div>

              {/* Center Search Bar (Desktop) */}
              <div className="hidden flex-1 max-w-xl lg:flex items-center">
                <form onSubmit={handleSearchSubmit} className="flex w-full rounded-xl border border-gray-200 overflow-hidden focus-within:border-[#1a6b3c] focus-within:ring-1 focus-within:ring-[#1a6b3c] shadow-sm transition">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products, companies, services..."
                    className="flex-1 px-4 py-2.5 text-sm text-gray-700 placeholder:text-gray-400 outline-none"
                  />
                  <button
                    type="submit"
                    className="flex items-center justify-center bg-[#1a6b3c] px-6 py-2.5 text-white transition hover:bg-[#15572f]"
                  >
                    <Search className="h-4.5 w-4.5" />
                  </button>
                </form>
              </div>

              {/* Right Side Links & Icons */}
              <div className="flex items-center gap-1 sm:gap-2.5">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-bold text-[#1a6b3c] hover:text-[#15572f] transition-colors"
                    >
                      <Handshake className="h-3.5 w-3.5" />
                      Sell on TradeEthiopia
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64 rounded-2xl p-2 border-gray-200 shadow-xl">
                    <p className="px-3 pt-1.5 pb-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                      Choose your selling track
                    </p>
                    {sellerTracks.map((track) => (
                      <DropdownMenuItem key={track.key} asChild className="cursor-pointer rounded-lg">
                        <Link href={track.href} className="flex items-center gap-2.5 px-1 py-1.5 text-sm font-medium text-gray-900">
                          <track.icon className="h-4 w-4 text-[#1a6b3c]" />
                          {track.title}
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>

                <div className="hidden h-4 w-px bg-gray-200 lg:block" />

                <button
                  type="button"
                  className="hidden xl:inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>English</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white leading-none">
                    3
                  </span>
                </button>

                <Link
                  href="/wishlist"
                  className="relative hidden sm:flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 transition-colors hover:bg-gray-50"
                  aria-label="Wishlist"
                >
                  <Heart className="h-5 w-5" />
                </Link>

                <Link
                  href="/cart"
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                  aria-label="Cart"
                >
                  <ShoppingBag className="h-5 w-5" />
                  {cartItemCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#16a34a] px-1 text-[9px] font-bold text-white leading-none">
                      {cartItemCount}
                    </span>
                  )}
                </Link>

                {session ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#1a6b3c] to-[#0c244b] text-xs font-bold text-white transition hover:opacity-90 shadow-sm"
                        aria-label="Open profile menu"
                      >
                        {avatarText}
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-72 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl"
                    >
                      <div className="flex items-center gap-3 rounded-xl px-2 py-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#1a6b3c] to-[#0c244b] text-xs font-bold text-white">
                          {avatarText}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-gray-900">
                            {userDisplayName}
                          </p>
                          <p className="truncate text-xs text-gray-500">
                            {session.user.email}
                          </p>
                        </div>
                      </div>
                      <AccountPackagePromo />
                      <DropdownMenuSeparator className="mx-1 my-2" />
                      {isAdmin && (
                        <>
                          <DropdownMenuItem
                            onClick={() => router.push("/dashboard")}
                            className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                          >
                            <LayoutDashboard className="h-4 w-4" />
                            Admin Dashboard
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="mx-1 my-2" />
                        </>
                      )}
                      <DropdownMenuItem
                        onClick={() => router.push("/mydashboard")}
                        className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        My Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="mx-1 my-2" />
                      <DropdownMenuItem
                        onClick={handleSignOut}
                        disabled={loading || isPending}
                        className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                      >
                        <LogOut className="h-4 w-4" />
                        {loading ? "Signing out..." : "Sign Out"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <Link
                    href="/sign-in"
                    className="hidden lg:flex items-center gap-1.5 rounded-xl border border-[#1a6b3c]/30 bg-[#1a6b3c]/10 px-4 py-2 text-sm font-semibold text-[#1a6b3c] hover:bg-[#1a6b3c]/20 transition-colors"
                  >
                    <User className="h-4 w-4" />
                    Login
                  </Link>
                )}
              </div>

            </div>

            {/* Mobile Switcher (search bars are provided by individual marketplace pages) */}

            {/* --- SECONDARY NAVIGATION BAR (Desktop) --- */}
            <div className="relative hidden border-t border-gray-100 lg:block">
              <div className="flex h-11 items-center gap-2 px-4 sm:px-6 overflow-x-auto">
                <DropdownMenu open={globalCategoriesDropdownOpen} onOpenChange={setGlobalCategoriesDropdownOpen}>
                  <div
                    onMouseEnter={() => setGlobalCategoriesDropdownOpen(true)}
                    onMouseLeave={() => setGlobalCategoriesDropdownOpen(false)}
                    className="relative inline-block"
                  >
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="flex items-center gap-1.5 rounded-md bg-[#1a6b3c] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#15572f] flex-shrink-0 mr-2 cursor-pointer"
                      >
                        <Menu className="h-3.5 w-3.5" />
                        All Categories
                        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${globalCategoriesDropdownOpen ? "rotate-180" : ""}`} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" sideOffset={6} className="w-64 rounded-2xl p-2 border-gray-200 shadow-xl z-50">
                      <p className="px-2 pt-1 pb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#1a6b3c]">
                        Global Marketplace Categories
                      </p>
                      {GLOBAL_TOP_CATEGORIES.map((cat) => (
                        <DropdownMenuItem key={cat.label} asChild className="cursor-pointer rounded-lg hover:bg-emerald-50">
                          <Link
                            href={globalCategoryHref(cat.searchTerm)}
                            onClick={() => setGlobalCategoriesDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-1 py-1.5 text-xs font-semibold text-gray-800 hover:text-[#1a6b3c]"
                          >
                            <cat.icon className="h-4 w-4 text-[#1a6b3c] shrink-0" />
                            {cat.label}
                          </Link>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </div>
                </DropdownMenu>

                <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-hide">
                  {globalMarketplaceLinks.map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      className="rounded-md px-2.5 py-1.5 text-[11px] font-semibold text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-all whitespace-nowrap"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </nav>

        {/* Spacer for fixed nav */}
        <div className="h-[62px] lg:h-[106px]" />

        {/* Mobile Drawer */}
        <div
          className={`fixed inset-0 top-0 z-[60] transition-all duration-200 lg:hidden ${mobileMenuOpen ? "pointer-events-auto bg-black/45 opacity-100" : "pointer-events-none bg-black/0 opacity-0"
            }`}
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className={`absolute left-0 top-0 h-full w-[85%] max-w-sm overflow-y-auto bg-white p-5 shadow-2xl transition-transform duration-250 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
              }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <Link href="/" className="flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1a6b3c] text-white">
                  <Globe className="h-4 w-4" />
                </div>
                <span className="text-lg font-extrabold text-[#0c244b]">
                  Trade<span className="text-[#1a6b3c]">Ethiopia</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                  Global Marketplace
                </p>
                <div className="space-y-1">
                  {globalMarketplaceLinks.map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                  Other Marketplaces
                </p>
                <div className="space-y-1">
                  {ecosystemLinks
                    .filter((link) => link.href !== "/global")
                    .slice(0, 3)
                    .map((link) => (
                      <Link
                        key={link.label}
                        href={link.href}
                        target={link.external ? "_blank" : undefined}
                        rel={link.external ? "noopener noreferrer" : undefined}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                      >
                        <link.icon className="h-4 w-4 text-[#1a6b3c]" />
                        {link.label}
                      </Link>
                    ))}
                </div>
              </div>

              <div>
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                  Seller
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setMobileMegaModal("seller");
                  }}
                  className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Sell on TradeEthiopia
                </button>
              </div>

              {!session ? (
                <div className="pt-2">
                  <Link
                    href="/sign-in"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1a6b3c] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#15572f]"
                  >
                    <User className="h-4 w-4" />
                    Login to Your Account
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    setMobileMenuOpen(false);
                    await handleSignOut();
                  }}
                  disabled={loading || isPending}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  <LogOut className="h-4 w-4" />
                  {loading ? "Signing out..." : "Sign Out"}
                </button>
              )}
            </div>
          </aside>
        </div>

        {/* Mobile "Sell on TradeEthiopia" Modal */}
        <div
          className={`fixed inset-0 z-[80] transition-all duration-200 lg:hidden ${mobileMegaModal ? "pointer-events-auto bg-black/50 opacity-100" : "pointer-events-none bg-black/0 opacity-0"
            }`}
          onClick={() => setMobileMegaModal(null)}
        >
          <div className="flex h-full w-full items-center justify-center p-4">
            <div
              className={`w-[92%] max-w-lg max-h-[70vh] overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl transition-all duration-200 ${mobileMegaModal ? "scale-100 opacity-100" : "scale-95 opacity-0"
                }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-gray-900">Sell on TradeEthiopia</h3>
                <button
                  type="button"
                  onClick={() => setMobileMegaModal(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 text-gray-600"
                  aria-label="Close modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3">
                {sellerTracks.map((track) => (
                  <Link
                    key={track.key}
                    href={track.href}
                    onClick={() => setMobileMegaModal(null)}
                    className="block"
                  >
                    <MegaColumn
                      title={track.title}
                      icon={<track.icon className="h-5 w-5" />}
                      items={track.items}
                    />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <nav className="fixed top-0 inset-x-0 z-50 bg-white shadow-sm">
        {/* ═══ TOP BAR ═══ */}
        <div className="mx-auto w-full max-w-[1500px]">
          <div className="flex h-[64px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">

            {/* Mobile hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-gray-700 lg:hidden"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>

            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 flex-shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1a6b3c] text-white">
                <Globe className="h-5 w-5" />
              </div>
              <div className="block">
                <span className="text-lg sm:text-xl font-extrabold text-[#0c244b] tracking-tight">
                  Trade<span className="text-[#1a6b3c]">Ethiopia</span>
                </span>
                <p className="text-[8px] sm:text-[9px] text-gray-400 leading-none -mt-0.5">
                  Gateway to Ethiopia&apos;s Digital Trade
                </p>
              </div>
            </Link>

            {/* Search bar (Desktop) */}
            <div className="hidden flex-1 max-w-2xl lg:flex items-center">
              <form onSubmit={handleSearchSubmit} className="flex w-full rounded-lg border border-gray-300 overflow-hidden focus-within:border-[#1a6b3c] focus-within:ring-1 focus-within:ring-[#1a6b3c]">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      suppressHydrationWarning
                      className="flex items-center gap-1 border-r border-gray-300 bg-gray-50 px-3 py-2.5 text-xs font-medium text-gray-600 hover:bg-gray-100 transition whitespace-nowrap"
                    >
                      All
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-48">
                    <DropdownMenuItem>All Categories</DropdownMenuItem>
                    <DropdownMenuItem>Products</DropdownMenuItem>
                    <DropdownMenuItem>Companies</DropdownMenuItem>
                    <DropdownMenuItem>Services</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, companies, services..."
                  className="flex-1 px-4 py-2.5 text-sm text-gray-700 placeholder:text-gray-400 outline-none"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1.5 bg-[#0c244b] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#152e5a]"
                >
                  <Search className="h-4 w-4" />
                  Search
                </button>
              </form>
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-1 sm:gap-2">
              {/* Language (desktop) */}
              <button
                type="button"
                className="hidden items-center gap-1 rounded-lg px-2 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 xl:flex"
              >
                <span aria-hidden>🇪🇹</span>
                <span>EN</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {/* Support (desktop) */}
              <Link
                href="/support"
                className="hidden items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 xl:flex"
              >
                <HelpCircle className="h-4 w-4" />
                Support
              </Link>

              {/* Call Center (desktop) */}
              <div className="hidden items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-gray-600 xl:flex">
                <Phone className="h-4 w-4 text-[#1a6b3c]" />
                <div>
                  <p className="text-sm font-bold text-[#0c244b] leading-none">9665</p>
                  <p className="text-[9px] text-gray-400">Call Center</p>
                </div>
              </div>

              {/* Notifications (mobile) */}
              <button
                type="button"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 lg:hidden"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                  3
                </span>
              </button>

              {/* Messages (mobile) */}
              <button
                type="button"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 lg:hidden"
                aria-label="Messages"
              >
                <MessageCircle className="h-5 w-5" />
              </button>

              {/* Login / Register */}
              {session ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#1a6b3c] to-[#0c244b] text-xs font-bold text-white transition hover:opacity-90"
                      aria-label="Open profile menu"
                    >
                      {avatarText}
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-72 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl"
                  >
                    <div className="flex items-center gap-3 rounded-xl px-2 py-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#1a6b3c] to-[#0c244b] text-xs font-bold text-white">
                        {avatarText}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-900">
                          {userDisplayName}
                        </p>
                        <p className="truncate text-xs text-gray-500">
                          {session.user.email}
                        </p>
                      </div>
                      </div>
                    <AccountPackagePromo />
                    <DropdownMenuSeparator className="mx-1 my-2" />
                    {isAdmin ? (
                      <DropdownMenuItem
                        onClick={() => router.push("/dashboard")}
                        className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        Dashboard
                      </DropdownMenuItem>
                    ) : null}
                    {isAdmin ? <DropdownMenuSeparator className="mx-1 my-2" /> : null}
                    <DropdownMenuItem
                      onClick={() => router.push("/mydashboard")}
                      className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      My Dashboard
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="mx-1 my-2" />
                    <DropdownMenuItem
                      onClick={handleSignOut}
                      disabled={loading || isPending}
                      className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-900"
                    >
                      <LogOut className="h-4 w-4" />
                      {loading ? "Signing out..." : "Sign Out"}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link
                  href="/sign-in"
                  className="hidden items-center gap-1.5 rounded-xl border border-[#1a6b3c]/30 bg-[#1a6b3c]/10 px-4 py-2 text-sm font-semibold text-[#1a6b3c] hover:bg-[#1a6b3c]/20 transition-colors lg:flex"
                >
                  <User className="h-4 w-4" />
                  Login
                </Link>
              )}
            </div>
          </div>

          {/* ═══ Mobile Search Bar (hidden on marketplace pages that provide their own search bar) ═══ */}
          {showMobileNavSearch && (
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 px-4 pb-3 lg:hidden">
              <div className="flex flex-1 items-center rounded-full border border-gray-300 bg-white overflow-hidden focus-within:border-[#1a6b3c]">
                <Search className="h-4 w-4 text-gray-400 ml-4 flex-shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, companies, services..."
                  className="flex-1 px-3 py-2.5 text-xs text-gray-700 placeholder:text-gray-400 outline-none"
                />
              </div>
              <button
                type="submit"
                className="flex-shrink-0 rounded-full bg-[#1a6b3c] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#15572f]"
              >
                Search
              </button>
            </form>
          )}

          {/* ═══ SECONDARY NAVIGATION BAR (Desktop) ═══ */}
          <div
            className="relative hidden border-t border-gray-100 lg:block"
            onMouseLeave={() => setActiveMega(null)}
          >
            <div className="flex h-11 items-center gap-1 px-4 sm:px-6 lg:px-10 overflow-x-auto">
              {/* All Categories Dropdown Button (Hover + Touch Active Live Dropdown) */}
              <DropdownMenu open={mainCategoriesDropdownOpen} onOpenChange={setMainCategoriesDropdownOpen}>
                <div
                  onMouseEnter={() => setMainCategoriesDropdownOpen(true)}
                  onMouseLeave={() => setMainCategoriesDropdownOpen(false)}
                  className="relative inline-block"
                >
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0c244b] via-[#103063] to-[#0c244b] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:shadow-md hover:from-[#152e5a] hover:to-[#103063] transition-all duration-200 flex-shrink-0 mr-3 border border-white/10 active:scale-95 cursor-pointer"
                    >
                      <Menu className="h-4 w-4 text-emerald-400" />
                      <span>All Categories</span>
                      <ChevronDown className={`h-3.5 w-3.5 text-slate-300 transition-transform duration-200 ${mainCategoriesDropdownOpen ? "rotate-180" : ""}`} />
                    </button>
                  </DropdownMenuTrigger>
                  
                  <DropdownMenuContent
                    align="start"
                    sideOffset={8}
                    className="w-[520px] rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl z-50 grid grid-cols-2 gap-4 animate-in fade-in-50 zoom-in-95"
                  >
                    {/* Column 1: Local & Consumer Categories */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between px-2 pb-1 border-b border-slate-100">
                        <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#1a6b3c] flex items-center gap-1.5">
                          <Store className="h-3.5 w-3.5 text-[#1a6b3c]" />
                          Local Marketplace
                        </p>
                        <Link
                          href="/marketplace/local"
                          onClick={() => setMainCategoriesDropdownOpen(false)}
                          className="text-[10px] font-bold text-slate-400 hover:text-[#1a6b3c] transition"
                        >
                          Explore &rarr;
                        </Link>
                      </div>
                      <div className="space-y-0.5 pt-1">
                        {LOCAL_MARKETPLACE_CATEGORIES.slice(0, 7).map((cat) => {
                          const Icon = cat.icon;
                          return (
                            <DropdownMenuItem key={cat.id} asChild className="cursor-pointer rounded-xl hover:bg-emerald-50/80 focus:bg-emerald-50">
                              <Link
                                href={getCategoryHref("local", cat.id)}
                                onClick={() => setMainCategoriesDropdownOpen(false)}
                                className="flex items-center gap-2.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#1a6b3c] transition-colors"
                              >
                                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-100/60 text-[#1a6b3c] shrink-0">
                                  <Icon className="h-3.5 w-3.5" />
                                </div>
                                <span className="truncate">{cat.label}</span>
                              </Link>
                            </DropdownMenuItem>
                          );
                        })}
                      </div>
                    </div>

                    {/* Column 2: B2B Wholesale & Global Categories */}
                    <div className="space-y-2 border-l border-slate-100 pl-3">
                      <div className="flex items-center justify-between px-2 pb-1 border-b border-slate-100">
                        <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#0d9488] flex items-center gap-1.5">
                          <Handshake className="h-3.5 w-3.5 text-[#0d9488]" />
                          B2B & Global Trade
                        </p>
                        <Link
                          href="/marketplace/b2b"
                          onClick={() => setMainCategoriesDropdownOpen(false)}
                          className="text-[10px] font-bold text-slate-400 hover:text-[#0d9488] transition"
                        >
                          Explore &rarr;
                        </Link>
                      </div>
                      <div className="space-y-0.5 pt-1">
                        {B2B_MARKETPLACE_CATEGORIES.slice(0, 7).map((cat) => {
                          const Icon = cat.icon;
                          return (
                            <DropdownMenuItem key={cat.id} asChild className="cursor-pointer rounded-xl hover:bg-teal-50/80 focus:bg-teal-50">
                              <Link
                                href={getCategoryHref("b2b", cat.id)}
                                onClick={() => setMainCategoriesDropdownOpen(false)}
                                className="flex items-center gap-2.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#0d9488] transition-colors"
                              >
                                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-teal-100/60 text-[#0d9488] shrink-0">
                                  <Icon className="h-3.5 w-3.5" />
                                </div>
                                <span className="truncate">{cat.label}</span>
                              </Link>
                            </DropdownMenuItem>
                          );
                        })}
                      </div>
                    </div>

                    {/* Bottom Footer Link */}
                    <div className="col-span-2 pt-2.5 border-t border-slate-100 flex items-center justify-between bg-slate-50/80 -mx-4 -mb-4 px-4 py-2.5 rounded-b-2xl">
                      <Link
                        href="/categories"
                        onClick={() => setMainCategoriesDropdownOpen(false)}
                        className="text-xs font-extrabold text-[#0c244b] hover:text-[#1a6b3c] flex items-center gap-1 transition"
                      >
                        View All Categories Directory &rarr;
                      </Link>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                        5,000+ Verified Listings
                      </span>
                    </div>
                  </DropdownMenuContent>
                </div>
              </DropdownMenu>

              {/* Ecosystem links */}
              <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-hide">
                {ecosystemLinks.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    target={link.external ? "_blank" : undefined}
                    rel={link.external ? "noopener noreferrer" : undefined}
                    className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 whitespace-nowrap flex-shrink-0"
                  >
                    <link.icon className="h-3.5 w-3.5 text-[#1a6b3c]" />
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Mega menu dropdowns */}
            <div
              className={`absolute inset-x-0 top-full origin-top transition-all duration-250 ${activeMega ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0"
                }`}
              onMouseEnter={() => {
                if (activeMega) setActiveMega(activeMega);
              }}
            >
              <div className="border-y border-gray-200 bg-white px-4 py-6 shadow-2xl sm:px-6 lg:px-10">
                {activeMega === "seller" ? <SellerMegaMenu setActiveMega={setActiveMega} /> : null}
                {activeMega === "service" ? <CustomerServiceMegaMenu /> : null}
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Spacer for fixed nav */}
      <div className={`${showMobileNavSearch ? "h-[118px]" : "h-[64px]"} bg-white lg:h-[108px]`} />

      {/* ═══ Mobile Drawer ═══ */}
      <div
        className={`fixed inset-0 top-0 z-[60] transition-all duration-200 lg:hidden ${mobileMenuOpen ? "pointer-events-auto bg-black/45 opacity-100" : "pointer-events-none bg-black/0 opacity-0"
          }`}
        onClick={() => setMobileMenuOpen(false)}
      >
        <aside
          className={`absolute left-0 top-0 h-full w-[85%] max-w-sm overflow-y-auto bg-white p-5 shadow-2xl transition-transform duration-250 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
            }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-6">
            <Link href="/" className="flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1a6b3c] text-white">
                <Globe className="h-4 w-4" />
              </div>
              <span className="text-lg font-extrabold text-[#0c244b]">
                Trade<span className="text-[#1a6b3c]">Ethiopia</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-6">
            <div>
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                Marketplaces
              </p>
              <div className="space-y-1">
                {ecosystemLinks.slice(0, 4).map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    <link.icon className="h-4 w-4 text-[#1a6b3c]" />
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                Services
              </p>
              <div className="space-y-1">
                {ecosystemLinks.slice(4).map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    <link.icon className="h-4 w-4 text-[#0c244b]" />
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                Seller
              </p>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setMobileMegaModal("seller");
                }}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Become a Seller
              </button>
            </div>

            {!session ? (
              <div className="pt-2">
                <Link
                  href="/sign-in"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1a6b3c] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#15572f]"
                >
                  <User className="h-4 w-4" />
                  Login to Your Account
                </Link>
              </div>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  setMobileMenuOpen(false);
                  await handleSignOut();
                }}
                disabled={loading || isPending}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                <LogOut className="h-4 w-4" />
                {loading ? "Signing out..." : "Sign Out"}
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* ═══ Mobile Mega Modals ═══ */}
      <div
        className={`fixed inset-0 z-[80] transition-all duration-200 lg:hidden ${mobileMegaModal ? "pointer-events-auto bg-black/50 opacity-100" : "pointer-events-none bg-black/0 opacity-0"
          }`}
        onClick={() => setMobileMegaModal(null)}
      >
        <div className="flex h-full w-full items-center justify-center p-4">
          <div
            className={`w-[92%] max-w-lg max-h-[70vh] overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl transition-all duration-200 ${mobileMegaModal ? "scale-100 opacity-100" : "scale-95 opacity-0"
              }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900">
                {mobileMegaModal === "seller" ? "Become a Seller" : "Customer Service"}
              </h3>
              <button
                type="button"
                onClick={() => setMobileMegaModal(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 text-gray-600"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {mobileMegaModal === "seller" ? (
              <div className="space-y-3">
                {sellerTracks.map((track) => (
                  <Link
                    key={track.key}
                    href={track.href}
                    onClick={() => setMobileMegaModal(null)}
                    className="block"
                  >
                    <MegaColumn
                      title={track.title}
                      icon={<track.icon className="h-5 w-5" />}
                      items={track.items}
                    />
                  </Link>
                ))}
              </div>
            ) : null}
            {mobileMegaModal === "service" ? (
              <div className="space-y-3">
                <ServiceCard title="For buyers" icon={<ShoppingBag className="h-6 w-6" />} />
                <ServiceCard title="For suppliers" icon={<Store className="h-6 w-6" />} />
                <div className="rounded-xl border border-gray-200 p-4">
                  <ul className="space-y-3 text-sm font-medium text-gray-900">
                    <li className="flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-gray-500" /> Open a dispute</li>
                    <li className="flex items-center gap-2"><FileWarning className="h-4 w-4 text-gray-500" /> Report IPR infringement</li>
                    <li className="flex items-center gap-2"><Scale className="h-4 w-4 text-gray-500" /> Report abuse</li>
                  </ul>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}

/* ═══ Sub-components ═══ */

function SellerMegaMenu({ setActiveMega }: { setActiveMega: (val: "seller" | "service" | null) => void }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-gradient-to-br from-gray-50 to-white p-5">
      <div className="mb-4">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400">
          Seller Onboarding
        </p>
        <h3 className="mt-1 text-lg font-bold text-gray-900">Choose Your Selling Track</h3>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {sellerTracks.map((track) => {
          const Icon = track.icon;
          return (
            <Link
              key={track.key}
              href={track.href}
              onClick={() => setActiveMega(null)}
              className="group relative overflow-hidden rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-green-200 hover:shadow-md"
            >
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f5ed] text-[#1a6b3c]">
                <Icon className="h-5 w-5" />
              </div>
              <p className="text-base font-semibold text-gray-900">{track.title}</p>
              <p className="mt-1 text-sm text-gray-500">{track.description}</p>
              <ul className="mt-3 space-y-1 text-sm text-gray-600">
                {track.items.slice(0, 2).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="mt-3 text-sm font-semibold text-[#1a6b3c]">Open onboarding</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function CustomerServiceMegaMenu() {
  return (
    <div className="grid grid-cols-[1fr_1fr_280px] gap-5">
      <ServiceCard title="For buyers" icon={<ShoppingBag className="h-6 w-6" />} />
      <ServiceCard title="For suppliers" icon={<Store className="h-6 w-6" />} />
      <div className="rounded-xl border border-gray-200 p-4">
        <ul className="space-y-3 text-sm font-medium text-gray-900">
          <li className="flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-gray-500" /> Open a dispute</li>
          <li className="flex items-center gap-2"><FileWarning className="h-4 w-4 text-gray-500" /> Report IPR infringement</li>
          <li className="flex items-center gap-2"><Scale className="h-4 w-4 text-gray-500" /> Report abuse</li>
        </ul>
      </div>
    </div>
  );
}

function MegaColumn({
  title,
  icon,
  items,
}: {
  title: string;
  icon: ReactNode;
  items: readonly string[];
}) {
  return (
    <div className="rounded-xl border border-gray-200 p-4">
      <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
        {icon}
        {title}
      </p>
      <ul className="space-y-2 text-sm text-gray-600">
        {items.map((item) => (
          <li key={item} className="transition-colors hover:text-gray-900">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ServiceCard({ title, icon }: { title: string; icon: ReactNode }) {
  return (
    <div className="flex min-h-[120px] items-center justify-center rounded-xl border border-gray-200 bg-gray-50 p-5">
      <div className="text-center">
        <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-700 shadow-sm">
          {icon}
        </div>
        <p className="text-sm font-semibold text-gray-900">{title}</p>
      </div>
    </div>
  );
}
