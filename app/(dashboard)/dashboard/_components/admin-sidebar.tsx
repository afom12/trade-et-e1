"use client";

import type { ReactNode } from "react";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChevronDown,
  LayoutDashboard,
  Lock,
  LogOut,
  MoonStar,
  Package,
  Settings,
  ShoppingCart,
  Tag,
  Sun,
  Users,
} from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";

type PasswordResetClient = {
  requestPasswordReset: (input: { email: string; redirectTo?: string }) => Promise<{ error?: { message?: string | null } | null }>;
};

export function AdminSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { data: session } = authClient.useSession();
  const passwordResetClient = authClient as unknown as PasswordResetClient;
  const usersMenuOpen = pathname.startsWith("/dashboard/users");
  const currentTheme = theme === "system" ? "light" : theme;

  const userName = session?.user?.name || "Account";
  const userEmail = session?.user?.email || "No email";
  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "AC";

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/sign-in");
    router.refresh();
  }

  async function handleChangePassword() {
    if (!session?.user?.email) {
      window.alert("Unable to find user email.");
      return;
    }

    const result = await passwordResetClient.requestPasswordReset({
      email: session.user.email,
      redirectTo: `${window.location.origin}/sign-in`,
    });

    if (result?.error) {
      window.alert(result.error.message ?? "Failed to send password reset link.");
      return;
    }

    window.alert("Password reset link sent to your email.");
  }

  return (
    <aside className="flex h-full flex-col border-b border-slate-300/70 bg-[#f8f8fa] p-5 md:border-b-0 md:border-r dark:border-white/10 dark:bg-[#111827]">
      <Link href="/" className="mb-8 flex items-center gap-2 hover:opacity-80 transition-opacity">
        <div className="rounded-lg bg-violet-600 px-2 py-1 text-xs font-bold text-white">TE</div>
        <p className="text-2xl font-bold tracking-tight text-violet-700 dark:text-violet-300">Home</p>
      </Link>

      <nav className="space-y-1">
        <SideItem href="/dashboard" icon={<LayoutDashboard className="h-4 w-4" />} label="Dashboard" active={pathname === "/dashboard"} />
        <SideItem
          href="/dashboard/users"
          icon={<Users className="h-4 w-4" />}
          label="Users"
          trailing={<ChevronDown className={`h-4 w-4 transition-transform ${usersMenuOpen ? "rotate-180" : ""}`} />}
          active={pathname === "/dashboard/users" || pathname.startsWith("/dashboard/users/")}
        />
        {usersMenuOpen ? (
          <div className="ml-5 border-l border-slate-300/70 pl-3 dark:border-white/10">
            <SideItem href="/dashboard/users/roles" label="Roles" active={pathname === "/dashboard/users/roles"} compact />
          </div>
        ) : null}
        <SideItem icon={<Package className="h-4 w-4" />} label="Products" trailing={<ChevronDown className="h-4 w-4" />} />
        <SideItem icon={<Tag className="h-4 w-4" />} label="Flash Sales" />
        <SideItem icon={<Users className="h-4 w-4" />} label="Customers" />
        <SideItem icon={<ShoppingCart className="h-4 w-4" />} label="Order List" />
        <SideItem icon={<BarChart3 className="h-4 w-4" />} label="Report" />
        <SideItem icon={<Settings className="h-4 w-4" />} label="Settings" />
      </nav>

      <div className="mt-auto pt-6">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="h-auto w-full justify-start rounded-xl border border-slate-300/80 bg-white px-3 py-3 text-left text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10" variant="ghost">
              <span className="mr-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white">
                {initials}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{userName}</span>
                <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{userEmail}</span>
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel className="pb-3">
              <p className="truncate text-sm font-semibold">{userName}</p>
              <p className="truncate text-xs font-normal text-slate-500">{userEmail}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={handleChangePassword}>
              <Lock className="h-4 w-4" />
              Change Password
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setTheme(currentTheme === "dark" ? "light" : "dark")}>
              {currentTheme === "dark" ? <Sun className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
              {currentTheme === "dark" ? "Light Mode" : "Dark Mode"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={handleSignOut}>
              <LogOut className="h-4 w-4" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}

function SideItem({
  icon,
  label,
  active = false,
  trailing,
  href,
  compact = false,
}: {
  icon?: ReactNode;
  label: string;
  active?: boolean;
  trailing?: ReactNode;
  href?: string;
  compact?: boolean;
}) {
  const className = `flex w-full items-center justify-between rounded-xl ${compact ? "px-2.5 py-2 text-xs" : "px-3 py-2.5 text-sm"} transition-colors ${
    active
      ? "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
      : "text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/10"
  }`;

  const content = (
    <>
      <span className="flex items-center gap-2">
        {icon ? icon : null}
        {label}
      </span>
      {trailing}
    </>
  );

  if (href) {
    return (
      <Link className={className} href={href}>
        {content}
      </Link>
    );
  }

  return <button className={className}>{content}</button>;
}
