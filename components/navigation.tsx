"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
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
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/* ─── Secondary nav items (ecosystem links) ─── */
const ecosystemLinks = [
  { icon: Store, label: "Local Marketplace", href: "/marketplace/local" },
  { icon: Earth, label: "Africa Marketplace", href: "/marketplace/africa" },
  { icon: Globe, label: "Global Marketplace", href: "/marketplace/global" },
  { icon: Handshake, label: "B2B Trade", href: "/b2b" },
  { icon: Package, label: "Import Export", href: "/import-export" },
  { icon: GraduationCap, label: "Tesbinn Training", href: "/tesbinn" },
  { icon: Briefcase, label: "Enisra Jobs", href: "/enisra" },
  { icon: Plane, label: "Expo", href: "/expo" },
  { icon: Compass, label: "ShebaLandTour", href: "/shebalandtour" },
  { icon: Coffee, label: "BunaTale Coffee", href: "/bunatale" },
  { icon: Tv, label: "TradEx TV Media", href: "/tradex-tv" },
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
    key: "international_b2b",
    title: "International B2B",
    href: "/onboarding/international-b2b",
    icon: Handshake,
    description: "Run wholesale workflows for trade leads, RFQs, and verified buyers.",
    items: ["Wholesale RFQs", "Verified buyers", "Export documentation", "Trade assurance"],
  },
] as const;

export function Navigation() {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [activeMega, setActiveMega] = useState<"seller" | "service" | null>(null);
  const [mobileMegaModal, setMobileMegaModal] = useState<"seller" | "service" | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    setLoading(true);
    await authClient.signOut();
    setLoading(false);
    router.refresh();
  };

  const userDisplayName = session?.user.name?.trim() || session?.user.email || "User";
  const isAdmin = (session?.user as { role?: string | null } | undefined)?.role?.toLowerCase() === "admin";
  const avatarText = userDisplayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "U";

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
              <div className="flex w-full rounded-lg border border-gray-300 overflow-hidden focus-within:border-[#1a6b3c] focus-within:ring-1 focus-within:ring-[#1a6b3c]">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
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
                  placeholder="Search products, companies, services..."
                  className="flex-1 px-4 py-2.5 text-sm text-gray-700 placeholder:text-gray-400 outline-none"
                />
                <button
                  type="button"
                  className="flex items-center gap-1.5 bg-[#0c244b] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#152e5a]"
                >
                  <Search className="h-4 w-4" />
                  Search
                </button>
              </div>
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
                  <p className="text-sm font-bold text-[#0c244b] leading-none">9565</p>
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
                <>
                  <Link
                    href="/sign-in"
                    className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 lg:flex"
                  >
                    <User className="h-4 w-4" />
                    Login
                  </Link>
                  <Link
                    href="/sign-up"
                    className="hidden items-center gap-1.5 rounded-lg bg-[#1a6b3c] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#15572f] lg:flex"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* ═══ Mobile Search Bar ═══ */}
          <div className="flex items-center gap-2 px-4 pb-3 lg:hidden">
            <div className="flex flex-1 items-center rounded-full border border-gray-300 bg-white overflow-hidden focus-within:border-[#1a6b3c]">
              <Search className="h-4 w-4 text-gray-400 ml-4 flex-shrink-0" />
              <input
                type="text"
                placeholder="Search products, companies, services..."
                className="flex-1 px-3 py-2.5 text-xs text-gray-700 placeholder:text-gray-400 outline-none"
              />
            </div>
            <button
              type="button"
              className="flex-shrink-0 rounded-full bg-[#1a6b3c] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#15572f]"
            >
              Search
            </button>
          </div>

          {/* ═══ SECONDARY NAVIGATION BAR (Desktop) ═══ */}
          <div
            className="relative hidden border-t border-gray-100 lg:block"
            onMouseLeave={() => setActiveMega(null)}
          >
            <div className="flex h-11 items-center gap-1 px-4 sm:px-6 lg:px-10 overflow-x-auto">
              {/* All Categories button */}
              <Link
                href="/categories"
                className="flex items-center gap-1.5 rounded-md bg-[#0c244b] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#152e5a] flex-shrink-0 mr-2"
              >
                <Menu className="h-3.5 w-3.5" />
                All Categories
              </Link>

              {/* Ecosystem links */}
              <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-hide">
                {ecosystemLinks.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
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
              className={`absolute inset-x-0 top-full origin-top transition-all duration-250 ${
                activeMega ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0"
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
      <div className="h-[120px] lg:h-[108px]" />

      {/* ═══ Mobile Drawer ═══ */}
      <div
        className={`fixed inset-0 top-0 z-[60] transition-all duration-200 lg:hidden ${
          mobileMenuOpen ? "pointer-events-auto bg-black/45 opacity-100" : "pointer-events-none bg-black/0 opacity-0"
        }`}
        onClick={() => setMobileMenuOpen(false)}
      >
        <aside
          className={`absolute left-0 top-0 h-full w-[85%] max-w-sm overflow-y-auto bg-white p-5 shadow-2xl transition-transform duration-250 ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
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
              <div className="flex gap-2 pt-2">
                <Link
                  href="/sign-in"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-lg border border-gray-300 px-3 py-2.5 text-center text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Login
                </Link>
                <Link
                  href="/sign-up"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-lg bg-[#1a6b3c] px-3 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-[#15572f]"
                >
                  Register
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
        className={`fixed inset-0 z-[80] transition-all duration-200 lg:hidden ${
          mobileMegaModal ? "pointer-events-auto bg-black/50 opacity-100" : "pointer-events-none bg-black/0 opacity-0"
        }`}
        onClick={() => setMobileMegaModal(null)}
      >
        <div className="flex h-full w-full items-center justify-center p-4">
          <div
            className={`w-[92%] max-w-lg max-h-[70vh] overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl transition-all duration-200 ${
              mobileMegaModal ? "scale-100 opacity-100" : "scale-95 opacity-0"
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
