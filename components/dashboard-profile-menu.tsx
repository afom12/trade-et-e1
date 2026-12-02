"use client";

import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { HelpCircle, LayoutDashboard, Lock, LogOut, MoonStar, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { authClient } from "@/lib/auth-client";
import { showDashboardGuide } from "@/lib/dashboard-guide";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type PasswordResetClient = {
  requestPasswordReset: (input: { email: string; redirectTo?: string }) => Promise<{ error?: { message?: string | null } | null }>;
};

export function DashboardProfileMenu({
  triggerClassName,
  contentClassName,
  compact = false,
}: {
  triggerClassName?: string;
  contentClassName?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { data: session } = authClient.useSession();
  const passwordResetClient = authClient as unknown as PasswordResetClient;
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false
  );

  const currentTheme = theme === "system" ? "light" : theme;
  const userName = (mounted && session?.user?.name) ? session.user.name : "Account";
  const userEmail = (mounted && session?.user?.email) ? session.user.email : "No email";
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
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          className={cn(
            "h-auto w-full justify-start rounded-xl border border-slate-300/80 bg-white px-3 py-3 text-left text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10",
            compact && "w-10 justify-center p-0",
            triggerClassName
          )}
          variant="ghost"
        >
          <span
            suppressHydrationWarning
            className={cn("mr-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white", compact && "mr-0 h-8 w-8")}
          >
            {initials}
          </span>
          {!compact && (
            <span className="min-w-0" suppressHydrationWarning>
              <span className="block truncate text-sm font-semibold" suppressHydrationWarning>{userName}</span>
              <span className="block truncate text-xs text-slate-500 dark:text-slate-400" suppressHydrationWarning>{userEmail}</span>
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" sideOffset={8} className={cn("w-72 shadow-xl", contentClassName)}>
        <DropdownMenuLabel className="pb-3" suppressHydrationWarning>
          <p className="truncate text-sm font-semibold" suppressHydrationWarning>{userName}</p>
          <p className="truncate text-xs font-normal text-slate-500" suppressHydrationWarning>{userEmail}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => router.push("/mydashboard")}>
          <LayoutDashboard className="h-4 w-4" />
          My Dashboard
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleChangePassword}>
          <Lock className="h-4 w-4" />
          Change Password
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setTheme(currentTheme === "dark" ? "light" : "dark")}>
          {currentTheme === "dark" ? <Sun className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
          {currentTheme === "dark" ? "Light Mode" : "Dark Mode"}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={showDashboardGuide}>
          <HelpCircle className="h-4 w-4" />
          Show Page Guide
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleSignOut}>
          <LogOut className="h-4 w-4" />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
