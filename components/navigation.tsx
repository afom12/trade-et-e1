"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { useState, useEffect, type ReactNode } from "react";
import { ModeToggle } from "./mode-toggle";
import {
  X,
  Menu,
  ChevronDown,
  FileWarning,
  Handshake,
  Leaf,
  LayoutDashboard,
  LogOut,
  Scale,
  ShieldAlert,
  ShoppingBag,
  Store,
  User,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const navItems = [
  { label: "HOME", href: "/" },
  { label: "DIRECTORY", href: "#", active: true },
  { label: "E-SHOP", href: "#" },
  { label: "TRAINING & CONSULTANCY", href: "#" },
  { label: "MEDIA", href: "#" },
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
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const updateCount = () => {
      try {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        setCartCount(cart.length);
      } catch (e) {
        setCartCount(0);
      }
    };
    updateCount();
    window.addEventListener('cartUpdated', updateCount);
    window.addEventListener('storage', updateCount);
    return () => {
      window.removeEventListener('cartUpdated', updateCount);
      window.removeEventListener('storage', updateCount);
    };
  }, []);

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
      <nav className="fixed top-0 inset-x-0 z-50 border-b border-[#e5e7eb] bg-white/95 backdrop-blur-md dark:border-white/10 dark:bg-[#10131b]/95">
      <div className="mx-auto w-full max-w-[1500px]">
        <div className="flex h-[74px] items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e8f6ed] text-[#258442] dark:bg-[#173222] dark:text-[#56c47d]">
              <Leaf className="h-7 w-7" />
            </div>
            <span className="text-4xl font-black tracking-wide text-[#0f172a] dark:text-white">LOGO</span>
          </Link>

          <div className="hidden items-center gap-8 lg:flex">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`border-b-[3px] pb-1 text-sm font-semibold tracking-wide transition-colors ${
                  item.active
                    ? "border-[#40aa66] text-[#111827] dark:text-white"
                    : "border-transparent text-[#1f2937] hover:text-black dark:text-slate-200 dark:hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#e5e7eb] text-[#111827] hover:bg-[#f8fafc] lg:hidden dark:border-white/15 dark:text-white dark:hover:bg-white/10"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link
              href="/cart"
              className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#e5e7eb] text-[#111827] hover:bg-[#f8fafc] dark:border-white/15 dark:text-white dark:hover:bg-white/10 transition-colors"
              aria-label="View Cart"
            >
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-[#10131b]">
                  {cartCount}
                </span>
              )}
            </Link>

            {session ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e5e7eb] bg-gradient-to-br from-[#ffdbe9] to-[#f4b8cf] text-xs font-bold text-[#2b1a22] transition hover:brightness-95 dark:border-white/15 dark:from-[#4b2f40] dark:to-[#7f4f67] dark:text-white"
                    aria-label="Open profile menu"
                  >
                    {avatarText}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-72 rounded-2xl border border-[#e5e7eb] bg-white p-2 shadow-xl dark:border-white/10 dark:bg-[#151922]"
                >
                  <div className="flex items-center gap-3 rounded-xl px-2 py-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#ffdbe9] to-[#f4b8cf] text-xs font-bold text-[#2b1a22] dark:from-[#4b2f40] dark:to-[#7f4f67] dark:text-white">
                      {avatarText}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#111827] dark:text-white">
                        {userDisplayName}
                      </p>
                      <p className="truncate text-xs text-[#6b7280] dark:text-slate-400">
                        {session.user.email}
                      </p>
                    </div>
                  </div>
                  <DropdownMenuSeparator className="mx-1 my-2" />
                  {isAdmin ? (
                    <DropdownMenuItem
                      onClick={() => router.push("/dashboard")}
                      className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-[#111827] dark:text-slate-100"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </DropdownMenuItem>
                  ) : null}
                  {isAdmin ? <DropdownMenuSeparator className="mx-1 my-2" /> : null}
                  <DropdownMenuItem
                    onClick={() => router.push("/mydashboard")}
                    className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-[#111827] dark:text-slate-100"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    My Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="mx-1 my-2" />
                  <DropdownMenuItem
                    onClick={handleSignOut}
                    disabled={loading || isPending}
                    className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-[#111827] dark:text-slate-100"
                  >
                    <LogOut className="h-4 w-4" />
                    {loading ? "Signing out..." : "Sign Out"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link
                href="/sign-in"
                className="hidden items-center gap-2 rounded-lg border border-[#e5e7eb] px-3 py-2 text-sm font-semibold text-[#111827] hover:bg-[#f8fafc] sm:flex dark:border-white/15 dark:text-white dark:hover:bg-white/10"
              >
                <User className="h-4 w-4" />
                <span>Login / Register</span>
              </Link>
            )}

            <button
              type="button"
              className="hidden items-center gap-1 rounded-lg border border-[#e5e7eb] px-2.5 py-2 text-sm font-semibold text-[#111827] hover:bg-[#f8fafc] md:flex dark:border-white/15 dark:text-white dark:hover:bg-white/10"
            >
              <span aria-hidden>🇬🇧</span>
              <span>EN</span>
              <ChevronDown className="h-4 w-4" />
            </button>

            <ModeToggle />
          </div>
        </div>

        <div
          className="relative hidden border-t border-[#edf1f5] sm:block dark:border-white/10"
          onMouseLeave={() => setActiveMega(null)}
        >
          <div className="flex h-12 items-center justify-between px-4 text-sm font-medium text-[#1f2937] sm:px-6 lg:px-10 dark:text-slate-200">
          <div className="flex items-center gap-6">
            <Link href="#" className="transition-colors hover:text-black dark:hover:text-white">
              All Categories
            </Link>
            <Link href="#" className="transition-colors hover:text-black dark:hover:text-white">
              Best Sellers
            </Link>
            <Link href="/global" className="transition-colors hover:text-black dark:hover:text-white">
              Products from China
            </Link>
          </div>
          <div className="flex items-center gap-6">
            <Link href="#" className="transition-colors hover:text-black dark:hover:text-white">
              Partners
            </Link>
            <button
              type="button"
              onMouseEnter={() => setActiveMega("service")}
              onFocus={() => setActiveMega("service")}
              className={`transition-colors ${activeMega === "service" ? "text-black dark:text-white" : "hover:text-black dark:hover:text-white"}`}
            >
              Customer Service
            </button>
            <button
              type="button"
              onMouseEnter={() => setActiveMega("seller")}
              onFocus={() => setActiveMega("seller")}
              className={`transition-colors ${activeMega === "seller" ? "text-black dark:text-white" : "hover:text-black dark:hover:text-white"}`}
            >
              Become a Seller
            </button>
          </div>
          </div>

          <div
            className={`absolute inset-x-0 top-full origin-top transition-all duration-250 ${
              activeMega ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0"
            }`}
            onMouseEnter={() => {
              if (activeMega) setActiveMega(activeMega);
            }}
          >
            <div className="border-y border-[#e5e7eb] bg-white/98 px-4 py-6 shadow-2xl sm:px-6 lg:px-10 dark:border-white/10 dark:bg-[#121722]/98">
              {activeMega === "seller" ? <SellerMegaMenu setActiveMega={setActiveMega} /> : null}
              {activeMega === "service" ? <CustomerServiceMegaMenu /> : null}
            </div>
          </div>
        </div>
      </div>
    </nav>

    <div
      className={`fixed inset-0 top-[74px] z-[60] transition-all duration-200 lg:hidden ${
        mobileMenuOpen ? "pointer-events-auto bg-black/45 opacity-100" : "pointer-events-none bg-black/0 opacity-0"
      }`}
      onClick={() => setMobileMenuOpen(false)}
    >
      <aside
        className={`absolute right-0 top-0 h-[calc(100vh-74px)] w-[88%] max-w-sm overflow-y-auto border-l border-[#e5e7eb] bg-white p-5 shadow-2xl transition-transform duration-250 dark:border-white/10 dark:bg-[#10131b] ${
          mobileMenuOpen ? "translate-x-0" : "translate-x-full"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-6">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">
              Main Navigation
            </p>
            <div className="space-y-2">
              {navItems.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#111827] hover:bg-[#f3f4f6] dark:text-white dark:hover:bg-white/10"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">
              Marketplace
            </p>
            <div className="space-y-2">
              {["All Categories", "Best Sellers", "Products from China", "Partners"].map((label) => (
                <Link
                  key={label}
                  href={label === "Products from China" ? "/global" : "#"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-[#1f2937] hover:bg-[#f3f4f6] dark:text-slate-200 dark:hover:bg-white/10"
                >
                  {label}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setMobileMegaModal("service");
                }}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-[#1f2937] hover:bg-[#f3f4f6] dark:text-slate-200 dark:hover:bg-white/10"
              >
                Customer Service
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setMobileMegaModal("seller");
                }}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-[#1f2937] hover:bg-[#f3f4f6] dark:text-slate-200 dark:hover:bg-white/10"
              >
                Become a Seller
              </button>
            </div>
          </div>

          {!session ? (
            <Link
              href="/sign-in"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#e5e7eb] px-3 py-2 text-sm font-semibold text-[#111827] hover:bg-[#f8fafc] dark:border-white/15 dark:text-white dark:hover:bg-white/10"
            >
              <User className="h-4 w-4" />
              Login / Register
            </Link>
          ) : (
            <button
              type="button"
              onClick={async () => {
                setMobileMenuOpen(false);
                await handleSignOut();
              }}
              disabled={loading || isPending}
              className="inline-flex items-center gap-2 rounded-lg border border-[#e5e7eb] px-3 py-2 text-sm font-semibold text-[#111827] hover:bg-[#f8fafc] dark:border-white/15 dark:text-white dark:hover:bg-white/10"
            >
              <LogOut className="h-4 w-4" />
              {loading ? "Signing out..." : "Sign Out"}
            </button>
          )}
        </div>
      </aside>
    </div>

    <div
      className={`fixed inset-0 z-[80] transition-all duration-200 lg:hidden ${
        mobileMegaModal ? "pointer-events-auto bg-black/50 opacity-100" : "pointer-events-none bg-black/0 opacity-0"
      }`}
      onClick={() => setMobileMegaModal(null)}
    >
      <div className="flex h-full w-full items-center justify-center p-4">
        <div
          className={`w-[92%] max-w-lg max-h-[70vh] overflow-y-auto rounded-3xl border border-[#e5e7eb] bg-white p-4 shadow-2xl transition-all duration-200 dark:border-white/10 dark:bg-[#121722] ${
            mobileMegaModal ? "scale-100 opacity-100" : "scale-95 opacity-0"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-[#111827] dark:text-white">
              {mobileMegaModal === "seller" ? "Become a Seller" : "Customer Service"}
            </h3>
            <button
              type="button"
              onClick={() => setMobileMegaModal(null)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#e5e7eb] text-[#111827] dark:border-white/15 dark:text-white"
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
              <div className="rounded-2xl border border-[#e5e7eb] p-4 dark:border-white/10">
                <ul className="space-y-3 text-sm font-medium text-[#111827] dark:text-slate-200">
                  <li className="flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-[#4b5563] dark:text-slate-400" /> Open a dispute</li>
                  <li className="flex items-center gap-2"><FileWarning className="h-4 w-4 text-[#4b5563] dark:text-slate-400" /> Report IPR infringement</li>
                  <li className="flex items-center gap-2"><Scale className="h-4 w-4 text-[#4b5563] dark:text-slate-400" /> Report abuse</li>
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

function SellerMegaMenu({ setActiveMega }: { setActiveMega: (val: "seller" | "service" | null) => void }) {
  return (
    <div className="rounded-3xl border border-[#e5e7eb] bg-gradient-to-br from-[#f8fbff] to-[#f7f8fa] p-5 dark:border-white/10 dark:from-[#0f1626] dark:to-[#111827]">
      <div className="mb-4">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">
          Seller Onboarding
        </p>
        <h3 className="mt-1 text-lg font-bold text-[#111827] dark:text-white">Choose Your Selling Track</h3>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {sellerTracks.map((track) => {
          const Icon = track.icon;
          return (
            <Link
              key={track.key}
              href={track.href}
              onClick={() => setActiveMega(null)}
              className="group relative overflow-hidden rounded-2xl border border-[#dbe4f0] bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#b9d1f3] hover:shadow-md dark:border-white/10 dark:bg-[#0f172a] dark:hover:border-blue-400/40"
            >
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#e7f0ff] text-[#1d4ed8] dark:bg-blue-500/20 dark:text-blue-300">
                <Icon className="h-5 w-5" />
              </div>
              <p className="text-base font-semibold text-[#0f172a] dark:text-white">{track.title}</p>
              <p className="mt-1 text-sm text-[#4b5563] dark:text-slate-300">{track.description}</p>
              <ul className="mt-3 space-y-1 text-sm text-[#334155] dark:text-slate-300">
                {track.items.slice(0, 2).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="mt-3 text-sm font-semibold text-[#0f5a95] dark:text-blue-300">Open onboarding</p>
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
      <div className="rounded-2xl border border-[#e5e7eb] p-4 dark:border-white/10">
        <ul className="space-y-3 text-sm font-medium text-[#111827] dark:text-slate-200">
          <li className="flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-[#4b5563] dark:text-slate-400" /> Open a dispute</li>
          <li className="flex items-center gap-2"><FileWarning className="h-4 w-4 text-[#4b5563] dark:text-slate-400" /> Report IPR infringement</li>
          <li className="flex items-center gap-2"><Scale className="h-4 w-4 text-[#4b5563] dark:text-slate-400" /> Report abuse</li>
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
    <div className="rounded-2xl border border-[#e5e7eb] p-4 dark:border-white/10">
      <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#111827] dark:text-white">
        {icon}
        {title}
      </p>
      <ul className="space-y-2 text-sm text-[#374151] dark:text-slate-300">
        {items.map((item) => (
          <li key={item} className="transition-colors hover:text-black dark:hover:text-white">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ServiceCard({ title, icon }: { title: string; icon: ReactNode }) {
  return (
    <div className="flex min-h-[120px] items-center justify-center rounded-2xl border border-[#e5e7eb] bg-[#fafafa] p-5 dark:border-white/10 dark:bg-white/5">
      <div className="text-center">
        <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#111827] shadow-sm dark:bg-white/10 dark:text-slate-100">
          {icon}
        </div>
        <p className="text-sm font-semibold text-[#111827] dark:text-white">{title}</p>
      </div>
    </div>
  );
}
