"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { useTheme } from "next-themes";
import {
  ShieldCheck,
  ChevronRight,
  ShoppingBag,
  MessageCircle,
  Store,
  Lock,
  MoonStar,
  Sun,
  LogOut,
  Loader2,
  BadgeCheck,
  CalendarDays,
} from "lucide-react";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";

type PasswordResetClient = {
  requestPasswordReset: (input: { email: string; redirectTo?: string }) => Promise<{ error?: { message?: string | null } | null }>;
};

function MenuRow({
  icon: Icon,
  title,
  subtitle,
  onClick,
  href,
  iconColor,
  iconBg,
}: {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  onClick?: () => void;
  href?: string;
  iconColor: string;
  iconBg: string;
}) {
  const content = (
    <>
      <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${iconBg} ${iconColor}`}>
        <Icon className="h-4.5 w-4.5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-extrabold text-slate-900">{title}</p>
        <p className="text-[10.5px] font-medium text-slate-400 truncate">{subtitle}</p>
      </div>
      <ChevronRight className="h-4 w-4 text-slate-300 flex-shrink-0" />
    </>
  );

  const rowClass =
    "flex w-full items-center gap-3 p-3.5 rounded-2xl border border-slate-100 bg-white hover:border-emerald-200 hover:bg-emerald-50/30 active:scale-[0.98] transition text-left";

  if (href) {
    return (
      <Link href={href} className={rowClass}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={rowClass}>
      {content}
    </button>
  );
}

export default function AccountPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const { theme, setTheme } = useTheme();
  const [signingOut, setSigningOut] = useState(false);
  const [passwordSent, setPasswordSent] = useState(false);
  const passwordResetClient = authClient as unknown as PasswordResetClient;

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push(`/sign-in?callbackUrl=${encodeURIComponent("/account")}`);
    }
  }, [isPending, session, router]);

  if (isPending || !session?.user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#16a34a]" />
      </div>
    );
  }

  const user = session.user;
  const userName = user.name || "Trader";
  const userEmail = user.email || "";
  const initials =
    userName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "TX";
  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : null;

  const currentTheme = theme === "system" ? "light" : theme;

  const handleSignOut = async () => {
    setSigningOut(true);
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  const handleChangePassword = async () => {
    if (!userEmail) return;
    const result = await passwordResetClient.requestPasswordReset({
      email: userEmail,
      redirectTo: `${window.location.origin}/sign-in`,
    });
    if (!result?.error) {
      setPasswordSent(true);
      setTimeout(() => setPasswordSent(false), 4000);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f6f8] pb-24 lg:pb-16 font-sans">
      <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 space-y-6">
        {/* Profile Header Card */}
        <div className="relative overflow-hidden rounded-3xl bg-[#0c244b] p-6 shadow-lg">
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-emerald-500/10 blur-[60px]" />
          <div className="relative z-10 flex items-center gap-4">
            <span className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-lg font-black text-white shadow-md">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-lg font-black text-white">{userName}</h1>
                {user.emailVerified && (
                  <BadgeCheck className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                )}
              </div>
              <p className="truncate text-xs font-medium text-slate-300">{userEmail}</p>
              {memberSince && (
                <p className="mt-1 flex items-center gap-1 text-[10px] font-bold text-slate-400">
                  <CalendarDays className="h-3 w-3" /> Member since {memberSince}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Shopping & Trade */}
        <div className="space-y-2.5">
          <h2 className="px-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
            Shopping &amp; Trade
          </h2>
          <div className="space-y-2">
            <MenuRow
              icon={ShoppingBag}
              title="My Cart"
              subtitle="Review items ready for checkout"
              href="/global/cart"
              iconColor="text-indigo-600"
              iconBg="bg-indigo-50"
            />
            <MenuRow
              icon={MessageCircle}
              title="Messages"
              subtitle="Chat with sellers and buyers"
              href="/messages"
              iconColor="text-blue-600"
              iconBg="bg-blue-50"
            />
            <MenuRow
              icon={Store}
              title="Seller Dashboard"
              subtitle="Manage your company & listings"
              href="/mydashboard"
              iconColor="text-emerald-700"
              iconBg="bg-emerald-50"
            />
          </div>
        </div>

        {/* Account Settings */}
        <div className="space-y-2.5">
          <h2 className="px-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
            Account Settings
          </h2>
          <div className="space-y-2">
            <MenuRow
              icon={Lock}
              title="Change Password"
              subtitle={passwordSent ? "Reset link sent — check your email" : "Send a secure reset link to your email"}
              onClick={handleChangePassword}
              iconColor="text-amber-600"
              iconBg="bg-amber-50"
            />
            <MenuRow
              icon={currentTheme === "dark" ? Sun : MoonStar}
              title="Appearance"
              subtitle={currentTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setTheme(currentTheme === "dark" ? "light" : "dark")}
              iconColor="text-purple-600"
              iconBg="bg-purple-50"
            />
          </div>
        </div>

        {/* Trust Strip */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3.5">
          <ShieldCheck className="h-4.5 w-4.5 text-[#0e622e] flex-shrink-0" />
          <p className="text-[10.5px] font-semibold text-[#0e622e] leading-snug">
            Your account is protected with secure, encrypted authentication.
          </p>
        </div>

        {/* Sign Out */}
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 bg-white p-3.5 text-sm font-extrabold text-red-600 hover:bg-red-50 active:scale-[0.98] transition disabled:opacity-60"
        >
          {signingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
          Sign Out
        </button>
      </div>

      <div className="hidden lg:block">
        <MarketplaceFooter />
      </div>
    </div>
  );
}
