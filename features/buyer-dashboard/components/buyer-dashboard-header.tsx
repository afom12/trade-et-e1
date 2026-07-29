"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTheme } from "next-themes";
import { authClient } from "@/lib/auth-client";
import {
  Globe,
  Search,
  Phone,
  HelpCircle,
  ChevronDown,
  Menu,
  X,
  Store,
  Earth,
  Handshake,
  Package,
  GraduationCap,
  Briefcase,
  Plane,
  Compass,
  Coffee,
  Tv,
  LayoutDashboard,
  LogOut,
  MoonStar,
  Sun,
  ShieldCheck,
  Tag,
  Grid,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const categoryList = [
  { label: "Agriculture & Food", href: "/marketplace/local/products?category=Agriculture" },
  { label: "Coffee & Spices", href: "/bunatale" },
  { label: "Textiles & Apparel", href: "/marketplace/local/products?category=Textiles" },
  { label: "Leather & Footwear", href: "/marketplace/local/products?category=Leather" },
  { label: "Minerals & Gemstones", href: "/global/products?category=Minerals" },
  { label: "Electronics & Tech", href: "/marketplace/local/products?category=Electronics" },
  { label: "Construction & Hardware", href: "/marketplace/local/products?category=Construction" },
  { label: "Handicrafts & Cultural", href: "/marketplace/local/products?category=Handicrafts" },
];

const ecosystemLinks = [
  { icon: Store, label: "Local Marketplace", href: "/marketplace/local" },
  { icon: Earth, label: "Africa Marketplace", href: "/marketplace/africa" },
  { icon: Globe, label: "Global Marketplace", href: "/global" },
  { icon: Handshake, label: "B2B Trade", href: "/marketplace/b2b" },
  { icon: Package, label: "Import Export", href: "/import-export" },
  { icon: GraduationCap, label: "Tesbinn Training", href: "https://tesbinn.com", external: true },
  { icon: Briefcase, label: "Enisra Jobs", href: "https://enisra.com", external: true },
  { icon: Plane, label: "Expo", href: "/expo" },
  { icon: Compass, label: "ShebaLandTour", href: "https://www.shebalandtour.com", external: true },
  { icon: Coffee, label: "BunaTale Coffee", href: "https://www.bunatalecoffee.com", external: true },
  { icon: Tv, label: "TradEx TV Media", href: "https://www.tradextv.com", external: true },
];

export function BuyerDashboardHeader() {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchCategory, setSearchCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [signOutLoading, setSignOutLoading] = useState(false);

  const currentTheme = theme === "system" ? "light" : theme;
  const userDisplayName = session?.user.name?.trim() || session?.user.email || "Buyer Account";
  const userEmail = session?.user.email || "";
  const isAdmin = (session?.user as { role?: string | null } | undefined)?.role?.toLowerCase() === "admin";
  const avatarText = userDisplayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "TE";

  const handleSignOut = async () => {
    setSignOutLoading(true);
    await authClient.signOut();
    setSignOutLoading(false);
    router.push("/sign-in");
    router.refresh();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    const query = encodeURIComponent(searchQuery.trim());
    if (searchCategory === "Local B2B") {
      router.push(`/marketplace/local/products?q=${query}`);
    } else if (searchCategory === "B2B Trade") {
      router.push(`/marketplace/b2b?q=${query}`);
    } else if (searchCategory === "Africa") {
      router.push(`/marketplace/africa?q=${query}`);
    } else {
      router.push(`/global/products?q=${query}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-slate-200 shadow-xs dark:bg-[#0b1120] dark:border-slate-800">
      <div className="mx-auto w-full max-w-[1600px]">
        {/* ── TOP BAR (Row 1) ── */}
        <div className="flex h-[68px] items-center justify-between gap-3 px-4 sm:px-6">

          {/* Left: Mobile Menu Trigger + Brand Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open mobile menu"
            >
              <Menu className="h-6 w-6" />
            </button>

            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1a6b3c] text-white shadow-xs group-hover:bg-[#15572f] transition-colors">
                <Globe className="h-5.5 w-5.5" />
              </div>
              <div className="block leading-none">
                <span className="text-xl font-black text-[#0c244b] dark:text-white tracking-tight">
                  Trade<span className="text-[#1a6b3c] dark:text-emerald-400">Ethiopia</span>
                </span>
                <p className="text-[9.5px] font-semibold text-[#1a6b3c] dark:text-emerald-400 leading-tight mt-0.5">
                  Gateway to Ethiopia&apos;s Digital Trade
                </p>
              </div>
            </Link>
          </div>

          {/* Center: Search Bar (Desktop & Tablet) */}
          <div className="hidden lg:flex flex-1 max-w-2xl items-center mx-4">
            <form
              onSubmit={handleSearchSubmit}
              className="flex w-full items-center rounded-2xl border border-slate-200 bg-white dark:bg-slate-900 dark:border-slate-700 overflow-hidden shadow-2xs focus-within:border-[#0c244b] dark:focus-within:border-emerald-500 transition"
            >
              {/* Category Dropdown Selector */}
              <div className="relative shrink-0 border-r border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/80">
                <select
                  value={searchCategory}
                  onChange={(e) => setSearchCategory(e.target.value)}
                  className="h-10 appearance-none bg-transparent pl-3.5 pr-7 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none cursor-pointer"
                >
                  <option value="All">All</option>
                  <option value="Global">Global Marketplace</option>
                  <option value="Local B2B">Local B2B</option>
                  <option value="B2B Trade">B2B Trade</option>
                  <option value="Africa">Africa Marketplace</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-3.5 h-3.5 w-3.5 text-slate-400" />
              </div>

              {/* Text Input */}
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, companies, services..."
                className="w-full h-10 px-4 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 bg-transparent outline-none"
              />

              {/* Navy Search Button */}
              <button
                type="submit"
                className="h-10 bg-[#0c244b] hover:bg-[#081b38] text-white px-5 flex items-center justify-center gap-1.5 font-bold text-xs shrink-0 transition"
              >
                <Search className="h-4 w-4" />
                <span>Search</span>
              </button>
            </form>
          </div>

          {/* Right: Controls (ET EN, Support, Call Center, Profile Avatar) */}
          <div className="flex items-center gap-3 sm:gap-5 shrink-0">

            {/* Language Switcher Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="hidden xl:flex items-center gap-1 text-xs font-bold text-slate-700 hover:text-[#1a6b3c] dark:text-slate-200 dark:hover:text-emerald-400 transition"
                >
                  <span className="text-sm">🇪🇹</span>
                  <span>ET EN</span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-36 rounded-xl">
                <DropdownMenuItem className="cursor-pointer text-xs font-medium">🇪🇹 English (EN)</DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer text-xs font-medium">🇪🇹 Amharic (አማርኛ)</DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer text-xs font-medium">🇪🇹 Oromiffa (Afaan Oromoo)</DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer text-xs font-medium">🇪🇹 Tigrinya (ትግርኛ)</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Back to Home */}
            <Link
              href="/"
              className="hidden md:flex items-center rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:border-slate-300 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
            >
              Back to Home
            </Link>

            {/* Support Link */}
            <Link
              href="/support"
              className="hidden md:flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-[#1a6b3c] dark:text-slate-300 dark:hover:text-emerald-400 transition"
            >
              <HelpCircle className="h-4 w-4 text-slate-500" />
              <span>Support</span>
            </Link>

            {/* Call Center Hotline */}
            <div className="hidden sm:flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-[#1a6b3c] dark:bg-emerald-950 dark:text-emerald-400">
                <Phone className="h-4 w-4" />
              </div>
              <div className="leading-tight text-left">
                <span className="block text-xs font-extrabold text-[#0c244b] dark:text-white">9665</span>
                <span className="block text-[9px] font-semibold text-slate-500 dark:text-slate-400">Call Center</span>
              </div>
            </div>

            <div className="hidden h-5 w-px bg-slate-200 dark:bg-slate-700 sm:block" />

            {/* Profile Avatar Badge & Dropdown */}
            {session ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0c244b] hover:bg-[#1a6b3c] text-white text-xs font-extrabold shadow-sm transition-all transform hover:scale-105 active:scale-95"
                    aria-label="Open user profile menu"
                  >
                    {avatarText}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64 rounded-2xl p-2 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-xl">
                  <div className="flex items-center gap-3 rounded-xl px-2 py-2 bg-slate-50 dark:bg-slate-800/60">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0c244b] text-white text-xs font-extrabold shrink-0">
                      {avatarText}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {userDisplayName}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {userEmail}
                      </p>
                    </div>
                  </div>

                  <DropdownMenuSeparator className="my-2" />

                  {isAdmin && (
                    <>
                      <DropdownMenuItem
                        onClick={() => router.push("/dashboard/products")}
                        className="cursor-pointer rounded-lg px-3 py-2 text-xs font-bold text-[#1a6b3c] dark:text-emerald-400"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        B2B Products & Moderation
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => router.push("/dashboard")}
                        className="cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        Admin Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="my-2" />
                    </>
                  )}

                  <DropdownMenuItem
                    onClick={() => router.push("/mydashboard")}
                    className="cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    My Dashboard Switcher
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => setTheme(currentTheme === "dark" ? "light" : "dark")}
                    className="cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    {currentTheme === "dark" ? <Sun className="h-4 w-4 text-amber-500" /> : <MoonStar className="h-4 w-4 text-indigo-500" />}
                    <span>{currentTheme === "dark" ? "Light Mode" : "Dark Mode"}</span>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator className="my-2" />

                  <DropdownMenuItem
                    onClick={handleSignOut}
                    disabled={signOutLoading || isPending}
                    className="cursor-pointer rounded-lg px-3 py-2 text-xs font-bold text-red-600 dark:text-red-400"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{signOutLoading ? "Signing out..." : "Sign Out"}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link
                href="/sign-in"
                className="flex h-9 items-center justify-center rounded-xl bg-[#0c244b] px-4 text-xs font-bold text-white hover:bg-[#1a6b3c] transition-colors"
              >
                Sign In
              </Link>
            )}

          </div>

        </div>

        {/* ── MOBILE SEARCH (Row 1.5 - visible on mobile/tablet) ── */}
        <div className="px-4 pb-3 lg:hidden">
          <form onSubmit={handleSearchSubmit} className="flex w-full items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, companies, services..."
              className="w-full py-2 px-3 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 bg-transparent outline-none"
            />
            <button
              type="submit"
              className="bg-[#0c244b] text-white px-3.5 py-2 flex items-center justify-center shrink-0 hover:bg-[#1a6b3c] transition"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* ── SECONDARY NAVIGATION BAR (Row 2 - Ecosystem Links & Categories) ── */}
        <div className="hidden lg:flex h-11 items-center justify-between border-t border-slate-100 dark:border-slate-800 px-4 sm:px-6 bg-white dark:bg-[#0b1120]">

          {/* Left Button: All Categories Dropdown */}
          <div className="shrink-0 mr-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-xl bg-[#0c244b] hover:bg-[#081b38] px-4 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors cursor-pointer"
                >
                  <Menu className="h-4 w-4" />
                  <span>All Categories</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-80" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60 rounded-xl p-1.5 shadow-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Browse Categories</p>
                <DropdownMenuSeparator />
                {categoryList.map((cat) => (
                  <DropdownMenuItem key={cat.label} asChild className="cursor-pointer rounded-lg py-1.5 text-xs font-medium">
                    <Link href={cat.href} className="flex items-center justify-between w-full">
                      <span>{cat.label}</span>
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Right/Horizontal Bar: Ecosystem Navigation Links with Green Icons */}
          <nav className="flex items-center gap-5 overflow-x-auto scrollbar-hide text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
            {ecosystemLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noopener noreferrer" : undefined}
                  className="flex items-center gap-1.5 py-1 text-slate-700 hover:text-[#1a6b3c] dark:text-slate-300 dark:hover:text-emerald-400 transition-colors"
                >
                  <Icon className="h-4 w-4 text-[#1a6b3c] dark:text-emerald-400 shrink-0" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

        </div>

      </div>

      {/* ── MOBILE DRAWER OVERLAY ── */}
      <div
        className={`fixed inset-0 top-0 z-[60] transition-all duration-200 lg:hidden ${
          mobileMenuOpen ? "pointer-events-auto bg-black/50 opacity-100" : "pointer-events-none bg-black/0 opacity-0"
        }`}
        onClick={() => setMobileMenuOpen(false)}
      >
        <aside
          className={`absolute left-0 top-0 h-full w-[85%] max-w-sm overflow-y-auto bg-white dark:bg-slate-900 p-5 shadow-2xl transition-transform duration-250 ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-5 border-b border-slate-100 dark:border-slate-800 pb-4">
            <Link href="/" className="flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1a6b3c] text-white">
                <Globe className="h-4.5 w-4.5" />
              </div>
              <span className="text-lg font-black text-[#0c244b] dark:text-white">
                Trade<span className="text-[#1a6b3c] dark:text-emerald-400">Ethiopia</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-5">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:border-slate-300 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
            >
              Back to Home
            </Link>

            <div>
              <p className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Support & Contact
              </p>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-[#1a6b3c]" />
                  <span className="text-xs font-bold text-[#0c244b] dark:text-white">9665 Call Center</span>
                </div>
                <Link
                  href="/support"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs font-semibold text-[#1a6b3c] hover:underline"
                >
                  Support
                </Link>
              </div>
            </div>

            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Ecosystem Services
              </p>
              <div className="space-y-1">
                {ecosystemLinks.map((link) => {
                  const Icon = link.icon;
                  return (
                    <Link
                      key={link.label}
                      href={link.href}
                      target={link.external ? "_blank" : undefined}
                      rel={link.external ? "noopener noreferrer" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Icon className="h-4 w-4 text-[#1a6b3c] dark:text-emerald-400 shrink-0" />
                      <span>{link.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Product Categories
              </p>
              <div className="space-y-1">
                {categoryList.map((cat) => (
                  <Link
                    key={cat.label}
                    href={cat.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </header>
  );
}
