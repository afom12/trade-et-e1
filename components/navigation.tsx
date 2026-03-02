"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ModeToggle } from "./mode-toggle";
import {
  ChevronDown,
  FileWarning,
  Globe2,
  Handshake,
  Leaf,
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

export function Navigation() {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [activeMega, setActiveMega] = useState<"seller" | "service" | null>(null);

  const handleSignOut = async () => {
    setLoading(true);
    await authClient.signOut();
    setLoading(false);
    router.refresh();
  };

  const userDisplayName = session?.user.name?.trim() || session?.user.email || "User";
  const avatarText = userDisplayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "U";

  return (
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
              {activeMega === "seller" ? <SellerMegaMenu /> : null}
              {activeMega === "service" ? <CustomerServiceMegaMenu /> : null}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

function SellerMegaMenu() {
  return (
    <div className="grid grid-cols-3 gap-5">
      <MegaColumn
        title="Local Ecommerce"
        icon={<Store className="h-5 w-5" />}
        items={["Store setup in Ethiopia", "Local payments", "Last-mile delivery", "Regional promotions"]}
      />
      <MegaColumn
        title="International B2B"
        icon={<Handshake className="h-5 w-5" />}
        items={["Wholesale RFQs", "Verified buyers", "Export documentation", "Trade assurance"]}
      />
      <MegaColumn
        title="Global"
        icon={<Globe2 className="h-5 w-5" />}
        items={["Cross-border logistics", "Global storefront", "Multi-currency pricing", "International marketing"]}
      />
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
  items: string[];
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
